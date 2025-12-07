const mongoose = require('mongoose');
const { RENTAL_PERIOD_DAYS, LATE_FEE_PERCENTAGE } = require('../config/constants');

// Replaces legacy userDatabase.txt rental tracking
// Normalized from embedded format: itemId,date,returned
const rentalSchema = new mongoose.Schema({
    transaction: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Transaction',
        required: true
    },
    customer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Customer',
        required: true
    },
    item: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Item',
        required: true
    },
    itemId: {
        type: Number,
        required: true
    },
    quantity: {
        type: Number,
        required: true,
        min: 1
    },
    rentedAt: {
        type: Date,
        default: Date.now
    },
    dueDate: {
        type: Date,
        required: true
    },
    returnedAt: {
        type: Date,
        default: null
    },
    lateFee: {
        type: Number,
        default: 0
    },
    isReturned: {
        type: Boolean,
        default: false
    }
});

// Refactoring 3.1: Extract Date Utilities - calculate days late
rentalSchema.methods.calculateDaysLate = function() {
    if (this.isReturned) return 0;
    const now = new Date();
    const dueDate = new Date(this.dueDate);
    const diffTime = now - dueDate;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
};

// Calculate late fee based on days late and item price
rentalSchema.methods.calculateLateFee = async function() {
    const daysLate = this.calculateDaysLate();
    if (daysLate === 0) return 0;
    
    await this.populate('item');
    return daysLate * this.item.price * LATE_FEE_PERCENTAGE * this.quantity;
};

// Set due date on save if not set
rentalSchema.pre('save', function(next) {
    if (!this.dueDate) {
        const dueDate = new Date(this.rentedAt);
        dueDate.setDate(dueDate.getDate() + RENTAL_PERIOD_DAYS);
        this.dueDate = dueDate;
    }
    next();
});

module.exports = mongoose.model('Rental', rentalSchema);
