package com.company.brickmanagement.service;

import com.company.brickmanagement.entity.CompanySettings;
import com.company.brickmanagement.repository.CompanySettingsRepo;
import com.company.brickmanagement.exception.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CompanySettingsService {
    private final CompanySettingsRepo companySettingsRepo;

    public CompanySettingsService(CompanySettingsRepo companySettingsRepo) {
        this.companySettingsRepo = companySettingsRepo;
    }

    public CompanySettings getSettings() {
        return companySettingsRepo.findById(1)
                .orElseThrow(() -> new ResourceNotFoundException("Company settings not configured."));
    }

    @Transactional
    public CompanySettings saveSettings(CompanySettings settings) {
        CompanySettings current = getSettings();
        current.setCompanyName(settings.getCompanyName());
        current.setCompanyAddress(settings.getCompanyAddress());
        current.setCompanyPhone(settings.getCompanyPhone());
        current.setCompanyEmail(settings.getCompanyEmail());
        current.setInvoicePrefix(settings.getInvoicePrefix());
        current.setDefaultTransportCharge(settings.getDefaultTransportCharge());
        current.setFooterMessage(settings.getFooterMessage());
        return companySettingsRepo.save(current);
    }
}
