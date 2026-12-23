export type Role = 'CUSTOMER' | 'ADMIN' | 'FLEET_MANAGER';
export type VehicleStatus = 'AVAILABLE' | 'BOOKED' | 'MAINTENANCE';
export type BookingStatus =
  | 'PENDING_PAYMENT'
  | 'PENDING_APPROVAL'
  | 'CONFIRMED'
  | 'ACTIVE'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'REJECTED';
export type DriveType = 'SELF_DRIVE' | 'CHAUFFEUR';
export type PaymentPlan = 'ADVANCE_30' | 'FULL';
export type PaymentStatus =
  | 'CREATED'
  | 'PENDING_GATEWAY_CONFIG'
  | 'CAPTURED'
  | 'FAILED'
  | 'REFUNDED'
  | 'PARTIALLY_REFUNDED';
export type MaintenanceStatus = 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED';
export type NotificationChannel = 'EMAIL' | 'WHATSAPP' | 'SMS';
export type NotificationStatus = 'SENT' | 'SKIPPED_UNCONFIGURED' | 'FAILED';

export interface UserDto {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  role: Role;
  drivingLicenseNumber?: string | null;
  address?: string | null;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: UserDto;
}

export interface ColorOptionDto {
  name: string;
  hex: string;
}

export interface VehicleDto {
  id: number;
  slug: string;
  make: string;
  model: string;
  variant: string;
  category: string;
  modelYear: number;
  registrationNumber: string;
  seatingCapacity: number;
  fuelType: string;
  transmission: string;
  engineSpec?: string | null;
  powerSpec?: string | null;
  torqueSpec?: string | null;
  mileageSpec?: string | null;
  luggageCapacity?: string | null;
  dailyRate: number;
  hourlyRate: number;
  chauffeurDailyFee: number;
  securityDeposit: number;
  status: VehicleStatus;
  featuredInShowroom: boolean;
  showroomOrder: number;
  defaultColorName: string;
  defaultColorHex: string;
  availableColors: ColorOptionDto[];
  model3dUrl?: string | null;
  model3dIsPlaceholder: boolean;
  primaryImageUrl: string;
  galleryImages: string[];
  highlights: string[];
  locationCity: string;
  description?: string | null;
  updatedAt: string;
}

export interface VehicleUpsertRequest {
  make: string;
  model: string;
  variant: string;
  category: string;
  modelYear: number;
  registrationNumber: string;
  seatingCapacity: number;
  fuelType: string;
  transmission: string;
  engineSpec?: string;
  powerSpec?: string;
  torqueSpec?: string;
  mileageSpec?: string;
  luggageCapacity?: string;
  dailyRate: number;
  hourlyRate: number;
  chauffeurDailyFee: number;
  securityDeposit: number;
  status: VehicleStatus;
  featuredInShowroom: boolean;
  showroomOrder: number;
  defaultColorName: string;
  defaultColorHex: string;
  availableColors: ColorOptionDto[];
  model3dUrl?: string;
  model3dIsPlaceholder: boolean;
  primaryImageUrl: string;
  galleryImages: string[];
  highlights: string[];
  locationCity: string;
  description?: string;
}

export interface AvailabilityResponse {
  vehicleId: number;
  available: boolean;
  currentStatus: VehicleStatus;
  reason: string;
  conflictType?: string | null;
  conflictStart?: string | null;
  conflictEnd?: string | null;
}

export interface QuoteResponse {
  vehicleId: number;
  vehicleName: string;
  durationHours: number;
  rentalDays: number;
  hourlyApplied: boolean;
  baseAmount: number;
  chauffeurFee: number;
  subtotal: number;
  gstRate: number;
  gstAmount: number;
  securityDeposit: number;
  totalAmount: number;
  paymentPlan: PaymentPlan;
  payableNowAmount: number;
  currency: string;
}

export interface NotificationLogDto {
  id: number;
  bookingReference?: string | null;
  channel: NotificationChannel;
  recipient: string;
  subject?: string | null;
  messagePreview?: string | null;
  status: NotificationStatus;
  providerResponse?: string | null;
  createdAt: string;
}

export interface PaymentDto {
  id: number;
  bookingId: number;
  bookingReference: string;
  customerName: string;
  vehicleName: string;
  gateway: string;
  gatewayOrderId?: string | null;
  gatewayPaymentId?: string | null;
  amount: number;
  currency: string;
  paymentType: string;
  status: PaymentStatus;
  refundAmount: number;
  refundId?: string | null;
  refundReason?: string | null;
  failureReason?: string | null;
  createdAt: string;
}

export interface BookingDto {
  id: number;
  bookingReference: string;
  userId: number;
  vehicleId: number;
  vehicleName: string;
  vehicleSlug: string;
  vehicleImageUrl: string;
  vehicleRegistration: string;
  pickupLocation: string;
  dropoffLocation: string;
  pickupDateTime: string;
  returnDateTime: string;
  adultsCount: number;
  childrenCount: number;
  driveType: DriveType;
  selectedColorName?: string | null;
  selectedColorHex?: string | null;
  customerFullName: string;
  customerEmail: string;
  customerPhone: string;
  drivingLicenseNumber?: string | null;
  specialRequests?: string | null;
  rentalDays: number;
  baseAmount: number;
  chauffeurFee: number;
  gstAmount: number;
  securityDeposit: number;
  totalAmount: number;
  payableNowAmount: number;
  paidAmount: number;
  paymentPlan: PaymentPlan;
  status: BookingStatus;
  cancellationReason?: string | null;
  adminNotes?: string | null;
  createdAt: string;
  updatedAt: string;
  notifications: NotificationLogDto[];
  payments: PaymentDto[];
}

export interface RazorpayConfigStatus {
  configured: boolean;
  keyId?: string | null;
  currency: string;
  message: string;
}

export interface RazorpayOrderResponse {
  bookingReference: string;
  orderId: string;
  keyId: string;
  amountPaise: number;
  amountInr: number;
  currency: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
}

export interface MaintenanceDto {
  id: number;
  vehicleId: number;
  vehicleName: string;
  registrationNumber: string;
  title: string;
  description?: string | null;
  startDate: string;
  endDate: string;
  cost: number;
  status: MaintenanceStatus;
  performedBy?: string | null;
  createdAt: string;
}

export interface MonthlyRevenuePoint {
  month: string;
  revenue: number;
  bookingCount: number;
}

export interface VehicleRevenuePoint {
  vehicleId: number;
  vehicleName: string;
  category: string;
  bookings: number;
  revenue: number;
}

export interface AnalyticsDto {
  totalCapturedRevenue: number;
  pendingReceivables: number;
  totalVehicles: number;
  availableVehicles: number;
  bookedVehicles: number;
  maintenanceVehicles: number;
  utilizationPercent: number;
  totalBookings: number;
  pendingBookings: number;
  activeOrConfirmedBookings: number;
  completedBookings: number;
  totalCustomers: number;
  monthlyRevenue: MonthlyRevenuePoint[];
  recentBookings: BookingDto[];
}

export interface RevenueReportDto {
  totalGrossRevenue: number;
  totalRefunded: number;
  netRevenue: number;
  totalMaintenanceCost: number;
  monthlyBreakdown: MonthlyRevenuePoint[];
  vehicleBreakdown: VehicleRevenuePoint[];
}

export interface CustomerSummaryDto {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  drivingLicenseNumber?: string | null;
  address?: string | null;
  totalBookings: number;
  totalPaid: number;
  createdAt: string;
}

export interface IntegrationStatusItem {
  name: string;
  configured: boolean;
  mode: string;
  details: string;
}

export interface IntegrationsStatusResponse {
  integrations: IntegrationStatusItem[];
  flags: Record<string, boolean>;
}

export interface PublicContactDto {
  businessPhone: string;
  bookingWebsiteUrl: string;
  autoReplyEnabled: boolean;
}

export interface MissedCallSettingsDto {
  enabled: boolean;
  clientBusinessPhone: string;
  bookingWebsiteUrl: string;
  smsTemplate: string;
  whatsappTemplate: string;
  sendSms: boolean;
  sendWhatsapp: boolean;
  cooldownMinutes: number;
  webhookSecretConfigured: boolean;
  smsProviderConfigured: boolean;
  whatsappProviderConfigured: boolean;
  updatedAt: string;
}

export interface MissedCallEventDto {
  id: number;
  callerPhone: string;
  callerName?: string | null;
  receiverPhone?: string | null;
  provider: string;
  externalCallId?: string | null;
  callStatus: string;
  bookingUrlSent: string;
  smsMessage?: string | null;
  whatsappMessage?: string | null;
  smsStatus: string;
  whatsappStatus: string;
  smsProviderResponse?: string | null;
  whatsappProviderResponse?: string | null;
  whatsappDirectUrl: string;
  smsDirectUrl: string;
  createdAt: string;
}

export interface MissedCallWebhookResponse {
  processed: boolean;
  reason: string;
  event?: MissedCallEventDto | null;
}
