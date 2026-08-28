package com.company.brickmanagement.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;

@Getter
@AllArgsConstructor
public class RecipeLineResponse {
    private String productCode;
    private String materialCode;
    private BigDecimal quantityPerUnit;
}