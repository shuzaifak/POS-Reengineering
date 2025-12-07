const { Transaction, Item, Customer, Coupon, AuditLog } = require('../models');
const InventoryService = require('./inventoryService');
const { TAX_RATES, DISCOUNT_RATE } = require('../config/constants');

// Refactoring 2.1 & 2.2: Template Method & Strategy Pattern for Transactions
// Replaces legacy POS.java, consolidated from duplicate code in POS/POR/POH
class TransactionService {

    // Create new transaction - replaces legacy startNew()
    static async create(transactionData) {
        const transaction = await Transaction.create({
            transactionType: transactionData.type,
            employee: transactionData.employeeId,
            customer: transactionData.customerId || null,
            taxRate: TAX_RATES[transactionData.state] || TAX_RATES.DEFAULT,
            items: [],
            subtotal: 0,
            tax: 0,
            total: 0,
            status: 'pending'
        });
        return transaction;
    }

    // Get transaction by ID
    static async getById(id) {
        return await Transaction.findById(id)
            .populate('employee', 'username name')
            .populate('customer', 'phoneNumber')
            .populate('items.item', 'name price');
    }

    // Add item to transaction - replaces legacy enterItem()
    static async addItem(transactionId, itemId, quantity) {
        const transaction = await Transaction.findById(transactionId);
        if (!transaction) {
            throw new Error('Transaction not found');
        }

        // Check stock
        const stockCheck = await InventoryService.checkStock(itemId, quantity);
        if (!stockCheck.available) {
            throw new Error(stockCheck.message);
        }

        const item = stockCheck.item;

        // Check if item already in cart
        const existingItemIndex = transaction.items.findIndex(
            i => i.itemId === itemId
        );

        if (existingItemIndex >= 0) {
            // Update quantity
            transaction.items[existingItemIndex].quantity += quantity;
            transaction.items[existingItemIndex].subtotal = 
                transaction.items[existingItemIndex].quantity * item.price;
        } else {
            // Add new item
            transaction.items.push({
                item: item._id,
                itemId: item.itemId,
                name: item.name,
                quantity,
                unitPrice: item.price,
                subtotal: quantity * item.price
            });
        }

        await transaction.save();
        return transaction;
    }

    // Remove item from transaction - replaces legacy removeItems()
    // Refactoring 2.1: Single implementation instead of duplicate in POS/POR/POH
    static async removeItem(transactionId, itemId) {
        const transaction = await Transaction.findById(transactionId);
        if (!transaction) {
            throw new Error('Transaction not found');
        }

        transaction.items = transaction.items.filter(i => i.itemId !== itemId);
        await transaction.save();
        return transaction;
    }

    // Apply coupon - replaces legacy PointOfSale.coupon()
    static async applyCoupon(transactionId, couponCode) {
        const coupon = await Coupon.findOne({ 
            code: couponCode.toUpperCase() 
        });

        if (!coupon || !coupon.isValid()) {
            return { success: false, message: 'Invalid or expired coupon' };
        }

        const transaction = await Transaction.findById(transactionId);
        if (!transaction) {
            return { success: false, message: 'Transaction not found' };
        }

        transaction.couponCode = coupon.code;
        transaction.discount = coupon.discountPercent / 100;
        await transaction.save();

        // Update coupon usage count
        coupon.usageCount += 1;
        await coupon.save();

        return { success: true, discount: coupon.discountPercent, transaction };
    }

    // Complete transaction - replaces legacy endPOS()
    static async complete(transactionId, paymentData) {
        const transaction = await Transaction.findById(transactionId);
        if (!transaction) {
            throw new Error('Transaction not found');
        }

        if (transaction.items.length === 0) {
            throw new Error('Cannot complete empty transaction');
        }

        // Set payment info
        transaction.paymentMethod = paymentData.method;
        transaction.amountPaid = paymentData.amount || transaction.total;
        transaction.change = Math.max(0, paymentData.amount - transaction.total);
        transaction.status = 'completed';
        transaction.completedAt = new Date();

        await transaction.save();

        // Update inventory (subtract items)
        if (transaction.transactionType !== 'return') {
            const itemUpdates = transaction.items.map(i => ({
                itemId: i.itemId,
                quantity: i.quantity
            }));
            await InventoryService.batchUpdateStock(itemUpdates, 'subtract');
        }

        // Log the transaction
        await AuditLog.create({
            employee: transaction.employee,
            action: `${transaction.transactionType}_complete`,
            details: {
                transactionId: transaction._id,
                total: transaction.total,
                itemCount: transaction.items.length
            }
        });

        return transaction;
    }

    // Cancel transaction
    static async cancel(transactionId) {
        const transaction = await Transaction.findById(transactionId);
        if (!transaction) {
            throw new Error('Transaction not found');
        }

        transaction.status = 'cancelled';
        await transaction.save();
        return transaction;
    }

    // Get cart/transaction items with total
    static async getCart(transactionId) {
        const transaction = await Transaction.findById(transactionId);
        if (!transaction) return null;

        return {
            items: transaction.items,
            subtotal: transaction.subtotal,
            tax: transaction.tax,
            discount: transaction.discount,
            total: transaction.total
        };
    }
}

module.exports = TransactionService;
