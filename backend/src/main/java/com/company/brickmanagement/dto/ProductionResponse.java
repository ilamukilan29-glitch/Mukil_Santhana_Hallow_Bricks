package com.company.brickmanagement.dto;

import com.company.brickmanagement.entity.Production;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.time.LocalDate;
import java.util.List;

@Getter
@AllArgsConstructor
public class ProductionResponse {
    private String id;
    private LocalDate date;
    private String productCode;
    private String productName;
    private Integer quantity;
    private String notes;
    private List<ProductionUsageResponse> usages;

    public static ProductionResponse from(Production production) {
        return new ProductionResponse(
                production.getId(),
                production.getDate(),
                production.getProduct().getProductCode(),
                production.getProduct().getName(),
                production.getQuantity(),
                production.getNotes(),
                production.getUsages().stream().map(ProductionUsageResponse::from).toList());
    }
}
