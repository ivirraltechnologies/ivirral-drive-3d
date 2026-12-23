package com.ivirral.drive.service;

import com.ivirral.drive.dto.ApiDtos.*;
import com.ivirral.drive.exception.ApiException;
import com.ivirral.drive.model.*;
import com.ivirral.drive.model.enums.*;
import com.ivirral.drive.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class AdminService {

    private static final DateTimeFormatter MONTH_FMT = DateTimeFormatter.ofPattern("MMM yyyy").withZone(ZoneId.of("Asia/Kolkata"));

    private final VehicleRepository vehicleRepository;
    private final BookingRepository bookingRepository;
    private final PaymentRepository paymentRepository;
    private final UserRepository userRepository;
    private final MaintenanceRecordRepository maintenanceRepository;
    private final NotificationLogRepository notificationLogRepository;
    private final BookingService bookingService;
    private final PaymentService paymentService;
    private final StorageService storageService;
    private final NotificationService notificationService;
    private final DtoMapper mapper;

    public AdminService(
            VehicleRepository vehicleRepository,
            BookingRepository bookingRepository,
            PaymentRepository paymentRepository,
            UserRepository userRepository,
            MaintenanceRecordRepository maintenanceRepository,
            NotificationLogRepository notificationLogRepository,
            BookingService bookingService,
            PaymentService paymentService,
            StorageService storageService,
            NotificationService notificationService,
            DtoMapper mapper) {
        this.vehicleRepository = vehicleRepository;
        this.bookingRepository = bookingRepository;
        this.paymentRepository = paymentRepository;
        this.userRepository = userRepository;
        this.maintenanceRepository = maintenanceRepository;
        this.notificationLogRepository = notificationLogRepository;
        this.bookingService = bookingService;
        this.paymentService = paymentService;
        this.storageService = storageService;
        this.notificationService = notificationService;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public AnalyticsDto getAnalytics() {
        List<Booking> allBookings = bookingRepository.findAllDetailed();
        List<Payment> allPayments = paymentRepository.findAllDetailed();

        BigDecimal captured = allPayments.stream()
            .filter(p -> p.getStatus() == PaymentStatus.CAPTURED || p.getStatus() == PaymentStatus.PARTIALLY_REFUNDED)
            .map(p -> p.getAmount().subtract(p.getRefundAmount()))
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal pendingReceivables = allBookings.stream()
            .filter(b -> b.getStatus() == BookingStatus.PENDING_PAYMENT || b.getStatus() == BookingStatus.PENDING_APPROVAL || b.getStatus() == BookingStatus.CONFIRMED)
            .map(b -> b.getTotalAmount().subtract(b.getPaidAmount()).max(BigDecimal.ZERO))
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        long totalVehicles = vehicleRepository.count();
        long avail = vehicleRepository.countByStatus(VehicleStatus.AVAILABLE);
        long booked = vehicleRepository.countByStatus(VehicleStatus.BOOKED);
        long maint = vehicleRepository.countByStatus(VehicleStatus.MAINTENANCE);
        double util = totalVehicles == 0 ? 0.0 : BigDecimal.valueOf((booked * 100.0) / totalVehicles).setScale(1, RoundingMode.HALF_UP).doubleValue();

        long pendingBookings = allBookings.stream()
            .filter(b -> b.getStatus() == BookingStatus.PENDING_PAYMENT || b.getStatus() == BookingStatus.PENDING_APPROVAL)
            .count();
        long activeOrConfirmed = allBookings.stream()
            .filter(b -> b.getStatus() == BookingStatus.CONFIRMED || b.getStatus() == BookingStatus.ACTIVE)
            .count();
        long completed = allBookings.stream().filter(b -> b.getStatus() == BookingStatus.COMPLETED).count();
        long customers = userRepository.countByRole(Role.CUSTOMER);

        List<MonthlyRevenuePoint> monthly = computeMonthlyRevenue(allBookings);
        List<BookingDto> recent = bookingService.getAllBookingsForAdmin().stream().limit(8).toList();

        return new AnalyticsDto(
            captured, pendingReceivables,
            totalVehicles, avail, booked, maint, util,
            allBookings.size(), pendingBookings, activeOrConfirmed, completed,
            customers, monthly, recent
        );
    }

    @Transactional(readOnly = true)
    public RevenueReportDto getRevenueReport() {
        List<Booking> bookings = bookingRepository.findAllDetailed();
        List<Payment> payments = paymentRepository.findAllDetailed();
        List<MaintenanceRecord> maint = maintenanceRepository.findAllDetailed();

        BigDecimal gross = payments.stream()
            .filter(p -> p.getStatus() == PaymentStatus.CAPTURED || p.getStatus() == PaymentStatus.PARTIALLY_REFUNDED || p.getStatus() == PaymentStatus.REFUNDED)
            .map(Payment::getAmount)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal refunded = payments.stream()
            .map(Payment::getRefundAmount)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal maintCost = maint.stream()
            .map(MaintenanceRecord::getCost)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<Long, VehicleRevenuePoint> byVehicle = new LinkedHashMap<>();
        for (Vehicle v : vehicleRepository.findAllByOrderByShowroomOrderAscIdAsc()) {
            byVehicle.put(v.getId(), new VehicleRevenuePoint(v.getId(), v.getMake() + " " + v.getModel(), v.getCategory(), 0, BigDecimal.ZERO));
        }
        for (Booking b : bookings) {
            if (b.getStatus() == BookingStatus.CANCELLED || b.getStatus() == BookingStatus.REJECTED) continue;
            VehicleRevenuePoint cur = byVehicle.get(b.getVehicle().getId());
            if (cur != null) {
                byVehicle.put(cur.vehicleId(), new VehicleRevenuePoint(
                    cur.vehicleId(), cur.vehicleName(), cur.category(),
                    cur.bookings() + 1, cur.revenue().add(b.getPaidAmount())
                ));
            }
        }

        return new RevenueReportDto(
            gross, refunded, gross.subtract(refunded), maintCost,
            computeMonthlyRevenue(bookings),
            new ArrayList<>(byVehicle.values())
        );
    }

    @Transactional(readOnly = true)
    public List<CustomerSummaryDto> getCustomers() {
        List<Booking> allBookings = bookingRepository.findAllDetailed();
        return userRepository.findByRoleOrderByCreatedAtDesc(Role.CUSTOMER).stream()
            .map(u -> {
                List<Booking> mine = allBookings.stream().filter(b -> b.getUser().getId().equals(u.getId())).toList();
                BigDecimal paid = mine.stream().map(Booking::getPaidAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
                return new CustomerSummaryDto(
                    u.getId(), u.getFullName(), u.getEmail(), u.getPhone(),
                    u.getDrivingLicenseNumber(), u.getAddress(), mine.size(), paid, u.getCreatedAt()
                );
            })
            .toList();
    }

    @Transactional(readOnly = true)
    public List<MaintenanceDto> getAllMaintenance() {
        return maintenanceRepository.findAllDetailed().stream().map(mapper::toMaintenanceDto).toList();
    }

    @Transactional
    public MaintenanceDto createMaintenance(MaintenanceRequest req) {
        if (!req.endDate().isAfter(req.startDate())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_DATES", "End date must be after start date.");
        }
        Vehicle v = vehicleRepository.findByIdForUpdate(req.vehicleId())
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "VEHICLE_NOT_FOUND", "Vehicle not found."));

        MaintenanceRecord m = new MaintenanceRecord();
        m.setVehicle(v);
        m.setTitle(req.title().trim());
        m.setDescription(req.description());
        m.setStartDate(req.startDate());
        m.setEndDate(req.endDate());
        m.setCost(req.cost());
        m.setStatus(req.status());
        m.setPerformedBy(req.performedBy());
        MaintenanceRecord saved = maintenanceRepository.save(m);

        if (req.status() == MaintenanceStatus.IN_PROGRESS) {
            v.setStatus(VehicleStatus.MAINTENANCE);
            vehicleRepository.save(v);
        }
        return mapper.toMaintenanceDto(saved);
    }

    @Transactional
    public MaintenanceDto updateMaintenance(Long id, MaintenanceRequest req) {
        MaintenanceRecord m = maintenanceRepository.findById(id)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "MAINT_NOT_FOUND", "Maintenance record not found."));
        Vehicle v = vehicleRepository.findByIdForUpdate(req.vehicleId())
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "VEHICLE_NOT_FOUND", "Vehicle not found."));
        m.setVehicle(v);
        m.setTitle(req.title().trim());
        m.setDescription(req.description());
        m.setStartDate(req.startDate());
        m.setEndDate(req.endDate());
        m.setCost(req.cost());
        m.setStatus(req.status());
        m.setPerformedBy(req.performedBy());
        MaintenanceRecord saved = maintenanceRepository.save(m);

        if (req.status() == MaintenanceStatus.IN_PROGRESS) {
            v.setStatus(VehicleStatus.MAINTENANCE);
            vehicleRepository.save(v);
        } else if (req.status() == MaintenanceStatus.COMPLETED && v.getStatus() == VehicleStatus.MAINTENANCE) {
            boolean anyStillActive = !maintenanceRepository
                .findByVehicleIdAndStatusIn(v.getId(), List.of(MaintenanceStatus.IN_PROGRESS)).isEmpty();
            if (!anyStillActive) {
                v.setStatus(VehicleStatus.AVAILABLE);
                vehicleRepository.save(v);
            }
        }
        return mapper.toMaintenanceDto(saved);
    }

    @Transactional
    public void deleteMaintenance(Long id) {
        maintenanceRepository.deleteById(id);
    }

    @Transactional(readOnly = true)
    public List<NotificationLogDto> getRecentNotifications() {
        return notificationLogRepository.findRecentDetailed().stream()
            .limit(100)
            .map(mapper::toNotificationDto)
            .toList();
    }

    public IntegrationsStatusResponse getIntegrationsStatus() {
        List<IntegrationStatusItem> items = List.of(
            new IntegrationStatusItem("MySQL 8 Database", true, "LIVE", "Connected via HikariCP + Flyway migrations"),
            new IntegrationStatusItem("Razorpay Payments", paymentService.isConfigured(),
                paymentService.isConfigured() ? "LIVE_API" : "UNCONFIGURED",
                paymentService.isConfigured()
                    ? "Razorpay Orders, HMAC-SHA256 verification & Refunds API active"
                    : "Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET (no fake payments issued)"),
            new IntegrationStatusItem("Asset Storage (Cloudinary)", storageService.isCloudinaryConfigured(),
                storageService.isCloudinaryConfigured() ? "CLOUDINARY" : "LOCAL_DISK_FALLBACK",
                storageService.isCloudinaryConfigured()
                    ? "Uploading vehicle images to Cloudinary CDN"
                    : "Saving uploaded images safely to local /uploads volume (set CLOUDINARY_* for CDN)"),
            new IntegrationStatusItem("Email (SMTP)", notificationService.isEmailConfigured(),
                notificationService.isEmailConfigured() ? "LIVE_SMTP" : "UNCONFIGURED",
                notificationService.isEmailConfigured()
                    ? "Dispatching booking & invoice alerts via SMTP"
                    : "Set MAIL_HOST, MAIL_USERNAME, MAIL_PASSWORD"),
            new IntegrationStatusItem("WhatsApp (Meta Cloud API)", notificationService.isWhatsappConfigured(),
                notificationService.isWhatsappConfigured() ? "LIVE_API" : "UNCONFIGURED",
                notificationService.isWhatsappConfigured()
                    ? "Sending real WhatsApp Cloud messages"
                    : "Set WHATSAPP_PHONE_NUMBER_ID & WHATSAPP_ACCESS_TOKEN"),
            new IntegrationStatusItem("SMS (Twilio)", notificationService.isSmsConfigured(),
                notificationService.isSmsConfigured() ? "LIVE_API" : "UNCONFIGURED",
                notificationService.isSmsConfigured()
                    ? "Sending real SMS alerts via Twilio"
                    : "Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER"),
            new IntegrationStatusItem("Missed-Call Auto-Reply",
                notificationService.isSmsConfigured() || notificationService.isWhatsappConfigured(),
                (notificationService.isSmsConfigured() && notificationService.isWhatsappConfigured())
                    ? "LIVE_SMS_WA"
                    : (notificationService.isSmsConfigured() || notificationService.isWhatsappConfigured())
                        ? "PARTIAL"
                        : "WEBHOOK_READY",
                "Webhooks active at /api/webhooks/missed-call (/twilio, /exotel); requires Twilio/WhatsApp keys for automated send")
        );
        Map<String, Boolean> flags = new LinkedHashMap<>();
        flags.put("razorpay", paymentService.isConfigured());
        flags.put("cloudinary", storageService.isCloudinaryConfigured());
        flags.put("email", notificationService.isEmailConfigured());
        flags.put("whatsapp", notificationService.isWhatsappConfigured());
        flags.put("sms", notificationService.isSmsConfigured());
        flags.put("missedCallAutoReply", notificationService.isSmsConfigured() || notificationService.isWhatsappConfigured());
        return new IntegrationsStatusResponse(items, flags);
    }

    private List<MonthlyRevenuePoint> computeMonthlyRevenue(List<Booking> bookings) {
        Map<String, BigDecimal> rev = new LinkedHashMap<>();
        Map<String, Long> cnt = new LinkedHashMap<>();
        bookings.stream()
            .sorted(Comparator.comparing(Booking::getCreatedAt))
            .forEach(b -> {
                if (b.getStatus() == BookingStatus.CANCELLED || b.getStatus() == BookingStatus.REJECTED) return;
                String m = MONTH_FMT.format(b.getCreatedAt());
                rev.merge(m, b.getPaidAmount(), BigDecimal::add);
                cnt.merge(m, 1L, Long::sum);
            });
        List<MonthlyRevenuePoint> out = new ArrayList<>();
        rev.forEach((m, r) -> out.add(new MonthlyRevenuePoint(m, r, cnt.getOrDefault(m, 0L))));
        return out;
    }
}
