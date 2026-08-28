package com.company.brickmanagement.controller;

import com.company.brickmanagement.entity.Expense;
import com.company.brickmanagement.entity.Production;
import com.company.brickmanagement.entity.Sale;
import com.company.brickmanagement.service.ReportService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/sales")
    public ResponseEntity<List<Sale>> getSalesReport(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end) {
        return ResponseEntity.ok(reportService.getSalesReport(start, end));
    }

    @GetMapping("/production")
    public ResponseEntity<List<Production>> getProductionReport(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end) {
        return ResponseEntity.ok(reportService.getProductionReport(start, end));
    }

    @GetMapping("/expenses")
    public ResponseEntity<List<Expense>> getExpenseReport(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end) {
        return ResponseEntity.ok(reportService.getExpenseReport(start, end));
    }

    @GetMapping("/raw-material-usage")
    public ResponseEntity<Map<String, Object>> getRawMaterialUsageReport(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end) {
        return ResponseEntity.ok(reportService.getRawMaterialUsageReport(start, end));
    }

    @GetMapping("/stock")
    public ResponseEntity<List<Map<String, Object>>> getStockReport() {
        return ResponseEntity.ok(reportService.getStockReport());
    }
}
