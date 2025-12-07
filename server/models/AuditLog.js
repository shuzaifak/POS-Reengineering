const mongoose = require('mongoose');

// Replaces legacy employeeLogfile.txt
const auditLogSchema = new mongoose.Schema({
    employee: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee'
    },
    employeeUsername: String,
    employeeName: String,
    action: {
        type: String,
        required: true,
        enum: [
            'login',
            'logout',
            'sale_complete',
            'rental_complete',
            'return_complete',
            'employee_add',
            'employee_update',
            'employee_delete',
            'inventory_update',
            'legacy_login',
            'legacy_logout',
            'legacy_event'
        ]
    },
    details: {
        type: mongoose.Schema.Types.Mixed
    },
    ipAddress: String,
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('AuditLog', auditLogSchema);
