package com.ivirral.drive.service;

import com.ivirral.drive.dto.ApiDtos.*;
import com.ivirral.drive.exception.ApiException;
import com.ivirral.drive.model.*;
import com.ivirral.drive.model.enums.*;
import com.ivirral.drive.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.time.Year;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

@Service
public class BookingService {

    private static final Set<BookingStatus> BLOCKING_BOOKING_STATUSES = EnumSet.of(
        BookingStatus.PENDING_APPROVAL,
        BookingStatus.CONFIRMED,
        BookingStatus.ACTIVE
    );

    private static final Set<MaintenanceStatus> BLOCKING_MAINT_STATUSES = EnumSet.of(
        MaintenanceStatus.SCHEDULED,
        MaintenanceStatus.IN_PROGRESS
    );

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String REF_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    private final BookingRepository bookingRepository;
    private final VehicleRepository vehicleRepository;
    private final MaintenanceRecordRepository maintenanceRepository;
    private final NotificationLogRepository notificationLogRepository;
    private final PaymentRepository paymentRepository;
    private final NotificationService notificationService;
    private final DtoMapper mapper;
    private final BigDecimal gstRate;
    private final BigDecimal advancePct;
    private final long holdMinutes;

    public BookingService(
            BookingRepository bookingRepository,
            VehicleRepository vehicleRepository,
            MaintenanceRecordRepository maintenanceRepository,
            NotificationLogRepository notificationLogRepository,
            PaymentRepository paymentRepository,
            NotificationService notificationService,
            DtoMapper mapper,
            @Value("${app.booking.gst-rate:0.18}") BigDecimal gstRate,
            @Value("${app.booking.advance-percentage:0.30}") BigDecimal advancePct,
            @Value("${app.booking.pending-payment-hold-minutes:15}") long holdMinutes) {
        this.bookingRepository = bookingRepository;
        this.vehicleRepository = vehicleRepository;
        this.maintenanceRepository = maintenanceRepository;
        this.notificationLogRepository = notificationLogRepository;
        this.paymentRepository = paymentRepository;
        this.notificationService = notificationService;
        this.mapper = mapper;
        this.gstRate = gstRate;
        this.advancePct = advancePct;
        this.holdMinutes = holdMinutes;
    }

    @Transactional(readOnly = true)
    public AvailabilityResponse checkAvailability(Long vehicleId, AvailabilityCheckRequest req) {
        Vehicle v = vehicleRepository.findById(vehicleId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "VEHICLE_NOT_FOUND", "Vehicle not found."));
        return evaluateAvailability(v, req.pickupDateTime(), req.returnDateTime(), req.adultsCount(), req.childrenCount());
    }

    @Transactional(readOnly = true)
    public QuoteResponse calculateQuote(QuoteRequest req) {
        validateWindow(req.pickupDateTime(), req.returnDateTime());
        Vehicle v = vehicleRepository.findById(req.vehicleId())
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "VEHICLE_NOT_FOUND", "Vehicle not found."));
        return buildQuote(v, req.pickupDateTime(), req.returnDateTime(), req.driveType(), req.paymentPlan());
    }

    /**
     * Creates a booking atomically using a MySQL InnoDB PESSIMISTIC_WRITE lock on the Vehicle row.
     * Prevents concurrent double-booking race conditions and overlapping maintenance conflicts.
     */
    @Transactional
    public BookingDto createBooking(User currentUser, CreateBookingRequest req) {
        validateWindow(req.pickupDateTime(), req.returnDateTime());

        if (req.driveType() == DriveType.SELF_DRIVE &&
                (req.drivingLicenseNumber() == null || req.drivingLicenseNumber().isBlank())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "LICENSE_REQUIRED",
                "A valid driving license number is required for self-drive rentals.");
        }

        // Acquire row-level exclusive lock on the vehicle row inside the transaction
        Vehicle vehicle = vehicleRepository.findByIdForUpdate(req.vehicleId())
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "VEHICLE_NOT_FOUND", "Vehicle not found."));

        AvailabilityResponse avail = evaluateAvailability(
            vehicle, req.pickupDateTime(), req.returnDateTime(), req.adultsCount(), req.childrenCount());

        if (!avail.available()) {
            throw new ApiException(HttpStatus.CONFLICT, "VEHICLE_UNAVAILABLE", avail.reason());
        }

        QuoteResponse quote = buildQuote(vehicle, req.pickupDateTime(), req.returnDateTime(), req.driveType(), req.paymentPlan());

        Booking b = new Booking();
        b.setBookingReference(generateUniqueReference());
        b.setUser(currentUser);
        b.setVehicle(vehicle);
        b.setPickupLocation(req.pickupLocation().trim());
        b.setDropoffLocation(req.dropoffLocation().trim());
        b.setPickupDateTime(req.pickupDateTime());
        b.setReturnDateTime(req.returnDateTime());
        b.setAdultsCount(req.adultsCount());
        b.setChildrenCount(req.childrenCount());
        b.setDriveType(req.driveType());
        b.setSelectedColorName(req.selectedColorName() != null && !req.selectedColorName().isBlank()
            ? req.selectedColorName().trim() : vehicle.getDefaultColorName());
        b.setSelectedColorHex(req.selectedColorHex() != null && !req.selectedColorHex().isBlank()
            ? req.selectedColorHex().trim() : vehicle.getDefaultColorHex());
        b.setCustomerFullName(req.customerFullName().trim());
        b.setCustomerEmail(req.customerEmail().trim().toLowerCase());
        b.setCustomerPhone(req.customerPhone().trim());
        b.setDrivingLicenseNumber(req.drivingLicenseNumber() == null ? null : req.drivingLicenseNumber().trim().toUpperCase());
        b.setSpecialRequests(req.specialRequests());
        b.setRentalDays(quote.rentalDays());
        b.setBaseAmount(quote.baseAmount());
        b.setChauffeurFee(quote.chauffeurFee());
        b.setGstAmount(quote.gstAmount());
        b.setSecurityDeposit(quote.securityDeposit());
        b.setTotalAmount(quote.totalAmount());
        b.setPayableNowAmount(quote.payableNowAmount());
        b.setPaidAmount(BigDecimal.ZERO);
        b.setPaymentPlan(req.paymentPlan());
        b.setStatus(BookingStatus.PENDING_PAYMENT);

        Booking saved = bookingRepository.saveAndFlush(b);

        String message = String.format(
            "Your reservation %s for %s %s (%s to %s) has been created with status PENDING_PAYMENT. Total: INR %s (Payable now: INR %s). Complete payment via Razorpay to confirm.",
            saved.getBookingReference(), vehicle.getMake(), vehicle.getModel(),
            saved.getPickupDateTime(), saved.getReturnDateTime(),
            saved.getTotalAmount().toPlainString(), saved.getPayableNowAmount().toPlainString()
        );
        notificationService.notifyBookingEvent(saved, "IVIRRAL DRIVE Reservation Created — " + saved.getBookingReference(), message);

        return toDetailedDto(saved);
    }

    @Transactional(readOnly = true)
    public List<BookingDto> getMyBookings(User user) {
        return bookingRepository.findByUserIdDetailed(user.getId()).stream()
            .map(this::toDetailedDto)
            .toList();
    }

    @Transactional(readOnly = true)
    public BookingDto getBookingByReference(String ref, User user) {
        Booking b = bookingRepository.findDetailedByBookingReference(ref)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "BOOKING_NOT_FOUND", "Booking not found: " + ref));
        assertAccess(b, user);
        return toDetailedDto(b);
    }

    @Transactional(readOnly = true)
    public Booking getAuthorizedBookingEntity(String ref, User user) {
        Booking b = bookingRepository.findDetailedByBookingReference(ref)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "BOOKING_NOT_FOUND", "Booking not found: " + ref));
        assertAccess(b, user);
        return b;
    }

    @Transactional
    public BookingDto cancelBooking(String ref, User user, String reason) {
        Booking b = bookingRepository.findDetailedByBookingReference(ref)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "BOOKING_NOT_FOUND", "Booking not found: " + ref));
        assertAccess(b, user);

        if (b.getStatus() == BookingStatus.CANCELLED || b.getStatus() == BookingStatus.COMPLETED || b.getStatus() == BookingStatus.REJECTED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "CANNOT_CANCEL",
                "Booking in status " + b.getStatus() + " cannot be cancelled.");
        }
        b.setStatus(BookingStatus.CANCELLED);
        b.setCancellationReason(reason == null || reason.isBlank() ? "Cancelled by customer" : reason.trim());
        Booking saved = bookingRepository.save(b);

        // If vehicle status was BOOKED only due to active trip and no active bookings remain, restore AVAILABLE
        syncVehicleStatusAfterBookingChange(saved.getVehicle());

        notificationService.notifyBookingEvent(
            saved,
            "IVIRRAL DRIVE Booking Cancelled — " + saved.getBookingReference(),
            "Reservation " + saved.getBookingReference() + " has been cancelled. Reason: " + saved.getCancellationReason()
        );
        return toDetailedDto(saved);
    }

    @Transactional(readOnly = true)
    public List<BookingDto> getAllBookingsForAdmin() {
        return bookingRepository.findAllDetailed().stream().map(this::toDetailedDto).toList();
    }

    @Transactional
    public BookingDto approveBooking(Long id, String notes) {
        Booking b = bookingRepository.findDetailedById(id)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "BOOKING_NOT_FOUND", "Booking not found."));
        if (b.getStatus() != BookingStatus.PENDING_APPROVAL && b.getStatus() != BookingStatus.PENDING_PAYMENT) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_TRANSITION",
                "Only pending bookings can be approved. Current status: " + b.getStatus());
        }
        b.setStatus(BookingStatus.CONFIRMED);
        if (notes != null && !notes.isBlank()) b.setAdminNotes(notes.trim());
        Booking saved = bookingRepository.save(b);
        notificationService.notifyBookingEvent(
            saved,
            "IVIRRAL DRIVE Booking Confirmed — " + saved.getBookingReference(),
            "Your booking " + saved.getBookingReference() + " for " + saved.getVehicle().getMake() + " " + saved.getVehicle().getModel() + " has been approved and confirmed."
        );
        return toDetailedDto(saved);
    }

    @Transactional
    public BookingDto rejectBooking(Long id, String notes) {
        Booking b = bookingRepository.findDetailedById(id)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "BOOKING_NOT_FOUND", "Booking not found."));
        if (b.getStatus() == BookingStatus.COMPLETED || b.getStatus() == BookingStatus.CANCELLED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_TRANSITION",
                "Cannot reject a booking in status " + b.getStatus());
        }
        b.setStatus(BookingStatus.REJECTED);
        b.setAdminNotes(notes == null || notes.isBlank() ? "Rejected by fleet operations" : notes.trim());
        Booking saved = bookingRepository.save(b);
        syncVehicleStatusAfterBookingChange(saved.getVehicle());
        notificationService.notifyBookingEvent(
            saved,
            "IVIRRAL DRIVE Booking Update — " + saved.getBookingReference(),
            "Your booking request " + saved.getBookingReference() + " could not be approved. Notes: " + saved.getAdminNotes()
        );
        return toDetailedDto(saved);
    }

    @Transactional
    public BookingDto updateBookingStatus(Long id, BookingStatus status, String notes) {
        Booking b = bookingRepository.findDetailedById(id)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "BOOKING_NOT_FOUND", "Booking not found."));
        b.setStatus(status);
        if (notes != null && !notes.isBlank()) b.setAdminNotes(notes.trim());
        Booking saved = bookingRepository.save(b);

        if (status == BookingStatus.ACTIVE) {
            saved.getVehicle().setStatus(VehicleStatus.BOOKED);
            vehicleRepository.save(saved.getVehicle());
        } else if (status == BookingStatus.COMPLETED || status == BookingStatus.CANCELLED || status == BookingStatus.REJECTED) {
            syncVehicleStatusAfterBookingChange(saved.getVehicle());
        }
        return toDetailedDto(saved);
    }

    public AvailabilityResponse evaluateAvailability(
            Vehicle v, Instant pickup, Instant ret, Integer adults, Integer children) {
        if (pickup == null || ret == null || !ret.isAfter(pickup)) {
            return new AvailabilityResponse(v.getId(), false, v.getStatus(),
                "Return date/time must be after pickup date/time.", "INVALID_WINDOW", null, null);
        }

        int totalPassengers = (adults == null ? 1 : adults) + (children == null ? 0 : children);
        if (totalPassengers > v.getSeatingCapacity()) {
            return new AvailabilityResponse(v.getId(), false, v.getStatus(),
                "Passenger count (" + totalPassengers + ") exceeds this vehicle's seating capacity of " + v.getSeatingCapacity() + ".",
                "CAPACITY_EXCEEDED", null, null);
        }

        if (v.getStatus() == VehicleStatus.MAINTENANCE) {
            return new AvailabilityResponse(v.getId(), false, v.getStatus(),
                "This vehicle is currently under maintenance and unavailable for booking.",
                "VEHICLE_MAINTENANCE", null, null);
        }

        List<MaintenanceRecord> maintConflicts = maintenanceRepository.findOverlappingMaintenance(
            v.getId(), pickup, ret, BLOCKING_MAINT_STATUSES);
        if (!maintConflicts.isEmpty()) {
            MaintenanceRecord m = maintConflicts.getFirst();
            return new AvailabilityResponse(v.getId(), false, v.getStatus(),
                "Scheduled maintenance (" + m.getTitle() + ") overlaps your selected dates.",
                "MAINTENANCE_OVERLAP", m.getStartDate(), m.getEndDate());
        }

        Instant holdCutoff = Instant.now().minus(Duration.ofMinutes(holdMinutes));
        List<Booking> bookingConflicts = bookingRepository.findOverlappingBookings(
            v.getId(), pickup, ret, BLOCKING_BOOKING_STATUSES, holdCutoff);
        if (!bookingConflicts.isEmpty()) {
            Booking c = bookingConflicts.getFirst();
            return new AvailabilityResponse(v.getId(), false, v.getStatus(),
                "Already reserved during your selected window (ref " + c.getBookingReference() + ").",
                "BOOKING_OVERLAP", c.getPickupDateTime(), c.getReturnDateTime());
        }

        return new AvailabilityResponse(v.getId(), true, v.getStatus(),
            "Vehicle is available for your selected itinerary.", null, null, null);
    }

    public QuoteResponse buildQuote(Vehicle v, Instant pickup, Instant ret, DriveType driveType, PaymentPlan plan) {
        long minutes = Duration.between(pickup, ret).toMinutes();
        long hours = Math.max(1, (long) Math.ceil(minutes / 60.0));
        int days = Math.max(1, (int) Math.ceil(hours / 24.0));
        boolean hourlyApplied = false;

        BigDecimal baseAmount;
        if (hours < 24) {
            BigDecimal hourlyTotal = v.getHourlyRate().multiply(BigDecimal.valueOf(hours));
            if (hourlyTotal.compareTo(v.getDailyRate()) < 0) {
                baseAmount = hourlyTotal;
                hourlyApplied = true;
            } else {
                baseAmount = v.getDailyRate();
            }
        } else {
            baseAmount = v.getDailyRate().multiply(BigDecimal.valueOf(days));
        }

        BigDecimal chauffeurFee = driveType == DriveType.CHAUFFEUR
            ? v.getChauffeurDailyFee().multiply(BigDecimal.valueOf(days))
            : BigDecimal.ZERO;

        BigDecimal subtotal = money(baseAmount.add(chauffeurFee));
        BigDecimal gstAmount = money(subtotal.multiply(gstRate));
        BigDecimal deposit = money(v.getSecurityDeposit());
        BigDecimal totalAmount = money(subtotal.add(gstAmount).add(deposit));

        BigDecimal payableNow = plan == PaymentPlan.ADVANCE_30
            ? money(subtotal.add(gstAmount).multiply(advancePct).add(deposit))
            : totalAmount;

        return new QuoteResponse(
            v.getId(),
            v.getMake() + " " + v.getModel(),
            hours,
            days,
            hourlyApplied,
            money(baseAmount),
            money(chauffeurFee),
            subtotal,
            gstRate,
            gstAmount,
            deposit,
            totalAmount,
            plan,
            payableNow,
            "INR"
        );
    }

    private void syncVehicleStatusAfterBookingChange(Vehicle v) {
        if (v.getStatus() == VehicleStatus.MAINTENANCE) return;
        Instant now = Instant.now();
        boolean hasActiveNow = !bookingRepository.findOverlappingBookings(
            v.getId(), now, now.plus(Duration.ofMinutes(1)),
            EnumSet.of(BookingStatus.ACTIVE), now
        ).isEmpty();
        v.setStatus(hasActiveNow ? VehicleStatus.BOOKED : VehicleStatus.AVAILABLE);
        vehicleRepository.save(v);
    }

    private void validateWindow(Instant pickup, Instant ret) {
        if (pickup == null || ret == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_DATES", "Pickup and return date/time are required.");
        }
        if (!ret.isAfter(pickup)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_DATES", "Return date/time must be after pickup date/time.");
        }
        if (Duration.between(pickup, ret).toMinutes() < 60) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "MIN_DURATION", "Minimum booking duration is 1 hour.");
        }
    }

    private void assertAccess(Booking b, User user) {
        boolean isStaff = user.getRole() == Role.ADMIN || user.getRole() == Role.FLEET_MANAGER;
        if (!isStaff && !b.getUser().getId().equals(user.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "You do not have access to this booking.");
        }
    }

    private BookingDto toDetailedDto(Booking b) {
        List<NotificationLog> logs = notificationLogRepository.findByBookingIdOrderByCreatedAtDesc(b.getId());
        List<Payment> payments = paymentRepository.findByBookingIdOrderByCreatedAtDesc(b.getId());
        return mapper.toBookingDto(b, logs, payments);
    }

    private String generateUniqueReference() {
        String year = String.valueOf(Year.now().getValue());
        for (int attempt = 0; attempt < 20; attempt++) {
            StringBuilder sb = new StringBuilder("IVD-").append(year).append('-');
            for (int i = 0; i < 6; i++) {
                sb.append(REF_CHARS.charAt(RANDOM.nextInt(REF_CHARS.length())));
            }
            String ref = sb.toString();
            if (bookingRepository.findByBookingReference(ref).isEmpty()) {
                return ref;
            }
        }
        throw new IllegalStateException("Could not generate unique booking reference");
    }

    private BigDecimal money(BigDecimal v) {
        return v.setScale(2, RoundingMode.HALF_UP);
    }
}
