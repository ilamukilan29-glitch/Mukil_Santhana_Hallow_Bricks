package com.company.brickmanagement.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
public class BillRequest {
    @NotNull(message = "Invoice date is required")
    private LocalDate date;

    @NotBlank(message = "Customer name is required")
    private String customerName;

    private String customerPhone;
    private String customerAddress;

    @NotEmpty(message = "Invoice must contain at least one item")
    @Valid
    private List<BillItemRequest> items;

    @NotNull(message = "Transport charge is required")
    @Min(value = 0, message = "Transport charge cannot be negative")
    private BigDecimal transportCharge;

    private String status = "Paid";
}
