import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, CheckCircle2, AlertTriangle, Box, Image as ImageIcon } from 'lucide-react';
import { api } from '../lib/api';
import type { AvailabilityResponse, QuoteResponse, VehicleDto } from '../types/api';
import { formatINR, localInputToIso, toLocalDateTimeInput } from '../lib/format';
import { StatusBadge } from '../components/common/StatusBadge';
import { ShowroomCanvas } from '../components/showroom/ShowroomCanvas';
import type { CameraPreset } from '../components/showroom/CameraRig';

export const VehicleDetailPage: React.FC = () => {
  const { slug = '' } = useParams();
  const [vehicle, setVehicle] = useState<VehicleDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'3d' | 'photo'>('3d');
  const [preset, setPreset] = useState<CameraPreset>('hero');
  const [color, setColor] = useState<{ name: string; hex: string } | null>(null);

  const [pickup, setPickup] = useState(toLocalDateTimeInput(24));
  const [ret, setRet] = useState(toLocalDateTimeInput(72));
  const [driveType, setDriveType] = useState<'SELF_DRIVE' | 'CHAUFFEUR'>('SELF_DRIVE');
  const [avail, setAvail] = useState<AvailabilityResponse | null>(null);
  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .getVehicleBySlug(slug)
      .then((v) => {
        setVehicle(v);
        setColor({ name: v.defaultColorName, hex: v.defaultColorHex });
        setViewMode(v.model3dUrl ? '3d' : 'photo');
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Vehicle not found.'))
      .finally(() => setLoading(false));
  }, [slug]);

  const runCheck = async () => {
    if (!vehicle) return;
    setChecking(true);
    try {
      const pIso = localInputToIso(pickup);
      const rIso = localInputToIso(ret);
      const [a, q] = await Promise.all([
        api.checkAvailability(vehicle.id, {
          pickupDateTime: pIso,
          returnDateTime: rIso,
          adultsCount: 2,
          childrenCount: 0,
        }),
        api.getQuote({
          vehicleId: vehicle.id,
          pickupDateTime: pIso,
          returnDateTime: rIso,
          driveType,
          paymentPlan: 'ADVANCE_30',
        }),
      ]);
      setAvail(a);
      setQuote(q);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to check availability.');
    } finally {
      setChecking(false);
    }
  };

  if (loading) {
    return (
      <main className="page-shell" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <div className="spinner" />
      </main>
    );
  }

  if (error || !vehicle) {
    return (
      <main className="page-shell">
        <div className="container">
          <div className="alert alert-error">{error || 'Vehicle not found'}</div>
          <Link to="/fleet" className="btn btn-secondary" style={{ marginTop: '1rem' }}>
            <ArrowLeft size={16} /> Back to Fleet
          </Link>
        </div>
      </main>
    );
  }

  const chosen = color ?? { name: vehicle.defaultColorName, hex: vehicle.defaultColorHex };
  const bookingDisabled = vehicle.status === 'MAINTENANCE' || (avail !== null && !avail.available);

  return (
    <main className="page-shell">
      <div className="container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
          <Link to="/fleet" className="btn btn-ghost btn-sm">
            <ArrowLeft size={15} /> Back to Fleet
          </Link>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {vehicle.model3dUrl && (
              <button type="button" className={`btn btn-sm ${viewMode === '3d' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setViewMode('3d')}>
                <Box size={15} /> 3D Studio
              </button>
            )}
            <button type="button" className={`btn btn-sm ${viewMode === 'photo' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setViewMode('photo')}>
              <ImageIcon size={15} /> Photography
            </button>
          </div>
        </div>

        <div className="detail-layout">
          <div>
            <div className="canvas-frame" style={{ minHeight: 460, height: '54vh' }}>
              {viewMode === '3d' && vehicle.model3dUrl ? (
                <>
                  <ShowroomCanvas
                    modelUrl={vehicle.model3dUrl}
                    paintHex={chosen.hex}
                    vehicleSlug={vehicle.slug}
                    vehicleName={`${vehicle.make} ${vehicle.model}`}
                    fallbackImageUrl={vehicle.primaryImageUrl}
                    cameraPreset={preset}
                  />
                  <div className="camera-bar">
                    {(['hero', 'front', 'rear', 'side', 'interior'] as CameraPreset[]).map((p) => (
                      <button
                        key={p}
                        type="button"
                        className={`camera-btn ${preset === p ? 'active' : ''}`}
                        onClick={() => setPreset(p)}
                      >
                        {p === 'hero' ? '360°' : p.charAt(0).toUpperCase() + p.slice(1)}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <img src={vehicle.primaryImageUrl} alt={`${vehicle.make} ${vehicle.model}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              )}
            </div>

            <div style={{ marginTop: '2rem' }}>
              <span className="eyebrow">{vehicle.category} • {vehicle.registrationNumber}</span>
              <h1 style={{ fontSize: 'clamp(2rem, 3.6vw, 3rem)', marginTop: '0.45rem' }}>
                {vehicle.make} {vehicle.model}
              </h1>
              <p style={{ color: 'var(--ink-muted)', marginTop: '0.25rem' }}>{vehicle.variant} • {vehicle.modelYear} • Hub: {vehicle.locationCity}</p>
              <p style={{ color: 'var(--ink-silver)', marginTop: '1.1rem', lineHeight: 1.7 }}>{vehicle.description}</p>

              <div className="spec-matrix" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', marginTop: '1.75rem' }}>
                {[
                  ['Seating', `${vehicle.seatingCapacity} Passengers`],
                  ['Fuel Type', vehicle.fuelType],
                  ['Transmission', vehicle.transmission],
                  ['Engine', vehicle.engineSpec || '—'],
                  ['Power', vehicle.powerSpec || '—'],
                  ['Torque', vehicle.torqueSpec || '—'],
                  ['Mileage', vehicle.mileageSpec || '—'],
                  ['Luggage', vehicle.luggageCapacity || '—'],
                ].map(([label, value]) => (
                  <div className="spec-cell" key={label}>
                    <div className="spec-cell-label">{label}</div>
                    <div className="spec-cell-value">{value}</div>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: '1.75rem' }}>
                <h3 style={{ fontSize: '1.15rem', marginBottom: '0.8rem' }}>Key Highlights</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.65rem' }}>
                  {vehicle.highlights.map((h) => (
                    <div key={h} style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontSize: '0.88rem', color: 'var(--ink-silver)' }}>
                      <CheckCircle2 size={15} color="#f96302" /> {h}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <aside className="glass-panel" style={{ padding: '1.65rem', position: 'sticky', top: 'calc(var(--nav-height) + 1.5rem)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <StatusBadge status={vehicle.status} />
              <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>Deposit {formatINR(vehicle.securityDeposit)}</span>
            </div>

            <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'baseline', gap: '0.45rem' }}>
              <span className="mono" style={{ fontSize: '2rem', fontWeight: 700 }}>{formatINR(vehicle.dailyRate)}</span>
              <span style={{ color: 'var(--ink-muted)', fontSize: '0.86rem' }}>/ day</span>
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
              {formatINR(vehicle.hourlyRate)}/hr short trips • +{formatINR(vehicle.chauffeurDailyFee)}/day chauffeur
            </div>

            <div style={{ marginTop: '1.25rem' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>Exterior Finish: <strong style={{ color: 'var(--ink-primary)' }}>{chosen.name}</strong></div>
              <div className="swatch-row">
                {vehicle.availableColors.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    className={`color-swatch ${chosen.hex === c.hex ? 'active' : ''}`}
                    style={{ backgroundColor: c.hex }}
                    onClick={() => setColor(c)}
                    title={c.name}
                  />
                ))}
              </div>
            </div>

            <div style={{ marginTop: '1.35rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="detail-pickup">Pickup</label>
                <input id="detail-pickup" type="datetime-local" className="form-input" value={pickup} onChange={(e) => setPickup(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="detail-return">Return</label>
                <input id="detail-return" type="datetime-local" className="form-input" value={ret} onChange={(e) => setRet(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="detail-drive-type">Service Mode</label>
                <select id="detail-drive-type" className="form-select" value={driveType} onChange={(e) => setDriveType(e.target.value as 'SELF_DRIVE' | 'CHAUFFEUR')}>
                  <option value="SELF_DRIVE">Self-Drive</option>
                  <option value="CHAUFFEUR">Chauffeur-Driven (+{formatINR(vehicle.chauffeurDailyFee)}/day)</option>
                </select>
              </div>
              <button type="button" className="btn btn-secondary" onClick={runCheck} disabled={checking}>
                {checking ? 'Checking MySQL...' : 'Check Availability & Quote'}
              </button>
            </div>

            {avail && (
              <div className={`alert ${avail.available ? 'alert-success' : 'alert-warning'}`} style={{ marginTop: '1rem' }}>
                {avail.available ? <CheckCircle2 size={17} /> : <AlertTriangle size={17} />}
                <span>{avail.reason}</span>
              </div>
            )}

            {quote && (
              <div style={{ marginTop: '1rem', paddingTop: '0.9rem', borderTop: '1px solid var(--border-subtle)' }}>
                <div className="summary-row"><span>Rental ({quote.rentalDays} day{quote.rentalDays > 1 ? 's' : ''})</span><span className="mono">{formatINR(quote.baseAmount)}</span></div>
                {quote.chauffeurFee > 0 && <div className="summary-row"><span>Chauffeur Fee</span><span className="mono">{formatINR(quote.chauffeurFee)}</span></div>}
                <div className="summary-row"><span>GST (18%)</span><span className="mono">{formatINR(quote.gstAmount)}</span></div>
                <div className="summary-row"><span>Refundable Deposit</span><span className="mono">{formatINR(quote.securityDeposit)}</span></div>
                <div className="summary-row total"><span>Total</span><span className="mono">{formatINR(quote.totalAmount)}</span></div>
              </div>
            )}

            <div style={{ marginTop: '1.25rem' }}>
              {bookingDisabled ? (
                <button type="button" className="btn btn-secondary btn-lg" style={{ width: '100%' }} disabled>
                  Currently Unavailable
                </button>
              ) : (
                <Link
                  to={`/book?vehicle=${vehicle.slug}&color=${encodeURIComponent(chosen.name)}&driveType=${driveType}`}
                  className="btn btn-primary btn-lg"
                  style={{ width: '100%' }}
                >
                  Proceed to Booking <ArrowUpRight size={17} />
                </Link>
              )}
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
};
