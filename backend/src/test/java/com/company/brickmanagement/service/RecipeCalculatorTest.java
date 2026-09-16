package com.company.brickmanagement.service;

import com.company.brickmanagement.entity.ProductionRecipe;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;

class RecipeCalculatorTest {
    private ProductionRecipe recipe(String blocksPerPack, String cement, String chips, String dust) {
        return ProductionRecipe.builder()
                .blocksPerCementPack(new BigDecimal(blocksPerPack))
                .cementQuantityPerPack(new BigDecimal(cement))
                .stoneChipsPerPack(new BigDecimal(chips))
                .stoneDustPerPack(new BigDecimal(dust))
                .build();
    }

    @Test
    void calculatesSolidBlockYieldsFromCementPacks() {
        assertEquals(0, new BigDecimal("88").compareTo(RecipeCalculator
                .calculate(recipe("88", "1", "0", "0"), "CEMENT_PACKS", new BigDecimal("1")).targetBlocks()));
        assertEquals(0, new BigDecimal("440").compareTo(RecipeCalculator
                .calculate(recipe("88", "1", "0", "0"), "CEMENT_PACKS", new BigDecimal("5")).targetBlocks()));
        assertEquals(0, new BigDecimal("300").compareTo(RecipeCalculator
                .calculate(recipe("60", "1", "0", "0"), "CEMENT_PACKS", new BigDecimal("5")).targetBlocks()));
        assertEquals(0, new BigDecimal("250").compareTo(RecipeCalculator
                .calculate(recipe("50", "1", "0", "0"), "CEMENT_PACKS", new BigDecimal("5")).targetBlocks()));
    }

    @Test
    void calculatesHollowBlockNormalizedBatchQuantities() {
        var recipe = recipe("1", "1", "0.20", "0.10");
        var onePack = RecipeCalculator.calculate(recipe, "CEMENT_PACKS", new BigDecimal("1"));
        var fifteenPacks = RecipeCalculator.calculate(recipe, "CEMENT_PACKS", new BigDecimal("15"));
        var thirtyPacks = RecipeCalculator.calculate(recipe, "CEMENT_PACKS", new BigDecimal("30"));

        assertEquals(0, new BigDecimal("0.20").compareTo(onePack.chips()));
        assertEquals(0, new BigDecimal("0.10").compareTo(onePack.dust()));
        assertEquals(0, new BigDecimal("3.00").compareTo(fifteenPacks.chips().setScale(2)));
        assertEquals(0, new BigDecimal("1.50").compareTo(fifteenPacks.dust().setScale(2)));
        assertEquals(0, new BigDecimal("6.00").compareTo(thirtyPacks.chips().setScale(2)));
        assertEquals(0, new BigDecimal("3.00").compareTo(thirtyPacks.dust().setScale(2)));
    }
}
