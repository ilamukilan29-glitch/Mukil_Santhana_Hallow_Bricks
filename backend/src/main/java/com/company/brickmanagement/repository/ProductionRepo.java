package com.company.brickmanagement.repository;

import com.company.brickmanagement.entity.Production;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;

public interface ProductionRepo extends JpaRepository<Production, String> {
    List<Production> findByDateBetween(LocalDate start, LocalDate end);
}
