package com.company.brickmanagement.service;

import com.company.brickmanagement.entity.*;
import com.company.brickmanagement.repository.*;
import org.springframework.stereotype.Service;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class DashboardService {
    private final SaleRepo saleRepo;
    private final ProductionRepo productionRepo;
    private final ExpenseRepo expenseRepo;
    private final ProductRepo productRepo;
    private final RawMaterialRepo rawMaterialRepo;
    private final ProductStockTransactionRepo productStockTransactionRepo;
    private final RawMaterialTransactionRepo rawMaterialTransactionRepo;

    public DashboardService(SaleRepo saleRepo, ProductionRepo productionRepo, ExpenseRepo expenseRepo,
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

    public Map<String, Object> getDashboardSummary() {
        LocalDate today = LocalDate.now();
        LocalDate startOfMonth = today.withDayOfMonth(1);

        // Today's Sales
        BigDecimal todaySales = saleRepo.findByDateBetween(today, today).stream()
                .filter(s -> !"Void".equalsIgnoreCase(s.getStatus()))
                .map(Sale::getGrandTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // Today's Production
        int todayProduction = productionRepo.findByDateBetween(today, today).stream()
                .mapToInt(Production::getQuantity)
                .sum();

        // Today's Expenses
        BigDecimal todayExpenses = expenseRepo.findByDateBetween(today, today).stream()
                .map(Expense::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // Monthly Sales
        BigDecimal monthlySales = saleRepo.findByDateBetween(startOfMonth, today).stream()
                .filter(s -> !"Void".equalsIgnoreCase(s.getStatus()))
                .map(Sale::getGrandTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // Product Stock count
        int totalProductStock = productRepo.findAll().stream()
                .mapToInt(p -> getProductStock(p.getId()))
                .sum();

        // Raw stock levels alert check
        long lowRawMaterialsCount = rawMaterialRepo.findAll().stream()
                .filter(rm -> getRawMaterialStock(rm.getId()).compareTo(new BigDecimal(rm.getMinimumStock())) <= 0)
                .count();

        Map<String, Object> summary = new HashMap<>();
        summary.put("todaySales", todaySales);
        summary.put("todayProduction", todayProduction);
        summary.put("todayExpenses", todayExpenses);
        summary.put("monthlySales", monthlySales);
        summary.put("totalProductStock", totalProductStock);
        summary.put("lowRawStockAlert", lowRawMaterialsCount > 0);

        // Recent Invoice table
        List<Sale> recentSales = saleRepo.findAll().stream()
                .sorted((a, b) -> b.getDate().compareTo(a.getDate()))
                .limit(5)
                .collect(Collectors.toList());

        List<Map<String, Object>> mappedSales = recentSales.stream().map(s -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", s.getId());
            map.put("date", s.getDate().toString());
            map.put("customerName", s.getCustomerName());
            map.put("grandTotal", s.getGrandTotal());
            map.put("status", s.getStatus());
            return map;
        }).collect(Collectors.toList());
        summary.put("recentSales", mappedSales);

        // Low stock alerts list
        List<Map<String, Object>> alerts = new ArrayList<>();
        rawMaterialRepo.findAll().forEach(rm -> {
            BigDecimal stock = getRawMaterialStock(rm.getId());
            if (stock.compareTo(new BigDecimal(rm.getMinimumStock())) <= 0) {
                Map<String, Object> a = new HashMap<>();
                a.put("id", "rm-" + rm.getCode());
                a.put("type", "Raw Material");
                a.put("name", rm.getName());
                a.put("qty", stock.toString() + " " + rm.getUnit());
                alerts.add(a);
            }
        });

        productRepo.findAll().forEach(p -> {
            int stock = getProductStock(p.getId());
            if (stock <= p.getMinimumStock()) {
                Map<String, Object> a = new HashMap<>();
                a.put("id", "p-" + p.getProductCode());
                a.put("type", "Product");
                a.put("name", p.getName());
                a.put("qty", stock + " Pcs");
                alerts.add(a);
            }
        });
        summary.put("alerts", alerts);

        return summary;
    }
}
