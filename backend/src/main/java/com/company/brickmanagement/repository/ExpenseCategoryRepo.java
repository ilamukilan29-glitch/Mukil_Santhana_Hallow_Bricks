package com.company.brickmanagement.repository;

import com.company.brickmanagement.entity.ExpenseCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ExpenseCategoryRepo extends JpaRepository<ExpenseCategory, Long> {
    List<ExpenseCategory> findByActiveTrueOrderByIdAsc();

    boolean existsByNameAndActiveTrue(String name);
}