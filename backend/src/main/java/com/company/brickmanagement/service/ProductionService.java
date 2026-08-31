package com.company.brickmanagement.service;

import com.company.brickmanagement.dto.ProductionRequest;
import com.company.brickmanagement.dto.ProductionResponse;
import com.company.brickmanagement.dto.RecipeLineResponse;
import com.company.brickmanagement.entity.*;
import com.company.brickmanagement.repository.*;
import com.company.brickmanagement.exception.ResourceNotFoundException;
import com.company.brickmanagement.exception.InsufficientStockException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class ProductionService {
        private final ProductionRepo productionRepo;
        private final ProductRepo productRepo;
        private final RawMaterialRepo rawMaterialRepo;
        private final RawMaterialTransactionRepo materialTransactionRepo;
        private final ProductStockTransactionRepo productStockTransactionRepo;
        private final ProductRecipeLineRepo recipeLineRepo;

        private final ProductionRecipeRepo productionRecipeRepo;

        private boolean requiresRecipe(Product product) {
                if (product == null || product.getCategory() == null) {
                        return false;
                }
                String category = product.getCategory().trim();
                if ("SOLID BLOCKS".equalsIgnoreCase(category)) {
                        return true;
                }
                return product.getProductCode() != null
                                && (product.getProductCode().startsWith("SB-")
                                                || product.getProductCode().startsWith("SB"));
        }

        public ProductionService(ProductionRepo productionRepo, ProductRepo productRepo,
                        RawMaterialRepo rawMaterialRepo, RawMaterialTransactionRepo materialTransactionRepo,
                        ProductStockTransactionRepo productStockTransactionRepo, ProductRecipeLineRepo recipeLineRepo,
                        ProductionRecipeRepo productionRecipeRepo) {
                this.productionRepo = productionRepo;
                this.productRepo = productRepo;
                this.rawMaterialRepo = rawMaterialRepo;
                this.materialTransactionRepo = materialTransactionRepo;
                this.productStockTransactionRepo = productStockTransactionRepo;
                this.recipeLineRepo = recipeLineRepo;
                this.productionRecipeRepo = productionRecipeRepo;
        }

        @Transactional(readOnly = true)
        public List<ProductionResponse> getAllProduction() {
                return productionRepo.findAll().stream()
                                .map(ProductionResponse::from)
                                .toList();
        }

        public List<Production> getProductionBetween(LocalDate start, LocalDate end) {
                return productionRepo.findByDateBetween(start, end);
        }

        // Returns recipe requirements from the database for the selected quantity.
        @Transactional(readOnly = true)
        public Map<String, BigDecimal> getRecipeEstimate(String productCode, Integer quantity) {
                Map<String, BigDecimal> estimate = new HashMap<>();
                Product product = productRepo.findByProductCode(productCode).orElse(null);
                if (product == null || !requiresRecipe(product)) {
                        return estimate;
                }

                ProductionRecipe recipe = productionRecipeRepo.findByProductProductCode(productCode)
                                .filter(ProductionRecipe::isActive)
                                .orElse(null);

                if (recipe == null) {
                        return estimate;
                }

                BigDecimal packs = BigDecimal.valueOf(quantity).divide(recipe.getBlocksPerCementPack(), 12,
                                java.math.RoundingMode.HALF_UP);
                estimate.put("cement", packs.multiply(recipe.getCementQuantityPerPack()));
                estimate.put("chips", packs.multiply(recipe.getStoneChipsPerPack()));
                estimate.put("dust", packs.multiply(recipe.getStoneDustPerPack()));
                return estimate;
        }

        @Transactional(readOnly = true)
        public List<RecipeLineResponse> getRecipeLines() {
                return recipeLineRepo.findAllByOrderByIdAsc().stream()
                                .map(line -> new RecipeLineResponse(
                                                line.getProduct().getProductCode(),
                                                line.getMaterial().getCode(),
                                                line.getQuantityPerUnit()))
                                .toList();
        }

        @Transactional
        public ProductionResponse createProduction(ProductionRequest request) {
                if ("CEMENT_PACKS".equalsIgnoreCase(request.getCalculationMode())
                                && (request.getCementPacks() == null
                                                || request.getCementPacks().compareTo(BigDecimal.ZERO) <= 0)) {
                        throw new IllegalArgumentException("Cement packs must be greater than zero");
                }
                Product product = productRepo.findByProductCode(request.getProductCode())
                                .orElseThrow(() -> new ResourceNotFoundException(
                                                "Product not found with code: " + request.getProductCode()));

                String batchId = "PROD-" + Math.floor(1000 + Math.random() * 9000);
                Production production = Production.builder()
                                .id(batchId)
                                .date(request.getDate())
                                .product(product)
                                .quantity(request.getQuantity())
                                .notes(request.getNotes())
                                .build();

                Production savedProd = productionRepo.save(production);
                savedProd.setQuantity(request.getQuantity());

                boolean recipeRequired = requiresRecipe(product);
                ProductionRecipe recipeMaster = recipeRequired
                                ? productionRecipeRepo.findByProductProductCode(product.getProductCode())
                                                .filter(ProductionRecipe::isActive)
                                                .orElse(null)
                                : null;

                if (recipeRequired && recipeMaster == null) {
                        throw new IllegalArgumentException(
                                        "No active recipe is configured for product " + product.getProductCode());
                }

                if (recipeMaster != null) {
                        BigDecimal outputQuantity = "CEMENT_PACKS".equalsIgnoreCase(request.getCalculationMode())
                                        ? recipeMaster.getBlocksPerCementPack().multiply(request.getCementPacks())
                                        : BigDecimal.valueOf(request.getQuantity());
                        int confirmedQuantity;
                        try {
                                confirmedQuantity = outputQuantity.setScale(0, java.math.RoundingMode.UNNECESSARY)
                                                .intValueExact();
                        } catch (ArithmeticException exception) {
                                throw new IllegalArgumentException(
                                                "Cement packs must produce a whole number of blocks");
                        }
                        BigDecimal packs = "CEMENT_PACKS".equalsIgnoreCase(request.getCalculationMode())
                                        ? request.getCementPacks()
                                        : outputQuantity.divide(recipeMaster.getBlocksPerCementPack(), 12,
                                                        java.math.RoundingMode.HALF_UP);
                        Map<String, BigDecimal> recipe = Map.of(
                                        "cement", packs.multiply(recipeMaster.getCementQuantityPerPack()),
                                        "chips", packs.multiply(recipeMaster.getStoneChipsPerPack()),
                                        "dust", packs.multiply(recipeMaster.getStoneDustPerPack()));
                        savedProd.setQuantity(confirmedQuantity);

                        for (Map.Entry<String, BigDecimal> recipeEntry : recipe.entrySet()) {
                                String materialCode = recipeEntry.getKey();
                                BigDecimal usageQuantity = recipeEntry.getValue();
                                RawMaterial material = rawMaterialRepo.findByCode(materialCode)
                                                .orElseThrow(() -> new ResourceNotFoundException(
                                                                "Raw material not found with code: " + materialCode));

                                BigDecimal currentStock = materialTransactionRepo.findByMaterialId(material.getId())
                                                .stream()
                                                .map(RawMaterialTransaction::getQuantity)
                                                .reduce(BigDecimal.ZERO, BigDecimal::add);
                                if (currentStock.compareTo(usageQuantity) < 0) {
                                        throw new InsufficientStockException(
                                                        "Insufficient " + material.getName()
                                                                        + " for this production quantity.");
                                }

                                ProductionMaterialUsage usage = ProductionMaterialUsage.builder()
                                                .production(savedProd)
                                                .material(material)
                                                .quantity(usageQuantity)
                                                .build();
                                savedProd.getUsages().add(usage);

                                materialTransactionRepo.save(RawMaterialTransaction.builder()
                                                .material(material)
                                                .transactionType("PRODUCTION_USAGE")
                                                .quantity(usageQuantity.negate())
                                                .reference(batchId)
                                                .date(savedProd.getDate())
                                                .notes("Consumed in batch " + batchId)
                                                .build());
                        }
                }

                productStockTransactionRepo.save(ProductStockTransaction.builder()
                                .product(product)
                                .transactionType("PRODUCTION")
                                .quantity(savedProd.getQuantity())
                                .reference(batchId)
                                .date(savedProd.getDate())
                                .notes("Manufactured in batch " + batchId)
                                .build());

                return ProductionResponse.from(savedProd);
        }
}
