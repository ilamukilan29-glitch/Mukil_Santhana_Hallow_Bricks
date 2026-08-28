package com.company.brickmanagement.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "raw_material_transactions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RawMaterialTransaction {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "material_id")
    private RawMaterial material;

    @Column(name = "transaction_type", nullable = false, length = 50)
    private String transactionType; // e.g. PURCHASE, PRODUCTION_USAGE, DAMAGE, ADJUSTMENT

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal quantity; // Positive for incoming, negative for usage/loss

    @Column(nullable = false, length = 50)
    private String reference; // Purchase ID or Production ID Reference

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
