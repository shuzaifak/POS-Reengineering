# Inventory and Dependency Report

## Legacy Assets (desktop Java)
- Source code: `../src/*.java` (Swing UI, POS/POR/POH flows, text-file persistence).
- Data files: `../Database/*.txt` (employeeDatabase, itemDatabase, rentalDatabase, couponNumber, userDatabase, saleInvoiceRecord, returnSale, returnSale logs, invoice/temp files).
- Build/runtime: `../SGTechnologies.jar`, `../bin`, project metadata (`../build.xml`, `.classpath`, `.project`, `../manifest.mf`).
- Status: reference-only for reengineering; data files used as migration source.

## Reengineered Assets (web app)
- Backend: `pos-system/server` (Express, Mongoose, JWT auth, validation middleware, services, routes, models).
- Frontend: `pos-system/client` (React, React Router, Axios service calls).
- Data migration: `pos-system/server/seeds/seedData.js` (imports legacy text data into MongoDB, including sales/returns).
- Architecture docs: `pos-system/docs/legacy_architecture.png`, `new_architecture.png`, `database_schema.png`, `Implementation_Plan.html`.

## Asset Classification
- Active: `pos-system/server`, `pos-system/client`, `pos-system/docs`, `pos-system/server/seeds`.
- Reusable (source): `../Database/*.txt` (migration inputs), `../src/*.java` (design reference), diagrams.
- Obsolete for runtime: legacy `.txt` persistence, Swing UI, Ant build artifacts, `SGTechnologies.jar`.

## Dependencies
- Backend runtime: `express`, `mongoose`, `cors`, `dotenv`, `jsonwebtoken`, `bcryptjs`, `express-validator`.
- Backend tooling/tests: `nodemon` (dev), `supertest` (smoke tests).
- Frontend runtime: `react`, `react-dom`, `react-router-dom`, `axios`, `react-scripts`.

## Coverage Notes
- Data restructuring: MongoDB schema defined in `models/` and migration script now covers employees, inventory (sale/rental), coupons, customers, and legacy sales/returns logs.
- Documentation: implementation plan plus architecture/database diagrams; this report captures inventory and asset status for the reengineering phases.
