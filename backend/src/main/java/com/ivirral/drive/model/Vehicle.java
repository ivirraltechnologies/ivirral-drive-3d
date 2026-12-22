package com.ivirral.drive.model;

import com.ivirral.drive.model.enums.VehicleStatus;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "vehicles")
public class Vehicle {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 120)
    private String slug;

    @Column(nullable = false, length = 80)
    private String make;

    @Column(nullable = false, length = 100)
    private String model;

    @Column(nullable = false, length = 100)
    private String variant;

    @Column(nullable = false, length = 48)
    private String category;

    @Column(name = "model_year", nullable = false)
    private Integer modelYear;

    @Column(name = "registration_number", nullable = false, unique = true, length = 32)
    private String registrationNumber;

    @Column(name = "seating_capacity", nullable = false)
    private Integer seatingCapacity;

    @Column(name = "fuel_type", nullable = false, length = 32)
    private String fuelType;

    @Column(nullable = false, length = 48)
    private String transmission;

    @Column(name = "engine_spec", length = 100)
    private String engineSpec;

    @Column(name = "power_spec", length = 80)
    private String powerSpec;

    @Column(name = "torque_spec", length = 80)
    private String torqueSpec;

    @Column(name = "mileage_spec", length = 60)
    private String mileageSpec;

    @Column(name = "luggage_capacity", length = 80)
    private String luggageCapacity;

    @Column(name = "daily_rate", nullable = false, precision = 12, scale = 2)
    private BigDecimal dailyRate;

    @Column(name = "hourly_rate", nullable = false, precision = 12, scale = 2)
    private BigDecimal hourlyRate;

    @Column(name = "chauffeur_daily_fee", nullable = false, precision = 12, scale = 2)
    private BigDecimal chauffeurDailyFee = BigDecimal.valueOf(1800);

    @Column(name = "security_deposit", nullable = false, precision = 12, scale = 2)
    private BigDecimal securityDeposit = BigDecimal.valueOf(15000);

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private VehicleStatus status = VehicleStatus.AVAILABLE;

    @Column(name = "featured_in_showroom", nullable = false)
    private boolean featuredInShowroom = false;

    @Column(name = "showroom_order", nullable = false)
    private Integer showroomOrder = 99;

    @Column(name = "default_color_name", nullable = false, length = 60)
    private String defaultColorName;

    @Column(name = "default_color_hex", nullable = false, length = 16)
    private String defaultColorHex;

    @Column(name = "available_colors_json", columnDefinition = "TEXT")
    private String availableColorsJson;

    @Column(name = "model_3d_url", length = 500)
    private String model3dUrl;

    @Column(name = "model_3d_is_placeholder", nullable = false)
    private boolean model3dIsPlaceholder = true;

    @Column(name = "primary_image_url", nullable = false, length = 500)
    private String primaryImageUrl;

    @Column(name = "gallery_images_json", columnDefinition = "TEXT")
    private String galleryImagesJson;

    @Column(name = "highlights_json", columnDefinition = "TEXT")
    private String highlightsJson;

    @Column(name = "location_city", nullable = false, length = 80)
    private String locationCity = "Mumbai";

    @Column(columnDefinition = "TEXT")
    private String description;

    @Version
    @Column(nullable = false)
    private Long version = 0L;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public String getMake() { return make; }
    public void setMake(String make) { this.make = make; }
    public String getModel() { return model; }
    public void setModel(String model) { this.model = model; }
    public String getVariant() { return variant; }
    public void setVariant(String variant) { this.variant = variant; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public Integer getModelYear() { return modelYear; }
    public void setModelYear(Integer modelYear) { this.modelYear = modelYear; }
    public String getRegistrationNumber() { return registrationNumber; }
    public void setRegistrationNumber(String registrationNumber) { this.registrationNumber = registrationNumber; }
    public Integer getSeatingCapacity() { return seatingCapacity; }
    public void setSeatingCapacity(Integer seatingCapacity) { this.seatingCapacity = seatingCapacity; }
    public String getFuelType() { return fuelType; }
    public void setFuelType(String fuelType) { this.fuelType = fuelType; }
    public String getTransmission() { return transmission; }
    public void setTransmission(String transmission) { this.transmission = transmission; }
    public String getEngineSpec() { return engineSpec; }
    public void setEngineSpec(String engineSpec) { this.engineSpec = engineSpec; }
    public String getPowerSpec() { return powerSpec; }
    public void setPowerSpec(String powerSpec) { this.powerSpec = powerSpec; }
    public String getTorqueSpec() { return torqueSpec; }
    public void setTorqueSpec(String torqueSpec) { this.torqueSpec = torqueSpec; }
    public String getMileageSpec() { return mileageSpec; }
    public void setMileageSpec(String mileageSpec) { this.mileageSpec = mileageSpec; }
    public String getLuggageCapacity() { return luggageCapacity; }
    public void setLuggageCapacity(String luggageCapacity) { this.luggageCapacity = luggageCapacity; }
    public BigDecimal getDailyRate() { return dailyRate; }
    public void setDailyRate(BigDecimal dailyRate) { this.dailyRate = dailyRate; }
    public BigDecimal getHourlyRate() { return hourlyRate; }
    public void setHourlyRate(BigDecimal hourlyRate) { this.hourlyRate = hourlyRate; }
    public BigDecimal getChauffeurDailyFee() { return chauffeurDailyFee; }
    public void setChauffeurDailyFee(BigDecimal chauffeurDailyFee) { this.chauffeurDailyFee = chauffeurDailyFee; }
    public BigDecimal getSecurityDeposit() { return securityDeposit; }
    public void setSecurityDeposit(BigDecimal securityDeposit) { this.securityDeposit = securityDeposit; }
    public VehicleStatus getStatus() { return status; }
    public void setStatus(VehicleStatus status) { this.status = status; }
    public boolean isFeaturedInShowroom() { return featuredInShowroom; }
    public void setFeaturedInShowroom(boolean featuredInShowroom) { this.featuredInShowroom = featuredInShowroom; }
    public Integer getShowroomOrder() { return showroomOrder; }
    public void setShowroomOrder(Integer showroomOrder) { this.showroomOrder = showroomOrder; }
    public String getDefaultColorName() { return defaultColorName; }
    public void setDefaultColorName(String defaultColorName) { this.defaultColorName = defaultColorName; }
    public String getDefaultColorHex() { return defaultColorHex; }
    public void setDefaultColorHex(String defaultColorHex) { this.defaultColorHex = defaultColorHex; }
    public String getAvailableColorsJson() { return availableColorsJson; }
    public void setAvailableColorsJson(String availableColorsJson) { this.availableColorsJson = availableColorsJson; }
    public String getModel3dUrl() { return model3dUrl; }
    public void setModel3dUrl(String model3dUrl) { this.model3dUrl = model3dUrl; }
    public boolean isModel3dIsPlaceholder() { return model3dIsPlaceholder; }
    public void setModel3dIsPlaceholder(boolean model3dIsPlaceholder) { this.model3dIsPlaceholder = model3dIsPlaceholder; }
    public String getPrimaryImageUrl() { return primaryImageUrl; }
    public void setPrimaryImageUrl(String primaryImageUrl) { this.primaryImageUrl = primaryImageUrl; }
    public String getGalleryImagesJson() { return galleryImagesJson; }
    public void setGalleryImagesJson(String galleryImagesJson) { this.galleryImagesJson = galleryImagesJson; }
    public String getHighlightsJson() { return highlightsJson; }
    public void setHighlightsJson(String highlightsJson) { this.highlightsJson = highlightsJson; }
    public String getLocationCity() { return locationCity; }
    public void setLocationCity(String locationCity) { this.locationCity = locationCity; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public Long getVersion() { return version; }
    public void setVersion(Long version) { this.version = version; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
