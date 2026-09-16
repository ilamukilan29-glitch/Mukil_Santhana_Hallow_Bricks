package com.company.brickmanagement.controller;

import com.company.brickmanagement.dto.PurchaseRequest;
import com.company.brickmanagement.dto.PurchaseResponse;
import com.company.brickmanagement.entity.Purchase;
import com.company.brickmanagement.service.PurchaseService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/purchases")
@PreAuthorize("hasRole('ROLE_ADMIN')")
public class PurchaseController {

    private final PurchaseService purchaseService;

    public PurchaseController(PurchaseService purchaseService) {
        this.purchaseService = purchaseService;
    }

    @GetMapping
    public ResponseEntity<List<PurchaseResponse>> getAllPurchases() {
        return ResponseEntity.ok(purchaseService.getAllPurchases().stream().map(PurchaseResponse::from).toList());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Purchase> getPurchaseById(@PathVariable Long id) {
        return ResponseEntity.ok(purchaseService.getPurchaseById(id));
    }

    @PostMapping
    public ResponseEntity<Purchase> createPurchase(@Valid @RequestBody PurchaseRequest request) {
        return ResponseEntity.ok(purchaseService.createPurchase(request));
    }

    @DeleteMapping
    public ResponseEntity<Void> clearPurchases() {
        purchaseService.clearPurchases();
        return ResponseEntity.noContent().build();
    }
}
