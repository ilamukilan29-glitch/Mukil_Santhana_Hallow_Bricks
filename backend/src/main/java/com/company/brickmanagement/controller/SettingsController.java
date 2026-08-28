package com.company.brickmanagement.controller;

import com.company.brickmanagement.entity.CompanySettings;
import com.company.brickmanagement.service.CompanySettingsService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/settings")
public class SettingsController {

    private final CompanySettingsService companySettingsService;

    public SettingsController(CompanySettingsService companySettingsService) {
        this.companySettingsService = companySettingsService;
    }

    @GetMapping
    public ResponseEntity<CompanySettings> getSettings() {
        return ResponseEntity.ok(companySettingsService.getSettings());
    }

    @PutMapping
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<CompanySettings> updateSettings(@RequestBody CompanySettings settings) {
        return ResponseEntity.ok(companySettingsService.saveSettings(settings));
    }
}
