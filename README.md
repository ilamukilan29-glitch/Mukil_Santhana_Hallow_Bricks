# Mukil Santhana Hallow Bricks & Concrete Products - Full-Stack Management System

A production-grade, full-stack management, billing, and inventory tracking platform designed specifically for concrete manufacturing businesses. Built using a modern Java Spring Boot backend, REST APIs, MySQL transaction-based ledgers, and a responsive React client application.

---

## 1. Technology Stack

### Frontend Application
- **Framework**: React 19 + Vite
- **Styling**: Tailwind CSS v4 + Outfit Google Font
- **Icons**: Lucide React
- **API Client**: Axios (configured with stateless JWT auth interceptor)
- **Charts**: Custom responsive SVG dashboards (Line, Bar, Doughnut) for absolute rendering stability

### Backend REST API Service
- **Platform**: Java 21 + Spring Boot 3.4.2
- **Persistence**: Spring Data JPA + Hibernate
- **Database**: MySQL 8+
- **Migrations**: Flyway database version control
- **Security**: Spring Security + Stateless JWT auth + BCrypt encryption
- **API Specs**: SpringDoc OpenAPI + Swagger UI
- **PDF Compiler**: Apache PDFBox 3.x for invoice generation

---

## 2. Default Access Credentials

Administrator privileges are seeded automatically during Flyway migration:
- **Username**: `Muthumari`
- **Password**: `9790070808`

---

## 3. Directory Layout

The workspace is organized into separate directories:
- `/backend` - Java Spring Boot codebase, Maven configs, Flyway migrations, and environment bindings.
- `/MukilSanthana Hallow Bricks` - React SPA client build, custom styles, assets, and API interceptors.

---

## 4. Local Installation Guide

### Prerequisites
1. **Java Development Kit (JDK)**: Version 21 installed.
2. **Node.js**: Version 20+ installed.
3. **MySQL Server**: Running instance (v8.0+).

### Step 1: Database Setup
Create the database manually inside your MySQL shell:
```sql
CREATE DATABASE hallowbricks;
```
Configure backend environment properties before starting Spring Boot. The defaults are suitable for the included Docker Compose database; override them for an existing local MySQL installation:
```env
DB_URL=jdbc:mysql://localhost:3306/hallowbricks?createDatabaseIfNotExist=true&useSSL=false&serverTimezone=UTC
DB_USERNAME=root
DB_PASSWORD=your_mysql_password
JWT_SECRET=407f342f1cf59f518aa0837b2d56a296e857431e569941a31dc173e34b150cb8
```

The local Spring Boot process must use the password configured for your MySQL `root` account. The error `Access denied for user 'root'@'localhost'` means that password does not match; it is a MySQL credential problem, not a Flyway or JPA problem. For example, in PowerShell set the real password before starting the backend:
```powershell
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your_actual_mysql_password"
```

For Docker Compose, the application connects as the dedicated `hallowbricks` user rather than using `root`. If this stack was started before the dedicated user was added, recreate the database volume once (this deletes only the Compose database data):
```powershell
docker compose down -v
docker compose up --build -d
```
Do not use `-v` if the volume contains data you need to keep. In that case, create the user manually in MySQL or keep using the existing credentials through `DB_USERNAME` and `DB_PASSWORD`.

### Step 2: Start Spring Boot REST API
Navigate into `/backend` and compile/start the server:
```bash
# Windows PowerShell, from the workspace root
$env:DB_URL="jdbc:mysql://localhost:3306/hallowbricks?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="root"
& .\maven\apache-maven-3.9.6\bin\mvn.cmd -f .\backend\pom.xml spring-boot:run
```
Once initialized, Flyway will run all database schema migrations under `src/main/resources/db/migration` and seed the initial users, products, raw materials, settings, and opening ledger stocks.
- **REST URL**: `http://localhost:8080`
- **Swagger Docs**: `http://localhost:8080/swagger-ui.html`

### Step 3: Run React Frontend Client
Navigate into `/MukilSanthana Hallow Bricks` and install dependencies:
```bash
npm install
npm run dev
```
- **Local Client URL**: `http://localhost:5173`

The frontend calls `/api` on its own host. Vite proxies that path to `localhost:8080` during development, and the Docker Nginx configuration proxies it to the backend container in Compose.

---

## 5. Docker Orchestration

You can launch the entire ecosystem (MySQL, REST API, Nginx frontend) using Docker Compose:
```bash
# From workspace root
docker compose up --build -d
```

The backend waits for MySQL's health check before starting. Stop the stack with `docker compose down`; add `-v` only when you intentionally want to delete the database volume.
Docker mappings:
- **Client App**: `http://localhost` (Port 80)
- **API endpoints**: `http://localhost:8080/api`
- **MySQL database**: `localhost:3306`

---

## 6. MySQL Database Backup and Restore Strategies

Business data integrity is critical. MySQL is the absolute source of truth.

### Automated Backups (mysqldump)
Create a shell or batch script to dump the schema and data daily.
```bash
# Run daily database backups
mysqldump -u root -p hallowbricks > backups/hallowbricks_backup_$(date +%F).sql
```

### Recovery / Restore Procedure
To restore your database from a SQL backup file:
```bash
# Recreate empty database
mysql -u root -p -e "DROP DATABASE IF EXISTS hallowbricks; CREATE DATABASE hallowbricks;"
# Import sql dump
mysql -u root -p hallowbricks < backups/hallowbricks_backup_yyyy-mm-dd.sql
```

---

## 7. Business Logic Operations

1. **Opening Balances**: Seeding creates the catalog and records opening balance transactions. Stock count is evaluated dynamically as `SUM(quantity)` from stock transaction logs.
2. **Procurement**: Recording a purchase automatically logs raw stock transactions and increments material levels.
3. **Production Run**: Manufacturing products consumes raw chips, dust, and cement based on formula multiplier, logging consumption usage details separately.
4. **Billing Invoice**: Validates stock levels inside transaction locks before final approval. Generating a bill reduces stock counts. Voiding/cancelling invoice returns items back to stock dynamically.
