package com.company.brickmanagement.service;

import com.company.brickmanagement.dto.BillRequest;
import com.company.brickmanagement.dto.BillItemRequest;
import com.company.brickmanagement.entity.*;
import com.company.brickmanagement.repository.*;
import com.company.brickmanagement.exception.ResourceNotFoundException;
import com.company.brickmanagement.exception.InsufficientStockException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
public class SaleService {
    private final SaleRepo saleRepo;
    private final ProductRepo productRepo;
    private final ProductStockTransactionRepo productStockTransactionRepo;
    private final CustomerRepo customerRepo;

    public SaleService(SaleRepo saleRepo, ProductRepo productRepo,
            ProductStockTransactionRepo productStockTransactionRepo, CustomerRepo customerRepo) {
        this.saleRepo = saleRepo;
        this.productRepo = productRepo;
        this.productStockTransactionRepo = productStockTransactionRepo;
        this.customerRepo = customerRepo;
    }

    @Transactional(readOnly = true)
    public List<Sale> getAllSales() {
        List<Sale> sales = saleRepo.findAll();
        sales.forEach(sale -> sale.getItems().forEach(item -> {
            item.getProduct().getProductCode();
            item.getProduct().getName();
        }));
        return sales;
    }

    @Transactional(readOnly = true)
    public Sale getSaleById(String id) {
        Sale sale = saleRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found with id: " + id));
        sale.getItems().forEach(item -> item.getProduct().getName());
        return sale;
    }

    public List<Sale> getSalesBetween(LocalDate start, LocalDate end) {
        return saleRepo.findByDateBetween(start, end);
    }

    // Calculates current available stock from ledger transactions
    public int getProductStock(Long productId) {
        return productStockTransactionRepo.findByProductId(productId).stream()
                .mapToInt(ProductStockTransaction::getQuantity)
                .sum();
    }

    @Transactional
    public Sale createSale(BillRequest request) {
        String paymentStatus = "Pending".equalsIgnoreCase(request.getStatus()) ? "Pending" : "Paid";
        // Generate next invoice ID
        long count = saleRepo.count();
        String invoiceNo = String.format("INV-%06d", count + 126);

        Sale sale = Sale.builder()
                .id(invoiceNo)
                .date(request.getDate())
                .customerName(request.getCustomerName())
                .customerPhone(request.getCustomerPhone())
                .customerAddress(request.getCustomerAddress())
                .subtotal(BigDecimal.ZERO)
                .transportCharge(request.getTransportCharge())
                .grandTotal(BigDecimal.ZERO)
                .status(paymentStatus)
                .build();

        BigDecimal subtotal = BigDecimal.ZERO;

        for (BillItemRequest itemReq : request.getItems()) {
            Product product = productRepo.findByProductCode(itemReq.getProductCode())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Product not found with code: " + itemReq.getProductCode()));

            // 1. Stock Validation Check inside the transaction
            int availableStock = getProductStock(product.getId());
            if (availableStock < itemReq.getQuantity()) {
                throw new InsufficientStockException("Insufficient stock for " + product.getName() +
                        ". Available: " + availableStock + ", Requested: " + itemReq.getQuantity());
            }

            BigDecimal amount = itemReq.getRate().multiply(new BigDecimal(itemReq.getQuantity()));
            subtotal = subtotal.add(amount);

            SaleItem item = SaleItem.builder()
                    .sale(sale)
                    .product(product)
                    .quantity(itemReq.getQuantity())
                    .rate(itemReq.getRate())
                    .amount(amount)
                    .build();
            sale.getItems().add(item);
        }

        sale.setSubtotal(subtotal);
        sale.setGrandTotal(subtotal.add(request.getTransportCharge()));

        Sale savedSale = saleRepo.save(sale);

        // 2. Add customer to database registry if new
        String nameTrimmed = request.getCustomerName().trim();
        List<Customer> match = customerRepo.findByNameContainingIgnoreCaseOrPhoneContaining(nameTrimmed, nameTrimmed);
        if (match.isEmpty()) {
            customerRepo.save(Customer.builder()
                    .name(nameTrimmed)
                    .phone(request.getCustomerPhone())
                    .address(request.getCustomerAddress())
                    .notes("Created via Invoice " + invoiceNo)
                    .active(true)
                    .build());
        }

        // 3. Record stock deduction transaction (negative quantity)
        for (SaleItem item : savedSale.getItems()) {
            productStockTransactionRepo.save(ProductStockTransaction.builder()
                    .product(item.getProduct())
                    .transactionType("SALE")
                    .quantity(-item.getQuantity())
                    .reference(invoiceNo)
                    .date(savedSale.getDate())
                    .notes("Sold to " + savedSale.getCustomerName() + " on " + invoiceNo)
                    .build());
        }

        return savedSale;
    }

    @Transactional
    public Sale cancelSale(String id) {
        Sale sale = getSaleById(id);

        if ("Void".equalsIgnoreCase(sale.getStatus()) || "Cancelled".equalsIgnoreCase(sale.getStatus())) {
            throw new IllegalArgumentException("Invoice is already cancelled or voided.");
        }

        // Change status
        sale.setStatus("Void");
        Sale savedSale = saleRepo.save(sale);

        // Restore stock levels by writing positive transactions in stock history
        for (SaleItem item : savedSale.getItems()) {
            productStockTransactionRepo.save(ProductStockTransaction.builder()
                    .product(item.getProduct())
                    .transactionType("RETURN")
                    .quantity(item.getQuantity())
                    .reference(id)
                    .date(LocalDate.now())
                    .notes("Returned due to Void Invoice: " + id)
                    .build());
        }

        return savedSale;
    }

    @Transactional
    public Sale updatePaymentStatus(String id, String status) {
        Sale sale = getSaleById(id);
        if ("Void".equalsIgnoreCase(sale.getStatus()) || "Cancelled".equalsIgnoreCase(sale.getStatus())) {
            throw new IllegalArgumentException("A voided invoice cannot change payment status.");
        }
        if (!"Paid".equalsIgnoreCase(status) && !"Pending".equalsIgnoreCase(status)) {
            throw new IllegalArgumentException("Payment status must be Paid or Pending.");
        }
        sale.setStatus(status.substring(0, 1).toUpperCase() + status.substring(1).toLowerCase());
        return saleRepo.save(sale);
    }
}
