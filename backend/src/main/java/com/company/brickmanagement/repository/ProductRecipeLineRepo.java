package com.company.brickmanagement.repository;

import com.company.brickmanagement.entity.ProductRecipeLine;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ProductRecipeLineRepo extends JpaRepository<ProductRecipeLine, Long> {
    List<ProductRecipeLine> findByProductProductCodeOrderByIdAsc(String productCode);

    List<ProductRecipeLine> findAllByOrderByIdAsc();
}