package com.company.brickmanagement.service;

import com.company.brickmanagement.dto.ProductionRequest;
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

        public ProductionService(ProductionRepo productionRepo, ProductRepo productRepo,
                        RawMaterialRepo rawMaterialRepo, RawMaterialTransactionRepo materialTransactionRepo,
                        ProductStockTransactionRepo productStockTransactionRepo, ProductRecipeLineRepo recipeLineRepo) {
                this.productionRepo = productionRepo;
                this.productRepo = productRepo;
                this.rawMaterialRepo = rawMaterialRepo;
                this.materialTransactionRepo = materialTransactionRepo;
                this.productStockTransactionRepo = productStockTransactionRepo;
                this.recipeLineRepo = recipeLineRepo;
        }

        public List<Production> getAllProduction() {
                return productionRepo.findAll();
        }

        public List<Production> getProductionBetween(LocalDate start, LocalDate end) {
                return productionRepo.findByDateBetween(start, end);
        }

        // Returns recipe requirements from the database for the selected quantity.
        @Transactional(readOnly = true)
        public Map<String, BigDecimal> getRecipeEstimate(String productCode, Integer quantity) {
                Map<String, BigDecimal> estimate = new HashMap<>();
                BigDecimal qty = BigDecimal.valueOf(quantity);
                recipeLineRepo.findByProductProductCodeOrderByIdAsc(productCode)
                                .forEach(line -> estimate.put(line.getMaterial().getCode(),
                                                line.getQuantityPerUnit().multiply(qty)));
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
        public Production createProduction(ProductionRequest request) {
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

                // Save Production record first
                Production savedProd = productionRepo.save(production);

                Map<String, BigDecimal> recipe = new HashMap<>();
                recipeLineRepo.findByProductProductCodeOrderByIdAsc(product.getProductCode())
                                .forEach(line -> recipe.put(line.getMaterial().getCode(), line.getQuantityPerUnit()));
                if (recipe.isEmpty()) {
                        throw new IllegalArgumentException(
                                        "No recipe is configured for product " + product.getProductCode());
                }

                for (Map.Entry<String, BigDecimal> recipeEntry : recipe.entrySet()) {
                        String materialCode = recipeEntry.getKey();
                        BigDecimal usageQuantity = recipeEntry.getValue()
                                        .multiply(BigDecimal.valueOf(request.getQuantity()));
                        RawMaterial material = rawMaterialRepo.findByCode(materialCode)
                                        .orElseThrow(() -> new ResourceNotFoundException(
                                                        "Raw material not found with code: " + materialCode));

                        BigDecimal currentStock = materialTransactionRepo.findByMaterialId(material.getId()).stream()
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

                // Add Product incoming transaction (represented as positive)
                productStockTransactionRepo.save(ProductStockTransaction.builder()
                                .product(product)
                                .transactionType("PRODUCTION")
                                .quantity(savedProd.getQuantity())
                                .reference(batchId)
                                .date(savedProd.getDate())
                                .notes("Manufactured in batch " + batchId)
                                .build());

                return savedProd;
        }
}
