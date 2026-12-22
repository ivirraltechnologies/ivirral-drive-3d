package com.ivirral.drive.service;

import com.ivirral.drive.dto.ApiDtos.*;
import com.ivirral.drive.exception.ApiException;
import com.ivirral.drive.model.Vehicle;
import com.ivirral.drive.model.enums.VehicleStatus;
import com.ivirral.drive.repository.VehicleRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;

@Service
public class VehicleService {

    private final VehicleRepository vehicleRepository;
    private final DtoMapper mapper;

    public VehicleService(VehicleRepository vehicleRepository, DtoMapper mapper) {
        this.vehicleRepository = vehicleRepository;
        this.mapper = mapper;
    }

    public List<VehicleDto> searchVehicles(
            String q, String category, String fuelType, String transmission,
            Integer minSeats, VehicleStatus status, String city) {
        String query = q == null ? "" : q.trim().toLowerCase(Locale.ROOT);
        return vehicleRepository.findAllByOrderByShowroomOrderAscIdAsc().stream()
            .filter(v -> query.isEmpty() || (v.getMake() + " " + v.getModel() + " " + v.getVariant() + " " + v.getCategory() + " " + v.getLocationCity())
                .toLowerCase(Locale.ROOT).contains(query))
            .filter(v -> blank(category) || v.getCategory().equalsIgnoreCase(category.trim()))
            .filter(v -> blank(fuelType) || v.getFuelType().equalsIgnoreCase(fuelType.trim()))
            .filter(v -> blank(transmission) || v.getTransmission().toLowerCase(Locale.ROOT).contains(transmission.trim().toLowerCase(Locale.ROOT)))
            .filter(v -> minSeats == null || v.getSeatingCapacity() >= minSeats)
            .filter(v -> status == null || v.getStatus() == status)
            .filter(v -> blank(city) || v.getLocationCity().equalsIgnoreCase(city.trim()))
            .map(mapper::toVehicleDto)
            .toList();
    }

    public List<VehicleDto> getShowroomVehicles() {
        return vehicleRepository.findByFeaturedInShowroomTrueOrderByShowroomOrderAscIdAsc().stream()
            .map(mapper::toVehicleDto)
            .toList();
    }

    public VehicleDto getBySlug(String slug) {
        return mapper.toVehicleDto(vehicleRepository.findBySlug(slug)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "VEHICLE_NOT_FOUND", "Vehicle not found: " + slug)));
    }

    public VehicleDto getById(Long id) {
        return mapper.toVehicleDto(getEntityById(id));
    }

    public Vehicle getEntityById(Long id) {
        return vehicleRepository.findById(id)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "VEHICLE_NOT_FOUND", "Vehicle not found with id: " + id));
    }

    @Transactional
    public VehicleDto create(VehicleUpsertRequest req) {
        if (vehicleRepository.existsByRegistrationNumberIgnoreCase(req.registrationNumber().trim())) {
            throw new ApiException(HttpStatus.CONFLICT, "REG_EXISTS",
                "A vehicle with registration number " + req.registrationNumber() + " already exists.");
        }
        Vehicle v = new Vehicle();
        String baseSlug = slugify(req.make() + "-" + req.model() + "-" + req.variant());
        String slug = baseSlug;
        int i = 2;
        while (vehicleRepository.existsBySlug(slug)) {
            slug = baseSlug + "-" + i++;
        }
        v.setSlug(slug);
        applyUpsert(v, req);
        return mapper.toVehicleDto(vehicleRepository.save(v));
    }

    @Transactional
    public VehicleDto update(Long id, VehicleUpsertRequest req) {
        Vehicle v = getEntityById(id);
        if (!v.getRegistrationNumber().equalsIgnoreCase(req.registrationNumber().trim())
                && vehicleRepository.existsByRegistrationNumberIgnoreCase(req.registrationNumber().trim())) {
            throw new ApiException(HttpStatus.CONFLICT, "REG_EXISTS",
                "Registration number already assigned to another vehicle.");
        }
        applyUpsert(v, req);
        return mapper.toVehicleDto(vehicleRepository.save(v));
    }

    @Transactional
    public VehicleDto updateStatus(Long id, VehicleStatus status) {
        Vehicle v = getEntityById(id);
        v.setStatus(status);
        return mapper.toVehicleDto(vehicleRepository.save(v));
    }

    @Transactional
    public VehicleDto updateImage(Long id, String url) {
        Vehicle v = getEntityById(id);
        v.setPrimaryImageUrl(url);
        return mapper.toVehicleDto(vehicleRepository.save(v));
    }

    @Transactional
    public VehicleDto updateModel3d(Long id, String url, boolean isPlaceholder) {
        Vehicle v = getEntityById(id);
        v.setModel3dUrl(url);
        v.setModel3dIsPlaceholder(isPlaceholder);
        return mapper.toVehicleDto(vehicleRepository.save(v));
    }

    @Transactional
    public void delete(Long id) {
        Vehicle v = getEntityById(id);
        try {
            vehicleRepository.delete(v);
            vehicleRepository.flush();
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.CONFLICT, "VEHICLE_IN_USE",
                "Cannot delete vehicle with existing bookings or maintenance history. Set status to MAINTENANCE instead.");
        }
    }

    private void applyUpsert(Vehicle v, VehicleUpsertRequest req) {
        v.setMake(req.make().trim());
        v.setModel(req.model().trim());
        v.setVariant(req.variant().trim());
        v.setCategory(req.category().trim());
        v.setModelYear(req.modelYear());
        v.setRegistrationNumber(req.registrationNumber().trim().toUpperCase(Locale.ROOT));
        v.setSeatingCapacity(req.seatingCapacity());
        v.setFuelType(req.fuelType().trim());
        v.setTransmission(req.transmission().trim());
        v.setEngineSpec(req.engineSpec());
        v.setPowerSpec(req.powerSpec());
        v.setTorqueSpec(req.torqueSpec());
        v.setMileageSpec(req.mileageSpec());
        v.setLuggageCapacity(req.luggageCapacity());
        v.setDailyRate(req.dailyRate());
        v.setHourlyRate(req.hourlyRate());
        v.setChauffeurDailyFee(req.chauffeurDailyFee());
        v.setSecurityDeposit(req.securityDeposit());
        v.setStatus(req.status());
        v.setFeaturedInShowroom(req.featuredInShowroom());
        v.setShowroomOrder(req.showroomOrder() == null ? 99 : req.showroomOrder());
        v.setDefaultColorName(req.defaultColorName().trim());
        v.setDefaultColorHex(req.defaultColorHex().trim());
        v.setAvailableColorsJson(mapper.writeJson(
            req.availableColors() != null && !req.availableColors().isEmpty()
                ? req.availableColors()
                : List.of(new ColorOptionDto(req.defaultColorName().trim(), req.defaultColorHex().trim()))
        ));
        v.setModel3dUrl(req.model3dUrl());
        v.setModel3dIsPlaceholder(req.model3dIsPlaceholder());
        v.setPrimaryImageUrl(req.primaryImageUrl().trim());
        v.setGalleryImagesJson(mapper.writeJson(
            req.galleryImages() != null && !req.galleryImages().isEmpty()
                ? req.galleryImages()
                : List.of(req.primaryImageUrl().trim())
        ));
        v.setHighlightsJson(mapper.writeJson(req.highlights()));
        v.setLocationCity(req.locationCity().trim());
        v.setDescription(req.description());
    }

    private String slugify(String input) {
        String normalized = Normalizer.normalize(input, Normalizer.Form.NFD)
            .replaceAll("[^\\w\\s-]", "")
            .trim()
            .replaceAll("[\\s_-]+", "-")
            .toLowerCase(Locale.ROOT);
        return normalized.isBlank() ? "vehicle" : normalized;
    }

    private boolean blank(String s) {
        return s == null || s.isBlank();
    }
}
