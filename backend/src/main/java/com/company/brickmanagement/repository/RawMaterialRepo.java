package com.company.brickmanagement.repository;

import com.company.brickmanagement.entity.RawMaterial;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.List;

public interface RawMaterialRepo extends JpaRepository<RawMaterial, Long> {
    Optional<RawMaterial> findByCode(String code);

    List<RawMaterial> findByActiveTrueOrderByIdAsc();
}
