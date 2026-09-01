# HallowBricks Project: Products & Threshold Configuration Analysis

## 1. WHERE PRODUCTS ARE DEFINED/STORED

### Database Model - Product Entity
**File:** [backend/src/main/java/com/company/brickmanagement/entity/Product.java](backend/src/main/java/com/company/brickmanagement/entity/Product.java)

```java
@Entity
@Table(name = "products")
public class Product {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "product_code", unique = true, nullable = false, length = 20)
    private String productCode;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, length = 50)
    private String category;

    @Column(nullable = false, length = 20)
    private String unit;

    @Column(name = "selling_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal sellingPrice;

    @Column(name = "minimum_stock", nullable = false)
    private Integer minimumStock;    // <-- THRESHOLD FIELD

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
```

### Database Table Definition
**File:** [backend/src/main/resources/db/migration/V1__init_schema.sql](backend/src/main/resources/db/migration/V1__init_schema.sql) (Lines 23-36)

```sql
CREATE TABLE products (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_code VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    category VARCHAR(50) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    selling_price DECIMAL(12,2) NOT NULL,
    minimum_stock INT NOT NULL,          -- Reorder/Threshold Level
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

### Repository Layer
**File:** [backend/src/main/java/com/company/brickmanagement/repository/ProductRepo.java](backend/src/main/java/com/company/brickmanagement/repository/ProductRepo.java)

```java
public interface ProductRepo extends JpaRepository<Product, Long> {
    Optional<Product> findByProductCode(String productCode);
    List<Product> findByActiveTrueOrderByIdAsc();
}
```

### Service Layer
**File:** [backend/src/main/java/com/company/brickmanagement/service/ProductService.java](backend/src/main/java/com/company/brickmanagement/service/ProductService.java)

```java
@Service
public class ProductService {
    private final ProductRepo productRepo;

    public List<Product> getAllProducts() {
        return productRepo.findByActiveTrueOrderByIdAsc();
    }

    public Product getProductById(Long id) {
        return productRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));
    }

    public Product getProductByCode(String code) {
        return productRepo.findByProductCode(code)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with code: " + code));
    }

    @Transactional
    public Product saveProduct(Product product) {
        return productRepo.save(product);
    }
}
```

### API Controller
**File:** [backend/src/main/java/com/company/brickmanagement/controller/ProductController.java](backend/src/main/java/com/company/brickmanagement/controller/ProductController.java)

```java
@RestController
@RequestMapping("/api/products")
public class ProductController {
    @GetMapping
    public ResponseEntity<List<Product>> getAllProducts() {
        return ResponseEntity.ok(productService.getAllProducts());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Product> getProductById(@PathVariable Long id) {
        return ResponseEntity.ok(productService.getProductById(id));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ROLE_ADMIN')")
    public ResponseEntity<Product> updateProduct(@PathVariable Long id, @RequestBody Product product) {
        Product existing = productService.getProductById(id);
        existing.setName(product.getName());
        existing.setProductCode(product.getProductCode());
        existing.setSellingPrice(product.getSellingPrice());
        existing.setMinimumStock(product.getMinimumStock());  // Can be updated via API
        existing.setActive(product.isActive());
        return ResponseEntity.ok(productService.saveProduct(existing));
    }
}
```

---

## 2. HOW PRODUCT THRESHOLD LEVELS ARE MANAGED

### Threshold Field Definition
- **Field Name:** `minimum_stock` (in Java entity and database)
- **Data Type:** `Integer` (Pieces/Units)
- **Purpose:** Defines the reorder/low stock threshold level for each product
- **Updatable:** Yes - via `PUT /api/products/{id}` endpoint with `@PreAuthorize("hasRole('ROLE_ADMIN')")`

### Low Stock Alert Logic
**File:** [backend/src/main/java/com/company/brickmanagement/service/DashboardService.java](backend/src/main/java/com/company/brickmanagement/service/DashboardService.java) (Lines 112-145)

```java
public Map<String, Object> getDashboardSummary() {
    // ... other code ...
    
    productRepo.findAll().forEach(p -> {
        int stock = getProductStock(p.getId());
        if (stock <= p.getMinimumStock()) {  // <-- Threshold comparison
            Map<String, Object> a = new HashMap<>();
            a.put("id", "p-" + p.getProductCode());
            a.put("type", "Product");
            a.put("name", p.getName());
            a.put("qty", stock + " Pcs");
            alerts.add(a);  // Adds to low stock alerts
        }
    });
    summary.put("alerts", alerts);
    return summary;
}
```

### Stock Transaction Tracking
**File:** [backend/src/main/java/com/company/brickmanagement/entity/ProductStockTransaction.java](backend/src/main/java/com/company/brickmanagement/entity/ProductStockTransaction.java)

```java
@Entity
@Table(name = "product_stock_transactions")
public class ProductStockTransaction {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id")
    private Product product;

    @Column(name = "transaction_type", nullable = false, length = 50)
    private String transactionType; // PRODUCTION, SALE, RETURN, DAMAGE, ADJUSTMENT

    @Column(nullable = false)
    private Integer quantity; // Positive for production/return, negative for sale/damage

    @Column(nullable = false, length = 50)
    private String reference; // Production ID or Invoice ID

    @Column(nullable = false)
    private LocalDate date;

    @Column(length = 255)
    private String notes;
}
```

### Report Service - Stock Analysis
**File:** [backend/src/main/java/com/company/brickmanagement/service/ReportService.java](backend/src/main/java/com/company/brickmanagement/service/ReportService.java) (Lines 80-103)

```java
public List<Map<String, Object>> getStockReport() {
    List<Map<String, Object>> list = new ArrayList<>();

    productRepo.findByActiveTrueOrderByIdAsc().forEach(p -> {
        Map<String, Object> m = new HashMap<>();
        m.put("name", p.getName());
        m.put("code", p.getProductCode());
        m.put("type", "Product");
        m.put("stock", getProductStock(p.getId()));
        m.put("minStock", p.getMinimumStock());  // Threshold included in report
        list.add(m);
    });
    return list;
}

public int getProductStock(Long productId) {
    return productStockTransactionRepo.findByProductId(productId).stream()
            .mapToInt(ProductStockTransaction::getQuantity)
            .sum();
}
```

### Frontend Alert System
**File:** [MukilSanthana Hallow Bricks/src/App.jsx](MukilSanthana%20Hallow%20Bricks/src/App.jsx) (Lines 588-610)

```javascript
dbState.products.forEach(p => {
    if (p.stock <= p.minStock) {  // <-- Threshold check
        notices.push({
            id: `low-p-${p.code}`,
            title: `Low Product Stock Alert`,
            desc: `${p.name} has only ${p.stock.toLocaleString()} pcs remaining.`,
            type: 'warning'
        });
    }
});
```

---

## 3. CURRENT PRODUCTS IN THE SYSTEM

### All Active Products (Seeded in Database)
**File:** [backend/src/main/resources/db/migration/V1__init_schema.sql](backend/src/main/resources/db/migration/V1__init_schema.sql) (Lines 222-232)

| Code | Product Name | Category | Unit | Selling Price | Minimum Stock | Opening Stock |
|------|--------------|----------|------|---------------|---------------|---------------|
| SB-4 | 4" Solid Block | SOLID BLOCKS | Piece | ₹8.00 | 2000 pcs | 15,500 pcs |
| SB-6 | 6" Solid Block | SOLID BLOCKS | Piece | ₹12.00 | 1500 pcs | 10,500 pcs |
| SB-8 | 8" Solid Block | SOLID BLOCKS | Piece | ₹16.00 | 1000 pcs | 8,200 pcs |
| WR-3 | 3 Feet Well Ring | CONCRETE WELL RINGS | Piece | ₹2,500.00 | 30 pcs | 250 pcs |
| WR-4 | 4 Feet Well Ring | CONCRETE WELL RINGS | Piece | ₹3,500.00 | 25 pcs | 180 pcs |
| WRL-3 | 3 Feet Well Ring Lid | WELL RING LIDS | Piece | ₹800.00 | 25 pcs | 220 pcs |
| WRL-4 | 4 Feet Well Ring Lid | WELL RING LIDS | Piece | ₹1,200.00 | 20 pcs | 150 pcs |
| CP-1 | Concrete Plate | OTHER | Piece | ₹500.00 | 50 pcs | 500 pcs |

### Product Filtering & Management
**File:** [backend/src/main/resources/db/migration/V4__enforce_business_catalogs.sql](backend/src/main/resources/db/migration/V4__enforce_business_catalogs.sql)

```sql
-- Only these products remain active
UPDATE products
SET active = FALSE
WHERE product_code NOT IN ('SB-4', 'SB-6', 'SB-8', 'WR-3', 'WR-4', 'WRL-3', 'WRL-4', 'CP-1');
```

### Product Name Updates
**File:** [backend/src/main/resources/db/migration/V2__align_catalog_names.sql](backend/src/main/resources/db/migration/V2__align_catalog_names.sql)

```sql
UPDATE products SET name = 'Concrete Well Ring 3 Feet' WHERE product_code = 'WR-3';
UPDATE products SET name = 'Concrete Well Ring 4 Feet' WHERE product_code = 'WR-4';
UPDATE products SET name = 'Well Ring Lid 3 Feet' WHERE product_code = 'WRL-3';
UPDATE products SET name = 'Well Ring Lid 4 Feet' WHERE product_code = 'WRL-4';
```

---

## 4. RAW MATERIALS CONFIGURATION (Also Has Thresholds)

### Raw Material Entity
**File:** [backend/src/main/java/com/company/brickmanagement/entity/RawMaterial.java](backend/src/main/java/com/company/brickmanagement/entity/RawMaterial.java)

```java
@Entity
@Table(name = "raw_materials")
public class RawMaterial {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false, length = 20)
    private String code;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, length = 20)
    private String unit;

    @Column(name = "minimum_stock", nullable = false)
    private Integer minimumStock;    // <-- Threshold for raw materials

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
```

### Active Raw Materials
**File:** [backend/src/main/resources/db/migration/V1__init_schema.sql](backend/src/main/resources/db/migration/V1__init_schema.sql) (Lines 238-242)

| Code | Material Name | Unit | Minimum Stock | Opening Stock |
|------|---------------|------|---------------|----------------|
| chips | 1/4" Stone Chips | Units | 15 | 125 Units |
| dust | Stone Dust | Units | 12 | 95 Units |
| cement | Cement | Packages | 20 | 150 Packages |

### Raw Material Controller
**File:** [backend/src/main/java/com/company/brickmanagement/controller/RawMaterialController.java](backend/src/main/java/com/company/brickmanagement/controller/RawMaterialController.java)

```java
@RestController
@RequestMapping("/api/raw-materials")
public class RawMaterialController {
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ROLE_ADMIN')")
    public ResponseEntity<RawMaterial> updateMaterial(@PathVariable Long id, @RequestBody RawMaterial material) {
        RawMaterial existing = rawMaterialService.getMaterialById(id);
        existing.setName(material.getName());
        existing.setCode(material.getCode());
        existing.setMinimumStock(material.getMinimumStock());  // Can be updated
        existing.setActive(material.isActive());
        return ResponseEntity.ok(rawMaterialService.saveMaterial(existing));
    }
}
```

---

## 5. WHERE CONFIGURATION IS STORED

### Primary Storage Locations

| Component | Location | Storage Type | Purpose |
|-----------|----------|--------------|---------|
| **Product Entities** | MySQL Database: `products` table | Relational Database | Persistent storage of all product master data |
| **Threshold Levels** | MySQL Database: `products.minimum_stock` & `raw_materials.minimum_stock` | Integer fields in DB | Defines low stock alerts |
| **Stock Transactions** | MySQL Database: `product_stock_transactions` & `raw_material_transactions` tables | Relational Database | Complete audit trail of stock movements |
| **Seed Data** | [V1__init_schema.sql](backend/src/main/resources/db/migration/V1__init_schema.sql) | Flyway Migration Script | Initial product and threshold setup |
| **Active Products Filter** | [V4__enforce_business_catalogs.sql](backend/src/main/resources/db/migration/V4__enforce_business_catalogs.sql) | Flyway Migration Script | Manages which products are active |
| **Name Updates** | [V2__align_catalog_names.sql](backend/src/main/resources/db/migration/V2__align_catalog_names.sql) | Flyway Migration Script | Product name standardization |

### Configuration Files
**File:** [backend/src/main/resources/application.yml](backend/src/main/resources/application.yml)

```yaml
spring:
  datasource:
    url: ${DB_URL:jdbc:mysql://localhost:3306/hallowbricks?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC}
    username: ${DB_USERNAME:root}
    password: ${DB_PASSWORD:2907}
    driver-class-name: com.mysql.cj.jdbc.Driver
  
  jpa:
    hibernate:
      ddl-auto: validate
  
  flyway:
    enabled: true
    baseline-on-migrate: true
```

---

## 6. KEY INSIGHTS & OBSERVATIONS

### Threshold Management Features
1. **Updateable via API:** Product and raw material thresholds can be updated by ADMIN users using PUT endpoints
2. **Real-time Alerts:** Dashboard service compares current stock against minimum thresholds
3. **Frontend Warnings:** Both dashboard and product/materials pages show visual warnings when stock falls below threshold
4. **Report Generation:** Stock reports include threshold comparisons for analysis

### Current Threshold Strategy
- **Solid Blocks (SB-4, SB-6, SB-8):** High thresholds (1000-2000 pcs) - indicates critical high-volume products
- **Well Rings (WR-3, WR-4):** Lower thresholds (25-30 pcs) - specialized products
- **Well Ring Lids (WRL-3, WRL-4):** Lower thresholds (20-25 pcs) - specialized products
- **Concrete Plates (CP-1):** Moderate threshold (50 pcs)

### Raw Materials Threshold Strategy
- **Stone Chips:** 15 units threshold
- **Stone Dust:** 12 units threshold
- **Cement:** 20 packages threshold

### Products Are Predefined & Immutable
**Note:** The API explicitly prevents adding new products:
```java
@PostMapping
@PreAuthorize("hasRole('ROLE_ADMIN')")
public ResponseEntity<Product> createProduct(@RequestBody Product product) {
    throw new IllegalArgumentException("Products are predefined and cannot be added.");
}
```

---

## 7. API ENDPOINTS FOR THRESHOLD MANAGEMENT

### Get All Products
```
GET /api/products
```

### Get Product by ID
```
GET /api/products/{id}
```

### Update Product (including threshold)
```
PUT /api/products/{id}
{
    "name": "4\" Solid Block",
    "productCode": "SB-4",
    "sellingPrice": 8.00,
    "minimumStock": 2000,
    "active": true
}
```

### Get All Raw Materials
```
GET /api/raw-materials
```

### Update Raw Material (including threshold)
```
PUT /api/raw-materials/{id}
{
    "name": "1/4\" Stone Chips",
    "code": "chips",
    "minimumStock": 15,
    "active": true
}
```

### Get Dashboard Summary with Alerts
```
GET /api/dashboard/summary
```

### Get Stock Report
```
GET /api/reports/stock
```

---

## Summary

The HallowBricks system manages products and thresholds through:

1. **Persistent Storage:** MySQL database with Flyway migrations for version control
2. **Master Data:** 8 active products and 3 raw materials with configurable minimum stock thresholds
3. **Threshold Management:** Integer-based `minimum_stock` fields on both Product and RawMaterial entities
4. **Real-time Monitoring:** Dashboard service and frontend components check stock levels against thresholds
5. **Updatability:** Admin users can modify thresholds via REST API without changing database migrations
6. **Immutable Products:** Product catalog is predefined and cannot be extended (by design)
7. **Full Audit Trail:** All stock transactions are tracked in dedicated transaction tables for reporting

