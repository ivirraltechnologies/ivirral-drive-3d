package com.ivirral.drive.controller;

import com.ivirral.drive.dto.ApiDtos.*;
import com.ivirral.drive.service.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;
    private final VehicleService vehicleService;
    private final BookingService bookingService;
    private final PaymentService paymentService;
    private final StorageService storageService;
    private final MissedCallService missedCallService;

    public AdminController(
            AdminService adminService,
            VehicleService vehicleService,
            BookingService bookingService,
            PaymentService paymentService,
            StorageService storageService,
            MissedCallService missedCallService) {
        this.adminService = adminService;
        this.vehicleService = vehicleService;
        this.bookingService = bookingService;
        this.paymentService = paymentService;
        this.storageService = storageService;
        this.missedCallService = missedCallService;
    }

    @GetMapping("/analytics")
    public AnalyticsDto analytics() {
        return adminService.getAnalytics();
    }

    @GetMapping("/integrations")
    public IntegrationsStatusResponse integrations() {
        return adminService.getIntegrationsStatus();
    }

    // --- Fleet / Vehicles ---
    @GetMapping("/vehicles")
    public List<VehicleDto> listVehicles() {
        return vehicleService.searchVehicles(null, null, null, null, null, null, null);
    }

    @PostMapping("/vehicles")
    @ResponseStatus(HttpStatus.CREATED)
    public VehicleDto createVehicle(@Valid @RequestBody VehicleUpsertRequest request) {
        return vehicleService.create(request);
    }

    @PutMapping("/vehicles/{id}")
    public VehicleDto updateVehicle(@PathVariable Long id, @Valid @RequestBody VehicleUpsertRequest request) {
        return vehicleService.update(id, request);
    }

    @PatchMapping("/vehicles/{id}/status")
    public VehicleDto updateVehicleStatus(@PathVariable Long id, @Valid @RequestBody VehicleStatusUpdateRequest request) {
        return vehicleService.updateStatus(id, request.status());
    }

    @DeleteMapping("/vehicles/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteVehicle(@PathVariable Long id) {
        vehicleService.delete(id);
    }

    @PostMapping(value = "/vehicles/{id}/upload-image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public VehicleDto uploadImage(@PathVariable Long id, @RequestPart("file") MultipartFile file) {
        FileUploadResponse uploaded = storageService.storeImage(file);
        return vehicleService.updateImage(id, uploaded.url());
    }

    @PostMapping(value = "/vehicles/{id}/upload-model", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public VehicleDto uploadModel(@PathVariable Long id, @RequestPart("file") MultipartFile file) {
        FileUploadResponse uploaded = storageService.storeModel3d(file);
        return vehicleService.updateModel3d(id, uploaded.url(), false);
    }

    // --- Bookings ---
    @GetMapping("/bookings")
    public List<BookingDto> listBookings() {
        return bookingService.getAllBookingsForAdmin();
    }

    @PostMapping("/bookings/{id}/approve")
    public BookingDto approve(@PathVariable Long id, @RequestBody(required = false) AdminBookingActionRequest req) {
        return bookingService.approveBooking(id, req == null ? null : req.notes());
    }

    @PostMapping("/bookings/{id}/reject")
    public BookingDto reject(@PathVariable Long id, @RequestBody(required = false) AdminBookingActionRequest req) {
        return bookingService.rejectBooking(id, req == null ? null : req.notes());
    }

    @PostMapping("/bookings/{id}/status")
    public BookingDto updateBookingStatus(@PathVariable Long id, @Valid @RequestBody AdminBookingStatusRequest req) {
        return bookingService.updateBookingStatus(id, req.status(), req.notes());
    }

    // --- Customers ---
    @GetMapping("/customers")
    public List<CustomerSummaryDto> customers() {
        return adminService.getCustomers();
    }

    // --- Payments & Refunds ---
    @GetMapping("/payments")
    public List<PaymentDto> payments() {
        return paymentService.getAllPayments();
    }

    @PostMapping("/payments/{id}/refund")
    public PaymentDto refund(@PathVariable Long id, @Valid @RequestBody RefundRequest request) {
        return paymentService.refundPayment(id, request);
    }

    // --- Maintenance ---
    @GetMapping("/maintenance")
    public List<MaintenanceDto> listMaintenance() {
        return adminService.getAllMaintenance();
    }

    @PostMapping("/maintenance")
    @ResponseStatus(HttpStatus.CREATED)
    public MaintenanceDto createMaintenance(@Valid @RequestBody MaintenanceRequest request) {
        return adminService.createMaintenance(request);
    }

    @PutMapping("/maintenance/{id}")
    public MaintenanceDto updateMaintenance(@PathVariable Long id, @Valid @RequestBody MaintenanceRequest request) {
        return adminService.updateMaintenance(id, request);
    }

    @DeleteMapping("/maintenance/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteMaintenance(@PathVariable Long id) {
        adminService.deleteMaintenance(id);
    }

    // --- Reports & Notifications ---
    @GetMapping("/reports/revenue")
    public RevenueReportDto revenueReport() {
        return adminService.getRevenueReport();
    }

    @GetMapping("/notifications")
    public List<NotificationLogDto> notifications() {
        return adminService.getRecentNotifications();
    }

    // --- Missed-Call Auto-Reply ---
    @GetMapping("/missed-calls/settings")
    public MissedCallSettingsDto getMissedCallSettings() {
        return missedCallService.getSettings();
    }

    @PutMapping("/missed-calls/settings")
    public MissedCallSettingsDto updateMissedCallSettings(@Valid @RequestBody MissedCallSettingsUpdateRequest request) {
        return missedCallService.updateSettings(request);
    }

    @GetMapping("/missed-calls/events")
    public List<MissedCallEventDto> listMissedCallEvents() {
        return missedCallService.getRecentEvents();
    }

    @PostMapping("/missed-calls/trigger")
    public MissedCallWebhookResponse triggerMissedCall(@Valid @RequestBody MissedCallTriggerRequest request) {
        MissedCallTriggerRequest manual = new MissedCallTriggerRequest(
            request.callerPhone(),
            request.callerName(),
            request.receiverPhone(),
            request.provider() == null || request.provider().isBlank() ? "MANUAL_ADMIN" : request.provider(),
            request.externalCallId(),
            "missed",
            request.targetVehicleSlug(),
            request.bypassCooldown()
        );
        return missedCallService.handleMissedCall(manual, request.bypassCooldown());
    }
}
