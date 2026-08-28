UPDATE company_settings
SET company_address = 'Periyakollapatti Vilakku, Sattur - 626 203',
    company_phone = '97900 70808'
WHERE id = 1;

ALTER TABLE company_settings ADD COLUMN company_phone_secondary VARCHAR(20) NOT NULL DEFAULT '91595 74124' AFTER company_phone;