package com.company.brickmanagement.repository;

import com.company.brickmanagement.entity.CompanySettings;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CompanySettingsRepo extends JpaRepository<CompanySettings, Integer> {
}
