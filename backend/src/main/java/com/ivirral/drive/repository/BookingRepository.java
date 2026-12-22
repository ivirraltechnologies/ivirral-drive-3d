package com.ivirral.drive.repository;

import com.ivirral.drive.model.Booking;
import com.ivirral.drive.model.enums.BookingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {
    Optional<Booking> findByBookingReference(String bookingReference);

    @Query("""
        SELECT b FROM Booking b
        JOIN FETCH b.vehicle v
        JOIN FETCH b.user u
        WHERE b.bookingReference = :ref
    """)
    Optional<Booking> findDetailedByBookingReference(@Param("ref") String bookingReference);

    @Query("""
        SELECT b FROM Booking b
        JOIN FETCH b.vehicle v
        JOIN FETCH b.user u
        WHERE b.id = :id
    """)
    Optional<Booking> findDetailedById(@Param("id") Long id);

    @Query("""
        SELECT b FROM Booking b
        JOIN FETCH b.vehicle v
        JOIN FETCH b.user u
        WHERE u.id = :userId
        ORDER BY b.createdAt DESC
    """)
    List<Booking> findByUserIdDetailed(@Param("userId") Long userId);

    @Query("""
        SELECT b FROM Booking b
        JOIN FETCH b.vehicle v
        JOIN FETCH b.user u
        ORDER BY b.createdAt DESC
    """)
    List<Booking> findAllDetailed();

    @Query("""
        SELECT b FROM Booking b
        WHERE b.vehicle.id = :vehicleId
          AND b.pickupDateTime < :returnDateTime
          AND b.returnDateTime > :pickupDateTime
          AND (
              b.status IN :activeStatuses
              OR (b.status = com.ivirral.drive.model.enums.BookingStatus.PENDING_PAYMENT AND b.createdAt >= :holdCutoff)
          )
    """)
    List<Booking> findOverlappingBookings(
        @Param("vehicleId") Long vehicleId,
        @Param("pickupDateTime") Instant pickupDateTime,
        @Param("returnDateTime") Instant returnDateTime,
        @Param("activeStatuses") Collection<BookingStatus> activeStatuses,
        @Param("holdCutoff") Instant holdCutoff
    );

    long countByStatus(BookingStatus status);
    long countByUserId(Long userId);
}
