const { Customer, Rental, Transaction, Item } = require('../models');
const InventoryService = require('./inventoryService');
const { RENTAL_PERIOD_DAYS, LATE_FEE_PERCENTAGE } = require('../config/constants');

// Replaces legacy Management.java for customer and rental operations
class CustomerService {

    // Check if customer exists - replaces Management.checkUser()
    static async checkCustomer(phoneNumber) {
        const customer = await Customer.findOne({ phoneNumber });
        return customer !== null;
    }

    // Create customer - replaces Management.createUser()
    static async createCustomer(phoneNumber) {
        const existing = await Customer.findOne({ phoneNumber });
        if (existing) {
            return existing;
        }
        return await Customer.create({ phoneNumber });
    }

    // Get or create customer
    static async getOrCreate(phoneNumber) {
        let customer = await Customer.findOne({ phoneNumber });
        if (!customer) {
            customer = await Customer.create({ phoneNumber });
        }
        return customer;
    }

    // Get customer by phone
    static async getByPhone(phoneNumber) {
        return await Customer.findOne({ phoneNumber });
    }

    // Create rental record - replaces Management.addRental()
    static async createRental(transactionId, customerId, items) {
        const rentals = [];
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + RENTAL_PERIOD_DAYS);

        for (const item of items) {
            const rental = await Rental.create({
                transaction: transactionId,
                customer: customerId,
                item: item.item,
                itemId: item.itemId,
                quantity: item.quantity,
                dueDate
            });
            rentals.push(rental);
        }

        return rentals;
    }

    // Get customer's active rentals - replaces Management.getLatestReturnDate()
    static async getActiveRentals(phoneNumber) {
        const customer = await Customer.findOne({ phoneNumber });
        if (!customer) return [];

        const rentals = await Rental.find({ 
            customer: customer._id,
            isReturned: false 
        }).populate('item');

        // Calculate days late for each rental
        const rentalsWithLateFees = await Promise.all(
            rentals.map(async (rental) => {
                const daysLate = rental.calculateDaysLate();
                const lateFee = daysLate > 0 
                    ? daysLate * rental.item.price * LATE_FEE_PERCENTAGE * rental.quantity 
                    : 0;
                
                return {
                    id: rental._id,
                    itemId: rental.itemId,
                    itemName: rental.item.name,
                    quantity: rental.quantity,
                    rentedAt: rental.rentedAt,
                    dueDate: rental.dueDate,
                    daysLate,
                    lateFee
                };
            })
        );

        return rentalsWithLateFees;
    }

    // Process return - replaces Management.updateRentalStatus()
    static async processReturn(rentalIds) {
        const returns = [];
        let totalLateFee = 0;

        for (const rentalId of rentalIds) {
            const rental = await Rental.findById(rentalId).populate('item');
            if (!rental || rental.isReturned) continue;

            const daysLate = rental.calculateDaysLate();
            const lateFee = daysLate > 0 
                ? daysLate * rental.item.price * LATE_FEE_PERCENTAGE * rental.quantity 
                : 0;

            rental.isReturned = true;
            rental.returnedAt = new Date();
            rental.lateFee = lateFee;
            await rental.save();

            // Return item to inventory
            await InventoryService.updateStock(rental.itemId, rental.quantity, 'add');

            totalLateFee += lateFee;
            returns.push({
                itemId: rental.itemId,
                itemName: rental.item.name,
                quantity: rental.quantity,
                daysLate,
                lateFee
            });
        }

        return { returns, totalLateFee };
    }

    // Get all rentals for a customer
    static async getCustomerRentals(customerId, activeOnly = false) {
        const query = { customer: customerId };
        if (activeOnly) {
            query.isReturned = false;
        }
        return await Rental.find(query).populate('item').sort({ rentedAt: -1 });
    }
}

module.exports = CustomerService;
