package com.company.brickmanagement.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;

@Entity
@Table(name = "company_settings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CompanySettings {
    @Id
    private Integer id; // Primary key is always 1

    @Column(name = "company_name", nullable = false, length = 100)
    private String companyName;

    @Column(name = "company_address", nullable = false, length = 255)
    private String companyAddress;

    @Column(name = "company_phone", nullable = false, length = 20)
    private String companyPhone;

    @Column(name = "company_phone_secondary", nullable = false, length = 20)
    private String companyPhoneSecondary;

    @Column(name = "company_email", nullable = false, length = 100)
    private String companyEmail;

    @Column(name = "invoice_prefix", nullable = false, length = 10)
    private String invoicePrefix;

    @Column(name = "default_transport_charge", nullable = false, precision = 12, scale = 2)
    private BigDecimal defaultTransportCharge;

    @Column(name = "footer_message", nullable = false, length = 255)
    private String footerMessage;
}
