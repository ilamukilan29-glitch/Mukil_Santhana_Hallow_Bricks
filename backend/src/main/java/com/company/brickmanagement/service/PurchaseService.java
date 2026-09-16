package com.company.brickmanagement.service;

import com.company.brickmanagement.dto.PurchaseRequest;
import com.company.brickmanagement.dto.PurchaseItemRequest;
import com.company.brickmanagement.entity.*;
import com.company.brickmanagement.repository.*;
import com.company.brickmanagement.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.ArrayList;

@Service
public class PurchaseService {
    private final PurchaseRepo purchaseRepo;
    private final SupplierRepo supplierRepo;
    private final RawMaterialRepo rawMaterialRepo;
    private final RawMaterialTransactionRepo materialTransactionRepo;

    public PurchaseService(PurchaseRepo purchaseRepo, SupplierRepo supplierRepo,
            RawMaterialRepo rawMaterialRepo, RawMaterialTransactionRepo materialTransactionRepo) {
        this.purchaseRepo = purchaseRepo;
        this.supplierRepo = supplierRepo;
        this.rawMaterialRepo = rawMaterialRepo;
        this.materialTransactionRepo = materialTransactionRepo;
    }

    @Transactional(readOnly = true)
    public List<Purchase> getAllPurchases() {
        List<Purchase> purchases = purchaseRepo.findAll();
        purchases.forEach(purchase -> purchase.getItems().forEach(item -> {
            item.getMaterial().getCode();
            item.getMaterial().getName();
            item.getMaterial().getUnit();
        }));
        return purchases;
    }

    public Purchase getPurchaseById(Long id) {
        return purchaseRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase not found with id: " + id));
    }

    @Transactional
    public Purchase createPurchase(PurchaseRequest request) {
        Supplier supplier = request.getSupplierId() == null
                ? null
                : supplierRepo.findById(request.getSupplierId())
                        .orElseThrow(() -> new ResourceNotFoundException(
                                "Supplier not found with id: " + request.getSupplierId()));

        Purchase purchase = Purchase.builder()
                .supplier(supplier)
                .purchaseDate(request.getPurchaseDate())
                .notes(request.getNotes())
                .totalAmount(BigDecimal.ZERO)
                .build();

        BigDecimal total = BigDecimal.ZERO;
        for (PurchaseItemRequest itemReq : request.getItems()) {
            RawMaterial material = rawMaterialRepo.findByCode(itemReq.getMaterialCode())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Raw material not found with code: " + itemReq.getMaterialCode()));

            BigDecimal amount = itemReq.getQuantity().multiply(itemReq.getRate());
            total = total.add(amount);

            PurchaseItem item = PurchaseItem.builder()
                    .purchase(purchase)
                    .material(material)
                    .quantity(itemReq.getQuantity())
                    .rate(itemReq.getRate())
                    .amount(amount)
                    .build();
            purchase.getItems().add(item);
        }
        purchase.setTotalAmount(total);
        Purchase savedPurchase = purchaseRepo.save(purchase);

        // Record stock transaction for each purchased item
        for (PurchaseItem item : savedPurchase.getItems()) {
            RawMaterial material = item.getMaterial();
            materialTransactionRepo.save(RawMaterialTransaction.builder()
                    .material(material)
                    .transactionType("PURCHASE")
                    .quantity(item.getQuantity())
                    .reference("PUR-" + savedPurchase.getId())
                    .date(savedPurchase.getPurchaseDate())
                    .notes("Procured " + item.getQuantity() + " " + material.getUnit()
                            + (supplier == null ? "" : " from " + supplier.getName()))
                    .build());
        }

        return savedPurchase;
    }

    @Transactional
    public void clearPurchases() {
        materialTransactionRepo.deleteByTransactionType("PURCHASE");
        purchaseRepo.deleteAll();
    }
}
