const mongoose = require('mongoose');

// Replaces legacy Item.java entity
// Schema migrated from itemDatabase.txt format: id name price quantity
const itemSchema = new mongoose.Schema({
    itemId: {
        type: Number,
        required: true,
        unique: true
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    price: {
        type: Number,
        required: true,
        min: 0
    },
    quantity: {
        type: Number,
        required: true,
        default: 0,
        min: 0
    },
    itemType: {
        type: String,
        required: true,
        enum: ['sale', 'rental'],
        default: 'sale'
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// Method to check if item is in stock
itemSchema.methods.isInStock = function(requestedQuantity = 1) {
    return this.quantity >= requestedQuantity;
};

// Method to update stock
itemSchema.methods.updateStock = async function(quantity, operation = 'subtract') {
    if (operation === 'subtract') {
        this.quantity -= quantity;
    } else {
        this.quantity += quantity;
    }
    return await this.save();
};

module.exports = mongoose.model('Item', itemSchema);
