package com.ivirral.drive.controller;

import com.ivirral.drive.dto.ApiDtos.*;
import com.ivirral.drive.model.User;
import com.ivirral.drive.service.AuthService;
import com.ivirral.drive.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;
    private final AuthService authService;

    public PaymentController(PaymentService paymentService, AuthService authService) {
        this.paymentService = paymentService;
        this.authService = authService;
    }

    @GetMapping("/config-status")
    public RazorpayConfigStatus configStatus() {
        return paymentService.getConfigStatus();
    }

    @PostMapping("/razorpay/order")
    public RazorpayOrderResponse createOrder(@Valid @RequestBody RazorpayOrderRequest request, Authentication auth) {
        User user = authService.getCurrentUserEntity(auth.getName());
        return paymentService.createRazorpayOrder(request.bookingReference(), user);
    }

    @PostMapping("/razorpay/verify")
    public BookingDto verify(@Valid @RequestBody RazorpayVerifyRequest request, Authentication auth) {
        User user = authService.getCurrentUserEntity(auth.getName());
        return paymentService.verifyRazorpayPayment(request, user);
    }
}
