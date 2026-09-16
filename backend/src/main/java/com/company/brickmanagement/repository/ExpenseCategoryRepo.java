package com.company.brickmanagement.repository;

import com.company.brickmanagement.entity.ExpenseCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ExpenseCategoryRepo extends JpaRepository<ExpenseCategory, Long> {
    List<ExpenseCategory> findByActiveTrueOrderByIdAsc();

    boolean existsByNameAndActiveTrue(String name);

    Optional<ExpenseCategory> findByNameIgnoreCase(String name);
}