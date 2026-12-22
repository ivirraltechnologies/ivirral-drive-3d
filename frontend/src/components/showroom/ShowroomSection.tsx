import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, ArrowUpRight, Info, Rotate3d } from 'lucide-react';
import type { VehicleDto } from '../../types/api';
import { formatINR } from '../../lib/format';
import { StatusBadge } from '../common/StatusBadge';
import { ShowroomCanvas } from './ShowroomCanvas';
import type { CameraPreset } from './CameraRig';

interface ShowroomSectionProps {
  vehicles: VehicleDto[];
  standalone?: boolean;
}

const CAMERA_PRESETS: { key: CameraPreset; label: string }[] = [
  { key: 'hero', label: '360° Studio' },
  { key: 'front', label: 'Front' },
  { key: 'rear', label: 'Rear' },
  { key: 'side', label: 'Side' },
  { key: 'interior', label: 'Interior' },
];

export const ShowroomSection: React.FC<ShowroomSectionProps> = ({ vehicles, standalone = false }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('hero');
  const [selectedColorMap, setSelectedColorMap] = useState<Record<number, { name: string; hex: string }>>({});
  const pointerStartX = useRef<number | null>(null);

  const safeVehicles = vehicles.length > 0 ? vehicles : [];
  const active = safeVehicles[activeIndex % Math.max(1, safeVehicles.length)];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (safeVehicles.length < 2) return;
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowRight') nextVehicle();
      if (e.key === 'ArrowLeft') prevVehicle();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!active) {
    return (
      <section className={`showroom-section ${standalone ? 'standalone' : ''}`}>
        <div className="container">
          <div className="canvas-frame" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div className="spinner" />
          </div>
        </div>
      </section>
    );
  }

  const chosenColor = selectedColorMap[active.id] ?? {
    name: active.defaultColorName,
    hex: active.defaultColorHex,
  };

  const nextVehicle = () => {
    setActiveIndex((prev) => (prev + 1) % safeVehicles.length);
    setCameraPreset('hero');
  };

  const prevVehicle = () => {
    setActiveIndex((prev) => (prev - 1 + safeVehicles.length) % safeVehicles.length);
    setCameraPreset('hero');
  };

  // Horizontal swipe navigation (touch & trackpad pointer)
  const onTouchStart = (e: React.TouchEvent) => {
    pointerStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (pointerStartX.current === null || safeVehicles.length < 2) return;
    const dx = e.changedTouches[0].clientX - pointerStartX.current;
    pointerStartX.current = null;
    if (Math.abs(dx) > 75) {
      if (dx < 0) nextVehicle();
      else prevVehicle();
    }
  };

  const modelUrl = active.model3dUrl || '/models/mahindra-thar-roxx.glb';
  const isBlocked = active.status === 'MAINTENANCE';

  return (
    <section
      className={`showroom-section ${standalone ? 'standalone' : ''}`}
      id="virtual-showroom"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className="container">
        <div className="showroom-header-row">
          <div>
            <span className="eyebrow">Virtual 3D Showroom</span>
            {standalone ? (
              <h1 className="section-heading" style={{ fontSize: 'clamp(2.2rem, 4.2vw, 3.6rem)' }}>
                Interactive Studio Showcase
              </h1>
            ) : (
              <h2 className="section-heading">Sculpted In Three Dimensions</h2>
            )}
            <p className="section-subtitle">
              Drag to orbit 360°, scroll or pinch to zoom, switch cabin angles, or swipe between flagship Indian-market models.
            </p>
          </div>

          <div className="showroom-tabs" role="tablist" aria-label="Showroom vehicles">
            {safeVehicles.map((v, idx) => (
              <button
                key={v.id}
                id={`showroom-tab-${v.slug}`}
                type="button"
                role="tab"
                aria-selected={idx === activeIndex}
                className={`showroom-tab ${idx === activeIndex ? 'active' : ''}`}
                onClick={() => {
                  setActiveIndex(idx);
                  setCameraPreset('hero');
                }}
              >
                0{idx + 1} · {v.make} {v.model}
              </button>
            ))}
          </div>
        </div>

        <div className="showroom-stage-grid">
          <div className="canvas-frame" id="showroom-canvas-container">
            <div className="canvas-overlay-top">
              <div className="canvas-note" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.42rem' }}>
                <Rotate3d size={13} color="#ff9147" />
                Drag 360° • {active.model3dIsPlaceholder ? 'Studio GLB Model' : 'Custom GLB Asset'}
              </div>

              {safeVehicles.length > 1 && (
                <div className="canvas-arrows">
                  <button
                    type="button"
                    id="showroom-prev-btn"
                    className="icon-circle-btn"
                    aria-label="Previous vehicle"
                    onClick={prevVehicle}
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    type="button"
                    id="showroom-next-btn"
                    className="icon-circle-btn"
                    aria-label="Next vehicle"
                    onClick={nextVehicle}
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              )}
            </div>

            <ShowroomCanvas
              modelUrl={modelUrl}
              paintHex={chosenColor.hex}
              vehicleSlug={active.slug}
              vehicleName={`${active.make} ${active.model}`}
              fallbackImageUrl={active.primaryImageUrl}
              cameraPreset={cameraPreset}
            />

            <div className="camera-bar" role="group" aria-label="Camera views">
              {CAMERA_PRESETS.map((p) => (
                <button
                  key={p.key}
                  id={`camera-preset-${p.key}`}
                  type="button"
                  className={`camera-btn ${cameraPreset === p.key ? 'active' : ''}`}
                  onClick={() => setCameraPreset(p.key)}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <aside className="glass-panel showroom-info-panel" aria-live="polite">
            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
                  <span className="eyebrow" style={{ color: 'var(--ink-muted)' }}>
                    {active.category} · {active.modelYear}
                  </span>
                  <StatusBadge status={active.status} />
                </div>

                <h3 style={{ fontSize: '1.9rem', marginTop: '0.5rem', fontWeight: 700 }}>
                  {active.make} {active.model}
                </h3>
                <p style={{ color: 'var(--ink-muted)', fontSize: '0.88rem', marginTop: '0.2rem' }}>
                  {active.variant} • Hub: {active.locationCity}
                </p>

                <p style={{ color: 'var(--ink-silver)', fontSize: '0.88rem', marginTop: '0.9rem', lineHeight: 1.55 }}>
                  {active.description}
                </p>

                <div className="spec-matrix">
                  <div className="spec-cell">
                    <div className="spec-cell-label">Seating</div>
                    <div className="spec-cell-value">{active.seatingCapacity} Passengers</div>
                  </div>
                  <div className="spec-cell">
                    <div className="spec-cell-label">Fuel Type</div>
                    <div className="spec-cell-value">{active.fuelType}</div>
                  </div>
                  <div className="spec-cell">
                    <div className="spec-cell-label">Transmission</div>
                    <div className="spec-cell-value">{active.transmission.replace('Torque Converter ', '')}</div>
                  </div>
                  <div className="spec-cell">
                    <div className="spec-cell-label">Luggage</div>
                    <div className="spec-cell-value">{active.luggageCapacity || 'Generous Boot'}</div>
                  </div>
                  <div className="spec-cell">
                    <div className="spec-cell-label">Engine</div>
                    <div className="spec-cell-value">{active.powerSpec || active.engineSpec}</div>
                  </div>
                  <div className="spec-cell">
                    <div className="spec-cell-label">Torque</div>
                    <div className="spec-cell-value">{active.torqueSpec || '—'}</div>
                  </div>
                </div>

                {/* Exterior Color Swatches */}
                <div style={{ marginTop: '1.25rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                    <span style={{ color: 'var(--ink-muted)' }}>Exterior Finish</span>
                    <span className="mono" style={{ color: 'var(--ink-primary)' }}>{chosenColor.name}</span>
                  </div>
                  <div className="swatch-row">
                    {active.availableColors.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        id={`swatch-${active.slug}-${c.name.toLowerCase().replace(/\s+/g, '-')}`}
                        className={`color-swatch ${chosenColor.hex === c.hex ? 'active' : ''}`}
                        style={{ backgroundColor: c.hex }}
                        title={c.name}
                        aria-label={`Select color ${c.name}`}
                        onClick={() =>
                          setSelectedColorMap((prev) => ({ ...prev, [active.id]: c }))
                        }
                      />
                    ))}
                  </div>
                </div>

                {active.model3dIsPlaceholder && (
                  <p
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      marginTop: '1rem',
                      fontSize: '0.74rem',
                      color: 'var(--ink-subtle)',
                    }}
                  >
                    <Info size={13} />
                    Studio procedural 3D GLB — replace with licensed OEM GLB/GLTF anytime via Admin Dashboard.
                  </p>
                )}
              </motion.div>
            </AnimatePresence>

            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1.15rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.9rem' }}>
                <div>
                  <span className="mono" style={{ fontSize: '1.55rem', fontWeight: 700 }}>
                    {formatINR(active.dailyRate)}
                  </span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}> / day</span>
                </div>
                <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
                  +{formatINR(active.chauffeurDailyFee)} chauffeur
                </span>
              </div>

              <div style={{ display: 'flex', gap: '0.65rem' }}>
                {isBlocked ? (
                  <button type="button" className="btn btn-secondary" style={{ flex: 1 }} disabled>
                    In Maintenance
                  </button>
                ) : (
                  <Link
                    to={`/book?vehicle=${active.slug}&color=${encodeURIComponent(chosenColor.name)}`}
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    id="showroom-reserve-btn"
                  >
                    Configure &amp; Book <ArrowUpRight size={16} />
                  </Link>
                )}
                <Link to={`/vehicles/${active.slug}`} className="btn btn-ghost" id="showroom-specs-btn">
                  Full Specs
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
};
