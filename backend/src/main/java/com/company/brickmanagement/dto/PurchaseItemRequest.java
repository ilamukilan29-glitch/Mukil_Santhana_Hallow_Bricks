package com.company.brickmanagement.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.math.BigDecimal;

@Data
public class PurchaseItemRequest {
    @NotBlank(message = "Material code is required")
    private String materialCode;

    @NotNull(message = "Quantity is required")
    @Min(value = 1, message = "Quantity must be greater than 0")
    private BigDecimal quantity;

    @NotNull(message = "Rate is required")
    @Min(value = 0, message = "Rate cannot be negative")
    private BigDecimal rate;
}
