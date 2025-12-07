const mongoose = require('mongoose');

// Replaces legacy couponNumber.txt
const couponSchema = new mongoose.Schema({
    code: {
        type: String,
        required: true,
        unique: true,
        uppercase: true,
        trim: true
    },
    discountPercent: {
        type: Number,
        required: true,
        min: 0,
        max: 100,
        default: 10 // Legacy system used 10% discount
    },
    validFrom: {
        type: Date,
        default: Date.now
    },
    validUntil: {
        type: Date
    },
    isActive: {
        type: Boolean,
        default: true
    },
    usageCount: {
        type: Number,
        default: 0
    }
});

// Check if coupon is valid
couponSchema.methods.isValid = function() {
    const now = new Date();
    if (!this.isActive) return false;
    if (this.validFrom && now < this.validFrom) return false;
    if (this.validUntil && now > this.validUntil) return false;
    return true;
};

module.exports = mongoose.model('Coupon', couponSchema);
