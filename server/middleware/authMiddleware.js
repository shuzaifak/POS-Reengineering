const AuthService = require('../services/authService');

// JWT Authentication Middleware
const authMiddleware = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ 
                success: false, 
                message: 'Access denied. No token provided.' 
            });
        }

        const token = authHeader.split(' ')[1];
        const decoded = AuthService.verifyToken(token);

        if (!decoded) {
            return res.status(401).json({ 
                success: false, 
                message: 'Invalid or expired token.' 
            });
        }

        req.user = decoded;
        next();
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            message: 'Authentication error.' 
        });
    }
};

// Admin-only middleware
const adminMiddleware = (req, res, next) => {
    if (req.user.position !== 'Admin') {
        return res.status(403).json({ 
            success: false, 
            message: 'Access denied. Admin role required.' 
        });
    }
    next();
};

module.exports = { authMiddleware, adminMiddleware };
