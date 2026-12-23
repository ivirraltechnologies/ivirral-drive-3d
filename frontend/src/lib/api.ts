import type {
  AnalyticsDto,
  AuthResponse,
  AvailabilityResponse,
  BookingDto,
  BookingStatus,
  CustomerSummaryDto,
  DriveType,
  IntegrationsStatusResponse,
  MaintenanceDto,
  MaintenanceStatus,
  NotificationLogDto,
  PaymentDto,
  PaymentPlan,
  QuoteResponse,
  RazorpayConfigStatus,
  RazorpayOrderResponse,
  RevenueReportDto,
  UserDto,
  VehicleDto,
  VehicleStatus,
  VehicleUpsertRequest,
} from '../types/api';

const BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');
const TOKEN_KEY = 'ivirral_drive_token';

export class ApiError extends Error {
  status: number;
  code: string;
  fieldErrors?: Record<string, string>;

  constructor(status: number, code: string, message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(init.headers);
  if (!(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const res = await fetch(`${BASE}${path}`, { ...init, headers });

  if (res.status === 204) return undefined as T;

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const msg = typeof data === 'object' && data?.message ? data.message : `Request failed (${res.status})`;
    const code = typeof data === 'object' && data?.code ? data.code : 'REQUEST_FAILED';
    const fieldErrors = typeof data === 'object' ? data?.fieldErrors : undefined;
    throw new ApiError(res.status, code, msg, fieldErrors);
  }
  return data as T;
}

export const api = {
  // Public
  getVehicles: (params?: Record<string, string | number | undefined>) => {
    const sp = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== '') sp.set(k, String(v));
      });
    }
    const qs = sp.toString();
    return request<VehicleDto[]>(`/api/vehicles${qs ? `?${qs}` : ''}`);
  },
  getShowroomVehicles: () => request<VehicleDto[]>('/api/vehicles/showroom'),
  getVehicleBySlug: (slug: string) => request<VehicleDto>(`/api/vehicles/${encodeURIComponent(slug)}`),
  checkAvailability: (
    vehicleId: number,
    payload: { pickupDateTime: string; returnDateTime: string; adultsCount: number; childrenCount: number }
  ) =>
    request<AvailabilityResponse>(`/api/vehicles/${vehicleId}/availability`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getQuote: (payload: {
    vehicleId: number;
    pickupDateTime: string;
    returnDateTime: string;
    driveType: DriveType;
    paymentPlan: PaymentPlan;
  }) =>
    request<QuoteResponse>('/api/vehicles/quote', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getRazorpayConfig: () => request<RazorpayConfigStatus>('/api/payments/config-status'),

  // Auth
  register: (payload: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    drivingLicenseNumber?: string;
    address?: string;
  }) => request<AuthResponse>('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload: { email: string; password: string }) =>
    request<AuthResponse>('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request<UserDto>('/api/auth/me'),

  // Bookings & Payments
  createBooking: (payload: {
    vehicleId: number;
    pickupLocation: string;
    dropoffLocation: string;
    pickupDateTime: string;
    returnDateTime: string;
    adultsCount: number;
    childrenCount: number;
    driveType: DriveType;
    selectedColorName?: string;
    selectedColorHex?: string;
    customerFullName: string;
    customerEmail: string;
    customerPhone: string;
    drivingLicenseNumber?: string;
    specialRequests?: string;
    paymentPlan: PaymentPlan;
  }) => request<BookingDto>('/api/bookings', { method: 'POST', body: JSON.stringify(payload) }),
  getMyBookings: () => request<BookingDto[]>('/api/bookings/my'),
  getBooking: (ref: string) => request<BookingDto>(`/api/bookings/${encodeURIComponent(ref)}`),
  cancelBooking: (ref: string, reason: string) =>
    request<BookingDto>(`/api/bookings/${encodeURIComponent(ref)}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  downloadInvoicePdf: async (ref: string) => {
    const token = getStoredToken();
    const res = await fetch(`${BASE}/api/bookings/${encodeURIComponent(ref)}/invoice`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new ApiError(res.status, 'INVOICE_FAILED', 'Unable to download invoice.');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `IVIRRAL-DRIVE-${ref}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
  createRazorpayOrder: (bookingReference: string) =>
    request<RazorpayOrderResponse>('/api/payments/razorpay/order', {
      method: 'POST',
      body: JSON.stringify({ bookingReference }),
    }),
  verifyRazorpayPayment: (payload: {
    bookingReference: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }) =>
    request<BookingDto>('/api/payments/razorpay/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Admin
  adminAnalytics: () => request<AnalyticsDto>('/api/admin/analytics'),
  adminIntegrations: () => request<IntegrationsStatusResponse>('/api/admin/integrations'),
  adminVehicles: () => request<VehicleDto[]>('/api/admin/vehicles'),
  adminCreateVehicle: (payload: VehicleUpsertRequest) =>
    request<VehicleDto>('/api/admin/vehicles', { method: 'POST', body: JSON.stringify(payload) }),
  adminUpdateVehicle: (id: number, payload: VehicleUpsertRequest) =>
    request<VehicleDto>(`/api/admin/vehicles/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  adminUpdateVehicleStatus: (id: number, status: VehicleStatus) =>
    request<VehicleDto>(`/api/admin/vehicles/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  adminDeleteVehicle: (id: number) => request<void>(`/api/admin/vehicles/${id}`, { method: 'DELETE' }),
  adminUploadImage: (id: number, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return request<VehicleDto>(`/api/admin/vehicles/${id}/upload-image`, { method: 'POST', body: fd });
  },
  adminUploadModel: (id: number, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return request<VehicleDto>(`/api/admin/vehicles/${id}/upload-model`, { method: 'POST', body: fd });
  },
  adminBookings: () => request<BookingDto[]>('/api/admin/bookings'),
  adminApproveBooking: (id: number, notes?: string) =>
    request<BookingDto>(`/api/admin/bookings/${id}/approve`, { method: 'POST', body: JSON.stringify({ notes }) }),
  adminRejectBooking: (id: number, notes?: string) =>
    request<BookingDto>(`/api/admin/bookings/${id}/reject`, { method: 'POST', body: JSON.stringify({ notes }) }),
  adminUpdateBookingStatus: (id: number, status: BookingStatus, notes?: string) =>
    request<BookingDto>(`/api/admin/bookings/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ status, notes }),
    }),
  adminCustomers: () => request<CustomerSummaryDto[]>('/api/admin/customers'),
  adminPayments: () => request<PaymentDto[]>('/api/admin/payments'),
  adminRefundPayment: (id: number, amount?: number, reason?: string) =>
    request<PaymentDto>(`/api/admin/payments/${id}/refund`, {
      method: 'POST',
      body: JSON.stringify({ amount, reason }),
    }),
  adminMaintenance: () => request<MaintenanceDto[]>('/api/admin/maintenance'),
  adminCreateMaintenance: (payload: {
    vehicleId: number;
    title: string;
    description?: string;
    startDate: string;
    endDate: string;
    cost: number;
    status: MaintenanceStatus;
    performedBy?: string;
  }) => request<MaintenanceDto>('/api/admin/maintenance', { method: 'POST', body: JSON.stringify(payload) }),
  adminUpdateMaintenance: (
    id: number,
    payload: {
      vehicleId: number;
      title: string;
      description?: string;
      startDate: string;
      endDate: string;
      cost: number;
      status: MaintenanceStatus;
      performedBy?: string;
    }
  ) => request<MaintenanceDto>(`/api/admin/maintenance/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  adminDeleteMaintenance: (id: number) => request<void>(`/api/admin/maintenance/${id}`, { method: 'DELETE' }),
  adminRevenueReport: () => request<RevenueReportDto>('/api/admin/reports/revenue'),
  adminNotifications: () => request<NotificationLogDto[]>('/api/admin/notifications'),

  // Missed-Call Auto-Reply
  getPublicContact: () =>
    request<import('../types/api').PublicContactDto>('/api/missed-call/public-contact'),
  adminGetMissedCallSettings: () =>
    request<import('../types/api').MissedCallSettingsDto>('/api/admin/missed-calls/settings'),
  adminUpdateMissedCallSettings: (payload: {
    enabled: boolean;
    clientBusinessPhone: string;
    bookingWebsiteUrl: string;
    smsTemplate: string;
    whatsappTemplate: string;
    sendSms: boolean;
    sendWhatsapp: boolean;
    cooldownMinutes: number;
  }) =>
    request<import('../types/api').MissedCallSettingsDto>('/api/admin/missed-calls/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  adminGetMissedCallEvents: () =>
    request<import('../types/api').MissedCallEventDto[]>('/api/admin/missed-calls/events'),
  adminTriggerMissedCall: (payload: {
    callerPhone: string;
    callerName?: string;
    targetVehicleSlug?: string;
    bypassCooldown: boolean;
  }) =>
    request<import('../types/api').MissedCallWebhookResponse>('/api/admin/missed-calls/trigger', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
