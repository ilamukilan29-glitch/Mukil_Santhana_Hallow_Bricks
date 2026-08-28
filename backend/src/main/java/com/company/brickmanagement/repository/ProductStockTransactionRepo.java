package com.company.brickmanagement.repository;

import com.company.brickmanagement.entity.ProductStockTransaction;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;

public interface ProductStockTransactionRepo extends JpaRepository<ProductStockTransaction, Long> {
    List<ProductStockTransaction> findByProductId(Long productId);
    List<ProductStockTransaction> findByProductIdAndDateBetween(Long productId, LocalDate start, LocalDate end);
    List<ProductStockTransaction> findByDateBetween(LocalDate start, LocalDate end);
}
