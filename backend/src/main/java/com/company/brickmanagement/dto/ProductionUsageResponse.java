package com.company.brickmanagement.dto;

import com.company.brickmanagement.entity.ProductionMaterialUsage;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;

@Getter
@AllArgsConstructor
public class ProductionUsageResponse {
    private String materialCode;
    private String materialName;
    private BigDecimal quantity;
    private String unit;

    public static ProductionUsageResponse from(ProductionMaterialUsage usage) {
        return new ProductionUsageResponse(
                usage.getMaterial().getCode(),
                usage.getMaterial().getName(),
                usage.getQuantity(),
                usage.getMaterial().getUnit());
    }
}
