import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';

export const Footer: React.FC = () => {
  const [phone, setPhone] = useState('+91 22 4890 2026');

  useEffect(() => {
    api
      .getPublicContact()
      .then((c) => {
        if (c.businessPhone) setPhone(c.businessPhone);
      })
      .catch(() => {
        // Keep default fallback
      });
  }, []);

  const telHref = `tel:${phone.replace(/[^0-9+]/g, '')}`;

  return (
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
              real-time fleet availability, transaction-safe booking locks, and instant missed-call SMS &amp; WhatsApp booking links.
            </p>
          </div>

          <div>
            <div className="footer-heading">Explore</div>
            <div className="footer-links">
              <Link to="/fleet">All 10 Vehicles</Link>
              <Link to="/book">Reservation Engine</Link>
              <Link to="/bookings">My Bookings &amp; Invoices</Link>
              <Link to="/auth">Member Sign In</Link>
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
              <a href={telHref} className="mono" style={{ fontSize: '0.84rem', color: 'var(--ink-primary)' }}>
                {phone}
              </a>
              <span style={{ fontSize: '0.76rem', color: 'var(--ink-subtle)' }}>
                If we miss your call, you receive a Normal SMS &amp; WhatsApp message with our booking link.
              </span>
              <Link to="/admin">Fleet Operations Portal</Link>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} IVIRRAL DRIVE — Ivirral Technologies. All rights reserved.</span>
          <span className="mono">Spring Boot (Gradle) • MySQL 8 InnoDB • React • Razorpay</span>
        </div>
      </div>
    </footer>
  );
};
