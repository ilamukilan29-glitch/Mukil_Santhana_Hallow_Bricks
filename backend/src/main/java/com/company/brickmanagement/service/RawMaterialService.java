package com.company.brickmanagement.service;

import com.company.brickmanagement.entity.RawMaterial;
import com.company.brickmanagement.repository.RawMaterialRepo;
import com.company.brickmanagement.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
public class RawMaterialService {
    private final RawMaterialRepo rawMaterialRepo;

    public RawMaterialService(RawMaterialRepo rawMaterialRepo) {
        this.rawMaterialRepo = rawMaterialRepo;
    }

    public List<RawMaterial> getAllMaterials() {
        return rawMaterialRepo.findByActiveTrueOrderByIdAsc();
    }

    public RawMaterial getMaterialById(Long id) {
        return rawMaterialRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Raw material not found with id: " + id));
    }

    public RawMaterial getMaterialByCode(String code) {
        return rawMaterialRepo.findByCode(code)
                .orElseThrow(() -> new ResourceNotFoundException("Raw material not found with code: " + code));
    }

    @Transactional
    public RawMaterial saveMaterial(RawMaterial material) {
        return rawMaterialRepo.save(material);
    }
}
