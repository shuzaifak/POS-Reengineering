const express = require('express');
const router = express.Router();
const { AuthService } = require('../services');
const { validateLogin } = require('../middleware');

// POST /api/auth/login
router.post('/login', validateLogin, async (req, res) => {
    try {
        const { username, password } = req.body;
        const result = await AuthService.login(username, password);
        
        if (!result.success) {
            return res.status(401).json(result);
        }
        
        res.json(result);
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            message: 'Server error during login' 
        });
    }
});

// POST /api/auth/logout
router.post('/logout', async (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        if (authHeader) {
            const token = authHeader.split(' ')[1];
            const decoded = AuthService.verifyToken(token);
            if (decoded) {
                await AuthService.logout(decoded.id);
            }
        }
        res.json({ success: true, message: 'Logged out successfully' });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            message: 'Server error during logout' 
        });
    }
});

// GET /api/auth/me - Get current user
router.get('/me', async (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader) {
            return res.status(401).json({ success: false, message: 'Not authenticated' });
        }
        
        const token = authHeader.split(' ')[1];
        const decoded = AuthService.verifyToken(token);
        
        if (!decoded) {
            return res.status(401).json({ success: false, message: 'Invalid token' });
        }
        
        res.json({ 
            success: true, 
            user: {
                id: decoded.id,
                username: decoded.username,
                position: decoded.position
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
