import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileDown, XCircle, Calendar } from 'lucide-react';
import { api } from '../lib/api';
import type { BookingDto } from '../types/api';
import { formatDateTimeIST, formatINR } from '../lib/format';
import { StatusBadge } from '../components/common/StatusBadge';
import { useAuth } from '../context/AuthContext';

export const MyBookingsPage: React.FC = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<BookingDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<BookingDto | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => {
    setLoading(true);
    api
      .getMyBookings()
      .then(setBookings)
      .catch((e) => setError(e instanceof Error ? e.message : 'Unable to fetch bookings.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user) load();
    else setLoading(false);
  }, [user]);

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    setBusy(true);
    try {
      await api.cancelBooking(cancelTarget.bookingReference, cancelReason || 'Cancelled by customer');
      setCancelTarget(null);
      setCancelReason('');
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not cancel booking.');
    } finally {
      setBusy(false);
    }
  };

  if (!user) {
    return (
      <main className="page-shell">
        <div className="container">
          <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center' }}>
            <h2>Sign In Required</h2>
            <p style={{ color: 'var(--ink-muted)', marginTop: '0.6rem' }}>View your reservation history, invoices, and trip status.</p>
            <Link to="/auth?next=/bookings" className="btn btn-primary" style={{ marginTop: '1.25rem' }}>
              Sign In
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="page-shell">
      <div className="container">
        <div className="showroom-header-row">
          <div>
            <span className="eyebrow">Member Garage</span>
            <h1 className="section-heading">My Bookings &amp; Invoices</h1>
          </div>
          <Link to="/book" className="btn btn-primary">New Reservation</Link>
        </div>

        {error && <div className="alert alert-error" style={{ marginBottom: '1.25rem' }}>{error}</div>}

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem 0' }}><div className="spinner" /></div>
        ) : bookings.length === 0 ? (
          <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'var(--ink-muted)' }}>
            No reservations yet. Explore our <Link to="/fleet" style={{ color: 'var(--accent-orange-text)' }}>10-vehicle fleet</Link> to book your first drive.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            {bookings.map((b) => {
              const canCancel = ['PENDING_PAYMENT', 'PENDING_APPROVAL', 'CONFIRMED', 'ACTIVE'].includes(b.status);
              return (
                <article key={b.id} className="glass-panel" style={{ padding: '1.4rem' }} id={`my-booking-${b.bookingReference}`}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.2rem', alignItems: 'center' }}>
                    <img src={b.vehicleImageUrl} alt={b.vehicleName} style={{ width: 170, height: 108, objectFit: 'cover', borderRadius: 10 }} />
                    <div style={{ flex: 1, minWidth: 220 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--accent-orange-text)' }}>{b.bookingReference}</span>
                        <StatusBadge status={b.status} />
                      </div>
                      <h3 style={{ fontSize: '1.3rem', marginTop: '0.35rem' }}>{b.vehicleName}</h3>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.84rem', color: 'var(--ink-muted)', marginTop: '0.35rem' }}>
                        <Calendar size={14} /> {formatDateTimeIST(b.pickupDateTime)} → {formatDateTimeIST(b.returnDateTime)}
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--ink-silver)', marginTop: '0.2rem' }}>
                        {b.pickupLocation} → {b.dropoffLocation} • {b.driveType.replace('_', ' ')} • {b.adultsCount}A/{b.childrenCount}C
                      </div>
                      {b.cancellationReason && (
                        <div style={{ fontSize: '0.78rem', color: '#fca5a5', marginTop: '0.3rem' }}>Cancelled: {b.cancellationReason}</div>
                      )}
                    </div>
                    <div style={{ textAlign: 'right', minWidth: 170 }}>
                      <div className="mono" style={{ fontSize: '1.2rem', fontWeight: 700 }}>{formatINR(b.totalAmount)}</div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>Paid: {formatINR(b.paidAmount)}</div>
                      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '0.8rem', flexWrap: 'wrap' }}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => api.downloadInvoicePdf(b.bookingReference)}>
                          <FileDown size={14} /> Invoice PDF
                        </button>
                        {canCancel && (
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => setCancelTarget(b)}>
                            <XCircle size={14} /> Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {cancelTarget && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Cancel booking">
          <div className="modal-content" style={{ maxWidth: 460 }}>
            <div className="modal-header">
              <h3>Cancel {cancelTarget.bookingReference}?</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCancelTarget(null)}>Close</button>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="cancel-reason-input">Cancellation Reason</label>
              <textarea
                id="cancel-reason-input"
                className="form-textarea"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Change of travel plans..."
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1.2rem' }}>
              <button type="button" className="btn btn-ghost" onClick={() => setCancelTarget(null)}>Keep Booking</button>
              <button type="button" id="confirm-cancel-booking-btn" className="btn btn-danger" onClick={confirmCancel} disabled={busy}>
                {busy ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
