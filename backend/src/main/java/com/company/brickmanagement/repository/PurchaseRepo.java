package com.company.brickmanagement.repository;

import com.company.brickmanagement.entity.Purchase;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;

public interface PurchaseRepo extends JpaRepository<Purchase, Long> {
    List<Purchase> findByPurchaseDateBetween(LocalDate start, LocalDate end);
}
