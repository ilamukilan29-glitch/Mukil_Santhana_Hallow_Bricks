package com.company.brickmanagement.service;

import com.company.brickmanagement.entity.Product;
import com.company.brickmanagement.repository.ProductRepo;
import com.company.brickmanagement.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
public class ProductService {
    private final ProductRepo productRepo;

    public ProductService(ProductRepo productRepo) {
        this.productRepo = productRepo;
    }

    public List<Product> getAllProducts() {
        return productRepo.findByActiveTrueOrderByIdAsc();
    }

    public Product getProductById(Long id) {
        return productRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + id));
    }

    public Product getProductByCode(String code) {
        return productRepo.findByProductCode(code)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with code: " + code));
    }

    @Transactional
    public Product saveProduct(Product product) {
        return productRepo.save(product);
    }
}
