package com.ivirral.drive.repository;

import com.ivirral.drive.model.Vehicle;
import com.ivirral.drive.model.enums.VehicleStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface VehicleRepository extends JpaRepository<Vehicle, Long> {
    Optional<Vehicle> findBySlug(String slug);
    boolean existsBySlug(String slug);
    boolean existsByRegistrationNumberIgnoreCase(String registrationNumber);
    List<Vehicle> findByFeaturedInShowroomTrueOrderByShowroomOrderAscIdAsc();
    List<Vehicle> findAllByOrderByShowroomOrderAscIdAsc();
    long countByStatus(VehicleStatus status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT v FROM Vehicle v WHERE v.id = :id")
    Optional<Vehicle> findByIdForUpdate(@Param("id") Long id);
}
