package com.company.brickmanagement.controller;

import com.company.brickmanagement.entity.RawMaterial;
import com.company.brickmanagement.service.RawMaterialService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/raw-materials")
public class RawMaterialController {

    private final RawMaterialService rawMaterialService;

    public RawMaterialController(RawMaterialService rawMaterialService) {
        this.rawMaterialService = rawMaterialService;
    }

    @GetMapping
    public ResponseEntity<List<RawMaterial>> getAllMaterials() {
        return ResponseEntity.ok(rawMaterialService.getAllMaterials());
    }

    @GetMapping("/{id}")
    public ResponseEntity<RawMaterial> getMaterialById(@PathVariable Long id) {
        return ResponseEntity.ok(rawMaterialService.getMaterialById(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('ROLE_ADMIN')")
    public ResponseEntity<RawMaterial> createMaterial(@RequestBody RawMaterial material) {
        throw new IllegalArgumentException("Raw materials are predefined and cannot be added.");
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ROLE_ADMIN')")
    public ResponseEntity<RawMaterial> updateMaterial(@PathVariable Long id, @RequestBody RawMaterial material) {
        RawMaterial existing = rawMaterialService.getMaterialById(id);
        existing.setName(material.getName());
        existing.setCode(material.getCode());
        existing.setMinimumStock(material.getMinimumStock());
        existing.setActive(material.isActive());
        return ResponseEntity.ok(rawMaterialService.saveMaterial(existing));
    }
}
