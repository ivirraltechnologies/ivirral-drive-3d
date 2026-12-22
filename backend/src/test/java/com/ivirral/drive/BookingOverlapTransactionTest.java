package com.ivirral.drive;

import com.ivirral.drive.dto.ApiDtos.*;
import com.ivirral.drive.exception.ApiException;
import com.ivirral.drive.model.User;
import com.ivirral.drive.model.Vehicle;
import com.ivirral.drive.model.enums.DriveType;
import com.ivirral.drive.model.enums.PaymentPlan;
import com.ivirral.drive.repository.BookingRepository;
import com.ivirral.drive.repository.UserRepository;
import com.ivirral.drive.repository.VehicleRepository;
import com.ivirral.drive.service.BookingService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.ActiveProfiles;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
class BookingOverlapTransactionTest {

    @Autowired BookingService bookingService;
    @Autowired VehicleRepository vehicleRepository;
    @Autowired UserRepository userRepository;
    @Autowired BookingRepository bookingRepository;

    private CreateBookingRequest req(Long vehicleId, Instant start, Instant end, int adults) {
        return new CreateBookingRequest(
            vehicleId, "Mumbai Airport (BOM T2)", "Bandra West, Mumbai",
            start, end, adults, 0, DriveType.SELF_DRIVE,
            "Stealth Black", "#1c1f24",
            "Arjun Mehta", "arjun.mehta@example.in", "+91 98765 43210",
            "MH01-2021-0048219", "Test booking", PaymentPlan.ADVANCE_30
        );
    }

    @Test
    void rejectsOverlappingBookingAndMaintenanceAndCapacity() {
        User customer = userRepository.findByEmailIgnoreCase("arjun.mehta@example.in").orElseThrow();
        Vehicle thar = vehicleRepository.findBySlug("mahindra-thar-roxx").orElseThrow();
        Vehicle audi = vehicleRepository.findBySlug("audi-q7-technology").orElseThrow();

        // Far future window unique to this test
        Instant start = Instant.now().plus(120, ChronoUnit.DAYS);
        Instant end = start.plus(3, ChronoUnit.DAYS);

        BookingDto first = bookingService.createBooking(customer, req(thar.getId(), start, end, 4));
        assertThat(first.bookingReference()).startsWith("IVD-");
        assertThat(first.paidAmount()).isEqualByComparingTo("0.00");

        // Overlapping window must fail with 409 VEHICLE_UNAVAILABLE
        assertThatThrownBy(() -> bookingService.createBooking(
            customer, req(thar.getId(), start.plus(1, ChronoUnit.DAYS), end.plus(1, ChronoUnit.DAYS), 2)))
            .isInstanceOf(ApiException.class)
            .satisfies(ex -> assertThat(((ApiException) ex).getStatus()).isEqualTo(HttpStatus.CONFLICT));

        // Exceeding seating capacity must fail cleanly
        AvailabilityResponse capCheck = bookingService.checkAvailability(
            thar.getId(), new AvailabilityCheckRequest(start.plus(10, ChronoUnit.DAYS), start.plus(12, ChronoUnit.DAYS), 6, 1));
        assertThat(capCheck.available()).isFalse();
        assertThat(capCheck.conflictType()).isEqualTo("CAPACITY_EXCEEDED");

        // Vehicle in MAINTENANCE must be blocked
        AvailabilityResponse maintCheck = bookingService.checkAvailability(
            audi.getId(), new AvailabilityCheckRequest(Instant.now().plus(1, ChronoUnit.DAYS), Instant.now().plus(3, ChronoUnit.DAYS), 2, 0));
        assertThat(maintCheck.available()).isFalse();
        assertThat(maintCheck.conflictType()).isEqualTo("VEHICLE_MAINTENANCE");

        // Cleanup created booking
        bookingService.cancelBooking(first.bookingReference(), customer, "Test cleanup");
    }

    @Test
    void concurrentDoubleBookingAllowsExactlyOneReservation() throws Exception {
        User customer = userRepository.findByEmailIgnoreCase("arjun.mehta@example.in").orElseThrow();
        Vehicle innova = vehicleRepository.findBySlug("toyota-innova-crysta").orElseThrow();

        Instant start = Instant.now().plus(180, ChronoUnit.DAYS);
        Instant end = start.plus(2, ChronoUnit.DAYS);

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch go = new CountDownLatch(1);
        AtomicInteger succeeded = new AtomicInteger();
        AtomicInteger conflicted = new AtomicInteger();
        List<String> createdRefs = new CopyOnWriteArrayList<>();

        Callable<Void> task = () -> {
            ready.countDown();
            go.await(5, TimeUnit.SECONDS);
            try {
                BookingDto dto = bookingService.createBooking(customer, req(innova.getId(), start, end, 4));
                createdRefs.add(dto.bookingReference());
                succeeded.incrementAndGet();
            } catch (ApiException ex) {
                if (ex.getStatus() == HttpStatus.CONFLICT) {
                    conflicted.incrementAndGet();
                } else {
                    throw ex;
                }
            }
            return null;
        };

        Future<Void> f1 = pool.submit(task);
        Future<Void> f2 = pool.submit(task);
        ready.await(5, TimeUnit.SECONDS);
        go.countDown();
        f1.get(15, TimeUnit.SECONDS);
        f2.get(15, TimeUnit.SECONDS);
        pool.shutdown();

        assertThat(succeeded.get()).isEqualTo(1);
        assertThat(conflicted.get()).isEqualTo(1);

        // Cleanup
        for (String ref : createdRefs) {
            bookingService.cancelBooking(ref, customer, "Concurrency test cleanup");
        }
    }
}
