const express = require('express');
const router = express.Router();
const { EmployeeService } = require('../services');
const { authMiddleware, adminMiddleware, validateEmployee } = require('../middleware');

// All employee routes require authentication
router.use(authMiddleware);

// GET /api/employees - Get all employees
router.get('/', async (req, res) => {
    try {
        const employees = await EmployeeService.getAll();
        res.json({ success: true, employees });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// GET /api/employees/:username - Get employee by username
router.get('/:username', async (req, res) => {
    try {
        const employee = await EmployeeService.getByUsername(req.params.username);
        if (!employee) {
            return res.status(404).json({ success: false, message: 'Employee not found' });
        }
        res.json({ success: true, employee });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// POST /api/employees - Create new employee (Admin only)
router.post('/', adminMiddleware, validateEmployee, async (req, res) => {
    try {
        const employee = await EmployeeService.create(req.body, req.user.id);
        res.status(201).json({ success: true, employee });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ success: false, message: 'Username already exists' });
        }
        res.status(500).json({ success: false, message: error.message });
    }
});

// PUT /api/employees/:username - Update employee (Admin only)
router.put('/:username', adminMiddleware, async (req, res) => {
    try {
        const employee = await EmployeeService.update(
            req.params.username, 
            req.body, 
            req.user.id
        );
        if (!employee) {
            return res.status(404).json({ success: false, message: 'Employee not found' });
        }
        res.json({ success: true, employee });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// DELETE /api/employees/:username - Delete employee (Admin only)
router.delete('/:username', adminMiddleware, async (req, res) => {
    try {
        const success = await EmployeeService.delete(req.params.username, req.user.id);
        if (!success) {
            return res.status(404).json({ success: false, message: 'Employee not found' });
        }
        res.json({ success: true, message: 'Employee deleted' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
