package com.company.brickmanagement.service;

import com.company.brickmanagement.entity.ProductionRecipe;
import java.math.BigDecimal;
import java.math.RoundingMode;

public final class RecipeCalculator {
    private RecipeCalculator() {
    }

    public record Calculation(
            BigDecimal targetBlocks,
            BigDecimal cementPacks,
            BigDecimal cement,
            BigDecimal chips,
            BigDecimal dust) {
    }

    public static Calculation calculate(ProductionRecipe recipe, String mode, BigDecimal value) {
        if (value == null || value.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Calculation quantity must be greater than zero");
        }

        BigDecimal packs;
        BigDecimal targetBlocks;
        if ("CEMENT_PACKS".equalsIgnoreCase(mode)) {
            packs = value;
            targetBlocks = packs.multiply(recipe.getBlocksPerCementPack());
        } else if ("TARGET_BLOCKS".equalsIgnoreCase(mode)) {
            targetBlocks = value;
            packs = targetBlocks.divide(recipe.getBlocksPerCementPack(), 12, RoundingMode.HALF_UP);
        } else {
            throw new IllegalArgumentException("Mode must be TARGET_BLOCKS or CEMENT_PACKS");
        }

        return new Calculation(
                targetBlocks,
                packs,
                packs.multiply(recipe.getCementQuantityPerPack()),
                packs.multiply(recipe.getStoneChipsPerPack()),
                packs.multiply(recipe.getStoneDustPerPack()));
    }
}
