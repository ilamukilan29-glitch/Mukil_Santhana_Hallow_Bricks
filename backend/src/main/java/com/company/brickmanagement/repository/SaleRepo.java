package com.company.brickmanagement.repository;

import com.company.brickmanagement.entity.Sale;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;

public interface SaleRepo extends JpaRepository<Sale, String> {
    List<Sale> findByDateBetween(LocalDate start, LocalDate end);
    List<Sale> findByCustomerNameContainingIgnoreCaseOrIdContainingIgnoreCase(String customerName, String id);
}
