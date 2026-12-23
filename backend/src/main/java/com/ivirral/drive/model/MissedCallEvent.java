package com.ivirral.drive.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "missed_call_events")
public class MissedCallEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "caller_phone", nullable = false, length = 32)
    private String callerPhone;

    @Column(name = "caller_name", length = 120)
    private String callerName;

    @Column(name = "receiver_phone", length = 32)
    private String receiverPhone;

    @Column(nullable = false, length = 40)
    private String provider;

    @Column(name = "external_call_id", length = 120)
    private String externalCallId;

    @Column(name = "call_status", nullable = false, length = 40)
    private String callStatus;

    @Column(name = "booking_url_sent", nullable = false, length = 500)
    private String bookingUrlSent;

    @Column(name = "sms_message", columnDefinition = "TEXT")
    private String smsMessage;

    @Column(name = "whatsapp_message", columnDefinition = "TEXT")
    private String whatsappMessage;

    @Column(name = "sms_status", nullable = false, length = 32)
    private String smsStatus;

    @Column(name = "whatsapp_status", nullable = false, length = 32)
    private String whatsappStatus;

    @Column(name = "sms_provider_response", length = 500)
    private String smsProviderResponse;

    @Column(name = "whatsapp_provider_response", length = 500)
    private String whatsappProviderResponse;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getCallerPhone() { return callerPhone; }
    public void setCallerPhone(String callerPhone) { this.callerPhone = callerPhone; }
    public String getCallerName() { return callerName; }
    public void setCallerName(String callerName) { this.callerName = callerName; }
    public String getReceiverPhone() { return receiverPhone; }
    public void setReceiverPhone(String receiverPhone) { this.receiverPhone = receiverPhone; }
    public String getProvider() { return provider; }
    public void setProvider(String provider) { this.provider = provider; }
    public String getExternalCallId() { return externalCallId; }
    public void setExternalCallId(String externalCallId) { this.externalCallId = externalCallId; }
    public String getCallStatus() { return callStatus; }
    public void setCallStatus(String callStatus) { this.callStatus = callStatus; }
    public String getBookingUrlSent() { return bookingUrlSent; }
    public void setBookingUrlSent(String bookingUrlSent) { this.bookingUrlSent = bookingUrlSent; }
    public String getSmsMessage() { return smsMessage; }
    public void setSmsMessage(String smsMessage) { this.smsMessage = smsMessage; }
    public String getWhatsappMessage() { return whatsappMessage; }
    public void setWhatsappMessage(String whatsappMessage) { this.whatsappMessage = whatsappMessage; }
    public String getSmsStatus() { return smsStatus; }
    public void setSmsStatus(String smsStatus) { this.smsStatus = smsStatus; }
    public String getWhatsappStatus() { return whatsappStatus; }
    public void setWhatsappStatus(String whatsappStatus) { this.whatsappStatus = whatsappStatus; }
    public String getSmsProviderResponse() { return smsProviderResponse; }
    public void setSmsProviderResponse(String smsProviderResponse) { this.smsProviderResponse = smsProviderResponse; }
    public String getWhatsappProviderResponse() { return whatsappProviderResponse; }
    public void setWhatsappProviderResponse(String whatsappProviderResponse) { this.whatsappProviderResponse = whatsappProviderResponse; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
