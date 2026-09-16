package com.company.brickmanagement.repository;

import com.company.brickmanagement.entity.RawMaterialTransaction;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;

public interface RawMaterialTransactionRepo extends JpaRepository<RawMaterialTransaction, Long> {
    List<RawMaterialTransaction> findByMaterialId(Long materialId);

    List<RawMaterialTransaction> findByMaterialIdAndDateBetween(Long materialId, LocalDate start, LocalDate end);

    List<RawMaterialTransaction> findByDateBetween(LocalDate start, LocalDate end);

    void deleteByTransactionType(String transactionType);
}
