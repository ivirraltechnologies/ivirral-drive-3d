package com.ivirral.drive.repository;

import com.ivirral.drive.model.NotificationLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface NotificationLogRepository extends JpaRepository<NotificationLog, Long> {
    List<NotificationLog> findByBookingIdOrderByCreatedAtDesc(Long bookingId);

    @Query("""
        SELECT n FROM NotificationLog n
        LEFT JOIN FETCH n.booking b
        ORDER BY n.createdAt DESC
    """)
    List<NotificationLog> findRecentDetailed();

    @Query("""
        SELECT n FROM NotificationLog n
        WHERE n.booking.bookingReference = :ref
        ORDER BY n.createdAt DESC
    """)
    List<NotificationLog> findByBookingReference(@Param("ref") String bookingReference);
}
