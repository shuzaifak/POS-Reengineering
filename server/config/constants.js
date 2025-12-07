// Configuration constants - extracted from legacy hardcoded values
module.exports = {
    // Tax rates by state (from legacy PointOfSale.java)
    TAX_RATES: {
        PA: 0.06,
        NJ: 0.07,
        NY: 0.04,
        DEFAULT: 0.06
    },
    
    // Discount rate for coupons (from legacy PointOfSale.java discount = 0.90f)
    DISCOUNT_RATE: 0.10, // 10% discount
    
    // Rental period in days (from legacy Payment_Interface.java)
    RENTAL_PERIOD_DAYS: 14,
    
    // Late fee percentage per day (from legacy POH.java: price * 0.1 * days)
    LATE_FEE_PERCENTAGE: 0.10,
    
    // Employee roles
    ROLES: {
        ADMIN: 'Admin',
        CASHIER: 'Cashier'
    },
    
    // Transaction types
    TRANSACTION_TYPES: {
        SALE: 'sale',
        RENTAL: 'rental',
        RETURN: 'return'
    },
    
    // Payment methods
    PAYMENT_METHODS: {
        CASH: 'cash',
        CARD: 'card'
    }
};
