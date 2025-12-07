const express = require('express');
const router = express.Router();
const { CustomerService } = require('../services');
const { authMiddleware, validatePhone } = require('../middleware');

// All customer routes require authentication
router.use(authMiddleware);

// POST /api/customers/check - Check if customer exists
router.post('/check', async (req, res) => {
    try {
        const { phoneNumber } = req.body;
        const exists = await CustomerService.checkCustomer(phoneNumber);
        res.json({ success: true, exists });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// POST /api/customers - Create or get customer
router.post('/', async (req, res) => {
    try {
        const { phoneNumber } = req.body;
        
        // Validate phone number
        if (!/^\d{10}$/.test(phoneNumber)) {
            return res.status(400).json({ 
                success: false, 
                message: 'Phone number must be exactly 10 digits' 
            });
        }

        const customer = await CustomerService.getOrCreate(phoneNumber);
        res.json({ success: true, customer });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// GET /api/customers/:phoneNumber - Get customer by phone
router.get('/:phoneNumber', async (req, res) => {
    try {
        const customer = await CustomerService.getByPhone(req.params.phoneNumber);
        if (!customer) {
            return res.status(404).json({ success: false, message: 'Customer not found' });
        }
        res.json({ success: true, customer });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// GET /api/customers/:phoneNumber/rentals - Get customer's active rentals
router.get('/:phoneNumber/rentals', async (req, res) => {
    try {
        const rentals = await CustomerService.getActiveRentals(req.params.phoneNumber);
        res.json({ success: true, rentals });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// POST /api/customers/return - Process rental returns
router.post('/return', async (req, res) => {
    try {
        const { rentalIds } = req.body;
        if (!rentalIds || !Array.isArray(rentalIds) || rentalIds.length === 0) {
            return res.status(400).json({ 
                success: false, 
                message: 'Rental IDs required' 
            });
        }

        const result = await CustomerService.processReturn(rentalIds);
        res.json({ success: true, ...result });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
