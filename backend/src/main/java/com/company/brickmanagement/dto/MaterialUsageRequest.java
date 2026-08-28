package com.company.brickmanagement.dto;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class MaterialUsageRequest {
    private String materialCode;
    private BigDecimal quantity;
}
