# POS System - Reengineered Web Application

A modern web-based Point of Sale system reengineered from a legacy Java Swing desktop application.

## Technology Stack

| Component | Technology |
|-----------|------------|
| Backend | Node.js + Express.js |
| Frontend | React.js |
| Database | MongoDB + Mongoose |
| Authentication | JWT + bcrypt |
| API | REST |

## Project Structure

```
pos-system/
├── server/                 # Express.js backend
│   ├── config/             # Configuration files
│   ├── middleware/         # Auth and validation middleware
│   ├── models/             # Mongoose models
│   ├── routes/             # API routes
│   ├── services/           # Business logic services
│   ├── seeds/              # Data migration scripts
│   └── server.js           # Entry point
├── client/                 # React frontend
│   ├── public/
│   └── src/
│       ├── context/        # Auth context
│       ├── pages/          # Page components
│       ├── services/       # API service
│       └── App.js          # Main app
└── README.md
```

## Prerequisites

- **Node.js** v16 or higher
- **MongoDB** v5 or higher (running locally or MongoDB Atlas)
- **npm** or **yarn**

## Installation

### 1. Clone and Install Dependencies

```bash
# Navigate to project directory
cd pos-system

# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### 2. Configure Environment

Create or edit `server/.env`:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/pos_system
JWT_SECRET=your_secure_secret_key_here
JWT_EXPIRES_IN=24h
```

### 3. Migrate Legacy Data

```bash
cd server
npm run seed
```

This will import data from the legacy `.txt` files into MongoDB.

## Running the Application

### Development Mode

**Start backend server:**
```bash
cd server
npm run dev
```

**Start frontend (in new terminal):**
```bash
cd client
npm start
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000/api

### Production Build

```bash
cd client
npm run build
```

## Default Login Credentials

After running the migration, you can login with:

| Role | Username | Password |
|------|----------|----------|
| Admin | 110001 | 1 |
| Cashier | 110002 | lehigh2016 |

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user

### Employees (Admin only for create/update/delete)
- `GET /api/employees` - List all employees
- `POST /api/employees` - Create employee
- `PUT /api/employees/:username` - Update employee
- `DELETE /api/employees/:username` - Delete employee

### Inventory
- `GET /api/inventory` - List all items
- `GET /api/inventory/sale` - Sale items only
- `GET /api/inventory/rental` - Rental items only
- `POST /api/inventory` - Create item (Admin)
- `PUT /api/inventory/:itemId` - Update item (Admin)

### Transactions
- `POST /api/transactions` - Create transaction
- `POST /api/transactions/:id/items` - Add item to cart
- `DELETE /api/transactions/:id/items/:itemId` - Remove item
- `POST /api/transactions/:id/coupon` - Apply coupon
- `POST /api/transactions/:id/complete` - Complete payment

### Customers
- `POST /api/customers` - Create/get customer
- `GET /api/customers/:phone/rentals` - Get active rentals
- `POST /api/customers/return` - Process returns

## Features

- **Authentication**: Secure JWT-based login with bcrypt password hashing
- **Role-Based Access**: Admin and Cashier roles with different permissions
- **Employee Management**: Add, update, delete employees (Admin only)
- **Inventory Management**: Track sale and rental items with stock levels
- **Transaction Processing**: Support for sales, rentals, and returns
- **Coupon System**: Apply discount coupons to transactions
- **Payment Processing**: Cash and card payment options
- **Rental Management**: Track rentals with due dates and late fees
- **Audit Logging**: Track all system activities

## Mapping from Legacy System

| Legacy File | New Component |
|-------------|---------------|
| Register.java | App.js (router) |
| Login_Interface.java | Login.js |
| Admin_Interface.java | Admin.js |
| Cashier_Interface.java | Cashier.js |
| Transaction_Interface.java | Transaction.js |
| Payment_Interface.java | Transaction.js (payment modal) |
| POSSystem.java | authService.js |
| PointOfSale.java | transactionService.js |
| EmployeeManagement.java | employeeService.js |
| Management.java | customerService.js |
| Inventory.java | inventoryService.js |
| employeeDatabase.txt | employees collection |
| itemDatabase.txt | items collection (type: sale) |
| rentalDatabase.txt | items collection (type: rental) |
| userDatabase.txt | customers + rentals collections |
| couponNumber.txt | coupons collection |

## Architecture Improvements

1. **Separation of Concerns**: Clear layers (Routes → Services → Models)
2. **Repository Pattern**: Data access through Mongoose models
3. **JWT Authentication**: Stateless, scalable authentication
4. **Password Security**: bcrypt hashing (not plaintext)
5. **RESTful API**: Standard HTTP methods and status codes
6. **Normalized Database**: Proper relational structure with references
7. **Validation Middleware**: Centralized input validation
8. **Audit Logging**: Track all system activities

## Team

Developed as part of Software Reengineering course project.
