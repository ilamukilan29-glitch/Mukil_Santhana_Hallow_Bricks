package com.company.brickmanagement.controller;

import com.company.brickmanagement.dto.*;
import com.company.brickmanagement.service.RecipeService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/recipes")
public class RecipeController {
    private final RecipeService recipeService;

    public RecipeController(RecipeService recipeService) {
        this.recipeService = recipeService;
    }

    @GetMapping
    public ResponseEntity<List<RecipeResponse>> getAll(@RequestParam(defaultValue = "false") boolean activeOnly) {
        return ResponseEntity.ok(recipeService.getAll(activeOnly));
    }

    @GetMapping("/{productCode}")
    public ResponseEntity<RecipeResponse> getByProduct(@PathVariable String productCode) {
        return ResponseEntity.ok(recipeService.getByProductCode(productCode));
    }

    @GetMapping("/{productCode}/calculate")
    public ResponseEntity<RecipeCalculationResponse> calculate(@PathVariable String productCode,
            @RequestParam String mode, @RequestParam BigDecimal value) {
        return ResponseEntity.ok(recipeService.calculate(productCode, mode, value));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<RecipeResponse> create(@Valid @RequestBody RecipeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(recipeService.save(request, null));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<RecipeResponse> update(@PathVariable Long id, @Valid @RequestBody RecipeRequest request) {
        return ResponseEntity.ok(recipeService.save(request, id));
    }

    @PatchMapping("/{id}/active")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<RecipeResponse> setActive(@PathVariable Long id, @RequestParam boolean active) {
        return ResponseEntity.ok(recipeService.setActive(id, active));
    }
}
