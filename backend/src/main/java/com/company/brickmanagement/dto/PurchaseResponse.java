package com.company.brickmanagement.dto;

import com.company.brickmanagement.entity.Purchase;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Getter
@AllArgsConstructor
public class PurchaseResponse {
    private Long id;
    private LocalDate purchaseDate;
    private BigDecimal totalAmount;
    private String notes;
    private List<PurchaseItemResponse> items;

    public static PurchaseResponse from(Purchase purchase) {
        List<PurchaseItemResponse> items = purchase.getItems().stream()
                .map(item -> new PurchaseItemResponse(
                        item.getId(),
                        item.getMaterial().getCode(),
                        item.getMaterial().getName(),
                        item.getMaterial().getUnit(),
                        item.getQuantity(),
                        item.getRate()))
                .toList();
        return new PurchaseResponse(purchase.getId(), purchase.getPurchaseDate(), purchase.getTotalAmount(),
                purchase.getNotes(), items);
    }
}