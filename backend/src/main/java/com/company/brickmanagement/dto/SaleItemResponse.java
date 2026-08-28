package com.company.brickmanagement.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;

@Getter
@AllArgsConstructor
public class SaleItemResponse {
    private String productCode;
    private String productName;
    private Integer quantity;
    private BigDecimal rate;
    private BigDecimal amount;
}