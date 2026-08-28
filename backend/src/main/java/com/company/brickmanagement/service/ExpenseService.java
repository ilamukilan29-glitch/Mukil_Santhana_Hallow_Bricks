package com.company.brickmanagement.service;

import com.company.brickmanagement.entity.Expense;
import com.company.brickmanagement.repository.ExpenseRepo;
import com.company.brickmanagement.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.List;

@Service
public class ExpenseService {
    private final ExpenseRepo expenseRepo;

    public ExpenseService(ExpenseRepo expenseRepo) {
        this.expenseRepo = expenseRepo;
    }

    public List<Expense> getAllExpenses() {
        return expenseRepo.findAll();
    }

    public Expense getExpenseById(String id) {
        return expenseRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Expense not found with id: " + id));
    }

    public List<Expense> getExpensesBetween(LocalDate start, LocalDate end) {
        return expenseRepo.findByDateBetween(start, end);
    }

    @Transactional
    public Expense saveExpense(Expense expense) {
        return expenseRepo.save(expense);
    }
}
