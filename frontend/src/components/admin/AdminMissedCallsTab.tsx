import React, { useEffect, useState } from 'react';
import {
  PhoneMissed,
  MessageSquare,
  MessageCircle,
  Send,
  ExternalLink,
  Copy,
  Check,
  Save,
} from 'lucide-react';
import { api } from '../../lib/api';
import type { MissedCallEventDto, MissedCallSettingsDto, VehicleDto } from '../../types/api';
import { formatDateTimeIST } from '../../lib/format';
import { StatusBadge } from '../common/StatusBadge';

interface AdminMissedCallsTabProps {
  vehicles: VehicleDto[];
}

export const AdminMissedCallsTab: React.FC<AdminMissedCallsTabProps> = ({ vehicles }) => {
  const [settings, setSettings] = useState<MissedCallSettingsDto | null>(null);
  const [events, setEvents] = useState<MissedCallEventDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Editable settings form
  const [enabled, setEnabled] = useState(true);
  const [businessPhone, setBusinessPhone] = useState('+91 22 4890 2026');
  const [bookingUrl, setBookingUrl] = useState('http://localhost:5173/book');
  const [smsTemplate, setSmsTemplate] = useState('');
  const [whatsappTemplate, setWhatsappTemplate] = useState('');
  const [sendSms, setSendSms] = useState(true);
  const [sendWhatsapp, setSendWhatsapp] = useState(true);
  const [cooldownMinutes, setCooldownMinutes] = useState(10);

  // Manual missed-call trigger / test
  const [testPhone, setTestPhone] = useState('');
  const [testName, setTestName] = useState('');
  const [testVehicleSlug, setTestVehicleSlug] = useState('');
  const [triggering, setTriggering] = useState(false);
  const [lastResult, setLastResult] = useState<MissedCallEventDto | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, evs] = await Promise.all([
        api.adminGetMissedCallSettings(),
        api.adminGetMissedCallEvents(),
      ]);
      setSettings(s);
      setEnabled(s.enabled);
      setBusinessPhone(s.clientBusinessPhone);
      setBookingUrl(s.bookingWebsiteUrl);
      setSmsTemplate(s.smsTemplate);
      setWhatsappTemplate(s.whatsappTemplate);
      setSendSms(s.sendSms);
      setSendWhatsapp(s.sendWhatsapp);
      setCooldownMinutes(s.cooldownMinutes);
      setEvents(evs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load missed-call settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await api.adminUpdateMissedCallSettings({
        enabled,
        clientBusinessPhone: businessPhone,
        bookingWebsiteUrl: bookingUrl,
        smsTemplate,
        whatsappTemplate,
        sendSms,
        sendWhatsapp,
        cooldownMinutes: Number(cooldownMinutes),
      });
      setSettings(updated);
      setNotice('Missed-call auto-reply settings saved to MySQL.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleTrigger = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testPhone.trim()) return;
    setTriggering(true);
    setError(null);
    setNotice(null);
    setLastResult(null);
    try {
      const res = await api.adminTriggerMissedCall({
        callerPhone: testPhone.trim(),
        callerName: testName.trim() || undefined,
        targetVehicleSlug: testVehicleSlug || undefined,
        bypassCooldown: true,
      });
      if (res.event) setLastResult(res.event);
      setNotice(res.reason);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to trigger missed-call auto-reply.');
    } finally {
      setTriggering(false);
    }
  };

  const copyText = (key: string, value: string) => {
    void navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:8080';
  const apiBase = origin.includes(':5173') ? 'http://localhost:8080' : origin;
  const previewUrl = `${bookingUrl}${bookingUrl.includes('?') ? '&' : '?'}source=missed_call${
    testVehicleSlug ? `&vehicle=${testVehicleSlug}` : ''
  }`;
  const previewGreeting = testName.trim() ? ` ${testName.trim()}` : '';
  const previewSms = smsTemplate
    .replace(/\{\{bookingUrl\}\}/g, previewUrl)
    .replace(/\{\{callerGreeting\}\}/g, previewGreeting)
    .replace(/\{\{callerName\}\}/g, testName.trim() || 'there');
  const previewWa = whatsappTemplate
    .replace(/\{\{bookingUrl\}\}/g, previewUrl)
    .replace(/\{\{callerGreeting\}\}/g, previewGreeting)
    .replace(/\{\{callerName\}\}/g, testName.trim() || 'there');

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem 0' }}>
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }} id="admin-missed-calls-panel">
      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-success">{notice}</div>}

      {/* Provider readiness status */}
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', marginBottom: 0 }}>
        <div className="glass-panel kpi-card">
          <span className="spec-cell-label">Auto-Reply Engine</span>
          <div style={{ marginTop: '0.55rem' }}>
            <StatusBadge status={enabled ? 'AVAILABLE' : 'CANCELLED'} label={enabled ? 'ACTIVE' : 'DISABLED'} />
          </div>
          <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)', marginTop: '0.35rem' }}>
            Cooldown: {cooldownMinutes} min per caller
          </div>
        </div>
        <div className="glass-panel kpi-card">
          <span className="spec-cell-label">Normal SMS (Twilio)</span>
          <div style={{ marginTop: '0.55rem' }}>
            <StatusBadge
              status={settings?.smsProviderConfigured ? 'SENT' : 'SKIPPED_UNCONFIGURED'}
              label={settings?.smsProviderConfigured ? 'LIVE API' : 'NEEDS TWILIO KEYS'}
            />
          </div>
          <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)', marginTop: '0.35rem' }}>
            Direct `sms:` fallback always ready
          </div>
        </div>
        <div className="glass-panel kpi-card">
          <span className="spec-cell-label">WhatsApp Cloud API</span>
          <div style={{ marginTop: '0.55rem' }}>
            <StatusBadge
              status={settings?.whatsappProviderConfigured ? 'SENT' : 'SKIPPED_UNCONFIGURED'}
              label={settings?.whatsappProviderConfigured ? 'LIVE API' : 'NEEDS META KEYS'}
            />
          </div>
          <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)', marginTop: '0.35rem' }}>
            Direct `wa.me` 1-click link always ready
          </div>
        </div>
        <div className="glass-panel kpi-card">
          <span className="spec-cell-label">Webhook Security</span>
          <div style={{ marginTop: '0.55rem' }}>
            <StatusBadge
              status={settings?.webhookSecretConfigured ? 'CONFIRMED' : 'PENDING_PAYMENT'}
              label={settings?.webhookSecretConfigured ? 'SECRET SET' : 'OPEN (DEV MODE)'}
            />
          </div>
          <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)', marginTop: '0.35rem' }}>
            Set `MISSED_CALL_WEBHOOK_SECRET` in prod
          </div>
        </div>
      </div>

      <div className="detail-layout">
        {/* Settings Form */}
        <form className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }} onSubmit={handleSaveSettings}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h2 style={{ fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <PhoneMissed size={18} color="#f96302" /> Auto-Reply Templates &amp; Rules
            </h2>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.84rem', color: 'var(--ink-silver)' }}>
              <input id="mc-enabled-toggle" type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
              Enabled
            </label>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="mc-business-phone">Client Booking Phone</label>
              <input id="mc-business-phone" className="form-input" required value={businessPhone} onChange={(e) => setBusinessPhone(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="mc-cooldown">Cooldown (minutes)</label>
              <input id="mc-cooldown" type="number" min={0} max={1440} className="form-input" required value={cooldownMinutes} onChange={(e) => setCooldownMinutes(Number(e.target.value))} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="mc-website-url">Attached Booking Website URL</label>
            <input id="mc-website-url" className="form-input" required value={bookingUrl} onChange={(e) => setBookingUrl(e.target.value)} placeholder="https://yourdomain.in/book" />
          </div>

          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="form-label" htmlFor="mc-sms-template">Normal SMS Template (`{'{{bookingUrl}}'}` supported)</label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                <input type="checkbox" checked={sendSms} onChange={(e) => setSendSms(e.target.checked)} /> Send SMS
              </label>
            </div>
            <textarea id="mc-sms-template" className="form-textarea" required value={smsTemplate} onChange={(e) => setSmsTemplate(e.target.value)} />
          </div>

          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="form-label" htmlFor="mc-wa-template">WhatsApp Template (`{'{{callerGreeting}}'}`, `{'{{bookingUrl}}'}`)</label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                <input type="checkbox" checked={sendWhatsapp} onChange={(e) => setSendWhatsapp(e.target.checked)} /> Send WhatsApp
              </label>
            </div>
            <textarea id="mc-wa-template" className="form-textarea" required value={whatsappTemplate} onChange={(e) => setWhatsappTemplate(e.target.value)} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <span className="spec-cell-label">Live Message Preview</span>
            <div className="message-preview-bubble">
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.76rem', marginBottom: '0.25rem' }}>
                <MessageSquare size={13} color="#f96302" /> SMS
              </strong>
              <div>{previewSms}</div>
            </div>
            <div className="message-preview-bubble whatsapp">
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.76rem', color: '#6ee7b7', marginBottom: '0.25rem' }}>
                <MessageCircle size={13} color="#10b981" /> WhatsApp
              </strong>
              <div>{previewWa}</div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" id="mc-save-settings-btn" className="btn btn-primary btn-sm" disabled={saving}>
              <Save size={14} /> {saving ? 'Saving...' : 'Save Auto-Reply Settings'}
            </button>
          </div>
        </form>

        {/* Manual Trigger & Webhook Setup */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <form className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }} onSubmit={handleTrigger}>
            <h2 style={{ fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Send size={17} color="#f96302" /> Trigger / Test Missed-Call Reply
            </h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              Send a missed-call apology SMS &amp; WhatsApp message with the attached website link to any customer phone number.
            </p>
            <div className="form-group">
              <label className="form-label" htmlFor="mc-test-phone">Caller Phone Number</label>
              <input id="mc-test-phone" className="form-input" required placeholder="+91 98765 43210" value={testPhone} onChange={(e) => setTestPhone(e.target.value)} />
            </div>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="mc-test-name">Caller Name (optional)</label>
                <input id="mc-test-name" className="form-input" placeholder="Rohan Verma" value={testName} onChange={(e) => setTestName(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="mc-test-vehicle">Target Car Link (optional)</label>
                <select id="mc-test-vehicle" className="form-select" value={testVehicleSlug} onChange={(e) => setTestVehicleSlug(e.target.value)}>
                  <option value="">All Vehicles (/book)</option>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.slug}>{v.make} {v.model}</option>
                  ))}
                </select>
              </div>
            </div>
            <button type="submit" id="mc-trigger-btn" className="btn btn-primary" disabled={triggering}>
              <Send size={15} /> {triggering ? 'Dispatching...' : 'Send Missed-Call SMS & WhatsApp'}
            </button>

            {lastResult && (
              <div className="surface-card" id="mc-last-result" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.4rem' }}>
                  <span className="mono" style={{ fontSize: '0.8rem' }}>{lastResult.callerPhone}</span>
                  <div style={{ display: 'flex', gap: '0.35rem' }}>
                    <StatusBadge status={lastResult.smsStatus} label={`SMS: ${lastResult.smsStatus}`} />
                    <StatusBadge status={lastResult.whatsappStatus} label={`WA: ${lastResult.whatsappStatus}`} />
                  </div>
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                  {lastResult.smsProviderResponse}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <a href={lastResult.whatsappDirectUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm" id="mc-open-wa-link">
                    <MessageCircle size={14} /> Open WhatsApp (wa.me) <ExternalLink size={12} />
                  </a>
                  <a href={lastResult.smsDirectUrl} className="btn btn-ghost btn-sm" id="mc-open-sms-link">
                    <MessageSquare size={14} /> Open SMS App
                  </a>
                </div>
              </div>
            )}
          </form>

          <section className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            <h3 style={{ fontSize: '1rem' }}>Connect Your Phone / IVR Webhooks</h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
              Point your missed-call provider (Exotel, Twilio, or Android MacroDroid/Tasker) to:
            </p>
            {[
              ['generic', 'Generic / Android JSON Webhook', `${apiBase}/api/webhooks/missed-call`],
              ['exotel', 'Exotel Missed-Call Passthru', `${apiBase}/api/webhooks/missed-call/exotel`],
              ['twilio', 'Twilio Voice StatusCallback', `${apiBase}/api/webhooks/missed-call/twilio`],
            ].map(([key, label, url]) => (
              <div key={key} className="spec-cell" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ minWidth: 0 }}>
                  <div className="spec-cell-label">{label}</div>
                  <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-primary)', wordBreak: 'break-all' }}>{url}</div>
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => copyText(key, url)} aria-label={`Copy ${label}`}>
                  {copiedKey === key ? <Check size={14} color="#10b981" /> : <Copy size={14} />}
                </button>
              </div>
            ))}
            <div className="code-snippet-box">
{`POST /api/webhooks/missed-call
Header: X-Webhook-Secret: <MISSED_CALL_WEBHOOK_SECRET>
{
  "callerPhone": "+919876543210",
  "callerName": "Customer Name",
  "provider": "ANDROID_FORWARDER",
  "callStatus": "missed"
}`}
            </div>
          </section>
        </div>
      </div>

      {/* History Log Table */}
      <section className="glass-panel" style={{ padding: '1.4rem' }}>
        <h2 style={{ fontSize: '1.1rem', marginBottom: '0.9rem' }}>Missed-Call Auto-Reply History ({events.length})</h2>
        {events.length === 0 ? (
          <p style={{ color: 'var(--ink-muted)', fontSize: '0.86rem' }}>
            No missed-call events recorded yet. Use the trigger panel above or send a webhook request to test.
          </p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Caller</th>
                  <th>Source</th>
                  <th>Attached Booking Link</th>
                  <th>Normal SMS</th>
                  <th>WhatsApp</th>
                  <th>Manual Follow-Up</th>
                </tr>
              </thead>
              <tbody>
                {events.map((ev) => (
                  <tr key={ev.id}>
                    <td style={{ fontSize: '0.76rem', whiteSpace: 'nowrap' }}>{formatDateTimeIST(ev.createdAt)}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <div className="mono" style={{ fontWeight: 600 }}>{ev.callerPhone}</div>
                      {ev.callerName && <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>{ev.callerName}</div>}
                    </td>
                    <td className="mono" style={{ fontSize: '0.74rem' }}>{ev.provider}</td>
                    <td className="mono" style={{ fontSize: '0.72rem', color: 'var(--accent-orange-text)', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {ev.bookingUrlSent}
                    </td>
                    <td><StatusBadge status={ev.smsStatus} /></td>
                    <td><StatusBadge status={ev.whatsappStatus} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.35rem', whiteSpace: 'nowrap' }}>
                        <a href={ev.whatsappDirectUrl} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm" title="Send on WhatsApp">
                          <MessageCircle size={13} /> WA
                        </a>
                        <a href={ev.smsDirectUrl} className="btn btn-ghost btn-sm" title="Send via SMS">
                          <MessageSquare size={13} /> SMS
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
