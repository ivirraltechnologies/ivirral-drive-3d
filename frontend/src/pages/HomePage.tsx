import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  KeyRound,
  UserCheck,
  Sparkles,
  PhoneCall,
  MessageSquare,
  MessageCircle,
} from 'lucide-react';
import { api } from '../lib/api';
import type { PublicContactDto, VehicleDto } from '../types/api';
import { formatINR } from '../lib/format';
import { StatusBadge } from '../components/common/StatusBadge';
import { VehicleCard } from '../components/common/VehicleCard';

gsap.registerPlugin(ScrollTrigger);

const INDIAN_CITIES = ['Mumbai', 'Bengaluru', 'Delhi NCR', 'Hyderabad', 'Goa', 'Pune', 'Jaipur', 'Chennai'];

export const HomePage: React.FC = () => {
  const [flagship, setFlagship] = useState<VehicleDto[]>([]);
  const [fleet, setFleet] = useState<VehicleDto[]>([]);
  const [contact, setContact] = useState<PublicContactDto>({
    businessPhone: '+91 22 4890 2026',
    bookingWebsiteUrl: 'http://localhost:5173/book',
    autoReplyEnabled: true,
  });
  const [loading, setLoading] = useState(true);
  const heroRef = useRef<HTMLElement>(null);
  const bgImgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    Promise.all([
      api.getShowroomVehicles(),
      api.getVehicles(),
      api.getPublicContact().catch(() => null),
    ])
      .then(([featured, all, pubContact]) => {
        setFlagship(featured);
        setFleet(all);
        if (pubContact) setContact(pubContact);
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
  const telHref = `tel:${contact.businessPhone.replace(/[^0-9+]/g, '')}`;

  return (
    <main>
      {/* Full-Screen Cinematic Hero */}
      <section className="hero" ref={heroRef} id="hero-section">
        <div className="hero-bg-media">
          <img
            ref={bgImgRef}
            src="/images/thar-roxx-studio.jpg"
            alt="Mahindra Thar ROXX in dark luxury obsidian studio"
          />
          <div className="hero-scrim" />
        </div>

        <div className="container" style={{ position: 'relative', zIndex: 2 }}>
          <div className="hero-content">
            <span className="eyebrow hero-stagger">India&apos;s Bespoke Luxury Automotive Concierge</span>
            <h1 className="hero-title hero-stagger">
              Engineered For The Extraordinary Drive.
            </h1>
            <p className="hero-description hero-stagger">
              Command the Mahindra Thar ROXX, Toyota Innova Crysta, and an executive 10-vehicle fleet — backed by
              live MySQL availability locks, transparent GST pricing, and instant missed-call SMS &amp; WhatsApp booking links.
            </p>
            <div className="hero-cta-row hero-stagger">
              <Link to="/book" className="btn btn-primary btn-lg" id="hero-reserve-btn">
                Reserve Your Drive <ArrowRight size={18} />
              </Link>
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

      {/* Flagship Studio Spotlight (Mahindra Thar ROXX & Toyota Innova Crysta) */}
      <section className="spotlight-section" id="flagship-vehicles">
        <div className="container">
          <div className="showroom-header-row">
            <div>
              <span className="eyebrow">Flagship Duo</span>
              <h2 className="section-heading">Signature Studio Highlights</h2>
              <p className="section-subtitle">
                Our most-requested SUV and executive family MPV, photographed in our dark studio and ready for immediate booking.
              </p>
            </div>
            <Link to="/fleet" className="btn btn-ghost">
              Compare All {fleet.length || 10} Models <ArrowUpRight size={15} />
            </Link>
          </div>

          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem 0' }}>
              <div className="spinner" />
            </div>
          ) : (
            <div className="spotlight-grid">
              {flagship.map((v) => {
                const blocked = v.status === 'MAINTENANCE';
                return (
                  <article className="surface-card spotlight-card" key={v.id} id={`flagship-card-${v.slug}`}>
                    <Link to={`/vehicles/${v.slug}`} className="spotlight-media">
                      <img src={v.primaryImageUrl} alt={`${v.make} ${v.model}`} />
                      <div className="vehicle-card-status">
                        <StatusBadge status={v.status} />
                      </div>
                      <span className="vehicle-card-city">{v.locationCity}</span>
                    </Link>

                    <div className="spotlight-body">
                      <div>
                        <div className="eyebrow" style={{ color: 'var(--ink-muted)' }}>
                          {v.category} · {v.modelYear}
                        </div>
                        <h3 style={{ fontSize: '1.7rem', marginTop: '0.35rem', fontWeight: 700 }}>
                          {v.make} {v.model}
                        </h3>
                        <p style={{ color: 'var(--ink-muted)', fontSize: '0.86rem', marginTop: '0.2rem' }}>
                          {v.variant}
                        </p>
                        <p style={{ color: 'var(--ink-silver)', fontSize: '0.88rem', marginTop: '0.75rem', lineHeight: 1.6 }}>
                          {v.description}
                        </p>
                      </div>

                      <div className="spec-matrix" style={{ marginTop: 0 }}>
                        <div className="spec-cell">
                          <div className="spec-cell-label">Seating</div>
                          <div className="spec-cell-value">{v.seatingCapacity} Passengers</div>
                        </div>
                        <div className="spec-cell">
                          <div className="spec-cell-label">Fuel Type</div>
                          <div className="spec-cell-value">{v.fuelType}</div>
                        </div>
                        <div className="spec-cell">
                          <div className="spec-cell-label">Transmission</div>
                          <div className="spec-cell-value">{v.transmission.replace('Torque Converter ', '')}</div>
                        </div>
                        <div className="spec-cell">
                          <div className="spec-cell-label">Luggage</div>
                          <div className="spec-cell-value">{v.luggageCapacity || 'Generous Boot'}</div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                          <span style={{ fontSize: '0.74rem', color: 'var(--ink-muted)', marginRight: '0.25rem' }}>Finishes:</span>
                          {v.availableColors.map((c) => (
                            <span
                              key={c.hex}
                              title={c.name}
                              style={{
                                width: 16,
                                height: 16,
                                borderRadius: '50%',
                                backgroundColor: c.hex,
                                border: '1px solid rgba(255,255,255,0.28)',
                                display: 'inline-block',
                              }}
                            />
                          ))}
                        </div>
                        <div className="mono" style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                          {v.powerSpec || v.engineSpec} • {v.torqueSpec}
                        </div>
                      </div>

                      <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <div>
                          <span className="mono" style={{ fontSize: '1.45rem', fontWeight: 700 }}>{formatINR(v.dailyRate)}</span>
                          <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}> / day</span>
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <Link to={`/vehicles/${v.slug}`} className="btn btn-ghost btn-sm">
                            Details
                          </Link>
                          {blocked ? (
                            <button type="button" className="btn btn-secondary btn-sm" disabled>
                              Unavailable
                            </button>
                          ) : (
                            <Link to={`/book?vehicle=${v.slug}`} className="btn btn-primary btn-sm">
                              Book Now <ArrowUpRight size={14} />
                            </Link>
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
      </section>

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

      {/* Direct Call & Missed-Call Instant Booking Link Concierge */}
      <section className="fleet-section" id="missed-call-concierge">
        <div className="container">
          <span className="eyebrow">Always-On Booking Desk</span>
          <h2 className="section-heading">Never Miss A Reservation</h2>
          <p className="section-subtitle">
            Prefer calling to book? If our concierge is attending another client and cannot pick up your call,
            you automatically receive a Normal SMS and a WhatsApp message with our direct booking link.
          </p>

          <div className="concierge-grid">
            <div className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1.5rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <PhoneCall size={22} color="#f96302" />
                  <h3 style={{ fontSize: '1.45rem' }}>Call Booking Concierge</h3>
                </div>
                <p style={{ color: 'var(--ink-muted)', fontSize: '0.92rem', marginTop: '0.7rem', lineHeight: 1.65 }}>
                  Reach our team directly for custom chauffeur itineraries, airport pickups, or multi-day SUV rentals.
                  Even when we are unable to answer, our instant auto-reply keeps your booking moving right away.
                </p>
                <div className="mono" style={{ fontSize: 'clamp(1.45rem, 2.8vw, 2rem)', fontWeight: 700, marginTop: '1.25rem', color: 'var(--ink-primary)' }}>
                  {contact.businessPhone}
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                <a href={telHref} className="btn btn-primary" id="concierge-call-btn">
                  <PhoneCall size={16} /> Call Concierge Now
                </a>
                <Link to="/book?source=missed_call" className="btn btn-secondary">
                  Book Online Instantly <ArrowRight size={16} />
                </Link>
              </div>
            </div>

            <div className="surface-card" style={{ padding: '1.65rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ fontSize: '0.78rem', fontFamily: 'var(--font-mono)', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-muted)' }}>
                Instant Missed-Call Reply Preview
              </div>

              <div className="message-preview-bubble">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--ink-primary)', fontWeight: 600, marginBottom: '0.35rem', fontSize: '0.82rem' }}>
                  <MessageSquare size={15} color="#f96302" /> Normal SMS
                </div>
                &ldquo;Sorry, I was not able to attend your call. Please check live availability and book your vehicle online here:{' '}
                <span className="mono" style={{ color: 'var(--accent-orange-text)', fontSize: '0.78rem' }}>
                  {contact.bookingWebsiteUrl}?source=missed_call
                </span>{' '}
                — IVIRRAL DRIVE&rdquo;
              </div>

              <div className="message-preview-bubble whatsapp">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#6ee7b7', fontWeight: 600, marginBottom: '0.35rem', fontSize: '0.82rem' }}>
                  <MessageCircle size={15} color="#10b981" /> WhatsApp Message
                </div>
                &ldquo;Hello, sorry I was not able to attend your call. You can check live vehicle availability, pricing, and book your order directly on our website:{' '}
                <span className="mono" style={{ color: '#a7f3d0', fontSize: '0.78rem' }}>
                  {contact.bookingWebsiteUrl}?source=missed_call
                </span>{' '}
                — IVIRRAL DRIVE&rdquo;
              </div>
            </div>
          </div>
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
