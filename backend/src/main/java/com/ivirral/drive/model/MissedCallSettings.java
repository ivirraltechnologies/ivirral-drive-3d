package com.ivirral.drive.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "missed_call_settings")
public class MissedCallSettings {

    @Id
    private Long id = 1L;

    @Column(nullable = false)
    private boolean enabled = true;

    @Column(name = "client_business_phone", nullable = false, length = 32)
    private String clientBusinessPhone;

    @Column(name = "booking_website_url", nullable = false, length = 500)
    private String bookingWebsiteUrl;

    @Column(name = "sms_template", nullable = false, columnDefinition = "TEXT")
    private String smsTemplate;

    @Column(name = "whatsapp_template", nullable = false, columnDefinition = "TEXT")
    private String whatsappTemplate;

    @Column(name = "send_sms", nullable = false)
    private boolean sendSms = true;

    @Column(name = "send_whatsapp", nullable = false)
    private boolean sendWhatsapp = true;

    @Column(name = "cooldown_minutes", nullable = false)
    private Integer cooldownMinutes = 10;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    @PreUpdate
    void onSave() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }
    public String getClientBusinessPhone() { return clientBusinessPhone; }
    public void setClientBusinessPhone(String clientBusinessPhone) { this.clientBusinessPhone = clientBusinessPhone; }
    public String getBookingWebsiteUrl() { return bookingWebsiteUrl; }
    public void setBookingWebsiteUrl(String bookingWebsiteUrl) { this.bookingWebsiteUrl = bookingWebsiteUrl; }
    public String getSmsTemplate() { return smsTemplate; }
    public void setSmsTemplate(String smsTemplate) { this.smsTemplate = smsTemplate; }
    public String getWhatsappTemplate() { return whatsappTemplate; }
    public void setWhatsappTemplate(String whatsappTemplate) { this.whatsappTemplate = whatsappTemplate; }
    public boolean isSendSms() { return sendSms; }
    public void setSendSms(boolean sendSms) { this.sendSms = sendSms; }
    public boolean isSendWhatsapp() { return sendWhatsapp; }
    public void setSendWhatsapp(boolean sendWhatsapp) { this.sendWhatsapp = sendWhatsapp; }
    public Integer getCooldownMinutes() { return cooldownMinutes; }
    public void setCooldownMinutes(Integer cooldownMinutes) { this.cooldownMinutes = cooldownMinutes; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
