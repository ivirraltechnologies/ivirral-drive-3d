package com.ivirral.drive.dto;

import com.ivirral.drive.model.enums.*;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;

public final class ApiDtos {
    private ApiDtos() {}

    // --- Auth ---
    public record RegisterRequest(
        @NotBlank @Size(max = 120) String fullName,
        @NotBlank @Email @Size(max = 160) String email,
        @NotBlank @Pattern(regexp = "^[+]?[0-9\\s-]{8,20}$", message = "Enter a valid phone number") String phone,
        @NotBlank @Size(min = 8, max = 100) String password,
        @Size(max = 64) String drivingLicenseNumber,
        @Size(max = 255) String address
    ) {}

    public record LoginRequest(
        @NotBlank @Email String email,
        @NotBlank String password
    ) {}

    public record UserDto(
        Long id,
        String fullName,
        String email,
        String phone,
        Role role,
        String drivingLicenseNumber,
        String address,
        Instant createdAt
    ) {}

    public record AuthResponse(
        String token,
        UserDto user
    ) {}

    // --- Vehicles ---
    public record ColorOptionDto(String name, String hex) {}

    public record VehicleDto(
        Long id,
        String slug,
        String make,
        String model,
        String variant,
        String category,
        Integer modelYear,
        String registrationNumber,
        Integer seatingCapacity,
        String fuelType,
        String transmission,
        String engineSpec,
        String powerSpec,
        String torqueSpec,
        String mileageSpec,
        String luggageCapacity,
        BigDecimal dailyRate,
        BigDecimal hourlyRate,
        BigDecimal chauffeurDailyFee,
        BigDecimal securityDeposit,
        VehicleStatus status,
        boolean featuredInShowroom,
        Integer showroomOrder,
        String defaultColorName,
        String defaultColorHex,
        List<ColorOptionDto> availableColors,
        String model3dUrl,
        boolean model3dIsPlaceholder,
        String primaryImageUrl,
        List<String> galleryImages,
        List<String> highlights,
        String locationCity,
        String description,
        Instant updatedAt
    ) {}

    public record VehicleUpsertRequest(
        @NotBlank String make,
        @NotBlank String model,
        @NotBlank String variant,
        @NotBlank String category,
        @NotNull @Min(2015) @Max(2030) Integer modelYear,
        @NotBlank String registrationNumber,
        @NotNull @Min(2) @Max(12) Integer seatingCapacity,
        @NotBlank String fuelType,
        @NotBlank String transmission,
        String engineSpec,
        String powerSpec,
        String torqueSpec,
        String mileageSpec,
        String luggageCapacity,
        @NotNull @DecimalMin("500.00") BigDecimal dailyRate,
        @NotNull @DecimalMin("50.00") BigDecimal hourlyRate,
        @NotNull @DecimalMin("0.00") BigDecimal chauffeurDailyFee,
        @NotNull @DecimalMin("0.00") BigDecimal securityDeposit,
        @NotNull VehicleStatus status,
        boolean featuredInShowroom,
        Integer showroomOrder,
        @NotBlank String defaultColorName,
        @NotBlank String defaultColorHex,
        List<ColorOptionDto> availableColors,
        String model3dUrl,
        boolean model3dIsPlaceholder,
        @NotBlank String primaryImageUrl,
        List<String> galleryImages,
        List<String> highlights,
        @NotBlank String locationCity,
        String description
    ) {}

    public record VehicleStatusUpdateRequest(@NotNull VehicleStatus status) {}

    // --- Availability & Quote ---
    public record AvailabilityCheckRequest(
        @NotNull Instant pickupDateTime,
        @NotNull Instant returnDateTime,
        @Min(1) @Max(12) Integer adultsCount,
        @Min(0) @Max(10) Integer childrenCount
    ) {}

    public record AvailabilityResponse(
        Long vehicleId,
        boolean available,
        VehicleStatus currentStatus,
        String reason,
        String conflictType,
        Instant conflictStart,
        Instant conflictEnd
    ) {}

    public record QuoteRequest(
        @NotNull Long vehicleId,
        @NotNull Instant pickupDateTime,
        @NotNull Instant returnDateTime,
        @NotNull DriveType driveType,
        @NotNull PaymentPlan paymentPlan
    ) {}

    public record QuoteResponse(
        Long vehicleId,
        String vehicleName,
        long durationHours,
        int rentalDays,
        boolean hourlyApplied,
        BigDecimal baseAmount,
        BigDecimal chauffeurFee,
        BigDecimal subtotal,
        BigDecimal gstRate,
        BigDecimal gstAmount,
        BigDecimal securityDeposit,
        BigDecimal totalAmount,
        PaymentPlan paymentPlan,
        BigDecimal payableNowAmount,
        String currency
    ) {}

    // --- Bookings ---
    public record CreateBookingRequest(
        @NotNull Long vehicleId,
        @NotBlank @Size(max = 160) String pickupLocation,
        @NotBlank @Size(max = 160) String dropoffLocation,
        @NotNull Instant pickupDateTime,
        @NotNull Instant returnDateTime,
        @NotNull @Min(1) @Max(12) Integer adultsCount,
        @NotNull @Min(0) @Max(10) Integer childrenCount,
        @NotNull DriveType driveType,
        String selectedColorName,
        String selectedColorHex,
        @NotBlank @Size(max = 120) String customerFullName,
        @NotBlank @Email @Size(max = 160) String customerEmail,
        @NotBlank @Size(max = 24) String customerPhone,
        @Size(max = 64) String drivingLicenseNumber,
        @Size(max = 1000) String specialRequests,
        @NotNull PaymentPlan paymentPlan
    ) {}

    public record CancelBookingRequest(@Size(max = 500) String reason) {}
    public record AdminBookingActionRequest(@Size(max = 500) String notes) {}
    public record AdminBookingStatusRequest(@NotNull BookingStatus status, String notes) {}

    public record NotificationLogDto(
        Long id,
        String bookingReference,
        NotificationChannel channel,
        String recipient,
        String subject,
        String messagePreview,
        NotificationStatus status,
        String providerResponse,
        Instant createdAt
    ) {}

    public record PaymentDto(
        Long id,
        Long bookingId,
        String bookingReference,
        String customerName,
        String vehicleName,
        String gateway,
        String gatewayOrderId,
        String gatewayPaymentId,
        BigDecimal amount,
        String currency,
        String paymentType,
        PaymentStatus status,
        BigDecimal refundAmount,
        String refundId,
        String refundReason,
        String failureReason,
        Instant createdAt
    ) {}

    public record BookingDto(
        Long id,
        String bookingReference,
        Long userId,
        Long vehicleId,
        String vehicleName,
        String vehicleSlug,
        String vehicleImageUrl,
        String vehicleRegistration,
        String pickupLocation,
        String dropoffLocation,
        Instant pickupDateTime,
        Instant returnDateTime,
        Integer adultsCount,
        Integer childrenCount,
        DriveType driveType,
        String selectedColorName,
        String selectedColorHex,
        String customerFullName,
        String customerEmail,
        String customerPhone,
        String drivingLicenseNumber,
        String specialRequests,
        Integer rentalDays,
        BigDecimal baseAmount,
        BigDecimal chauffeurFee,
        BigDecimal gstAmount,
        BigDecimal securityDeposit,
        BigDecimal totalAmount,
        BigDecimal payableNowAmount,
        BigDecimal paidAmount,
        PaymentPlan paymentPlan,
        BookingStatus status,
        String cancellationReason,
        String adminNotes,
        Instant createdAt,
        Instant updatedAt,
        List<NotificationLogDto> notifications,
        List<PaymentDto> payments
    ) {}

    // --- Payments ---
    public record RazorpayConfigStatus(
        boolean configured,
        String keyId,
        String currency,
        String message
    ) {}

    public record RazorpayOrderRequest(@NotBlank String bookingReference) {}

    public record RazorpayOrderResponse(
        String bookingReference,
        String orderId,
        String keyId,
        long amountPaise,
        BigDecimal amountInr,
        String currency,
        String customerName,
        String customerEmail,
        String customerPhone
    ) {}

    public record RazorpayVerifyRequest(
        @NotBlank String bookingReference,
        @NotBlank String razorpayOrderId,
        @NotBlank String razorpayPaymentId,
        @NotBlank String razorpaySignature
    ) {}

    public record RefundRequest(
        @DecimalMin("1.00") BigDecimal amount,
        @Size(max = 500) String reason
    ) {}

    // --- Maintenance ---
    public record MaintenanceRequest(
        @NotNull Long vehicleId,
        @NotBlank @Size(max = 160) String title,
        String description,
        @NotNull Instant startDate,
        @NotNull Instant endDate,
        @NotNull @DecimalMin("0.00") BigDecimal cost,
        @NotNull MaintenanceStatus status,
        String performedBy
    ) {}

    public record MaintenanceDto(
        Long id,
        Long vehicleId,
        String vehicleName,
        String registrationNumber,
        String title,
        String description,
        Instant startDate,
        Instant endDate,
        BigDecimal cost,
        MaintenanceStatus status,
        String performedBy,
        Instant createdAt
    ) {}

    // --- Admin Analytics & Customers ---
    public record MonthlyRevenuePoint(String month, BigDecimal revenue, long bookingCount) {}
    public record VehicleRevenuePoint(Long vehicleId, String vehicleName, String category, long bookings, BigDecimal revenue) {}

    public record AnalyticsDto(
        BigDecimal totalCapturedRevenue,
        BigDecimal pendingReceivables,
        long totalVehicles,
        long availableVehicles,
        long bookedVehicles,
        long maintenanceVehicles,
        double utilizationPercent,
        long totalBookings,
        long pendingBookings,
        long activeOrConfirmedBookings,
        long completedBookings,
        long totalCustomers,
        List<MonthlyRevenuePoint> monthlyRevenue,
        List<BookingDto> recentBookings
    ) {}

    public record RevenueReportDto(
        BigDecimal totalGrossRevenue,
        BigDecimal totalRefunded,
        BigDecimal netRevenue,
        BigDecimal totalMaintenanceCost,
        List<MonthlyRevenuePoint> monthlyBreakdown,
        List<VehicleRevenuePoint> vehicleBreakdown
    ) {}

    public record CustomerSummaryDto(
        Long id,
        String fullName,
        String email,
        String phone,
        String drivingLicenseNumber,
        String address,
        long totalBookings,
        BigDecimal totalPaid,
        Instant createdAt
    ) {}

    public record IntegrationStatusItem(
        String name,
        boolean configured,
        String mode,
        String details
    ) {}

    public record IntegrationsStatusResponse(
        List<IntegrationStatusItem> integrations,
        Map<String, Boolean> flags
    ) {}

    public record FileUploadResponse(
        String url,
        String storageProvider,
        String originalFilename,
        long sizeBytes
    ) {}

    // --- Missed-Call Auto-Reply ---
    public record PublicContactDto(
        String businessPhone,
        String bookingWebsiteUrl,
        boolean autoReplyEnabled
    ) {}

    public record MissedCallSettingsDto(
        boolean enabled,
        String clientBusinessPhone,
        String bookingWebsiteUrl,
        String smsTemplate,
        String whatsappTemplate,
        boolean sendSms,
        boolean sendWhatsapp,
        Integer cooldownMinutes,
        boolean webhookSecretConfigured,
        boolean smsProviderConfigured,
        boolean whatsappProviderConfigured,
        Instant updatedAt
    ) {}

    public record MissedCallSettingsUpdateRequest(
        boolean enabled,
        @NotBlank @Size(max = 32) String clientBusinessPhone,
        @NotBlank @Size(max = 500) String bookingWebsiteUrl,
        @NotBlank @Size(max = 1000) String smsTemplate,
        @NotBlank @Size(max = 1500) String whatsappTemplate,
        boolean sendSms,
        boolean sendWhatsapp,
        @NotNull @Min(0) @Max(1440) Integer cooldownMinutes
    ) {}

    public record MissedCallTriggerRequest(
        @NotBlank @Size(max = 32) String callerPhone,
        @Size(max = 120) String callerName,
        @Size(max = 32) String receiverPhone,
        @Size(max = 40) String provider,
        @Size(max = 120) String externalCallId,
        @Size(max = 40) String callStatus,
        @Size(max = 120) String targetVehicleSlug,
        boolean bypassCooldown
    ) {}

    public record MissedCallEventDto(
        Long id,
        String callerPhone,
        String callerName,
        String receiverPhone,
        String provider,
        String externalCallId,
        String callStatus,
        String bookingUrlSent,
        String smsMessage,
        String whatsappMessage,
        String smsStatus,
        String whatsappStatus,
        String smsProviderResponse,
        String whatsappProviderResponse,
        String whatsappDirectUrl,
        String smsDirectUrl,
        Instant createdAt
    ) {}

    public record MissedCallWebhookResponse(
        boolean processed,
        String reason,
        MissedCallEventDto event
    ) {}
}
