package com.company.brickmanagement.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "product_stock_transactions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductStockTransaction {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id")
    private Product product;

    @Column(name = "transaction_type", nullable = false, length = 50)
    private String transactionType; // e.g. PRODUCTION, SALE, RETURN, DAMAGE, ADJUSTMENT

    @Column(nullable = false)
    private Integer quantity; // Positive for production/return, negative for sale/damage

    @Column(nullable = false, length = 50)
    private String reference; // Production ID or Invoice ID

    @Column(nullable = false)
    private LocalDate date;

    @Column(length = 255)
    private String notes;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}
