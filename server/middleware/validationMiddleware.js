const { body, param, validationResult } = require('express-validator');

// Refactoring 3.3: Extract Validation Service
// Centralized validation rules replacing scattered validation in UI classes

const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ 
            success: false, 
            errors: errors.array() 
        });
    }
    next();
};

// Login validation
const validateLogin = [
    body('username').notEmpty().withMessage('Username is required'),
    body('password').notEmpty().withMessage('Password is required'),
    handleValidationErrors
];

// Employee validation
const validateEmployee = [
    body('name').notEmpty().withMessage('Name is required'),
    body('position')
        .isIn(['Admin', 'Cashier'])
        .withMessage('Position must be Admin or Cashier'),
    body('password')
        .isLength({ min: 1 })
        .withMessage('Password is required'),
    handleValidationErrors
];

// Phone number validation
const validatePhone = [
    body('phoneNumber')
        .matches(/^\d{10}$/)
        .withMessage('Phone number must be exactly 10 digits'),
    handleValidationErrors
];

// Credit card validation
const validateCreditCard = [
    body('cardNumber')
        .matches(/^\d{16}$/)
        .withMessage('Card number must be exactly 16 digits'),
    handleValidationErrors
];

// Transaction item validation
const validateTransactionItem = [
    body('itemId').isInt({ min: 1 }).withMessage('Valid item ID required'),
    body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
    handleValidationErrors
];

// Item validation
const validateItem = [
    body('name').notEmpty().withMessage('Item name is required'),
    body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
    body('quantity').optional().isInt({ min: 0 }).withMessage('Quantity must be a non-negative integer'),
    body('itemType').optional().isIn(['sale', 'rental']).withMessage('Item type must be sale or rental'),
    handleValidationErrors
];

module.exports = {
    validateLogin,
    validateEmployee,
    validatePhone,
    validateCreditCard,
    validateTransactionItem,
    validateItem,
    handleValidationErrors
};
