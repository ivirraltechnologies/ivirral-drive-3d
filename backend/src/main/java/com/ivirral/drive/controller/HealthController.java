package com.ivirral.drive.controller;

import com.ivirral.drive.repository.VehicleRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

@RestController
@RequestMapping("/api/health")
public class HealthController {

    private final VehicleRepository vehicleRepository;

    public HealthController(VehicleRepository vehicleRepository) {
        this.vehicleRepository = vehicleRepository;
    }

    @GetMapping
    public Map<String, Object> health() {
        long vehicleCount = vehicleRepository.count();
        return Map.of(
            "status", "UP",
            "service", "ivirral-drive-backend",
            "database", "MySQL",
            "vehiclesCount", vehicleCount,
            "timestamp", Instant.now().toString()
        );
    }
}
