const { Item, AuditLog } = require('../models');

// Refactoring 2.3: Extract Inventory Service
// Replaces legacy Inventory.java Singleton
class InventoryService {
    
    // Get all items
    static async getAll(itemType = null) {
        const query = itemType ? { itemType } : {};
        return await Item.find(query).sort({ itemId: 1 });
    }

    // Get sale items
    static async getSaleItems() {
        return await Item.find({ itemType: 'sale' }).sort({ itemId: 1 });
    }

    // Get rental items
    static async getRentalItems() {
        return await Item.find({ itemType: 'rental' }).sort({ itemId: 1 });
    }

    // Get item by ID
    static async getByItemId(itemId) {
        return await Item.findOne({ itemId });
    }

    // Check stock availability
    static async checkStock(itemId, quantity) {
        const item = await Item.findOne({ itemId });
        if (!item) return { available: false, message: 'Item not found' };
        if (!item.isInStock(quantity)) {
            return { 
                available: false, 
                message: `Insufficient stock. Available: ${item.quantity}` 
            };
        }
        return { available: true, item };
    }

    // Update stock - replaces legacy Inventory.updateInventory()
    static async updateStock(itemId, quantity, operation = 'subtract', updatedBy = null) {
        const item = await Item.findOne({ itemId });
        if (!item) {
            throw new Error('Item not found');
        }

        const oldQuantity = item.quantity;
        await item.updateStock(quantity, operation);

        // Log the action
        if (updatedBy) {
            await AuditLog.create({
                employee: updatedBy,
                action: 'inventory_update',
                details: { 
                    itemId, 
                    itemName: item.name,
                    operation, 
                    quantity,
                    oldStock: oldQuantity,
                    newStock: item.quantity
                }
            });
        }

        return item;
    }

    // Batch update stock for transaction
    static async batchUpdateStock(items, operation = 'subtract') {
        const updates = [];
        for (const { itemId, quantity } of items) {
            const item = await this.updateStock(itemId, quantity, operation);
            updates.push(item);
        }
        return updates;
    }

    // Create new item
    static async create(itemData) {
        // Generate next itemId
        const lastItem = await Item.findOne().sort({ itemId: -1 });
        const nextItemId = lastItem ? lastItem.itemId + 1 : 1000;

        return await Item.create({
            itemId: itemData.itemId || nextItemId,
            name: itemData.name,
            price: itemData.price,
            quantity: itemData.quantity || 0,
            itemType: itemData.itemType || 'sale'
        });
    }

    // Update item
    static async update(itemId, updateData) {
        return await Item.findOneAndUpdate(
            { itemId },
            updateData,
            { new: true }
        );
    }

    // Delete item
    static async delete(itemId) {
        return await Item.findOneAndDelete({ itemId });
    }
}

module.exports = InventoryService;
