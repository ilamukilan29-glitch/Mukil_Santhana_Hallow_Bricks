CREATE TABLE expense_categories (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    color VARCHAR(20) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO expense_categories (name, color, active) VALUES
('Labour Charge', '#f43f5e', TRUE),
('Land Rent', '#f59e0b', TRUE),
('Electricity Bill', '#10b981', TRUE),
('Other', '#64748b', TRUE);