const mongoose = require('mongoose');

// Replaces legacy temp.txt and saleInvoiceRecord.txt
// Implements unified transaction model for sale, rental, and return
const transactionSchema = new mongoose.Schema({
    transactionType: {
        type: String,
        required: true,
        enum: ['sale', 'rental', 'return']
    },
    customer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Customer'
    },
    employee: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee',
        required: true
    },
    items: [{
        item: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Item',
            required: true
        },
        itemId: Number,
        name: String,
        quantity: {
            type: Number,
            required: true,
            min: 1
        },
        unitPrice: {
            type: Number,
            required: true
        },
        subtotal: {
            type: Number,
            required: true
        }
    }],
    subtotal: {
        type: Number,
        required: true,
        default: 0
    },
    taxRate: {
        type: Number,
        default: 0.06
    },
    tax: {
        type: Number,
        default: 0
    },
    discount: {
        type: Number,
        default: 0
    },
    couponCode: {
        type: String,
        default: null
    },
    total: {
        type: Number,
        required: true,
        default: 0
    },
    paymentMethod: {
        type: String,
        enum: ['cash', 'card', null],
        default: null
    },
    amountPaid: {
        type: Number,
        default: 0
    },
    change: {
        type: Number,
        default: 0
    },
    status: {
        type: String,
        enum: ['pending', 'completed', 'cancelled'],
        default: 'pending'
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    completedAt: {
        type: Date
    }
});

// Calculate totals before saving
transactionSchema.pre('save', function(next) {
    if (this.items && this.items.length > 0) {
        this.subtotal = this.items.reduce((sum, item) => sum + item.subtotal, 0);
        this.tax = this.subtotal * this.taxRate;
        this.total = (this.subtotal + this.tax) * (1 - this.discount);
    }
    next();
});

module.exports = mongoose.model('Transaction', transactionSchema);
