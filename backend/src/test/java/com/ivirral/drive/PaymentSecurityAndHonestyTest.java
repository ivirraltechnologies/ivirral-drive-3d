package com.ivirral.drive;

import com.ivirral.drive.dto.ApiDtos.*;
import com.ivirral.drive.exception.IntegrationNotConfiguredException;
import com.ivirral.drive.model.User;
import com.ivirral.drive.model.Vehicle;
import com.ivirral.drive.model.enums.BookingStatus;
import com.ivirral.drive.model.enums.DriveType;
import com.ivirral.drive.model.enums.PaymentPlan;
import com.ivirral.drive.repository.UserRepository;
import com.ivirral.drive.repository.VehicleRepository;
import com.ivirral.drive.service.BookingService;
import com.ivirral.drive.service.PaymentService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.ActiveProfiles;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
class PaymentSecurityAndHonestyTest {

    @Autowired PaymentService paymentService;
    @Autowired BookingService bookingService;
    @Autowired UserRepository userRepository;
    @Autowired VehicleRepository vehicleRepository;

    @Test
    void unconfiguredRazorpayNeverFakesPaymentAndReturns503() {
        RazorpayConfigStatus status = paymentService.getConfigStatus();
        assertThat(status.configured()).isFalse();

        User customer = userRepository.findByEmailIgnoreCase("arjun.mehta@example.in").orElseThrow();
        Vehicle thar = vehicleRepository.findBySlug("mahindra-thar-roxx").orElseThrow();
        Instant start = Instant.now().plus(210, ChronoUnit.DAYS);
        BookingDto booking = bookingService.createBooking(customer, new CreateBookingRequest(
            thar.getId(), "Mumbai Hub", "Mumbai Hub",
            start, start.plus(2, ChronoUnit.DAYS), 2, 0, DriveType.CHAUFFEUR,
            "Stealth Black", "#1c1f24",
            customer.getFullName(), customer.getEmail(), customer.getPhone(),
            null, null, PaymentPlan.FULL
        ));

        assertThatThrownBy(() -> paymentService.createRazorpayOrder(booking.bookingReference(), customer))
            .isInstanceOf(IntegrationNotConfiguredException.class)
            .satisfies(ex -> {
                IntegrationNotConfiguredException inc = (IntegrationNotConfiguredException) ex;
                assertThat(inc.getStatus()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE);
                assertThat(inc.getCode()).isEqualTo("RAZORPAY_NOT_CONFIGURED");
            });

        BookingDto refreshed = bookingService.getBookingByReference(booking.bookingReference(), customer);
        assertThat(refreshed.status()).isEqualTo(BookingStatus.PENDING_PAYMENT);
        assertThat(refreshed.paidAmount()).isEqualByComparingTo("0.00");

        // Notifications must honestly record SKIPPED_UNCONFIGURED
        assertThat(refreshed.notifications()).isNotEmpty();
        assertThat(refreshed.notifications())
            .allSatisfy(n -> assertThat(n.status().name()).isEqualTo("SKIPPED_UNCONFIGURED"));

        bookingService.cancelBooking(booking.bookingReference(), customer, "Test cleanup");
    }

    @Test
    void hmacSha256SignatureHelperIsDeterministicAndTamperSensitive() {
        String valid = PaymentService.computeSignature("order_test_123", "pay_test_456", "super_secret_key");
        String repeat = PaymentService.computeSignature("order_test_123", "pay_test_456", "super_secret_key");
        String tampered = PaymentService.computeSignature("order_test_123", "pay_test_999", "super_secret_key");

        assertThat(valid).hasSize(64).isEqualTo(repeat).isNotEqualTo(tampered);
    }
}
