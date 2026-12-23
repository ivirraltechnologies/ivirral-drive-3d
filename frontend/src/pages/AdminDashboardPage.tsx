import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Car,
  CalendarClock,
  Wrench,
  Users,
  CreditCard,
  BarChart3,
  Plus,
  Edit3,
  Trash2,
  Check,
  X,
  FileDown,
  Download,
  RefreshCw,
  PhoneMissed,
} from 'lucide-react';
import { api } from '../lib/api';
import type {
  AnalyticsDto,
  BookingDto,
  BookingStatus,
  CustomerSummaryDto,
  IntegrationsStatusResponse,
  MaintenanceDto,
  MaintenanceStatus,
  NotificationLogDto,
  PaymentDto,
  RevenueReportDto,
  VehicleDto,
  VehicleStatus,
} from '../types/api';
import { formatDateTimeIST, formatINR, localInputToIso, toLocalDateTimeInput } from '../lib/format';
import { StatusBadge } from '../components/common/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { AdminVehicleModal } from '../components/admin/AdminVehicleModal';
import { AdminMissedCallsTab } from '../components/admin/AdminMissedCallsTab';

type AdminTab = 'overview' | 'fleet' | 'bookings' | 'missed-calls' | 'maintenance' | 'customers' | 'payments' | 'reports';

export const AdminDashboardPage: React.FC = () => {
  const { user, isStaff, isAdmin } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [analytics, setAnalytics] = useState<AnalyticsDto | null>(null);
  const [integrations, setIntegrations] = useState<IntegrationsStatusResponse | null>(null);
  const [vehicles, setVehicles] = useState<VehicleDto[]>([]);
  const [bookings, setBookings] = useState<BookingDto[]>([]);
  const [maintenance, setMaintenance] = useState<MaintenanceDto[]>([]);
  const [customers, setCustomers] = useState<CustomerSummaryDto[]>([]);
  const [payments, setPayments] = useState<PaymentDto[]>([]);
  const [report, setReport] = useState<RevenueReportDto | null>(null);
  const [notifications, setNotifications] = useState<NotificationLogDto[]>([]);

  const [editingVehicle, setEditingVehicle] = useState<VehicleDto | null>(null);
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [bookingFilter, setBookingFilter] = useState('');

  // Quick maintenance form
  const [mVehicleId, setMVehicleId] = useState<number>(0);
  const [mTitle, setMTitle] = useState('');
  const [mStart, setMStart] = useState(toLocalDateTimeInput(24));
  const [mEnd, setMEnd] = useState(toLocalDateTimeInput(72));
  const [mCost, setMCost] = useState(12000);
  const [mStatus, setMStatus] = useState<MaintenanceStatus>('SCHEDULED');
  const [mBy, setMBy] = useState('Ivirral Studio Care');

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [an, ig, vs, bs, ms, cs, ps, rp, ns] = await Promise.all([
        api.adminAnalytics(),
        api.adminIntegrations(),
        api.adminVehicles(),
        api.adminBookings(),
        api.adminMaintenance(),
        api.adminCustomers(),
        api.adminPayments(),
        api.adminRevenueReport(),
        api.adminNotifications(),
      ]);
      setAnalytics(an);
      setIntegrations(ig);
      setVehicles(vs);
      setBookings(bs);
      setMaintenance(ms);
      setCustomers(cs);
      setPayments(ps);
      setReport(rp);
      setNotifications(ns);
      if (vs.length > 0 && mVehicleId === 0) setMVehicleId(vs[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin console.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isStaff) void loadAll();
    else setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isStaff]);

  const runAction = async (fn: () => Promise<unknown>, successMsg: string) => {
    setError(null);
    setNotice(null);
    try {
      await fn();
      setNotice(successMsg);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  const handleScheduleMaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mVehicleId || !mTitle.trim()) return;
    await runAction(
      () =>
        api.adminCreateMaintenance({
          vehicleId: mVehicleId,
          title: mTitle,
          startDate: localInputToIso(mStart),
          endDate: localInputToIso(mEnd),
          cost: Number(mCost),
          status: mStatus,
          performedBy: mBy,
        }),
      'Maintenance window recorded and live availability updated.'
    );
    setMTitle('');
  };

  const exportRevenueCsv = () => {
    if (!report) return;
    const rows = [
      ['Vehicle', 'Category', 'Bookings', 'Revenue (INR)'],
      ...report.vehicleBreakdown.map((v) => [v.vehicleName, v.category, String(v.bookings), String(v.revenue)]),
    ];
    const csv = rows.map((r) => r.map((x) => `"${x.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ivirral-drive-revenue-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!user || !isStaff) {
    return (
      <main className="page-shell">
        <div className="container">
          <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', maxWidth: 520, margin: '0 auto' }}>
            <span className="eyebrow">Restricted Portal</span>
            <h1 style={{ fontSize: '1.8rem', marginTop: '0.5rem' }}>Admin Access Required</h1>
            <p style={{ color: 'var(--ink-muted)', marginTop: '0.6rem' }}>
              Sign in with an Admin or Fleet Manager account to manage fleet vehicles, bookings, maintenance, and revenue reports.
            </p>
            <Link to="/auth?next=/admin" className="btn btn-primary" style={{ marginTop: '1.35rem' }}>
              Sign In to Admin Portal
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const maxRev = Math.max(1, ...(analytics?.monthlyRevenue.map((m) => m.revenue) ?? [1]));
  const filteredBookings = bookingFilter ? bookings.filter((b) => b.status === bookingFilter) : bookings;

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar" aria-label="Admin sections">
        <div style={{ padding: '0.4rem 0.9rem 1rem', borderBottom: '1px solid var(--border-subtle)', marginBottom: '0.5rem' }}>
          <span className="eyebrow" style={{ fontSize: '0.62rem' }}>{user.role.replace('_', ' ')}</span>
          <div style={{ fontSize: '0.9rem', fontWeight: 600, marginTop: '0.2rem' }}>{user.fullName}</div>
        </div>

        {(
          [
            ['overview', 'Overview & Health', LayoutDashboard],
            ['fleet', `Fleet (${vehicles.length})`, Car],
            ['bookings', `Bookings (${bookings.length})`, CalendarClock],
            ['missed-calls', 'Missed-Call Auto-Reply', PhoneMissed],
            ['maintenance', 'Maintenance', Wrench],
            ['customers', 'Customers', Users],
            ['payments', 'Payments & Refunds', CreditCard],
            ['reports', 'Revenue Reports', BarChart3],
          ] as [AdminTab, string, React.FC<{ size?: number }>][]
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            id={`admin-tab-${key}`}
            type="button"
            className={`admin-nav-btn ${tab === key ? 'active' : ''}`}
            onClick={() => setTab(key)}
          >
            <Icon size={17} /> {label}
          </button>
        ))}
      </aside>

      <main className="admin-main">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
          <div>
            <span className="eyebrow">Operations Command</span>
            <h1 style={{ fontSize: 'clamp(1.6rem, 2.8vw, 2.3rem)', marginTop: '0.25rem' }}>
              {tab === 'overview' && 'Fleet Overview & Analytics'}
              {tab === 'fleet' && 'Manage Fleet Vehicles & Photos'}
              {tab === 'bookings' && 'Booking Requests & History'}
              {tab === 'missed-calls' && 'Missed-Call SMS & WhatsApp Auto-Reply'}
              {tab === 'maintenance' && 'Maintenance Schedules'}
              {tab === 'customers' && 'Customer Directory'}
              {tab === 'payments' && 'Payments & Refund Ledger'}
              {tab === 'reports' && 'Revenue & Utilization Reports'}
            </h1>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem' }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={loadAll}>
              <RefreshCw size={14} /> Refresh
            </button>
            {tab === 'fleet' && (
              <button
                type="button"
                id="admin-add-vehicle-btn"
                className="btn btn-primary btn-sm"
                onClick={() => { setEditingVehicle(null); setShowVehicleModal(true); }}
              >
                <Plus size={15} /> Add Vehicle
              </button>
            )}
          </div>
        </div>

        {error && <div className="alert alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}
        {notice && <div className="alert alert-success" style={{ marginBottom: '1rem' }}>{notice}</div>}

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem 0' }}><div className="spinner" /></div>
        ) : (
          <>
            {/* OVERVIEW */}
            {tab === 'overview' && analytics && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <div className="kpi-grid">
                  <div className="glass-panel kpi-card">
                    <span className="spec-cell-label">Captured Revenue</span>
                    <div className="kpi-value">{formatINR(analytics.totalCapturedRevenue)}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', marginTop: '0.25rem' }}>
                      Pending receivables: {formatINR(analytics.pendingReceivables)}
                    </div>
                  </div>
                  <div className="glass-panel kpi-card">
                    <span className="spec-cell-label">Fleet Availability</span>
                    <div className="kpi-value">{analytics.availableVehicles} / {analytics.totalVehicles}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', marginTop: '0.25rem' }}>
                      {analytics.bookedVehicles} booked · {analytics.maintenanceVehicles} maintenance
                    </div>
                  </div>
                  <div className="glass-panel kpi-card">
                    <span className="spec-cell-label">Total Bookings</span>
                    <div className="kpi-value">{analytics.totalBookings}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', marginTop: '0.25rem' }}>
                      {analytics.pendingBookings} pending · {analytics.completedBookings} completed
                    </div>
                  </div>
                  <div className="glass-panel kpi-card">
                    <span className="spec-cell-label">Registered Customers</span>
                    <div className="kpi-value">{analytics.totalCustomers}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', marginTop: '0.25rem' }}>
                      Utilization: {analytics.utilizationPercent}%
                    </div>
                  </div>
                </div>

                <div className="detail-layout">
                  <section className="glass-panel" style={{ padding: '1.4rem' }}>
                    <h2 style={{ fontSize: '1.1rem' }}>Monthly Captured Revenue</h2>
                    <div className="bar-chart">
                      {analytics.monthlyRevenue.map((m) => (
                        <div className="bar-col" key={m.month}>
                          <span className="mono" style={{ fontSize: '0.68rem', color: 'var(--ink-silver)' }}>
                            {formatINR(m.revenue)}
                          </span>
                          <div className="bar-fill" style={{ height: `${Math.max(8, (m.revenue / maxRev) * 100)}%` }} />
                          <span className="mono" style={{ fontSize: '0.68rem', color: 'var(--ink-muted)' }}>{m.month}</span>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="glass-panel" style={{ padding: '1.4rem' }}>
                    <h2 style={{ fontSize: '1.1rem', marginBottom: '0.9rem' }}>Live Integration Health</h2>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                      {integrations?.integrations.map((item) => (
                        <div key={item.name} className="spec-cell" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
                          <div>
                            <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>{item.name}</div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>{item.details}</div>
                          </div>
                          <StatusBadge status={item.configured ? 'AVAILABLE' : 'PENDING_PAYMENT'} label={item.mode} />
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                <section className="glass-panel" style={{ padding: '1.4rem' }}>
                  <h2 style={{ fontSize: '1.1rem', marginBottom: '0.9rem' }}>Recent Notification Logs</h2>
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr><th>Channel</th><th>Booking</th><th>Recipient</th><th>Status</th><th>Provider Note</th></tr>
                      </thead>
                      <tbody>
                        {notifications.slice(0, 6).map((n) => (
                          <tr key={n.id}>
                            <td className="mono">{n.channel}</td>
                            <td className="mono">{n.bookingReference || '—'}</td>
                            <td>{n.recipient}</td>
                            <td><StatusBadge status={n.status} /></td>
                            <td style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{n.providerResponse}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            )}

            {/* FLEET */}
            {tab === 'fleet' && (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Vehicle</th>
                      <th>Reg.</th>
                      <th>Specs</th>
                      <th>Daily / Chauffeur</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vehicles.map((v) => (
                      <tr key={v.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <img src={v.primaryImageUrl} alt={v.model} style={{ width: 64, height: 42, objectFit: 'cover', borderRadius: 6 }} />
                            <div>
                              <strong>{v.make} {v.model}</strong>
                              <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>{v.variant} · {v.locationCity}</div>
                            </div>
                          </div>
                        </td>
                        <td className="mono" style={{ fontSize: '0.78rem' }}>{v.registrationNumber}</td>
                        <td style={{ fontSize: '0.78rem', color: 'var(--ink-silver)' }}>
                          {v.seatingCapacity} Seats · {v.fuelType}
                        </td>
                        <td className="mono" style={{ fontSize: '0.8rem' }}>
                          {formatINR(v.dailyRate)} / {formatINR(v.chauffeurDailyFee)}
                        </td>
                        <td>
                          <select
                            className="form-select"
                            style={{ padding: '0.35rem 0.6rem', fontSize: '0.75rem', width: 138 }}
                            value={v.status}
                            onChange={(e) =>
                              runAction(
                                () => api.adminUpdateVehicleStatus(v.id, e.target.value as VehicleStatus),
                                `${v.make} ${v.model} marked ${e.target.value}.`
                              )
                            }
                          >
                            <option value="AVAILABLE">AVAILABLE</option>
                            <option value="BOOKED">BOOKED</option>
                            <option value="MAINTENANCE">MAINTENANCE</option>
                          </select>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.4rem' }}>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => { setEditingVehicle(v); setShowVehicleModal(true); }}
                              aria-label={`Edit ${v.model}`}
                            >
                              <Edit3 size={14} />
                            </button>
                            {isAdmin && (
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() =>
                                  confirm(`Delete ${v.make} ${v.model}?`) &&
                                  runAction(() => api.adminDeleteVehicle(v.id), 'Vehicle deleted.')
                                }
                                aria-label={`Delete ${v.model}`}
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* BOOKINGS */}
            {tab === 'bookings' && (
              <div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                  {['', 'PENDING_PAYMENT', 'PENDING_APPROVAL', 'CONFIRMED', 'ACTIVE', 'COMPLETED', 'CANCELLED', 'REJECTED'].map((s) => (
                    <button
                      key={s || 'ALL'}
                      type="button"
                      className={`btn btn-sm ${bookingFilter === s ? 'btn-primary' : 'btn-ghost'}`}
                      onClick={() => setBookingFilter(s)}
                    >
                      {s ? s.replace('_', ' ') : 'All'}
                    </button>
                  ))}
                </div>

                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr><th>Ref</th><th>Customer</th><th>Vehicle</th><th>Dates</th><th>Paid / Total</th><th>Status</th><th>Actions</th></tr>
                    </thead>
                    <tbody>
                      {filteredBookings.map((b) => (
                        <tr key={b.id}>
                          <td className="mono" style={{ fontSize: '0.78rem', whiteSpace: 'nowrap' }}>{b.bookingReference}</td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <div style={{ fontWeight: 600 }}>{b.customerFullName}</div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>{b.customerPhone}</div>
                          </td>
                          <td style={{ whiteSpace: 'nowrap' }}>{b.vehicleName}</td>
                          <td style={{ fontSize: '0.76rem', color: 'var(--ink-silver)', whiteSpace: 'nowrap' }}>
                            {formatDateTimeIST(b.pickupDateTime)}<br />→ {formatDateTimeIST(b.returnDateTime)}
                          </td>
                          <td className="mono" style={{ fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                            {formatINR(b.paidAmount)} / {formatINR(b.totalAmount)}
                          </td>
                          <td><StatusBadge status={b.status} /></td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'nowrap' }}>
                              {(b.status === 'PENDING_APPROVAL' || b.status === 'PENDING_PAYMENT') && (
                                <>
                                  <button type="button" className="btn btn-primary btn-sm" title="Approve" onClick={() => runAction(() => api.adminApproveBooking(b.id), `Approved ${b.bookingReference}`)}>
                                    <Check size={13} />
                                  </button>
                                  <button type="button" className="btn btn-danger btn-sm" title="Reject" onClick={() => runAction(() => api.adminRejectBooking(b.id, 'Rejected via admin panel'), `Rejected ${b.bookingReference}`)}>
                                    <X size={13} />
                                  </button>
                                </>
                              )}
                              {b.status === 'CONFIRMED' && (
                                <button type="button" className="btn btn-secondary btn-sm" onClick={() => runAction(() => api.adminUpdateBookingStatus(b.id, 'ACTIVE' as BookingStatus), 'Trip started')}>
                                  Start
                                </button>
                              )}
                              {b.status === 'ACTIVE' && (
                                <button type="button" className="btn btn-secondary btn-sm" onClick={() => runAction(() => api.adminUpdateBookingStatus(b.id, 'COMPLETED' as BookingStatus), 'Trip completed')}>
                                  Complete
                                </button>
                              )}
                              <button type="button" className="btn btn-ghost btn-sm" title="Invoice PDF" onClick={() => api.downloadInvoicePdf(b.bookingReference)}>
                                <FileDown size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* MISSED-CALL AUTO-REPLY */}
            {tab === 'missed-calls' && (
              <AdminMissedCallsTab vehicles={vehicles} />
            )}

            {/* MAINTENANCE */}
            {tab === 'maintenance' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <form className="glass-panel" style={{ padding: '1.4rem' }} onSubmit={handleScheduleMaint}>
                  <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>Schedule Maintenance Window</h2>
                  <div className="form-grid-3">
                    <div className="form-group">
                      <label className="form-label">Vehicle</label>
                      <select className="form-select" value={mVehicleId} onChange={(e) => setMVehicleId(Number(e.target.value))}>
                        {vehicles.map((v) => <option key={v.id} value={v.id}>{v.make} {v.model} ({v.registrationNumber})</option>)}
                      </select>
                    </div>
                    <div className="form-group"><label className="form-label">Title</label><input className="form-input" required value={mTitle} onChange={(e) => setMTitle(e.target.value)} placeholder="Brake calibration & detailing" /></div>
                    <div className="form-group"><label className="form-label">Service Bay</label><input className="form-input" value={mBy} onChange={(e) => setMBy(e.target.value)} /></div>
                    <div className="form-group"><label className="form-label">Start Date</label><input type="datetime-local" className="form-input" value={mStart} onChange={(e) => setMStart(e.target.value)} /></div>
                    <div className="form-group"><label className="form-label">End Date</label><input type="datetime-local" className="form-input" value={mEnd} onChange={(e) => setMEnd(e.target.value)} /></div>
                    <div className="form-group"><label className="form-label">Estimated Cost (INR)</label><input type="number" className="form-input" value={mCost} onChange={(e) => setMCost(Number(e.target.value))} /></div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <select className="form-select" style={{ width: 200 }} value={mStatus} onChange={(e) => setMStatus(e.target.value as MaintenanceStatus)}>
                      <option value="SCHEDULED">SCHEDULED</option>
                      <option value="IN_PROGRESS">IN_PROGRESS</option>
                      <option value="COMPLETED">COMPLETED</option>
                    </select>
                    <button type="submit" className="btn btn-primary btn-sm">Add Maintenance Block</button>
                  </div>
                </form>

                <div className="table-wrap">
                  <table className="data-table">
                    <thead><tr><th>Vehicle</th><th>Service</th><th>Window</th><th>Cost</th><th>Status</th><th>Action</th></tr></thead>
                    <tbody>
                      {maintenance.map((m) => (
                        <tr key={m.id}>
                          <td><strong>{m.vehicleName}</strong><div className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>{m.registrationNumber}</div></td>
                          <td>{m.title}<div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>{m.performedBy}</div></td>
                          <td style={{ fontSize: '0.78rem' }}>{formatDateTimeIST(m.startDate)} → {formatDateTimeIST(m.endDate)}</td>
                          <td className="mono">{formatINR(m.cost)}</td>
                          <td><StatusBadge status={m.status} /></td>
                          <td>
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => runAction(() => api.adminDeleteMaintenance(m.id), 'Maintenance record removed.')}>
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* CUSTOMERS */}
            {tab === 'customers' && (
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>License</th><th>Bookings</th><th>Total Paid</th></tr></thead>
                  <tbody>
                    {customers.map((c) => (
                      <tr key={c.id}>
                        <td><strong>{c.fullName}</strong><div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>{c.address || '—'}</div></td>
                        <td>{c.email}</td>
                        <td className="mono" style={{ fontSize: '0.8rem' }}>{c.phone}</td>
                        <td className="mono" style={{ fontSize: '0.78rem' }}>{c.drivingLicenseNumber || '—'}</td>
                        <td className="mono">{c.totalBookings}</td>
                        <td className="mono">{formatINR(c.totalPaid)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* PAYMENTS */}
            {tab === 'payments' && (
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>Booking</th><th>Customer</th><th>Gateway / ID</th><th>Amount</th><th>Refunded</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td className="mono" style={{ fontSize: '0.78rem' }}>{p.bookingReference}</td>
                        <td>{p.customerName}</td>
                        <td style={{ fontSize: '0.76rem' }}>
                          <div>{p.gateway}</div>
                          <div className="mono" style={{ color: 'var(--ink-muted)' }}>{p.gatewayPaymentId || p.failureReason || '—'}</div>
                        </td>
                        <td className="mono">{formatINR(p.amount)}</td>
                        <td className="mono">{formatINR(p.refundAmount)}</td>
                        <td><StatusBadge status={p.status} /></td>
                        <td>
                          {isAdmin && p.status === 'CAPTURED' && p.gateway === 'RAZORPAY' ? (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => runAction(() => api.adminRefundPayment(p.id, undefined, 'Admin refund'), 'Refund request sent to Razorpay.')}
                            >
                              Refund
                            </button>
                          ) : (
                            <span style={{ fontSize: '0.74rem', color: 'var(--ink-subtle)' }}>—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* REPORTS */}
            {tab === 'reports' && report && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <div className="kpi-grid">
                  <div className="glass-panel kpi-card"><span className="spec-cell-label">Gross Revenue</span><div className="kpi-value">{formatINR(report.totalGrossRevenue)}</div></div>
                  <div className="glass-panel kpi-card"><span className="spec-cell-label">Total Refunded</span><div className="kpi-value">{formatINR(report.totalRefunded)}</div></div>
                  <div className="glass-panel kpi-card"><span className="spec-cell-label">Net Revenue</span><div className="kpi-value">{formatINR(report.netRevenue)}</div></div>
                  <div className="glass-panel kpi-card"><span className="spec-cell-label">Maintenance Cost</span><div className="kpi-value">{formatINR(report.totalMaintenanceCost)}</div></div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={exportRevenueCsv}>
                    <Download size={14} /> Export CSV Report
                  </button>
                </div>

                <div className="table-wrap">
                  <table className="data-table">
                    <thead><tr><th>Vehicle</th><th>Category</th><th>Bookings</th><th>Revenue (INR)</th></tr></thead>
                    <tbody>
                      {report.vehicleBreakdown.map((r) => (
                        <tr key={r.vehicleId}>
                          <td><strong>{r.vehicleName}</strong></td>
                          <td>{r.category}</td>
                          <td className="mono">{r.bookings}</td>
                          <td className="mono">{formatINR(r.revenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {showVehicleModal && (
        <AdminVehicleModal
          vehicle={editingVehicle}
          onClose={() => setShowVehicleModal(false)}
          onSaved={loadAll}
        />
      )}
    </div>
  );
};
