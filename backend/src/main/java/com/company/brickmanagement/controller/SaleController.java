package com.company.brickmanagement.controller;

import com.company.brickmanagement.dto.BillRequest;
import com.company.brickmanagement.dto.SaleResponse;
import com.company.brickmanagement.entity.Sale;
import com.company.brickmanagement.entity.SaleItem;
import com.company.brickmanagement.service.SaleService;
import com.company.brickmanagement.service.CompanySettingsService;
import com.company.brickmanagement.entity.CompanySettings;
import jakarta.validation.Valid;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/sales")
public class SaleController {

    private final SaleService saleService;
    private final CompanySettingsService settingsService;

    public SaleController(SaleService saleService, CompanySettingsService settingsService) {
        this.saleService = saleService;
        this.settingsService = settingsService;
    }

    @GetMapping
    public ResponseEntity<List<SaleResponse>> getAllSales() {
        return ResponseEntity.ok(saleService.getAllSales().stream().map(SaleResponse::from).toList());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Sale> getSaleById(@PathVariable String id) {
        return ResponseEntity.ok(saleService.getSaleById(id));
    }

    @PostMapping
    public ResponseEntity<Sale> createSale(@Valid @RequestBody BillRequest request) {
        return ResponseEntity.ok(saleService.createSale(request));
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<Sale> cancelSale(@PathVariable String id) {
        return ResponseEntity.ok(saleService.cancelSale(id));
    }

    @PatchMapping("/{id}/payment-status")
    public ResponseEntity<SaleResponse> updatePaymentStatus(@PathVariable String id,
            @RequestBody Map<String, String> request) {
        return ResponseEntity.ok(SaleResponse.from(saleService.updatePaymentStatus(id, request.get("status"))));
    }

    @GetMapping("/{id}/pdf")
    public ResponseEntity<byte[]> generateInvoicePdf(@PathVariable String id) {
        Sale sale = saleService.getSaleById(id);
        CompanySettings settings;
        try {
            settings = settingsService.getSettings();
        } catch (Exception e) {
            settings = CompanySettings.builder()
                    .companyName("Sri Murugan Hallow Bricks")
                    .companyAddress("Namakkal, Tamil Nadu")
                    .companyPhone("+91 99440 12345")
                    .companyEmail("info@muruganhallowbricks.com")
                    .footerMessage("Thank you for your business.")
                    .defaultTransportCharge(BigDecimal.ZERO)
                    .build();
        }

        try (PDDocument document = new PDDocument()) {
            PDPage page = new PDPage(PDRectangle.A4);
            document.addPage(page);

            try (PDPageContentStream cs = new PDPageContentStream(document, page)) {
                // Draw Company Name Header
                drawText(cs, settings.getCompanyName().toUpperCase(), 50, 770, 16, true);
                drawText(cs, settings.getCompanyAddress(), 50, 750, 10, false);
                drawText(cs, "Phone: " + settings.getCompanyPhone() + " | Email: " + settings.getCompanyEmail(), 50,
                        735, 10, false);

                // Draw TAX INVOICE Title
                drawText(cs, "TAX INVOICE", 400, 770, 16, true);
                drawText(cs, "Invoice No: " + sale.getId(), 400, 750, 10, true);
                drawText(cs, "Date: " + sale.getDate().toString(), 400, 735, 10, false);
                drawText(cs, "Status: " + sale.getStatus().toUpperCase(), 400, 720, 10, true);

                // Divider line
                cs.moveTo(50, 700);
                cs.lineTo(545, 700);
                cs.stroke();

                // Customer section
                drawText(cs, "BILLED TO:", 50, 680, 11, true);
                drawText(cs, sale.getCustomerName(), 50, 660, 12, true);
                if (sale.getCustomerPhone() != null && !sale.getCustomerPhone().isEmpty()) {
                    drawText(cs, "Phone: +91 " + sale.getCustomerPhone(), 50, 645, 10, false);
                }
                if (sale.getCustomerAddress() != null && !sale.getCustomerAddress().isEmpty()) {
                    drawText(cs, "Address: " + sale.getCustomerAddress(), 50, 630, 10, false);
                }

                // Table Header
                cs.moveTo(50, 590);
                cs.lineTo(545, 590);
                cs.stroke();

                drawText(cs, "S.No", 55, 575, 10, true);
                drawText(cs, "Product Description", 100, 575, 10, true);
                drawText(cs, "Qty", 320, 575, 10, true);
                drawText(cs, "Rate (INR)", 400, 575, 10, true);
                drawText(cs, "Amount (INR)", 480, 575, 10, true);

                cs.moveTo(50, 565);
                cs.lineTo(545, 565);
                cs.stroke();

                // Table items
                float yOffset = 545;
                int count = 1;
                for (SaleItem item : sale.getItems()) {
                    drawText(cs, String.valueOf(count++), 55, yOffset, 10, false);
                    drawText(cs, item.getProduct().getName(), 100, yOffset, 10, false);
                    drawText(cs, item.getQuantity().toString(), 320, yOffset, 10, false);
                    drawText(cs, "Rs " + item.getRate().setScale(0).toString(), 400, yOffset, 10, false);
                    drawText(cs, "Rs " + item.getAmount().setScale(0).toString(), 480, yOffset, 10, true);
                    yOffset -= 20;
                }

                cs.moveTo(50, yOffset + 10);
                cs.lineTo(545, yOffset + 10);
                cs.stroke();

                // Totals Block
                yOffset -= 15;
                drawText(cs, "Subtotal:", 350, yOffset, 10, false);
                drawText(cs, "Rs " + sale.getSubtotal().setScale(0).toString(), 480, yOffset, 10, false);

                yOffset -= 15;
                drawText(cs, "Transport Charge:", 350, yOffset, 10, false);
                drawText(cs, "Rs " + sale.getTransportCharge().setScale(0).toString(), 480, yOffset, 10, false);

                yOffset -= 20;
                cs.moveTo(350, yOffset + 10);
                cs.lineTo(545, yOffset + 10);
                cs.stroke();

                drawText(cs, "GRAND TOTAL:", 350, yOffset, 11, true);
                drawText(cs, "Rs " + sale.getGrandTotal().setScale(0).toString(), 480, yOffset, 11, true);

                // Footer Message
                drawText(cs, settings.getFooterMessage(), 50, 80, 10, false);
                drawText(cs, "Authorized Signatory: ________________________", 320, 80, 10, true);
            }

            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            document.save(baos);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_PDF);
            headers.setContentDispositionFormData("attachment", "Invoice-" + id + ".pdf");
            return ResponseEntity.ok()
                    .headers(headers)
                    .body(baos.toByteArray());

        } catch (IOException e) {
            return ResponseEntity.internalServerError().build();
        }
    }

    private void drawText(PDPageContentStream cs, String text, float x, float y, float fontSize, boolean bold)
            throws IOException {
        cs.beginText();
        if (bold) {
            cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD), fontSize);
        } else {
            cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), fontSize);
        }
        cs.newLineAtOffset(x, y);
        cs.showText(text);
        cs.endText();
    }
}
