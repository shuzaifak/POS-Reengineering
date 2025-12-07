const express = require('express');
const router = express.Router();
const { TransactionService, CustomerService } = require('../services');
const { authMiddleware, validateTransactionItem } = require('../middleware');

// All transaction routes require authentication
router.use(authMiddleware);

// POST /api/transactions - Create new transaction
router.post('/', async (req, res) => {
    try {
        const { type, customerId, phoneNumber, state } = req.body;
        
        let customer = null;
        if (phoneNumber && (type === 'rental' || type === 'return')) {
            customer = await CustomerService.getOrCreate(phoneNumber);
        }

        const transaction = await TransactionService.create({
            type,
            employeeId: req.user.id,
            customerId: customer ? customer._id : customerId,
            state
        });

        res.status(201).json({ success: true, transaction });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// GET /api/transactions/:id - Get transaction by ID
router.get('/:id', async (req, res) => {
    try {
        const transaction = await TransactionService.getById(req.params.id);
        if (!transaction) {
            return res.status(404).json({ success: false, message: 'Transaction not found' });
        }
        res.json({ success: true, transaction });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// POST /api/transactions/:id/items - Add item to transaction
router.post('/:id/items', validateTransactionItem, async (req, res) => {
    try {
        const { itemId, quantity } = req.body;
        const transaction = await TransactionService.addItem(req.params.id, itemId, quantity);
        res.json({ success: true, transaction });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});

// DELETE /api/transactions/:id/items/:itemId - Remove item from transaction
router.delete('/:id/items/:itemId', async (req, res) => {
    try {
        const transaction = await TransactionService.removeItem(
            req.params.id, 
            parseInt(req.params.itemId)
        );
        res.json({ success: true, transaction });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});

// POST /api/transactions/:id/coupon - Apply coupon
router.post('/:id/coupon', async (req, res) => {
    try {
        const { code } = req.body;
        const result = await TransactionService.applyCoupon(req.params.id, code);
        if (!result.success) {
            return res.status(400).json(result);
        }
        res.json(result);
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// GET /api/transactions/:id/cart - Get cart for transaction
router.get('/:id/cart', async (req, res) => {
    try {
        const cart = await TransactionService.getCart(req.params.id);
        if (!cart) {
            return res.status(404).json({ success: false, message: 'Transaction not found' });
        }
        res.json({ success: true, cart });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// POST /api/transactions/:id/complete - Complete transaction (payment)
router.post('/:id/complete', async (req, res) => {
    try {
        const { method, amount } = req.body;
        const transaction = await TransactionService.complete(req.params.id, { method, amount });
        
        // If it's a rental, create rental records
        if (transaction.transactionType === 'rental' && transaction.customer) {
            await CustomerService.createRental(
                transaction._id,
                transaction.customer,
                transaction.items
            );
        }
        
        res.json({ success: true, transaction });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
});

// POST /api/transactions/:id/cancel - Cancel transaction
router.post('/:id/cancel', async (req, res) => {
    try {
        const transaction = await TransactionService.cancel(req.params.id);
        res.json({ success: true, transaction });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
