import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  AlertTriangle,
  FileDown,
  ShieldCheck,
  CreditCard,
  ArrowRight,
  ArrowLeft,
  Bell,
} from 'lucide-react';
import { api, ApiError } from '../lib/api';
import type {
  AvailabilityResponse,
  BookingDto,
  DriveType,
  PaymentPlan,
  QuoteResponse,
  RazorpayConfigStatus,
  VehicleDto,
} from '../types/api';
import { INDIAN_HUBS, formatDateTimeIST, formatINR, localInputToIso, toLocalDateTimeInput } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/common/StatusBadge';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export const BookingPage: React.FC = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [razorpayConfig, setRazorpayConfig] = useState<RazorpayConfigStatus | null>(null);
  const [loading, setLoading] = useState(true);

  // Step 1: Vehicle | 2: Dates & Itinerary | 3: Customer & Payment Plan | 4: Confirmation & Payment
  const [step, setStep] = useState(1);
  const [selectedSlug, setSelectedSlug] = useState(searchParams.get('vehicle') ?? '');
  const [selectedColor, setSelectedColor] = useState(searchParams.get('color') ?? '');
  const [pickupLocation, setPickupLocation] = useState(INDIAN_HUBS[0]);
  const [dropoffLocation, setDropoffLocation] = useState(INDIAN_HUBS[0]);
  const [pickupLocal, setPickupLocal] = useState(toLocalDateTimeInput(24));
  const [returnLocal, setReturnLocal] = useState(toLocalDateTimeInput(72));
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [driveType, setDriveType] = useState<DriveType>(
    searchParams.get('driveType') === 'CHAUFFEUR' ? 'CHAUFFEUR' : 'SELF_DRIVE'
  );
  const [paymentPlan, setPaymentPlan] = useState<PaymentPlan>('ADVANCE_30');

  // Availability & Quote
  const [availability, setAvailability] = useState<AvailabilityResponse | null>(null);
  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [checking, setChecking] = useState(false);

  // Customer info
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [license, setLicense] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');

  // Result state
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [booking, setBooking] = useState<BookingDto | null>(null);
  const [paymentNotice, setPaymentNotice] = useState<{ kind: 'success' | 'warning' | 'error'; text: string } | null>(null);

  useEffect(() => {
    Promise.all([api.getVehicles(), api.getRazorpayConfig()])
      .then(([list, rz]) => {
        setVehicles(list);
        setRazorpayConfig(rz);
        const paramSlug = searchParams.get('vehicle');
        const found = list.find((v) => v.slug === paramSlug) ?? list.find((v) => v.status === 'AVAILABLE') ?? list[0];
        if (found) {
          setSelectedSlug(found.slug);
          setSelectedColor(searchParams.get('color') || found.defaultColorName);
        }
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (user) {
      setFullName((v) => v || user.fullName);
      setEmail((v) => v || user.email);
      setPhone((v) => v || user.phone);
      setLicense((v) => v || user.drivingLicenseNumber || '');
    }
  }, [user]);

  const activeVehicle = vehicles.find((v) => v.slug === selectedSlug) ?? null;

  useEffect(() => {
    if (!activeVehicle) return;
    if (!activeVehicle.availableColors.some((c) => c.name === selectedColor)) {
      setSelectedColor(activeVehicle.defaultColorName);
    }
    setAvailability(null);
    setQuote(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSlug]);

  const checkLiveAndQuote = async () => {
    if (!activeVehicle) return;
    setError(null);
    setChecking(true);
    try {
      const pIso = localInputToIso(pickupLocal);
      const rIso = localInputToIso(returnLocal);
      const [availRes, quoteRes] = await Promise.all([
        api.checkAvailability(activeVehicle.id, {
          pickupDateTime: pIso,
          returnDateTime: rIso,
          adultsCount: adults,
          childrenCount: children,
        }),
        api.getQuote({
          vehicleId: activeVehicle.id,
          pickupDateTime: pIso,
          returnDateTime: rIso,
          driveType,
          paymentPlan,
        }),
      ]);
      setAvailability(availRes);
      setQuote(quoteRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to validate dates or calculate pricing.');
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    if (activeVehicle && step >= 2) {
      void checkLiveAndQuote();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickupLocal, returnLocal, adults, children, driveType, paymentPlan, step]);

  const initiateRazorpayCheckout = async (createdBooking: BookingDto) => {
    setPaymentNotice(null);
    try {
      const order = await api.createRazorpayOrder(createdBooking.bookingReference);
      if (!window.Razorpay) {
        setPaymentNotice({
          kind: 'warning',
          text: 'Razorpay Checkout SDK could not be loaded in this browser. Booking remains saved as PENDING_PAYMENT.',
        });
        return;
      }
      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amountPaise,
        currency: order.currency,
        name: 'IVIRRAL DRIVE',
        description: `Reservation ${order.bookingReference}`,
        order_id: order.orderId,
        prefill: {
          name: order.customerName,
          email: order.customerEmail,
          contact: order.customerPhone,
        },
        theme: { color: '#F96302' },
        handler: async (resp: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verified = await api.verifyRazorpayPayment({
              bookingReference: createdBooking.bookingReference,
              razorpayOrderId: resp.razorpay_order_id,
              razorpayPaymentId: resp.razorpay_payment_id,
              razorpaySignature: resp.razorpay_signature,
            });
            setBooking(verified);
            setPaymentNotice({
              kind: 'success',
              text: `Payment verified and captured (${resp.razorpay_payment_id}). Your booking is awaiting final confirmation.`,
            });
          } catch (vErr) {
            setPaymentNotice({
              kind: 'error',
              text: vErr instanceof Error ? vErr.message : 'Payment signature verification failed.',
            });
          }
        },
      });
      rzp.open();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'RAZORPAY_NOT_CONFIGURED') {
        setPaymentNotice({
          kind: 'warning',
          text: err.message,
        });
        // Refresh booking so honest PENDING_GATEWAY_CONFIG payment log shows up
        const updated = await api.getBooking(createdBooking.bookingReference).catch(() => createdBooking);
        setBooking(updated);
      } else {
        setPaymentNotice({
          kind: 'error',
          text: err instanceof Error ? err.message : 'Unable to initiate Razorpay order.',
        });
      }
    }
  };

  const submitBooking = async () => {
    if (!activeVehicle) return;
    if (!user) {
      setError('Please sign in or register first so your booking and PDF invoice can be saved securely.');
      return;
    }
    if (!fullName.trim() || !email.trim() || !phone.trim()) {
      setError('Please complete customer name, email, and mobile number.');
      return;
    }
    if (driveType === 'SELF_DRIVE' && !license.trim()) {
      setError('A valid driving license number is required for self-drive reservations.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const colorObj = activeVehicle.availableColors.find((c) => c.name === selectedColor);
      const created = await api.createBooking({
        vehicleId: activeVehicle.id,
        pickupLocation,
        dropoffLocation,
        pickupDateTime: localInputToIso(pickupLocal),
        returnDateTime: localInputToIso(returnLocal),
        adultsCount: adults,
        childrenCount: children,
        driveType,
        selectedColorName: selectedColor || activeVehicle.defaultColorName,
        selectedColorHex: colorObj?.hex || activeVehicle.defaultColorHex,
        customerFullName: fullName,
        customerEmail: email,
        customerPhone: phone,
        drivingLicenseNumber: license || undefined,
        specialRequests: specialRequests || undefined,
        paymentPlan,
      });
      setBooking(created);
      setStep(4);
      await initiateRazorpayCheckout(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reservation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="page-shell" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <div className="spinner" />
      </main>
    );
  }

  return (
    <main className="page-shell">
      <div className="container">
        <div style={{ marginBottom: '1.8rem' }}>
          <span className="eyebrow">Real-Time Reservation Engine</span>
          <h1 className="section-heading">Configure &amp; Reserve Your Drive</h1>
          <p className="section-subtitle">
            Availability is checked live against MySQL transactions, and payments verify strictly through Razorpay HMAC-SHA256 signatures.
          </p>
        </div>

        {searchParams.get('source') === 'missed_call' && (
          <div className="alert alert-success" id="missed-call-welcome-banner" style={{ marginBottom: '1.25rem' }}>
            <CheckCircle2 size={18} />
            <span>
              <strong>Sorry we missed your call!</strong> Thank you for opening our instant booking link — choose your
              vehicle and dates below to check live availability and reserve online.
            </span>
          </div>
        )}

        <div className="step-track" role="list" aria-label="Booking progress">
          {[
            [1, '1. Select Vehicle'],
            [2, '2. Dates & Availability'],
            [3, '3. Guest & Payment Plan'],
            [4, '4. Reference & Receipt'],
          ].map(([num, label]) => (
            <div
              key={num}
              className={`step-item ${step === num ? 'active' : ''} ${step > Number(num) ? 'done' : ''}`}
            >
              {label}
            </div>
          ))}
        </div>

        {error && <div className="alert alert-error" style={{ marginBottom: '1.25rem' }}>{error}</div>}

        <div className="booking-layout">
          <div className="glass-panel" style={{ padding: '1.75rem' }}>
            {/* STEP 1 */}
            {step === 1 && (
              <div>
                <h2 style={{ fontSize: '1.4rem', marginBottom: '1.1rem' }}>1. Select Your Vehicle</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '0.9rem' }}>
                  {vehicles.map((v) => {
                    const isMaint = v.status === 'MAINTENANCE';
                    const isSel = v.slug === selectedSlug;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        id={`booking-pick-${v.slug}`}
                        disabled={isMaint}
                        onClick={() => setSelectedSlug(v.slug)}
                        className={`choice-card ${isSel ? 'active' : ''}`}
                        style={{ textAlign: 'left', padding: 0, overflow: 'hidden' }}
                      >
                        <img src={v.primaryImageUrl} alt={`${v.make} ${v.model}`} style={{ width: '100%', height: 120, objectFit: 'cover' }} />
                        <div style={{ padding: '0.85rem' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem' }}>
                            <strong style={{ fontSize: '0.92rem' }}>{v.make} {v.model}</strong>
                            <StatusBadge status={v.status} />
                          </div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', marginTop: '0.2rem' }}>
                            {v.seatingCapacity} Seats · {v.fuelType}
                          </div>
                          <div className="mono" style={{ fontSize: '0.88rem', color: 'var(--accent-orange-text)', marginTop: '0.4rem' }}>
                            {formatINR(v.dailyRate)} / day
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {activeVehicle && (
                  <div style={{ marginTop: '1.4rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                    <div>
                      <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>Preferred Exterior Finish:</span>
                      <div className="swatch-row">
                        {activeVehicle.availableColors.map((c) => (
                          <button
                            key={c.hex}
                            type="button"
                            className={`color-swatch ${selectedColor === c.name ? 'active' : ''}`}
                            style={{ backgroundColor: c.hex }}
                            onClick={() => setSelectedColor(c.name)}
                            title={c.name}
                          />
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      id="booking-next-step1"
                      className="btn btn-primary"
                      onClick={() => setStep(2)}
                    >
                      Continue to Dates <ArrowRight size={16} />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* STEP 2 */}
            {step === 2 && activeVehicle && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
                <h2 style={{ fontSize: '1.4rem' }}>2. Itinerary, Passengers &amp; Availability</h2>

                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label" htmlFor="book-pickup-loc">Pickup Location</label>
                    <select id="book-pickup-loc" className="form-select" value={pickupLocation} onChange={(e) => setPickupLocation(e.target.value)}>
                      {INDIAN_HUBS.map((h) => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="book-dropoff-loc">Drop-off Location</label>
                    <select id="book-dropoff-loc" className="form-select" value={dropoffLocation} onChange={(e) => setDropoffLocation(e.target.value)}>
                      {INDIAN_HUBS.map((h) => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label" htmlFor="book-pickup-dt">Pickup Date &amp; Time</label>
                    <input id="book-pickup-dt" type="datetime-local" className="form-input" value={pickupLocal} onChange={(e) => setPickupLocal(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="book-return-dt">Return Date &amp; Time</label>
                    <input id="book-return-dt" type="datetime-local" className="form-input" value={returnLocal} onChange={(e) => setReturnLocal(e.target.value)} />
                  </div>
                </div>

                <div className="form-grid-3">
                  <div className="form-group">
                    <label className="form-label" htmlFor="book-adults">Adults (max {activeVehicle.seatingCapacity})</label>
                    <input id="book-adults" type="number" min={1} max={12} className="form-input" value={adults} onChange={(e) => setAdults(Math.max(1, Number(e.target.value)))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="book-children">Children</label>
                    <input id="book-children" type="number" min={0} max={10} className="form-input" value={children} onChange={(e) => setChildren(Math.max(0, Number(e.target.value)))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="book-drive-mode">Service Mode</label>
                    <select id="book-drive-mode" className="form-select" value={driveType} onChange={(e) => setDriveType(e.target.value as DriveType)}>
                      <option value="SELF_DRIVE">Self-Drive</option>
                      <option value="CHAUFFEUR">Chauffeur-Driven</option>
                    </select>
                  </div>
                </div>

                {checking && (
                  <div className="alert alert-info">
                    <div className="spinner" style={{ width: 16, height: 16 }} /> Checking live MySQL availability &amp; pricing...
                  </div>
                )}

                {!checking && availability && (
                  <div className={`alert ${availability.available ? 'alert-success' : 'alert-warning'}`} id="booking-availability-result">
                    {availability.available ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
                    <div>
                      <strong>{availability.available ? 'Available for Reservation' : 'Unavailable for Selected Window'}</strong>
                      <div style={{ fontSize: '0.84rem', marginTop: '0.15rem' }}>{availability.reason}</div>
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem' }}>
                  <button type="button" className="btn btn-ghost" onClick={() => setStep(1)}>
                    <ArrowLeft size={16} /> Back
                  </button>
                  <button
                    type="button"
                    id="booking-next-step2"
                    className="btn btn-primary"
                    disabled={checking || !availability?.available}
                    onClick={() => setStep(3)}
                  >
                    Continue to Guest Details <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3 */}
            {step === 3 && activeVehicle && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
                <h2 style={{ fontSize: '1.4rem' }}>3. Customer Information &amp; Payment Plan</h2>

                {!user && (
                  <div className="alert alert-warning">
                    <AlertTriangle size={18} />
                    <div>
                      <strong>Sign in required to lock reservation.</strong>{' '}
                      <Link to={`/auth?next=${encodeURIComponent(`/book?vehicle=${activeVehicle.slug}`)}`} style={{ textDecoration: 'underline', color: '#fff' }}>
                        Sign in or register
                      </Link>{' '}
                      to save this booking under your account and access downloadable PDF invoices.
                    </div>
                  </div>
                )}

                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label" htmlFor="book-fullname">Customer Full Name</label>
                    <input id="book-fullname" className="form-input" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="book-email">Email Address</label>
                    <input id="book-email" type="email" className="form-input" required value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label" htmlFor="book-phone">Mobile Number (WhatsApp / SMS)</label>
                    <input id="book-phone" className="form-input" required value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="book-license">
                      Driving License {driveType === 'SELF_DRIVE' ? '(Required)' : '(Optional)'}
                    </label>
                    <input id="book-license" className="form-input" value={license} onChange={(e) => setLicense(e.target.value)} placeholder="MH01-2021-0048219" />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="book-requests">Special Concierge Requests</label>
                  <textarea id="book-requests" className="form-textarea" value={specialRequests} onChange={(e) => setSpecialRequests(e.target.value)} placeholder="Child seat, flight number, airport meet-and-greet..." />
                </div>

                <div>
                  <span className="form-label" style={{ display: 'block', marginBottom: '0.55rem' }}>Select Payment Plan</span>
                  <div className="form-grid-2">
                    <button
                      type="button"
                      id="plan-advance-30"
                      className={`choice-card ${paymentPlan === 'ADVANCE_30' ? 'active' : ''}`}
                      style={{ textAlign: 'left' }}
                      onClick={() => setPaymentPlan('ADVANCE_30')}
                    >
                      <strong>30% Advance + Deposit</strong>
                      <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: '0.25rem' }}>
                        Lock dates now; balance due prior to vehicle handover.
                      </div>
                    </button>
                    <button
                      type="button"
                      id="plan-full-100"
                      className={`choice-card ${paymentPlan === 'FULL' ? 'active' : ''}`}
                      style={{ textAlign: 'left' }}
                      onClick={() => setPaymentPlan('FULL')}
                    >
                      <strong>Pay Full Amount (100%)</strong>
                      <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: '0.25rem' }}>
                        Zero handover balance with instant full receipt.
                      </div>
                    </button>
                  </div>
                </div>

                {razorpayConfig && !razorpayConfig.configured && (
                  <div className="alert alert-warning" id="razorpay-unconfigured-banner">
                    <CreditCard size={18} />
                    <div>
                      <strong>Razorpay Gateway Status: Credentials Not Configured</strong>
                      <div style={{ fontSize: '0.82rem', marginTop: '0.2rem' }}>
                        We never fake successful payments. Clicking below will lock your reservation in MySQL as{' '}
                        <span className="mono">PENDING_PAYMENT</span> with <span className="mono">₹0</span> paid, generate your real
                        booking reference &amp; PDF invoice, and display setup instructions for{' '}
                        <span className="mono">RAZORPAY_KEY_ID</span> / <span className="mono">RAZORPAY_KEY_SECRET</span>.
                      </div>
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <button type="button" className="btn btn-ghost" onClick={() => setStep(2)}>
                    <ArrowLeft size={16} /> Back
                  </button>
                  <button
                    type="button"
                    id="booking-submit-btn"
                    className="btn btn-primary btn-lg"
                    disabled={submitting || !user || !availability?.available}
                    onClick={submitBooking}
                  >
                    <ShieldCheck size={17} />
                    {submitting
                      ? 'Locking Reservation...'
                      : razorpayConfig?.configured
                        ? `Confirm & Pay ${quote ? formatINR(quote.payableNowAmount) : ''}`
                        : 'Create Reservation (Payment Pending)'}
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: Confirmation */}
            {step === 4 && booking && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }} id="booking-confirmation-view">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <span className="eyebrow">Reservation Recorded</span>
                    <h2 style={{ fontSize: '1.75rem', marginTop: '0.3rem' }}>
                      Ref: <span className="mono" id="booking-ref-display">{booking.bookingReference}</span>
                    </h2>
                    <p style={{ color: 'var(--ink-muted)', fontSize: '0.88rem', marginTop: '0.25rem' }}>
                      {booking.vehicleName} • {formatDateTimeIST(booking.pickupDateTime)} → {formatDateTimeIST(booking.returnDateTime)}
                    </p>
                  </div>
                  <StatusBadge status={booking.status} />
                </div>

                {paymentNotice && (
                  <div className={`alert alert-${paymentNotice.kind}`} id="booking-payment-notice">
                    {paymentNotice.kind === 'success' ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
                    <span>{paymentNotice.text}</span>
                  </div>
                )}

                <div className="surface-card" style={{ padding: '1.2rem' }}>
                  <div className="summary-row"><span>Total Booking Value</span><span className="mono">{formatINR(booking.totalAmount)}</span></div>
                  <div className="summary-row"><span>Amount Paid to Date</span><span className="mono" id="booking-paid-amount">{formatINR(booking.paidAmount)}</span></div>
                  <div className="summary-row"><span>Payable Now ({booking.paymentPlan})</span><span className="mono">{formatINR(booking.payableNowAmount)}</span></div>
                </div>

                <div>
                  <h3 style={{ fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.65rem' }}>
                    <Bell size={16} color="#f96302" /> Notification Dispatch Audit
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                    {booking.notifications.map((n) => (
                      <div key={n.id} className="spec-cell" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <div>
                          <strong style={{ fontSize: '0.84rem' }}>{n.channel} → {n.recipient}</strong>
                          <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>{n.providerResponse}</div>
                        </div>
                        <StatusBadge status={n.status} />
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.4rem' }}>
                  <button
                    type="button"
                    id="download-invoice-btn"
                    className="btn btn-primary"
                    onClick={() => api.downloadInvoicePdf(booking.bookingReference)}
                  >
                    <FileDown size={16} /> Download PDF Invoice
                  </button>
                  {booking.paidAmount < booking.payableNowAmount && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => initiateRazorpayCheckout(booking)}
                    >
                      <CreditCard size={16} /> Retry Razorpay Payment
                    </button>
                  )}
                  <Link to="/bookings" className="btn btn-ghost">
                    View My Bookings
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Sticky Live Summary */}
          <aside className="glass-panel" style={{ padding: '1.5rem', position: 'sticky', top: 'calc(var(--nav-height) + 1.5rem)' }}>
            <span className="eyebrow" style={{ color: 'var(--ink-muted)' }}>Booking Summary</span>
            {activeVehicle ? (
              <>
                <img
                  src={activeVehicle.primaryImageUrl}
                  alt={activeVehicle.model}
                  style={{ width: '100%', height: 155, objectFit: 'cover', borderRadius: 10, marginTop: '0.85rem' }}
                />
                <h3 style={{ fontSize: '1.25rem', marginTop: '0.9rem' }}>
                  {activeVehicle.make} {activeVehicle.model}
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                  {activeVehicle.variant} • Finish: {selectedColor || activeVehicle.defaultColorName}
                </p>

                <div style={{ marginTop: '1rem', paddingTop: '0.85rem', borderTop: '1px solid var(--border-subtle)', fontSize: '0.83rem', color: 'var(--ink-silver)' }}>
                  <div><strong>Pickup:</strong> {pickupLocation}</div>
                  <div style={{ marginTop: '0.25rem' }}><strong>Return:</strong> {dropoffLocation}</div>
                  <div style={{ marginTop: '0.25rem' }}><strong>Passengers:</strong> {adults} Adults, {children} Children</div>
                  <div style={{ marginTop: '0.25rem' }}><strong>Mode:</strong> {driveType.replace('_', ' ')}</div>
                </div>

                {quote ? (
                  <div style={{ marginTop: '1rem', paddingTop: '0.85rem', borderTop: '1px solid var(--border-subtle)' }}>
                    <div className="summary-row">
                      <span>Base Rental ({quote.hourlyApplied ? `${quote.durationHours}h` : `${quote.rentalDays}d`})</span>
                      <span className="mono">{formatINR(quote.baseAmount)}</span>
                    </div>
                    {quote.chauffeurFee > 0 && (
                      <div className="summary-row">
                        <span>Chauffeur Service</span>
                        <span className="mono">{formatINR(quote.chauffeurFee)}</span>
                      </div>
                    )}
                    <div className="summary-row"><span>GST (18%)</span><span className="mono">{formatINR(quote.gstAmount)}</span></div>
                    <div className="summary-row"><span>Refundable Deposit</span><span className="mono">{formatINR(quote.securityDeposit)}</span></div>
                    <div className="summary-row total"><span>Total Value</span><span className="mono">{formatINR(quote.totalAmount)}</span></div>
                    <div className="summary-row" style={{ color: 'var(--accent-orange-text)', fontWeight: 600 }}>
                      <span>Due Now ({paymentPlan === 'ADVANCE_30' ? '30% + Dep' : 'Full'})</span>
                      <span className="mono">{formatINR(quote.payableNowAmount)}</span>
                    </div>
                  </div>
                ) : (
                  <p style={{ fontSize: '0.82rem', color: 'var(--ink-subtle)', marginTop: '1rem' }}>
                    Proceed to Step 2 to compute live server-verified INR charges and GST breakdown.
                  </p>
                )}
              </>
            ) : (
              <p style={{ color: 'var(--ink-muted)', marginTop: '1rem' }}>Select a vehicle to begin.</p>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
};
