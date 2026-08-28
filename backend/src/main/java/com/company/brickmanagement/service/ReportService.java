package com.company.brickmanagement.service;

import com.company.brickmanagement.entity.*;
import com.company.brickmanagement.repository.*;
import org.springframework.stereotype.Service;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ReportService {
    private final SaleRepo saleRepo;
    private final ProductionRepo productionRepo;
    private final ExpenseRepo expenseRepo;
    private final ProductRepo productRepo;
    private final RawMaterialRepo rawMaterialRepo;
    private final ProductStockTransactionRepo productStockTransactionRepo;
    private final RawMaterialTransactionRepo rawMaterialTransactionRepo;

    public ReportService(SaleRepo saleRepo, ProductionRepo productionRepo, ExpenseRepo expenseRepo,
            ProductRepo productRepo, RawMaterialRepo rawMaterialRepo,
            ProductStockTransactionRepo productStockTransactionRepo,
            RawMaterialTransactionRepo rawMaterialTransactionRepo) {
        this.saleRepo = saleRepo;
        this.productionRepo = productionRepo;
        this.expenseRepo = expenseRepo;
        this.productRepo = productRepo;
        this.rawMaterialRepo = rawMaterialRepo;
        this.productStockTransactionRepo = productStockTransactionRepo;
        this.rawMaterialTransactionRepo = rawMaterialTransactionRepo;
    }

    public int getProductStock(Long productId) {
        return productStockTransactionRepo.findByProductId(productId).stream()
                .mapToInt(ProductStockTransaction::getQuantity)
                .sum();
    }

    public BigDecimal getRawMaterialStock(Long materialId) {
        return rawMaterialTransactionRepo.findByMaterialId(materialId).stream()
                .map(RawMaterialTransaction::getQuantity)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public List<Sale> getSalesReport(LocalDate start, LocalDate end) {
        return saleRepo.findByDateBetween(start, end).stream()
                .filter(s -> !"Void".equalsIgnoreCase(s.getStatus()))
                .collect(Collectors.toList());
    }

    public List<Production> getProductionReport(LocalDate start, LocalDate end) {
        return productionRepo.findByDateBetween(start, end);
    }

    public List<Expense> getExpenseReport(LocalDate start, LocalDate end) {
        return expenseRepo.findByDateBetween(start, end);
    }

    public Map<String, Object> getRawMaterialUsageReport(LocalDate start, LocalDate end) {
        List<RawMaterialTransaction> usages = rawMaterialTransactionRepo.findByDateBetween(start, end).stream()
                .filter(t -> "PRODUCTION_USAGE".equalsIgnoreCase(t.getTransactionType()))
                .collect(Collectors.toList());

        Map<String, BigDecimal> totalUsage = new HashMap<>();
        usages.forEach(t -> {
            String code = t.getMaterial().getCode();
            // Usage is recorded as negative, so negate it for report display
            BigDecimal qty = t.getQuantity().abs();
            totalUsage.put(code, totalUsage.getOrDefault(code, BigDecimal.ZERO).add(qty));
        });

        Map<String, Object> report = new HashMap<>();
        report.put("startDate", start.toString());
        report.put("endDate", end.toString());
        report.put("usages", totalUsage);
        return report;
    }

    public List<Map<String, Object>> getStockReport() {
        List<Map<String, Object>> list = new ArrayList<>();

        productRepo.findByActiveTrueOrderByIdAsc().forEach(p -> {
            Map<String, Object> m = new HashMap<>();
            m.put("name", p.getName());
            m.put("code", p.getProductCode());
            m.put("type", "Product");
            m.put("stock", getProductStock(p.getId()));
            m.put("minStock", p.getMinimumStock());
            list.add(m);
        });

        rawMaterialRepo.findByActiveTrueOrderByIdAsc().forEach(rm -> {
            Map<String, Object> m = new HashMap<>();
            m.put("name", rm.getName());
            m.put("code", rm.getCode());
            m.put("type", "Raw Material");
            m.put("stock", getRawMaterialStock(rm.getId()));
            m.put("minStock", rm.getMinimumStock());
            list.add(m);
        });

        return list;
    }
}
