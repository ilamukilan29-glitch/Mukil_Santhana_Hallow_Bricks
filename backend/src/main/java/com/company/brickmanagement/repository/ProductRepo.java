package com.company.brickmanagement.repository;

import com.company.brickmanagement.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.List;

public interface ProductRepo extends JpaRepository<Product, Long> {
    Optional<Product> findByProductCode(String productCode);

    List<Product> findByActiveTrueOrderByIdAsc();
}
