const { Employee, AuditLog } = require('../models');

// Refactoring 1.3: Repository Pattern for Employees
// Replaces legacy EmployeeManagement.java
class EmployeeService {
    
    // Get all employees
    static async getAll() {
        return await Employee.find().select('-password');
    }

    // Get employee by ID
    static async getById(id) {
        return await Employee.findById(id).select('-password');
    }

    // Get employee by username
    static async getByUsername(username) {
        return await Employee.findOne({ username }).select('-password');
    }

    // Create new employee - replaces EmployeeManagement.add()
    static async create(employeeData, createdBy = null) {
        // Generate next username (incremental like legacy system)
        const lastEmployee = await Employee.findOne().sort({ username: -1 });
        let nextUsername = '110001';
        if (lastEmployee && lastEmployee.username) {
            nextUsername = String(parseInt(lastEmployee.username) + 1);
        }

        const employee = await Employee.create({
            username: employeeData.username || nextUsername,
            name: employeeData.name,
            position: employeeData.position,
            password: employeeData.password
        });

        // Log the action
        if (createdBy) {
            await AuditLog.create({
                employee: createdBy,
                action: 'employee_add',
                details: { newEmployee: employee.username, position: employee.position }
            });
        }

        return {
            id: employee._id,
            username: employee.username,
            name: employee.name,
            position: employee.position
        };
    }

    // Update employee - replaces EmployeeManagement.update()
    static async update(username, updateData, updatedBy = null) {
        const employee = await Employee.findOne({ username });
        if (!employee) {
            return null;
        }

        if (updateData.name) employee.name = updateData.name;
        if (updateData.position) employee.position = updateData.position;
        if (updateData.password) employee.password = updateData.password;

        await employee.save();

        // Log the action
        if (updatedBy) {
            await AuditLog.create({
                employee: updatedBy,
                action: 'employee_update',
                details: { updatedEmployee: username, changes: Object.keys(updateData) }
            });
        }

        return {
            id: employee._id,
            username: employee.username,
            name: employee.name,
            position: employee.position
        };
    }

    // Delete employee - replaces EmployeeManagement.delete()
    static async delete(username, deletedBy = null) {
        const employee = await Employee.findOneAndDelete({ username });
        if (!employee) {
            return false;
        }

        // Log the action
        if (deletedBy) {
            await AuditLog.create({
                employee: deletedBy,
                action: 'employee_delete',
                details: { deletedEmployee: username }
            });
        }

        return true;
    }
}

module.exports = EmployeeService;
