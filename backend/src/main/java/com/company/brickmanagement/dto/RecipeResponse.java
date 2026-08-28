package com.company.brickmanagement.dto;

import com.company.brickmanagement.entity.ProductionRecipe;
import lombok.AllArgsConstructor;
import lombok.Getter;
import java.math.BigDecimal;

@Getter
@AllArgsConstructor
public class RecipeResponse {
    private Long id;
    private String productCode;
    private String productName;
    private BigDecimal blocksPerCementPack;
    private BigDecimal cementQuantityPerPack;
    private String cementUnit;
    private BigDecimal stoneChipsPerPack;
    private String stoneChipsUnit;
    private BigDecimal stoneDustPerPack;
    private String stoneDustUnit;
    private boolean active;

    public static RecipeResponse from(ProductionRecipe recipe) {
        return new RecipeResponse(recipe.getId(), recipe.getProduct().getProductCode(), recipe.getProduct().getName(),
                recipe.getBlocksPerCementPack(), recipe.getCementQuantityPerPack(), recipe.getCementUnit(),
                recipe.getStoneChipsPerPack(), recipe.getStoneChipsUnit(), recipe.getStoneDustPerPack(),
                recipe.getStoneDustUnit(), recipe.isActive());
    }
}
