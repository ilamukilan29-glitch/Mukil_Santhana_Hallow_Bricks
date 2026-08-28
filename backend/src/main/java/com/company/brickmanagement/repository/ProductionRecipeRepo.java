package com.company.brickmanagement.repository;

import com.company.brickmanagement.entity.ProductionRecipe;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ProductionRecipeRepo extends JpaRepository<ProductionRecipe, Long> {
    @EntityGraph(attributePaths = "product")
    List<ProductionRecipe> findAllByOrderByIdAsc();

    @EntityGraph(attributePaths = "product")
    Optional<ProductionRecipe> findByProductProductCode(String productCode);

    @EntityGraph(attributePaths = "product")
    List<ProductionRecipe> findByActiveTrueOrderByIdAsc();
}
