package com.company.brickmanagement.service;

import com.company.brickmanagement.dto.*;
import com.company.brickmanagement.entity.ProductionRecipe;
import com.company.brickmanagement.entity.Product;
import com.company.brickmanagement.repository.ProductRepo;
import com.company.brickmanagement.repository.ProductionRecipeRepo;
import com.company.brickmanagement.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
public class RecipeService {
    private final ProductionRecipeRepo recipeRepo;
    private final ProductRepo productRepo;

    public RecipeService(ProductionRecipeRepo recipeRepo, ProductRepo productRepo) {
        this.recipeRepo = recipeRepo;
        this.productRepo = productRepo;
    }

    @Transactional(readOnly = true)
    public List<RecipeResponse> getAll(boolean activeOnly) {
        return (activeOnly ? recipeRepo.findByActiveTrueOrderByIdAsc() : recipeRepo.findAllByOrderByIdAsc())
                .stream().map(RecipeResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public RecipeResponse getByProductCode(String productCode) {
        return RecipeResponse.from(findActiveOrAny(productCode));
    }

    @Transactional
    public RecipeResponse save(RecipeRequest request, Long id) {
        Product product = productRepo.findByProductCode(request.getProductCode())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Product not found with code: " + request.getProductCode()));
        ProductionRecipe recipe = id == null
                ? recipeRepo.findByProductProductCode(product.getProductCode()).orElse(null)
                : recipeRepo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Recipe not found: " + id));
        if (recipe == null)
            recipe = new ProductionRecipe();
        recipe.setProduct(product);
        recipe.setBlocksPerCementPack(request.getBlocksPerCementPack());
        recipe.setCementQuantityPerPack(request.getCementQuantityPerPack());
        recipe.setCementUnit(request.getCementUnit());
        recipe.setStoneChipsPerPack(request.getStoneChipsPerPack());
        recipe.setStoneChipsUnit(request.getStoneChipsUnit());
        recipe.setStoneDustPerPack(request.getStoneDustPerPack());
        recipe.setStoneDustUnit(request.getStoneDustUnit());
        recipe.setActive(request.getActive() == null || request.getActive());
        return RecipeResponse.from(recipeRepo.save(recipe));
    }

    @Transactional
    public RecipeResponse setActive(Long id, boolean active) {
        ProductionRecipe recipe = recipeRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Recipe not found: " + id));
        recipe.setActive(active);
        return RecipeResponse.from(recipe);
    }

    @Transactional(readOnly = true)
    public RecipeCalculationResponse calculate(String productCode, String mode, BigDecimal value) {
        if (value == null || value.compareTo(BigDecimal.ZERO) <= 0)
            throw new IllegalArgumentException("Calculation quantity must be greater than zero");
        ProductionRecipe recipe = findActiveOrAny(productCode);
        if (!recipe.isActive())
            throw new IllegalArgumentException("Recipe is inactive for product " + productCode);
        BigDecimal packs;
        BigDecimal targetBlocks;
        BigDecimal expectedBlocks;
        if ("CEMENT_PACKS".equalsIgnoreCase(mode)) {
            packs = value;
            expectedBlocks = packs.multiply(recipe.getBlocksPerCementPack());
            targetBlocks = expectedBlocks;
        } else if ("TARGET_BLOCKS".equalsIgnoreCase(mode)) {
            targetBlocks = value;
            packs = targetBlocks.divide(recipe.getBlocksPerCementPack(), 12, RoundingMode.HALF_UP);
            expectedBlocks = targetBlocks;
        } else
            throw new IllegalArgumentException("Mode must be TARGET_BLOCKS or CEMENT_PACKS");
        return new RecipeCalculationResponse(recipe.getProduct().getProductCode(), recipe.getProduct().getName(),
                mode.toUpperCase(),
                targetBlocks, packs, expectedBlocks,
                packs.multiply(recipe.getStoneChipsPerPack()), packs.multiply(recipe.getStoneDustPerPack()),
                recipe.getCementUnit(), recipe.getStoneChipsUnit(), recipe.getStoneDustUnit());
    }

    public ProductionRecipe findActiveOrAny(String productCode) {
        return recipeRepo.findByProductProductCode(productCode)
                .orElseThrow(() -> new ResourceNotFoundException("No recipe is configured for product " + productCode));
    }
}
