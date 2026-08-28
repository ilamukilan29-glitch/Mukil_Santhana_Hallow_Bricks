package com.company.brickmanagement.service;

import com.company.brickmanagement.entity.ExpenseCategory;
import com.company.brickmanagement.repository.ExpenseCategoryRepo;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ExpenseCategoryService {
    private final ExpenseCategoryRepo expenseCategoryRepo;

    public ExpenseCategoryService(ExpenseCategoryRepo expenseCategoryRepo) {
        this.expenseCategoryRepo = expenseCategoryRepo;
    }

    public List<ExpenseCategory> getActiveCategories() {
        return expenseCategoryRepo.findByActiveTrueOrderByIdAsc();
    }

    public boolean isActiveCategory(String name) {
        return expenseCategoryRepo.existsByNameAndActiveTrue(name);
    }
}