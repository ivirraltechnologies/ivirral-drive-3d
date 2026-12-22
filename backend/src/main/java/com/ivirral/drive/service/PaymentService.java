package com.ivirral.drive.service;

import com.ivirral.drive.dto.ApiDtos.*;
import com.ivirral.drive.exception.ApiException;
import com.ivirral.drive.exception.IntegrationNotConfiguredException;
import com.ivirral.drive.model.Booking;
import com.ivirral.drive.model.Payment;
import com.ivirral.drive.model.User;
import com.ivirral.drive.model.enums.BookingStatus;
import com.ivirral.drive.model.enums.PaymentStatus;
import com.ivirral.drive.repository.BookingRepository;
import com.ivirral.drive.repository.PaymentRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.List;
import java.util.Map;

@Service
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final BookingRepository bookingRepository;
    private final BookingService bookingService;
    private final NotificationService notificationService;
    private final DtoMapper mapper;
    private final String keyId;
    private final String keySecret;
    private final String currency;
    private final String apiBaseUrl;
    private final RestClient restClient = RestClient.create();

    public PaymentService(
            PaymentRepository paymentRepository,
            BookingRepository bookingRepository,
            BookingService bookingService,
            NotificationService notificationService,
            DtoMapper mapper,
            @Value("${app.razorpay.key-id:}") String keyId,
            @Value("${app.razorpay.key-secret:}") String keySecret,
            @Value("${app.razorpay.currency:INR}") String currency,
            @Value("${app.razorpay.api-base-url:https://api.razorpay.com/v1}") String apiBaseUrl) {
        this.paymentRepository = paymentRepository;
        this.bookingRepository = bookingRepository;
        this.bookingService = bookingService;
        this.notificationService = notificationService;
        this.mapper = mapper;
        this.keyId = keyId;
        this.keySecret = keySecret;
        this.currency = currency;
        this.apiBaseUrl = apiBaseUrl.replaceAll("/+$", "");
    }

    public boolean isConfigured() {
        return hasText(keyId) && hasText(keySecret);
    }

    public RazorpayConfigStatus getConfigStatus() {
        if (isConfigured()) {
            return new RazorpayConfigStatus(true, keyId, currency, "Razorpay payment gateway is live and ready.");
        }
        return new RazorpayConfigStatus(false, null, currency,
            "Razorpay API credentials (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured on the server. " +
            "Payments cannot be processed until credentials are added; bookings remain honestly PENDING_PAYMENT.");
    }

    @Transactional
    @SuppressWarnings("unchecked")
    public RazorpayOrderResponse createRazorpayOrder(String bookingReference, User user) {
        Booking booking = bookingService.getAuthorizedBookingEntity(bookingReference, user);

        if (booking.getStatus() == BookingStatus.CANCELLED || booking.getStatus() == BookingStatus.REJECTED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_BOOKING_STATUS",
                "Cannot initiate payment for a cancelled or rejected booking.");
        }

        BigDecimal remainingToPayNow = booking.getPayableNowAmount().subtract(booking.getPaidAmount());
        if (remainingToPayNow.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "ALREADY_PAID",
                "Required payment amount for this booking has already been captured.");
        }

        if (!isConfigured()) {
            Payment unconfigured = new Payment();
            unconfigured.setBooking(booking);
            unconfigured.setGateway("RAZORPAY");
            unconfigured.setAmount(remainingToPayNow);
            unconfigured.setCurrency(currency);
            unconfigured.setPaymentType(booking.getPaymentPlan().name());
            unconfigured.setStatus(PaymentStatus.PENDING_GATEWAY_CONFIG);
            unconfigured.setFailureReason("RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET not configured");
            paymentRepository.save(unconfigured);

            throw new IntegrationNotConfiguredException(
                "RAZORPAY_NOT_CONFIGURED",
                "Razorpay credentials are not configured on this server. Your booking " + booking.getBookingReference() +
                " has been saved with status PENDING_PAYMENT and INR 0.00 paid. Configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to accept live or test payments."
            );
        }

        long amountPaise = remainingToPayNow.multiply(BigDecimal.valueOf(100))
            .setScale(0, RoundingMode.HALF_UP).longValueExact();

        try {
            String auth = Base64.getEncoder().encodeToString((keyId + ":" + keySecret).getBytes(StandardCharsets.UTF_8));
            Map<String, Object> reqBody = Map.of(
                "amount", amountPaise,
                "currency", currency,
                "receipt", booking.getBookingReference(),
                "notes", Map.of(
                    "bookingReference", booking.getBookingReference(),
                    "vehicle", booking.getVehicle().getMake() + " " + booking.getVehicle().getModel()
                )
            );
            Map<String, Object> resp = restClient.post()
                .uri(apiBaseUrl + "/orders")
                .header("Authorization", "Basic " + auth)
                .contentType(MediaType.APPLICATION_JSON)
                .body(reqBody)
                .retrieve()
                .body(Map.class);

            if (resp == null || resp.get("id") == null) {
                throw new IllegalStateException("Razorpay did not return an order id.");
            }
            String orderId = resp.get("id").toString();

            Payment payment = new Payment();
            payment.setBooking(booking);
            payment.setGateway("RAZORPAY");
            payment.setGatewayOrderId(orderId);
            payment.setAmount(remainingToPayNow);
            payment.setCurrency(currency);
            payment.setPaymentType(booking.getPaymentPlan().name());
            payment.setStatus(PaymentStatus.CREATED);
            paymentRepository.save(payment);

            return new RazorpayOrderResponse(
                booking.getBookingReference(),
                orderId,
                keyId,
                amountPaise,
                remainingToPayNow,
                currency,
                booking.getCustomerFullName(),
                booking.getCustomerEmail(),
                booking.getCustomerPhone()
            );
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "RAZORPAY_ORDER_FAILED",
                "Failed to create Razorpay order: " + ex.getMessage());
        }
    }

    @Transactional
    public BookingDto verifyRazorpayPayment(RazorpayVerifyRequest req, User user) {
        if (!isConfigured()) {
            throw new IntegrationNotConfiguredException(
                "RAZORPAY_NOT_CONFIGURED",
                "Razorpay secret is not configured; cannot verify payment signature."
            );
        }

        Booking booking = bookingService.getAuthorizedBookingEntity(req.bookingReference(), user);
        Payment payment = paymentRepository.findByGatewayOrderId(req.razorpayOrderId())
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ORDER_NOT_FOUND", "Payment order not found."));

        if (!payment.getBooking().getId().equals(booking.getId())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "ORDER_MISMATCH", "Order does not belong to this booking.");
        }

        String expected = computeSignature(req.razorpayOrderId(), req.razorpayPaymentId(), keySecret);
        boolean matches = MessageDigest.isEqual(
            expected.getBytes(StandardCharsets.UTF_8),
            req.razorpaySignature().trim().getBytes(StandardCharsets.UTF_8)
        );

        if (!matches) {
            payment.setStatus(PaymentStatus.FAILED);
            payment.setFailureReason("HMAC-SHA256 signature mismatch");
            paymentRepository.save(payment);
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_SIGNATURE",
                "Payment signature verification failed. Payment was NOT marked as captured.");
        }

        payment.setGatewayPaymentId(req.razorpayPaymentId());
        payment.setGatewaySignature(req.razorpaySignature());
        payment.setStatus(PaymentStatus.CAPTURED);
        paymentRepository.save(payment);

        booking.setPaidAmount(booking.getPaidAmount().add(payment.getAmount()));
        booking.setStatus(BookingStatus.PENDING_APPROVAL);
        bookingRepository.save(booking);

        notificationService.notifyBookingEvent(
            booking,
            "IVIRRAL DRIVE Payment Received — " + booking.getBookingReference(),
            "We captured INR " + payment.getAmount().toPlainString() + " (Payment ID: " + req.razorpayPaymentId() +
            ") for reservation " + booking.getBookingReference() + ". Your booking is now awaiting final concierge confirmation."
        );

        return bookingService.getBookingByReference(booking.getBookingReference(), user);
    }

    @Transactional
    @SuppressWarnings("unchecked")
    public PaymentDto refundPayment(Long paymentId, RefundRequest req) {
        Payment payment = paymentRepository.findDetailedById(paymentId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "PAYMENT_NOT_FOUND", "Payment not found."));

        if (payment.getStatus() != PaymentStatus.CAPTURED && payment.getStatus() != PaymentStatus.PARTIALLY_REFUNDED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "NOT_REFUNDABLE",
                "Only captured payments can be refunded. Current status: " + payment.getStatus());
        }

        if (!isConfigured()) {
            throw new IntegrationNotConfiguredException(
                "RAZORPAY_NOT_CONFIGURED",
                "Razorpay credentials are not configured; cannot execute an automated refund."
            );
        }

        BigDecimal remaining = payment.getAmount().subtract(payment.getRefundAmount());
        BigDecimal refundAmount = req.amount() == null ? remaining : req.amount();
        if (refundAmount.compareTo(BigDecimal.ZERO) <= 0 || refundAmount.compareTo(remaining) > 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_REFUND_AMOUNT",
                "Refund amount must be between INR 1.00 and INR " + remaining.toPlainString());
        }

        long amountPaise = refundAmount.multiply(BigDecimal.valueOf(100))
            .setScale(0, RoundingMode.HALF_UP).longValueExact();

        try {
            String auth = Base64.getEncoder().encodeToString((keyId + ":" + keySecret).getBytes(StandardCharsets.UTF_8));
            Map<String, Object> body = Map.of(
                "amount", amountPaise,
                "notes", Map.of("reason", req.reason() == null ? "Admin initiated refund" : req.reason())
            );
            Map<String, Object> resp = restClient.post()
                .uri(apiBaseUrl + "/payments/" + payment.getGatewayPaymentId() + "/refund")
                .header("Authorization", "Basic " + auth)
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(Map.class);

            String refundId = resp != null && resp.get("id") != null ? resp.get("id").toString() : null;
            if (refundId == null) {
                throw new IllegalStateException("Razorpay did not return a refund id.");
            }
            BigDecimal totalRefunded = payment.getRefundAmount().add(refundAmount);
            payment.setRefundAmount(totalRefunded);
            payment.setRefundId(refundId);
            payment.setRefundReason(req.reason());
            payment.setStatus(totalRefunded.compareTo(payment.getAmount()) >= 0
                ? PaymentStatus.REFUNDED : PaymentStatus.PARTIALLY_REFUNDED);

            return mapper.toPaymentDto(paymentRepository.save(payment));
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "RAZORPAY_REFUND_FAILED",
                "Razorpay refund request failed: " + ex.getMessage());
        }
    }

    public List<PaymentDto> getAllPayments() {
        return paymentRepository.findAllDetailed().stream().map(mapper::toPaymentDto).toList();
    }

    public static String computeSignature(String orderId, String paymentId, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] raw = mac.doFinal((orderId + "|" + paymentId).getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte b : raw) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (Exception ex) {
            throw new IllegalStateException("HMAC-SHA256 computation failed", ex);
        }
    }

    private boolean hasText(String s) {
        return s != null && !s.isBlank();
    }
}
