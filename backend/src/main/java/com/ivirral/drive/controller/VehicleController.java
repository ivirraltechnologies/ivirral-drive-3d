package com.ivirral.drive.controller;

import com.ivirral.drive.dto.ApiDtos.*;
import com.ivirral.drive.model.enums.VehicleStatus;
import com.ivirral.drive.service.BookingService;
import com.ivirral.drive.service.VehicleService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/vehicles")
public class VehicleController {

    private final VehicleService vehicleService;
    private final BookingService bookingService;

    public VehicleController(VehicleService vehicleService, BookingService bookingService) {
        this.vehicleService = vehicleService;
        this.bookingService = bookingService;
    }

    @GetMapping
    public List<VehicleDto> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String fuelType,
            @RequestParam(required = false) String transmission,
            @RequestParam(required = false) Integer minSeats,
            @RequestParam(required = false) VehicleStatus status,
            @RequestParam(required = false) String city) {
        return vehicleService.searchVehicles(q, category, fuelType, transmission, minSeats, status, city);
    }

    @GetMapping("/showroom")
    public List<VehicleDto> showroom() {
        return vehicleService.getShowroomVehicles();
    }

    @GetMapping("/{slug}")
    public VehicleDto bySlug(@PathVariable String slug) {
        return vehicleService.getBySlug(slug);
    }

    @PostMapping("/{id}/availability")
    public AvailabilityResponse checkAvailability(
            @PathVariable Long id,
            @Valid @RequestBody AvailabilityCheckRequest request) {
        return bookingService.checkAvailability(id, request);
    }

    @PostMapping("/quote")
    public QuoteResponse quote(@Valid @RequestBody QuoteRequest request) {
        return bookingService.calculateQuote(request);
    }
}
