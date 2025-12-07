const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Replaces legacy Employee.java entity
// Schema migrated from employeeDatabase.txt format: id position firstName lastName password
const employeeSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    position: {
        type: String,
        required: true,
        enum: ['Admin', 'Cashier']
    },
    password: {
        type: String,
        required: true,
        select: false // Don't include password in queries by default
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// Refactoring 1.1: Extract Password Hashing - bcrypt instead of plaintext
employeeSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next();
    this.password = await bcrypt.hash(this.password, 10);
    next();
});

// Method to verify password
employeeSchema.methods.comparePassword = async function(candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('Employee', employeeSchema);
