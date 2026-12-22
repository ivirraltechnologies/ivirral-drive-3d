package com.ivirral.drive.repository;

import com.ivirral.drive.model.MaintenanceRecord;
import com.ivirral.drive.model.enums.MaintenanceStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;

public interface MaintenanceRecordRepository extends JpaRepository<MaintenanceRecord, Long> {

    @Query("""
        SELECT m FROM MaintenanceRecord m
        JOIN FETCH m.vehicle v
        ORDER BY m.startDate DESC
    """)
    List<MaintenanceRecord> findAllDetailed();

    @Query("""
        SELECT m FROM MaintenanceRecord m
        WHERE m.vehicle.id = :vehicleId
          AND m.status IN :activeStatuses
          AND m.startDate < :returnDateTime
          AND m.endDate > :pickupDateTime
    """)
    List<MaintenanceRecord> findOverlappingMaintenance(
        @Param("vehicleId") Long vehicleId,
        @Param("pickupDateTime") Instant pickupDateTime,
        @Param("returnDateTime") Instant returnDateTime,
        @Param("activeStatuses") Collection<MaintenanceStatus> activeStatuses
    );

    List<MaintenanceRecord> findByVehicleIdAndStatusIn(Long vehicleId, Collection<MaintenanceStatus> statuses);
}
