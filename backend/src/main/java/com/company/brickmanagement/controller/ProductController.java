package com.company.brickmanagement.controller;

import com.company.brickmanagement.entity.Product;
import com.company.brickmanagement.service.ProductService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/products")
public class ProductController {

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping
    public ResponseEntity<List<Product>> getAllProducts() {
        return ResponseEntity.ok(productService.getAllProducts());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Product> getProductById(@PathVariable Long id) {
        return ResponseEntity.ok(productService.getProductById(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('ROLE_ADMIN')")
    public ResponseEntity<Product> createProduct(@RequestBody Product product) {
        throw new IllegalArgumentException("Products are predefined and cannot be added.");
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ROLE_ADMIN')")
    public ResponseEntity<Product> updateProduct(@PathVariable Long id, @RequestBody Product product) {
        Product existing = productService.getProductById(id);
        existing.setName(product.getName());
        existing.setProductCode(product.getProductCode());
        existing.setSellingPrice(product.getSellingPrice());
        existing.setMinimumStock(product.getMinimumStock());
        existing.setActive(product.isActive());
        return ResponseEntity.ok(productService.saveProduct(existing));
    }
}
