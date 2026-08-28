package com.company.brickmanagement.dto;

import com.company.brickmanagement.entity.Sale;
import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Getter
@AllArgsConstructor
public class SaleResponse {
    private String id;
    private LocalDate date;
    private String customerName;
    private String customerPhone;
    private String customerAddress;
    private BigDecimal subtotal;
    private BigDecimal transportCharge;
    private BigDecimal grandTotal;
    private String status;
    private List<SaleItemResponse> items;

    public static SaleResponse from(Sale sale) {
        List<SaleItemResponse> items = sale.getItems().stream()
                .map(item -> new SaleItemResponse(
                        item.getProduct().getProductCode(),
                        item.getProduct().getName(),
                        item.getQuantity(),
                        item.getRate(),
                        item.getAmount()))
                .toList();
        return new SaleResponse(sale.getId(), sale.getDate(), sale.getCustomerName(), sale.getCustomerPhone(),
                sale.getCustomerAddress(), sale.getSubtotal(), sale.getTransportCharge(), sale.getGrandTotal(),
                sale.getStatus(), items);
    }
}