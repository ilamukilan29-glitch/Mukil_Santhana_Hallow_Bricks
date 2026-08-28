package com.company.brickmanagement.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "production_recipes")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductionRecipe {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false, unique = true)
    private Product product;

    @Column(name = "blocks_per_cement_pack", nullable = false, precision = 12, scale = 4)
    private BigDecimal blocksPerCementPack;

    @Column(name = "cement_quantity_per_pack", nullable = false, precision = 12, scale = 6)
    private BigDecimal cementQuantityPerPack;

    @Column(name = "cement_unit", nullable = false, length = 30)
    private String cementUnit;

    @Column(name = "stone_chips_per_pack", nullable = false, precision = 12, scale = 6)
    private BigDecimal stoneChipsPerPack;

    @Column(name = "stone_chips_unit", nullable = false, length = 30)
    private String stoneChipsUnit;

    @Column(name = "stone_dust_per_pack", nullable = false, precision = 12, scale = 6)
    private BigDecimal stoneDustPerPack;

    @Column(name = "stone_dust_unit", nullable = false, length = 30)
    private String stoneDustUnit;

    @Column(nullable = false)
    @Builder.Default
    private boolean active = true;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
