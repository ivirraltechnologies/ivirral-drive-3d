package com.ivirral.drive.controller;

import com.ivirral.drive.dto.ApiDtos.*;
import com.ivirral.drive.model.Booking;
import com.ivirral.drive.model.User;
import com.ivirral.drive.service.AuthService;
import com.ivirral.drive.service.BookingService;
import com.ivirral.drive.service.InvoiceService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private final BookingService bookingService;
    private final AuthService authService;
    private final InvoiceService invoiceService;

    public BookingController(BookingService bookingService, AuthService authService, InvoiceService invoiceService) {
        this.bookingService = bookingService;
        this.authService = authService;
        this.invoiceService = invoiceService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BookingDto create(@Valid @RequestBody CreateBookingRequest request, Authentication auth) {
        User user = authService.getCurrentUserEntity(auth.getName());
        return bookingService.createBooking(user, request);
    }

    @GetMapping("/my")
    public List<BookingDto> myBookings(Authentication auth) {
        User user = authService.getCurrentUserEntity(auth.getName());
        return bookingService.getMyBookings(user);
    }

    @GetMapping("/{ref}")
    public BookingDto getByReference(@PathVariable String ref, Authentication auth) {
        User user = authService.getCurrentUserEntity(auth.getName());
        return bookingService.getBookingByReference(ref, user);
    }

    @PostMapping("/{ref}/cancel")
    public BookingDto cancel(
            @PathVariable String ref,
            @RequestBody(required = false) CancelBookingRequest request,
            Authentication auth) {
        User user = authService.getCurrentUserEntity(auth.getName());
        return bookingService.cancelBooking(ref, user, request == null ? null : request.reason());
    }

    @GetMapping("/{ref}/invoice")
    public ResponseEntity<byte[]> downloadInvoice(@PathVariable String ref, Authentication auth) {
        User user = authService.getCurrentUserEntity(auth.getName());
        Booking booking = bookingService.getAuthorizedBookingEntity(ref, user);
        byte[] pdf = invoiceService.generateInvoicePdf(booking);
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"IVIRRAL-DRIVE-" + booking.getBookingReference() + ".pdf\"")
            .contentType(MediaType.APPLICATION_PDF)
            .body(pdf);
    }
}
