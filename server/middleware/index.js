const { authMiddleware, adminMiddleware } = require('./authMiddleware');
const { 
    validateLogin, 
    validateEmployee, 
    validatePhone,
    validateCreditCard,
    validateTransactionItem,
    validateItem
} = require('./validationMiddleware');

module.exports = {
    authMiddleware,
    adminMiddleware,
    validateLogin,
    validateEmployee,
    validatePhone,
    validateCreditCard,
    validateTransactionItem,
    validateItem
};
