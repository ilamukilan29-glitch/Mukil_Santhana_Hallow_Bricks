package com.company.brickmanagement.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;

@Getter
@AllArgsConstructor
public class PurchaseItemResponse {
    private Long id;
    private String materialCode;
    private String materialName;
    private String materialUnit;
    private BigDecimal quantity;
    private BigDecimal rate;
}