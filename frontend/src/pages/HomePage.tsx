import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, ArrowUpRight, ShieldCheck, KeyRound, UserCheck, Sparkles } from 'lucide-react';
import { api } from '../lib/api';
import type { VehicleDto } from '../types/api';
import { ShowroomSection } from '../components/showroom/ShowroomSection';
import { VehicleCard } from '../components/common/VehicleCard';

gsap.registerPlugin(ScrollTrigger);

const INDIAN_CITIES = ['Mumbai', 'Bengaluru', 'Delhi NCR', 'Hyderabad', 'Goa', 'Pune', 'Jaipur', 'Chennai'];

export const HomePage: React.FC = () => {
  const [showroom, setShowroom] = useState<VehicleDto[]>([]);
  const [fleet, setFleet] = useState<VehicleDto[]>([]);
  const [loading, setLoading] = useState(true);
  const heroRef = useRef<HTMLElement>(null);
  const bgImgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    Promise.all([api.getShowroomVehicles(), api.getVehicles()])
      .then(([sr, all]) => {
        setShowroom(sr);
        setFleet(all);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.hero-stagger',
        { y: 34, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.85, stagger: 0.1, ease: 'power3.out', delay: 0.1 }
      );
      if (bgImgRef.current) {
        gsap.fromTo(
          bgImgRef.current,
          { scale: 1.09 },
          { scale: 1.0, duration: 1.6, ease: 'power2.out' }
        );
        gsap.to(bgImgRef.current, {
          yPercent: 10,
          ease: 'none',
          scrollTrigger: {
            trigger: heroRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }
    }, heroRef);
    return () => ctx.revert();
  }, []);

  const availCount = fleet.filter((v) => v.status === 'AVAILABLE').length;

  return (
    <main>
      {/* Full-Screen Cinematic Hero */}
      <section className="hero" ref={heroRef} id="hero-section">
        <div className="hero-bg-media">
          <img
            ref={bgImgRef}
            src="/images/thar-roxx-studio.jpg"
            alt="Mahindra Thar ROXX in dark luxury obsidian showroom"
          />
          <div className="hero-scrim" />
        </div>

        <div className="container" style={{ position: 'relative', zIndex: 2 }}>
          <div className="hero-content">
            <span className="eyebrow hero-stagger">India&apos;s Bespoke 3D Automotive Concierge</span>
            <h1 className="hero-title hero-stagger">
              Engineered For The Extraordinary Drive.
            </h1>
            <p className="hero-description hero-stagger">
              Step inside our virtual dark-studio showroom to inspect the Mahindra Thar ROXX, Toyota Innova Crysta,
              and an executive 10-vehicle fleet — backed by live MySQL availability locks and transparent chauffeur or self-drive booking.
            </p>
            <div className="hero-cta-row hero-stagger">
              <a href="#virtual-showroom" className="btn btn-primary btn-lg" id="hero-enter-showroom-btn">
                Enter 3D Showroom <ArrowRight size={18} />
              </a>
              <Link to="/fleet" className="btn btn-secondary btn-lg" id="hero-explore-fleet-btn">
                Explore {fleet.length || 10}-Car Fleet
              </Link>
            </div>
          </div>

          <div className="hero-metrics hero-stagger">
            <div>
              <div className="metric-value">{fleet.length || 10}</div>
              <div className="metric-label">Curated Fleet Vehicles</div>
            </div>
            <div>
              <div className="metric-value">{loading ? '—' : `${availCount} Ready`}</div>
              <div className="metric-label">Live Availability Status</div>
            </div>
            <div>
              <div className="metric-value">8 Hubs</div>
              <div className="metric-label">Pan-India Metro Delivery</div>
            </div>
            <div>
              <div className="metric-value">24/7</div>
              <div className="metric-label">Chauffeur &amp; Concierge</div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive 3D Showroom (Mahindra Thar ROXX & Toyota Innova Crysta) */}
      <ShowroomSection vehicles={showroom} />

      {/* Featured Fleet Preview */}
      <section className="fleet-section" id="fleet-preview">
        <div className="container">
          <div className="showroom-header-row">
            <div>
              <span className="eyebrow">The Collection</span>
              <h2 className="section-heading">Signature Fleet Lineup</h2>
              <p className="section-subtitle">
                Every vehicle carries live operational status synchronized directly from our fleet database.
              </p>
            </div>
            <Link to="/fleet" className="btn btn-secondary" id="home-view-all-fleet-btn">
              View All {fleet.length || 10} Vehicles <ArrowUpRight size={16} />
            </Link>
          </div>

          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem 0' }}>
              <div className="spinner" />
            </div>
          ) : (
            <div className="fleet-grid">
              {fleet.slice(0, 6).map((v) => (
                <VehicleCard key={v.id} vehicle={v} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Experience Split: Self-Drive vs Chauffeur-Driven */}
      <section className="fleet-section" id="experience-modes">
        <div className="container">
          <span className="eyebrow">Tailored Mobility</span>
          <h2 className="section-heading">Two Ways To Command The Road</h2>

          <div className="experience-grid">
            <div className="surface-card experience-card">
              <KeyRound size={24} color="#f96302" />
              <h3 style={{ fontSize: '1.5rem', marginTop: '1rem' }}>Self-Drive Grand Touring</h3>
              <p style={{ color: 'var(--ink-muted)', marginTop: '0.65rem', fontSize: '0.93rem' }}>
                Take the wheel yourself with verified digital KYC, transparent GST billing, refundable security
                deposits, and airport handover across Mumbai, Bengaluru, Delhi NCR, Goa, and Jaipur.
              </p>
              <Link to="/fleet?transmission=Automatic" className="btn btn-ghost btn-sm" style={{ marginTop: '1.4rem' }}>
                Browse Self-Drive Ready <ArrowRight size={15} />
              </Link>
            </div>

            <div className="surface-card experience-card">
              <UserCheck size={24} color="#f96302" />
              <h3 style={{ fontSize: '1.5rem', marginTop: '1rem' }}>Executive Chauffeur Service</h3>
              <p style={{ color: 'var(--ink-muted)', marginTop: '0.65rem', fontSize: '0.93rem' }}>
                Arrive unhurried in our Innova Crysta, Mercedes E-Class LWB, or Toyota Vellfire lounge MPV with
                uniformed, multilingual chauffeurs trained for corporate roadshows and diplomatic transfers.
              </p>
              <Link to="/book?driveType=CHAUFFEUR" className="btn btn-ghost btn-sm" style={{ marginTop: '1.4rem' }}>
                Reserve With Chauffeur <ArrowRight size={15} />
              </Link>
            </div>
          </div>

          <div style={{ marginTop: '3.5rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem' }}>
            <div className="glass-panel" style={{ padding: '1.35rem 1.5rem' }}>
              <ShieldCheck size={20} color="#10b981" />
              <h4 style={{ marginTop: '0.7rem', fontSize: '1rem' }}>Zero Double-Booking Guarantee</h4>
              <p style={{ color: 'var(--ink-muted)', fontSize: '0.84rem', marginTop: '0.35rem' }}>
                Transactional MySQL InnoDB row locking prevents overlapping customer reservations and maintenance conflicts.
              </p>
            </div>
            <div className="glass-panel" style={{ padding: '1.35rem 1.5rem' }}>
              <Sparkles size={20} color="#f96302" />
              <h4 style={{ marginTop: '0.7rem', fontSize: '1rem' }}>Honest Billing &amp; PDF Receipts</h4>
              <p style={{ color: 'var(--ink-muted)', fontSize: '0.84rem', marginTop: '0.35rem' }}>
                Server-calculated INR pricing with 18% GST breakdown, real Razorpay verification, and instant downloadable tax invoices.
              </p>
            </div>
          </div>

          <div style={{ marginTop: '3rem' }}>
            <span className="eyebrow" style={{ color: 'var(--ink-muted)' }}>Active Indian Hubs</span>
            <div className="hub-strip">
              {INDIAN_CITIES.map((c) => (
                <Link key={c} to={`/fleet?city=${encodeURIComponent(c)}`} className="hub-item">
                  {c}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};
