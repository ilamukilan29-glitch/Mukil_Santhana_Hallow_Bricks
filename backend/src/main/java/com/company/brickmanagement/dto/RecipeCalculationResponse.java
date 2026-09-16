package com.company.brickmanagement.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import java.math.BigDecimal;

@Getter
@AllArgsConstructor
public class RecipeCalculationResponse {
    private String productCode;
    private String productName;
    private String mode;
    private BigDecimal targetBlocks;
    private BigDecimal cementPacks;
    private BigDecimal expectedBlocks;
    private BigDecimal cement;
    private BigDecimal stoneChips;
    private BigDecimal stoneDust;
    private String cementUnit;
    private String stoneChipsUnit;
    private String stoneDustUnit;
}
