package com.company.brickmanagement.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
public class ProductionRequest {
    @NotNull(message = "Production date is required")
    private LocalDate date;

    @NotBlank(message = "Product code is required")
    private String productCode;

    @NotNull(message = "Quantity is required")
    @Min(value = 1, message = "Quantity must be greater than 0")
    private Integer quantity;

    private String calculationMode = "TARGET_BLOCKS";

    private BigDecimal cementPacks;

    private String notes;

    private List<MaterialUsageRequest> usages;
}
