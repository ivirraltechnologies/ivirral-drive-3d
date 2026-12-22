package com.ivirral.drive.service;

import com.ivirral.drive.model.Booking;
import com.lowagie.text.*;
import com.lowagie.text.Font;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

@Service
public class InvoiceService {

    private static final DateTimeFormatter IST_FMT =
        DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a 'IST'").withZone(ZoneId.of("Asia/Kolkata"));

    public byte[] generateInvoicePdf(Booking b) {
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 42, 42, 46, 46);
            PdfWriter.getInstance(doc, baos);
            doc.open();

            Color obsidian = new Color(15, 17, 22);
            Color charcoal = new Color(32, 36, 44);
            Color orange = new Color(249, 99, 2);
            Color muted = new Color(108, 115, 128);
            Color lightBg = new Color(245, 246, 248);

            Font brandFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 22, obsidian);
            Font tagFont = FontFactory.getFont(FontFactory.HELVETICA, 9, muted);
            Font h2Font = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12, charcoal);
            Font labelFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, muted);
            Font bodyFont = FontFactory.getFont(FontFactory.HELVETICA, 10, obsidian);
            Font totalFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12, orange);

            // Header bar
            PdfPTable header = new PdfPTable(2);
            header.setWidthPercentage(100);
            header.setWidths(new float[]{60, 40});

            PdfPCell brandCell = new PdfPCell();
            brandCell.setBorder(Rectangle.NO_BORDER);
            brandCell.addElement(new Paragraph("IVIRRAL DRIVE", brandFont));
            brandCell.addElement(new Paragraph("LUXURY AUTOMOTIVE MOBILITY  |  INDIA", tagFont));
            header.addCell(brandCell);

            PdfPCell metaCell = new PdfPCell();
            metaCell.setBorder(Rectangle.NO_BORDER);
            metaCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
            Paragraph pInv = new Paragraph("TAX INVOICE / RECEIPT", FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, orange));
            pInv.setAlignment(Element.ALIGN_RIGHT);
            metaCell.addElement(pInv);
            Paragraph pRef = new Paragraph("Ref: " + b.getBookingReference(), bodyFont);
            pRef.setAlignment(Element.ALIGN_RIGHT);
            metaCell.addElement(pRef);
            Paragraph pDate = new Paragraph("Issued: " + IST_FMT.format(b.getCreatedAt()), tagFont);
            pDate.setAlignment(Element.ALIGN_RIGHT);
            metaCell.addElement(pDate);
            header.addCell(metaCell);
            doc.add(header);

            Paragraph rule = new Paragraph(" ");
            rule.setSpacingAfter(8);
            doc.add(rule);

            // Status Banner (honest payment state!)
            boolean fullyPaid = b.getPaidAmount().compareTo(b.getTotalAmount()) >= 0;
            boolean partiallyPaid = b.getPaidAmount().compareTo(BigDecimal.ZERO) > 0;
            String paymentHeadline = fullyPaid
                ? "PAYMENT STATUS: PAID IN FULL"
                : partiallyPaid
                    ? "PAYMENT STATUS: PARTIALLY PAID (INR " + b.getPaidAmount().toPlainString() + ")"
                    : "PAYMENT STATUS: UNPAID / PENDING PAYMENT";

            PdfPTable statusBox = new PdfPTable(1);
            statusBox.setWidthPercentage(100);
            PdfPCell sCell = new PdfPCell(new Phrase(
                paymentHeadline + "   |   BOOKING STATUS: " + b.getStatus().name(),
                FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9.5f, fullyPaid ? new Color(16, 128, 86) : orange)
            ));
            sCell.setBackgroundColor(lightBg);
            sCell.setPadding(10);
            sCell.setBorderColor(fullyPaid ? new Color(16, 128, 86) : orange);
            statusBox.addCell(sCell);
            doc.add(statusBox);

            doc.add(new Paragraph(" "));

            // Customer & Vehicle details side by side
            PdfPTable info = new PdfPTable(2);
            info.setWidthPercentage(100);
            info.setSpacingAfter(14);
            info.setWidths(new float[]{50, 50});

            PdfPCell cust = new PdfPCell();
            cust.setBorderColor(new Color(225, 228, 232));
            cust.setPadding(10);
            cust.addElement(new Paragraph("BILLED TO", labelFont));
            cust.addElement(new Paragraph(b.getCustomerFullName(), h2Font));
            cust.addElement(new Paragraph("Email: " + b.getCustomerEmail(), bodyFont));
            cust.addElement(new Paragraph("Phone: " + b.getCustomerPhone(), bodyFont));
            if (b.getDrivingLicenseNumber() != null && !b.getDrivingLicenseNumber().isBlank()) {
                cust.addElement(new Paragraph("Driving License: " + b.getDrivingLicenseNumber(), bodyFont));
            }
            info.addCell(cust);

            PdfPCell veh = new PdfPCell();
            veh.setBorderColor(new Color(225, 228, 232));
            veh.setPadding(10);
            veh.addElement(new Paragraph("VEHICLE & ITINERARY", labelFont));
            veh.addElement(new Paragraph(b.getVehicle().getMake() + " " + b.getVehicle().getModel(), h2Font));
            veh.addElement(new Paragraph(b.getVehicle().getVariant() + "  •  " + b.getVehicle().getRegistrationNumber(), tagFont));
            veh.addElement(new Paragraph("Finish: " + (b.getSelectedColorName() != null ? b.getSelectedColorName() : b.getVehicle().getDefaultColorName()), bodyFont));
            veh.addElement(new Paragraph("Service: " + b.getDriveType().name().replace('_', ' '), bodyFont));
            veh.addElement(new Paragraph("Passengers: " + b.getAdultsCount() + " Adults, " + b.getChildrenCount() + " Children", bodyFont));
            info.addCell(veh);
            doc.add(info);

            // Schedule strip
            PdfPTable sched = new PdfPTable(2);
            sched.setWidthPercentage(100);
            sched.setSpacingAfter(16);
            addSchedCell(sched, "PICKUP", b.getPickupLocation() + "\n" + IST_FMT.format(b.getPickupDateTime()), labelFont, bodyFont);
            addSchedCell(sched, "RETURN / DROP-OFF", b.getDropoffLocation() + "\n" + IST_FMT.format(b.getReturnDateTime()), labelFont, bodyFont);
            doc.add(sched);

            // Itemized pricing table
            PdfPTable charges = new PdfPTable(2);
            charges.setWidthPercentage(100);
            charges.setWidths(new float[]{72, 28});

            addHeaderCell(charges, "DESCRIPTION", Element.ALIGN_LEFT, obsidian);
            addHeaderCell(charges, "AMOUNT (INR)", Element.ALIGN_RIGHT, obsidian);

            addChargeRow(charges, "Vehicle Rental (" + b.getRentalDays() + (b.getRentalDays() == 1 ? " day" : " days") + ")", b.getBaseAmount(), bodyFont);
            if (b.getChauffeurFee().compareTo(BigDecimal.ZERO) > 0) {
                addChargeRow(charges, "Executive Chauffeur Service", b.getChauffeurFee(), bodyFont);
            }
            addChargeRow(charges, "GST (18%)", b.getGstAmount(), bodyFont);
            addChargeRow(charges, "Refundable Security Deposit", b.getSecurityDeposit(), bodyFont);

            PdfPCell totLabel = new PdfPCell(new Phrase("TOTAL BOOKING VALUE", totalFont));
            totLabel.setPadding(10);
            totLabel.setBackgroundColor(lightBg);
            totLabel.setBorderColor(new Color(220, 224, 230));
            charges.addCell(totLabel);

            PdfPCell totVal = new PdfPCell(new Phrase("INR " + b.getTotalAmount().toPlainString(), totalFont));
            totVal.setPadding(10);
            totVal.setHorizontalAlignment(Element.ALIGN_RIGHT);
            totVal.setBackgroundColor(lightBg);
            totVal.setBorderColor(new Color(220, 224, 230));
            charges.addCell(totVal);

            addChargeRow(charges, "Amount Payable Now (" + b.getPaymentPlan().name() + ")", b.getPayableNowAmount(), bodyFont);
            addChargeRow(charges, "Amount Paid to Date", b.getPaidAmount(), bodyFont);
            addChargeRow(charges, "Balance Remaining", b.getTotalAmount().subtract(b.getPaidAmount()).max(BigDecimal.ZERO), bodyFont);

            doc.add(charges);

            Paragraph footer = new Paragraph(
                "\nThank you for choosing IVIRRAL DRIVE. Refundable security deposit is returned within 5–7 business days post-inspection. " +
                "This document reflects live server-verified payment records. For concierge assistance, email concierge@ivirraldrive.in.",
                tagFont
            );
            footer.setSpacingBefore(18);
            doc.add(footer);

            doc.close();
            return baos.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to generate PDF invoice: " + ex.getMessage(), ex);
        }
    }

    private void addSchedCell(PdfPTable t, String title, String value, Font labelFont, Font bodyFont) {
        PdfPCell c = new PdfPCell();
        c.setPadding(8);
        c.setBackgroundColor(new Color(248, 249, 250));
        c.setBorderColor(new Color(225, 228, 232));
        c.addElement(new Paragraph(title, labelFont));
        c.addElement(new Paragraph(value, bodyFont));
        t.addCell(c);
    }

    private void addHeaderCell(PdfPTable t, String text, int align, Color bg) {
        PdfPCell c = new PdfPCell(new Phrase(text, FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, Color.WHITE)));
        c.setBackgroundColor(bg);
        c.setPadding(9);
        c.setHorizontalAlignment(align);
        t.addCell(c);
    }

    private void addChargeRow(PdfPTable t, String label, BigDecimal amount, Font bodyFont) {
        PdfPCell l = new PdfPCell(new Phrase(label, bodyFont));
        l.setPadding(8);
        l.setBorderColor(new Color(230, 233, 238));
        t.addCell(l);

        PdfPCell r = new PdfPCell(new Phrase("INR " + amount.toPlainString(), bodyFont));
        r.setPadding(8);
        r.setHorizontalAlignment(Element.ALIGN_RIGHT);
        r.setBorderColor(new Color(230, 233, 238));
        t.addCell(r);
    }
}
