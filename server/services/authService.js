const jwt = require('jsonwebtoken');
const { Employee, AuditLog } = require('../models');

// Refactoring 1.1: Centralized authentication service
class AuthService {
    // Generate JWT token
    static generateToken(employee) {
        return jwt.sign(
            { 
                id: employee._id, 
                username: employee.username,
                position: employee.position 
            },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
        );
    }

    // Login - replaces legacy POSSystem.logIn()
    static async login(username, password) {
        const employee = await Employee.findOne({ username }).select('+password');
        
        if (!employee) {
            return { success: false, message: 'Invalid credentials' };
        }

        const isPasswordValid = await employee.comparePassword(password);
        if (!isPasswordValid) {
            return { success: false, message: 'Invalid credentials' };
        }

        const token = this.generateToken(employee);

        // Log the login action
        await AuditLog.create({
            employee: employee._id,
            employeeUsername: employee.username,
            employeeName: employee.name,
            action: 'login',
            details: { position: employee.position }
        });

        return {
            success: true,
            token,
            employee: {
                id: employee._id,
                username: employee.username,
                name: employee.name,
                position: employee.position
            }
        };
    }

    // Logout - replaces legacy POSSystem.logOut()
    static async logout(employeeId) {
        const employee = await Employee.findById(employeeId);
        if (employee) {
            await AuditLog.create({
                employee: employee._id,
                employeeUsername: employee.username,
                employeeName: employee.name,
                action: 'logout'
            });
        }
        return { success: true };
    }

    // Verify token
    static verifyToken(token) {
        try {
            return jwt.verify(token, process.env.JWT_SECRET);
        } catch (error) {
            return null;
        }
    }
}

module.exports = AuthService;
