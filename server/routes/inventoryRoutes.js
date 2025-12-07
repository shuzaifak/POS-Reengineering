const express = require('express');
const router = express.Router();
const { InventoryService } = require('../services');
const { authMiddleware, adminMiddleware, validateItem } = require('../middleware');

// All inventory routes require authentication
router.use(authMiddleware);

// GET /api/inventory - Get all items
router.get('/', async (req, res) => {
    try {
        const { type } = req.query;
        const items = await InventoryService.getAll(type);
        res.json({ success: true, items });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// GET /api/inventory/sale - Get sale items only
router.get('/sale', async (req, res) => {
    try {
        const items = await InventoryService.getSaleItems();
        res.json({ success: true, items });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// GET /api/inventory/rental - Get rental items only
router.get('/rental', async (req, res) => {
    try {
        const items = await InventoryService.getRentalItems();
        res.json({ success: true, items });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// GET /api/inventory/:itemId - Get item by ID
router.get('/:itemId', async (req, res) => {
    try {
        const item = await InventoryService.getByItemId(parseInt(req.params.itemId));
        if (!item) {
            return res.status(404).json({ success: false, message: 'Item not found' });
        }
        res.json({ success: true, item });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// POST /api/inventory - Create new item (Admin only)
router.post('/', adminMiddleware, validateItem, async (req, res) => {
    try {
        const item = await InventoryService.create(req.body);
        res.status(201).json({ success: true, item });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// PUT /api/inventory/:itemId - Update item (Admin only)
router.put('/:itemId', adminMiddleware, async (req, res) => {
    try {
        const item = await InventoryService.update(parseInt(req.params.itemId), req.body);
        if (!item) {
            return res.status(404).json({ success: false, message: 'Item not found' });
        }
        res.json({ success: true, item });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// DELETE /api/inventory/:itemId - Delete item (Admin only)
router.delete('/:itemId', adminMiddleware, async (req, res) => {
    try {
        const item = await InventoryService.delete(parseInt(req.params.itemId));
        if (!item) {
            return res.status(404).json({ success: false, message: 'Item not found' });
        }
        res.json({ success: true, message: 'Item deleted' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// POST /api/inventory/:itemId/stock - Update stock
router.post('/:itemId/stock', adminMiddleware, async (req, res) => {
    try {
        const { quantity, operation } = req.body;
        const item = await InventoryService.updateStock(
            parseInt(req.params.itemId),
            quantity,
            operation || 'add',
            req.user.id
        );
        res.json({ success: true, item });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
