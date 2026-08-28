package com.company.brickmanagement.controller;

import com.company.brickmanagement.dto.ExpenseRequest;
import com.company.brickmanagement.entity.Expense;
import com.company.brickmanagement.service.ExpenseCategoryService;
import com.company.brickmanagement.service.ExpenseService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/expenses")
public class ExpenseController {

    private final ExpenseService expenseService;
    private final ExpenseCategoryService expenseCategoryService;

    public ExpenseController(ExpenseService expenseService, ExpenseCategoryService expenseCategoryService) {
        this.expenseService = expenseService;
        this.expenseCategoryService = expenseCategoryService;
    }

    @GetMapping
    public ResponseEntity<List<Expense>> getAllExpenses() {
        return ResponseEntity.ok(expenseService.getAllExpenses());
    }

    @PostMapping
    public ResponseEntity<Expense> createExpense(@Valid @RequestBody ExpenseRequest request) {
        if (!expenseCategoryService.isActiveCategory(request.getCategory())) {
            throw new IllegalArgumentException("Select a valid expense category.");
        }
        String expenseId = "EXP-" + Math.floor(1000 + Math.random() * 9000);
        Expense expense = Expense.builder()
                .id(expenseId)
                .date(request.getDate())
                .category(request.getCategory())
                .amount(request.getAmount())
                .description(request.getDescription())
                .build();
        return ResponseEntity.ok(expenseService.saveExpense(expense));
    }
}
