package com.company.brickmanagement.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.math.BigDecimal;

@Data
public class RecipeRequest {
    @NotBlank
    private String productCode;

    @NotNull
    @DecimalMin(value = "0.0001")
    private BigDecimal blocksPerCementPack;

    @NotNull
    @DecimalMin(value = "0.0", inclusive = true)
    private BigDecimal cementQuantityPerPack;

    @NotBlank
    private String cementUnit;

    @NotNull
    @DecimalMin(value = "0.0", inclusive = true)
    private BigDecimal stoneChipsPerPack;

    @NotBlank
    private String stoneChipsUnit;

    @NotNull
    @DecimalMin(value = "0.0", inclusive = true)
    private BigDecimal stoneDustPerPack;

    @NotBlank
    private String stoneDustUnit;

    private Boolean active = true;
}
