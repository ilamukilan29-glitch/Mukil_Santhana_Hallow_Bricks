package com.company.brickmanagement.controller;

import com.company.brickmanagement.dto.ProductionRequest;
import com.company.brickmanagement.dto.ProductionResponse;
import com.company.brickmanagement.dto.RecipeLineResponse;
import com.company.brickmanagement.service.ProductionService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/production")
public class ProductionController {

    private final ProductionService productionService;

    public ProductionController(ProductionService productionService) {
        this.productionService = productionService;
    }

    @GetMapping
    public ResponseEntity<List<ProductionResponse>> getAllProduction() {
        return ResponseEntity.ok(productionService.getAllProduction());
    }

    @GetMapping("/recipe-estimate")
    public ResponseEntity<Map<String, BigDecimal>> getRecipeEstimate(
            @RequestParam String productCode,
            @RequestParam(defaultValue = "TARGET_BLOCKS") String mode,
            @RequestParam BigDecimal value) {
        return ResponseEntity.ok(productionService.getRecipeEstimate(productCode, mode, value));
    }

    @GetMapping("/recipes")
    public ResponseEntity<List<RecipeLineResponse>> getRecipes() {
        return ResponseEntity.ok(productionService.getRecipeLines());
    }

    @PostMapping
    public ResponseEntity<ProductionResponse> createProduction(@Valid @RequestBody ProductionRequest request) {
        return ResponseEntity.ok(productionService.createProduction(request));
    }
}
