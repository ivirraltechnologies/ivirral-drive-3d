package com.ivirral.drive.repository;

import com.ivirral.drive.model.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    Optional<Payment> findByGatewayOrderId(String gatewayOrderId);
    List<Payment> findByBookingIdOrderByCreatedAtDesc(Long bookingId);

    @Query("""
        SELECT p FROM Payment p
        JOIN FETCH p.booking b
        JOIN FETCH b.vehicle v
        JOIN FETCH b.user u
        ORDER BY p.createdAt DESC
    """)
    List<Payment> findAllDetailed();

    @Query("""
        SELECT p FROM Payment p
        JOIN FETCH p.booking b
        JOIN FETCH b.vehicle v
        JOIN FETCH b.user u
        WHERE p.id = :id
    """)
    Optional<Payment> findDetailedById(@Param("id") Long id);
}
