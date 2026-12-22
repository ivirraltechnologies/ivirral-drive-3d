package com.ivirral.drive.config;

import com.ivirral.drive.model.*;
import com.ivirral.drive.model.enums.*;
import com.ivirral.drive.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Component
public class DataSeeder implements ApplicationRunner {

    private final UserRepository userRepository;
    private final VehicleRepository vehicleRepository;
    private final BookingRepository bookingRepository;
    private final PaymentRepository paymentRepository;
    private final MaintenanceRecordRepository maintenanceRepository;
    private final NotificationLogRepository notificationRepository;
    private final PasswordEncoder passwordEncoder;
    private final boolean seedDemoData;

    public DataSeeder(
            UserRepository userRepository,
            VehicleRepository vehicleRepository,
            BookingRepository bookingRepository,
            PaymentRepository paymentRepository,
            MaintenanceRecordRepository maintenanceRepository,
            NotificationLogRepository notificationRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.seed.demo-data:true}") boolean seedDemoData) {
        this.userRepository = userRepository;
        this.vehicleRepository = vehicleRepository;
        this.bookingRepository = bookingRepository;
        this.paymentRepository = paymentRepository;
        this.maintenanceRepository = maintenanceRepository;
        this.notificationRepository = notificationRepository;
        this.passwordEncoder = passwordEncoder;
        this.seedDemoData = seedDemoData;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        User admin = ensureUser(
            "Vikramaditya Rao", "admin@ivirraldrive.in", "+91 98200 10001",
            "Admin@Ivirral2026", Role.ADMIN, null, "Ivirral Drive HQ, Worli, Mumbai"
        );
        ensureUser(
            "Neha Kulkarni", "fleet@ivirraldrive.in", "+91 98200 10002",
            "Fleet@Ivirral2026", Role.FLEET_MANAGER, null, "Bengaluru Fleet Hub, Indiranagar"
        );
        User customer = ensureUser(
            "Arjun Mehta", "arjun.mehta@example.in", "+91 98765 43210",
            "Customer@2026", Role.CUSTOMER, "MH01-2021-0048219", "Bandra West, Mumbai 400050"
        );

        if (!seedDemoData) return;

        // Seed realistic historical booking & maintenance data once (idempotent)
        if (bookingRepository.count() == 0) {
            Vehicle thar = vehicleRepository.findBySlug("mahindra-thar-roxx").orElse(null);
            Vehicle innova = vehicleRepository.findBySlug("toyota-innova-crysta").orElse(null);
            Vehicle bmwX5 = vehicleRepository.findBySlug("bmw-x5-xdrive30d").orElse(null);
            Vehicle merc = vehicleRepository.findBySlug("mercedes-benz-e-class-lwb").orElse(null);
            Vehicle vellfire = vehicleRepository.findBySlug("toyota-vellfire-hybrid").orElse(null);
            Instant now = Instant.now();

            if (thar != null) {
                seedBooking("IVD-2026-HIST01", customer, thar, "Mumbai Airport (BOM T2)", "Lonavala Retreat",
                    now.minus(38, ChronoUnit.DAYS), now.minus(35, ChronoUnit.DAYS),
                    3, 1, DriveType.SELF_DRIVE, "Stealth Black", "#1c1f24",
                    "22500.00", "0.00", "4050.00", "15000.00", "41550.00", "41550.00", "41550.00",
                    PaymentPlan.FULL, BookingStatus.COMPLETED, "SEED_HIST_ORDER_01", "SEED_HIST_PAY_01");
            }
            if (innova != null) {
                seedBooking("IVD-2026-HIST02", customer, innova, "Kempegowda Airport (BLR)", "Coorg Plantation Estate",
                    now.minus(19, ChronoUnit.DAYS), now.minus(15, ChronoUnit.DAYS),
                    5, 2, DriveType.CHAUFFEUR, "Silver Metallic", "#9ea6b2",
                    "24800.00", "6400.00", "5616.00", "12000.00", "48816.00", "48816.00", "48816.00",
                    PaymentPlan.FULL, BookingStatus.COMPLETED, "SEED_HIST_ORDER_02", "SEED_HIST_PAY_02");
            }
            if (merc != null) {
                seedBooking("IVD-2026-HIST03", customer, merc, "Nariman Point, Mumbai", "Taj Lands End, Bandra",
                    now.minus(7, ChronoUnit.DAYS), now.minus(5, ChronoUnit.DAYS),
                    2, 0, DriveType.CHAUFFEUR, "High-Tech Silver", "#b2b8c2",
                    "37000.00", "5600.00", "7668.00", "40000.00", "90268.00", "90268.00", "90268.00",
                    PaymentPlan.FULL, BookingStatus.COMPLETED, "SEED_HIST_ORDER_03", "SEED_HIST_PAY_03");
            }
            if (bmwX5 != null) {
                seedBooking("IVD-2026-ACTV01", customer, bmwX5, "UB City, Bengaluru", "UB City, Bengaluru",
                    now.minus(1, ChronoUnit.DAYS), now.plus(2, ChronoUnit.DAYS),
                    4, 0, DriveType.SELF_DRIVE, "Dravit Grey", "#41454d",
                    "72000.00", "0.00", "12960.00", "50000.00", "134960.00", "75488.00", "75488.00",
                    PaymentPlan.ADVANCE_30, BookingStatus.ACTIVE, "SEED_ACTV_ORDER_01", "SEED_ACTV_PAY_01");
            }
            if (vellfire != null) {
                seedBooking("IVD-2026-PEND01", customer, vellfire, "IGI Airport (DEL T3)", "The Oberoi, Gurugram",
                    now.plus(6, ChronoUnit.DAYS), now.plus(8, ChronoUnit.DAYS),
                    4, 1, DriveType.CHAUFFEUR, "Jet Black", "#0d0f13",
                    "64000.00", "7000.00", "12780.00", "75000.00", "158780.00", "158780.00", "0.00",
                    PaymentPlan.FULL, BookingStatus.PENDING_APPROVAL, null, null);
            }
        }

        if (maintenanceRepository.count() == 0) {
            vehicleRepository.findBySlug("audi-q7-technology").ifPresent(audi -> {
                MaintenanceRecord m = new MaintenanceRecord();
                m.setVehicle(audi);
                m.setTitle("15,000 km Precision Service & Brake Calibration");
                m.setDescription("OEM fluid replacement, ceramic brake pad inspection, Quattro drivetrain diagnostics, and studio detailing.");
                m.setStartDate(Instant.now().minus(1, ChronoUnit.DAYS));
                m.setEndDate(Instant.now().plus(4, ChronoUnit.DAYS));
                m.setCost(new BigDecimal("42500.00"));
                m.setStatus(MaintenanceStatus.IN_PROGRESS);
                m.setPerformedBy("Audi Pune Authorized Service");
                maintenanceRepository.save(m);
            });
            vehicleRepository.findBySlug("toyota-fortuner-legender").ifPresent(fort -> {
                MaintenanceRecord m = new MaintenanceRecord();
                m.setVehicle(fort);
                m.setTitle("Ceramic Coating Refresh & Alignment");
                m.setDescription("Scheduled quarterly exterior hydrophobic refresh and wheel balancing.");
                m.setStartDate(Instant.now().plus(18, ChronoUnit.DAYS));
                m.setEndDate(Instant.now().plus(19, ChronoUnit.DAYS));
                m.setCost(new BigDecimal("14000.00"));
                m.setStatus(MaintenanceStatus.SCHEDULED);
                m.setPerformedBy("Ivirral Studio Care");
                maintenanceRepository.save(m);
            });
        }
        voidAdmin(admin);
    }

    private void voidAdmin(User admin) {
        if (admin == null) return;
    }

    private User ensureUser(String name, String email, String phone, String rawPass, Role role, String dl, String addr) {
        return userRepository.findByEmailIgnoreCase(email).orElseGet(() -> {
            User u = new User();
            u.setFullName(name);
            u.setEmail(email);
            u.setPhone(phone);
            u.setPasswordHash(passwordEncoder.encode(rawPass));
            u.setRole(role);
            u.setDrivingLicenseNumber(dl);
            u.setAddress(addr);
            u.setEnabled(true);
            return userRepository.save(u);
        });
    }

    private void seedBooking(
            String ref, User user, Vehicle v, String pickupLoc, String dropLoc,
            Instant pickup, Instant ret, int adults, int children, DriveType driveType,
            String colorName, String colorHex,
            String base, String chauffeur, String gst, String deposit, String total, String payableNow, String paid,
            PaymentPlan plan, BookingStatus status, String orderId, String payId) {
        Booking b = new Booking();
        b.setBookingReference(ref);
        b.setUser(user);
        b.setVehicle(v);
        b.setPickupLocation(pickupLoc);
        b.setDropoffLocation(dropLoc);
        b.setPickupDateTime(pickup);
        b.setReturnDateTime(ret);
        b.setAdultsCount(adults);
        b.setChildrenCount(children);
        b.setDriveType(driveType);
        b.setSelectedColorName(colorName);
        b.setSelectedColorHex(colorHex);
        b.setCustomerFullName(user.getFullName());
        b.setCustomerEmail(user.getEmail());
        b.setCustomerPhone(user.getPhone());
        b.setDrivingLicenseNumber(user.getDrivingLicenseNumber());
        b.setRentalDays(Math.max(1, (int) ChronoUnit.DAYS.between(pickup, ret)));
        b.setBaseAmount(new BigDecimal(base));
        b.setChauffeurFee(new BigDecimal(chauffeur));
        b.setGstAmount(new BigDecimal(gst));
        b.setSecurityDeposit(new BigDecimal(deposit));
        b.setTotalAmount(new BigDecimal(total));
        b.setPayableNowAmount(new BigDecimal(payableNow));
        b.setPaidAmount(new BigDecimal(paid));
        b.setPaymentPlan(plan);
        b.setStatus(status);
        Booking saved = bookingRepository.save(b);

        if (orderId != null && new BigDecimal(paid).compareTo(BigDecimal.ZERO) > 0) {
            Payment p = new Payment();
            p.setBooking(saved);
            p.setGateway("SEED_LEDGER");
            p.setGatewayOrderId(orderId);
            p.setGatewayPaymentId(payId);
            p.setAmount(new BigDecimal(paid));
            p.setCurrency("INR");
            p.setPaymentType(plan.name());
            p.setStatus(PaymentStatus.CAPTURED);
            paymentRepository.save(p);
        }

        NotificationLog nl = new NotificationLog();
        nl.setBooking(saved);
        nl.setUser(user);
        nl.setChannel(NotificationChannel.EMAIL);
        nl.setRecipient(user.getEmail());
        nl.setSubject("Sample Historical Entry — " + ref);
        nl.setMessagePreview("Seeded sample booking record for " + v.getMake() + " " + v.getModel() + ".");
        nl.setStatus(NotificationStatus.SKIPPED_UNCONFIGURED);
        nl.setProviderResponse("Seeded sample record (no external message sent).");
        notificationRepository.save(nl);
    }
}
