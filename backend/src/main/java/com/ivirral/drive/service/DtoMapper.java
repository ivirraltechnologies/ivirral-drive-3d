package com.ivirral.drive.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ivirral.drive.dto.ApiDtos.*;
import com.ivirral.drive.model.*;
import org.springframework.stereotype.Component;

import java.util.Collections;
import java.util.List;

@Component
public class DtoMapper {

    private final ObjectMapper objectMapper;

    public DtoMapper(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public UserDto toUserDto(User u) {
        return new UserDto(
            u.getId(), u.getFullName(), u.getEmail(), u.getPhone(),
            u.getRole(), u.getDrivingLicenseNumber(), u.getAddress(), u.getCreatedAt()
        );
    }

    public VehicleDto toVehicleDto(Vehicle v) {
        return new VehicleDto(
            v.getId(),
            v.getSlug(),
            v.getMake(),
            v.getModel(),
            v.getVariant(),
            v.getCategory(),
            v.getModelYear(),
            v.getRegistrationNumber(),
            v.getSeatingCapacity(),
            v.getFuelType(),
            v.getTransmission(),
            v.getEngineSpec(),
            v.getPowerSpec(),
            v.getTorqueSpec(),
            v.getMileageSpec(),
            v.getLuggageCapacity(),
            v.getDailyRate(),
            v.getHourlyRate(),
            v.getChauffeurDailyFee(),
            v.getSecurityDeposit(),
            v.getStatus(),
            v.isFeaturedInShowroom(),
            v.getShowroomOrder(),
            v.getDefaultColorName(),
            v.getDefaultColorHex(),
            readList(v.getAvailableColorsJson(), new TypeReference<>() {}),
            v.getModel3dUrl(),
            v.isModel3dIsPlaceholder(),
            v.getPrimaryImageUrl(),
            readList(v.getGalleryImagesJson(), new TypeReference<>() {}),
            readList(v.getHighlightsJson(), new TypeReference<>() {}),
            v.getLocationCity(),
            v.getDescription(),
            v.getUpdatedAt()
        );
    }

    public NotificationLogDto toNotificationDto(NotificationLog n) {
        return new NotificationLogDto(
            n.getId(),
            n.getBooking() != null ? n.getBooking().getBookingReference() : null,
            n.getChannel(),
            n.getRecipient(),
            n.getSubject(),
            n.getMessagePreview(),
            n.getStatus(),
            n.getProviderResponse(),
            n.getCreatedAt()
        );
    }

    public PaymentDto toPaymentDto(Payment p) {
        Booking b = p.getBooking();
        return new PaymentDto(
            p.getId(),
            b.getId(),
            b.getBookingReference(),
            b.getCustomerFullName(),
            b.getVehicle().getMake() + " " + b.getVehicle().getModel(),
            p.getGateway(),
            p.getGatewayOrderId(),
            p.getGatewayPaymentId(),
            p.getAmount(),
            p.getCurrency(),
            p.getPaymentType(),
            p.getStatus(),
            p.getRefundAmount(),
            p.getRefundId(),
            p.getRefundReason(),
            p.getFailureReason(),
            p.getCreatedAt()
        );
    }

    public BookingDto toBookingDto(Booking b, List<NotificationLog> notifications, List<Payment> payments) {
        Vehicle v = b.getVehicle();
        return new BookingDto(
            b.getId(),
            b.getBookingReference(),
            b.getUser().getId(),
            v.getId(),
            v.getMake() + " " + v.getModel(),
            v.getSlug(),
            v.getPrimaryImageUrl(),
            v.getRegistrationNumber(),
            b.getPickupLocation(),
            b.getDropoffLocation(),
            b.getPickupDateTime(),
            b.getReturnDateTime(),
            b.getAdultsCount(),
            b.getChildrenCount(),
            b.getDriveType(),
            b.getSelectedColorName(),
            b.getSelectedColorHex(),
            b.getCustomerFullName(),
            b.getCustomerEmail(),
            b.getCustomerPhone(),
            b.getDrivingLicenseNumber(),
            b.getSpecialRequests(),
            b.getRentalDays(),
            b.getBaseAmount(),
            b.getChauffeurFee(),
            b.getGstAmount(),
            b.getSecurityDeposit(),
            b.getTotalAmount(),
            b.getPayableNowAmount(),
            b.getPaidAmount(),
            b.getPaymentPlan(),
            b.getStatus(),
            b.getCancellationReason(),
            b.getAdminNotes(),
            b.getCreatedAt(),
            b.getUpdatedAt(),
            notifications == null ? Collections.emptyList() : notifications.stream().map(this::toNotificationDto).toList(),
            payments == null ? Collections.emptyList() : payments.stream().map(this::toPaymentDto).toList()
        );
    }

    public MaintenanceDto toMaintenanceDto(MaintenanceRecord m) {
        return new MaintenanceDto(
            m.getId(),
            m.getVehicle().getId(),
            m.getVehicle().getMake() + " " + m.getVehicle().getModel(),
            m.getVehicle().getRegistrationNumber(),
            m.getTitle(),
            m.getDescription(),
            m.getStartDate(),
            m.getEndDate(),
            m.getCost(),
            m.getStatus(),
            m.getPerformedBy(),
            m.getCreatedAt()
        );
    }

    public String writeJson(Object value) {
        if (value == null) return "[]";
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception ex) {
            return "[]";
        }
    }

    private <T> List<T> readList(String json, TypeReference<List<T>> typeRef) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        try {
            return objectMapper.readValue(json, typeRef);
        } catch (Exception ex) {
            return Collections.emptyList();
        }
    }
}
