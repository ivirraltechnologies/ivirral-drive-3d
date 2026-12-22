import React from 'react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => (
  <footer className="site-footer">
    <div className="container">
      <div className="footer-grid">
        <div>
          <div className="brand-mark">
            <span className="brand-slash" aria-hidden="true" />
            <span>IVIRRAL DRIVE</span>
          </div>
          <p style={{ color: 'var(--ink-muted)', fontSize: '0.88rem', marginTop: '1rem', maxWidth: 320 }}>
            Bespoke self-drive and chauffeur-driven luxury mobility across India. Engineered with
            real-time fleet availability, transaction-safe booking locks, and interactive 3D vehicle previews.
          </p>
        </div>

        <div>
          <div className="footer-heading">Explore</div>
          <div className="footer-links">
            <Link to="/showroom">3D Virtual Showroom</Link>
            <Link to="/fleet">All 10 Vehicles</Link>
            <Link to="/book">Reservation Engine</Link>
            <Link to="/bookings">My Bookings &amp; Invoices</Link>
          </div>
        </div>

        <div>
          <div className="footer-heading">Operating Hubs</div>
          <div className="footer-links" style={{ color: 'var(--ink-muted)' }}>
            <span>Mumbai • BKC &amp; BOM T2</span>
            <span>Bengaluru • UB City &amp; BLR</span>
            <span>Delhi NCR • IGI T3 &amp; Gurugram</span>
            <span>Hyderabad • Goa • Pune • Jaipur</span>
          </div>
        </div>

        <div>
          <div className="footer-heading">Concierge</div>
          <div className="footer-links">
            <a href="mailto:concierge@ivirraldrive.in">concierge@ivirraldrive.in</a>
            <span className="mono" style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              +91 22 4890 2026
            </span>
            <Link to="/admin">Fleet Operations Portal</Link>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} IVIRRAL DRIVE — Ivirral Technologies. All rights reserved.</span>
        <span className="mono">Spring Boot (Gradle) • MySQL 8 InnoDB • React Three Fiber • Razorpay</span>
      </div>
    </div>
  </footer>
);
