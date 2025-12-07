/**
 * Data Migration Script
 * Migrates data from legacy .txt files to MongoDB
 * Run with: npm run seed
 */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const connectDB = require('../config/database');
const { Employee, Item, Customer, Coupon, Transaction, AuditLog } = require('../models');
const { TAX_RATES } = require('../config/constants');

// Legacy database path
const LEGACY_DB_PATH = path.join(__dirname, '../../../Database');

async function migrateEmployees() {
    console.log('Migrating employees...');
    try {
        const filePath = path.join(LEGACY_DB_PATH, 'employeeDatabase.txt');
        const data = fs.readFileSync(filePath, 'utf8');
        const lines = data.trim().split('\n').filter(line => line.trim());

        for (const line of lines) {
            const parts = line.trim().split(' ');
            if (parts.length >= 5) {
                const username = parts[0];
                const position = parts[1];
                const firstName = parts[2];
                const lastName = parts[3];
                const password = parts[4];
                const name = `${firstName} ${lastName}`;

                // Check if already exists
                const existing = await Employee.findOne({ username });
                if (!existing) {
                    await Employee.create({
                        username,
                        name,
                        position,
                        password // Will be hashed by pre-save hook
                    });
                    console.log(`  Created employee: ${username} (${name})`);
                }
            }
        }
        console.log('Employees migration complete!');
    } catch (error) {
        console.error('Error migrating employees:', error.message);
    }
}

async function migrateItems() {
    console.log('Migrating items...');
    try {
        // Migrate sale items
        const saleFilePath = path.join(LEGACY_DB_PATH, 'itemDatabase.txt');
        const saleData = fs.readFileSync(saleFilePath, 'utf8');
        const saleLines = saleData.trim().split('\n').filter(line => line.trim());

        for (const line of saleLines) {
            const parts = line.trim().split(' ');
            if (parts.length >= 4) {
                const itemId = parseInt(parts[0]);
                const name = parts[1];
                const price = parseFloat(parts[2]);
                const quantity = parseInt(parts[3]);

                if (!isNaN(itemId) && !isNaN(price)) {
                    const existing = await Item.findOne({ itemId });
                    if (!existing) {
                        await Item.create({
                            itemId,
                            name,
                            price,
                            quantity: isNaN(quantity) ? 0 : quantity,
                            itemType: 'sale'
                        });
                        console.log(`  Created sale item: ${itemId} (${name})`);
                    }
                }
            }
        }

        // Migrate rental items
        const rentalFilePath = path.join(LEGACY_DB_PATH, 'rentalDatabase.txt');
        const rentalData = fs.readFileSync(rentalFilePath, 'utf8');
        const rentalLines = rentalData.trim().split('\n').filter(line => line.trim());

        for (const line of rentalLines) {
            const parts = line.trim().split(' ');
            if (parts.length >= 4) {
                const itemId = parseInt(parts[0]);
                const name = parts[1];
                const price = parseFloat(parts[2]);
                const quantity = parseInt(parts[3]);

                if (!isNaN(itemId) && !isNaN(price)) {
                    const existing = await Item.findOne({ itemId });
                    if (!existing) {
                        await Item.create({
                            itemId,
                            name,
                            price,
                            quantity: isNaN(quantity) ? 0 : quantity,
                            itemType: 'rental'
                        });
                        console.log(`  Created rental item: ${itemId} (${name})`);
                    }
                }
            }
        }
        console.log('Items migration complete!');
    } catch (error) {
        console.error('Error migrating items:', error.message);
    }
}

async function migrateCoupons() {
    console.log('Migrating coupons...');
    try {
        const filePath = path.join(LEGACY_DB_PATH, 'couponNumber.txt');
        const data = fs.readFileSync(filePath, 'utf8');
        const lines = data.trim().split('\n').filter(line => line.trim());

        for (const code of lines) {
            const trimmedCode = code.trim().toUpperCase();
            if (trimmedCode) {
                const existing = await Coupon.findOne({ code: trimmedCode });
                if (!existing) {
                    await Coupon.create({
                        code: trimmedCode,
                        discountPercent: 10 // Legacy system used 10% discount
                    });
                    console.log(`  Created coupon: ${trimmedCode}`);
                }
            }
        }
        console.log('Coupons migration complete!');
    } catch (error) {
        console.error('Error migrating coupons:', error.message);
    }
}

async function migrateCustomers() {
    console.log('Migrating customers...');
    try {
        const filePath = path.join(LEGACY_DB_PATH, 'userDatabase.txt');
        const data = fs.readFileSync(filePath, 'utf8');
        const lines = data.trim().split('\n').filter(line => line.trim());

        // Skip header line if exists
        for (let i = 1; i < lines.length; i++) {
            const line = lines[i].trim();
            const parts = line.split(' ');
            const phoneNumber = parts[0];

            if (/^\d{10}$/.test(phoneNumber)) {
                const existing = await Customer.findOne({ phoneNumber });
                if (!existing) {
                    await Customer.create({ phoneNumber });
                    console.log(`  Created customer: ${phoneNumber}`);
                }
            }
        }
        console.log('Customers migration complete!');
    } catch (error) {
        console.error('Error migrating customers:', error.message);
    }
}

async function migrateSales() {
    console.log('Migrating sales from saleInvoiceRecord.txt...');
    const filePath = path.join(LEGACY_DB_PATH, 'saleInvoiceRecord.txt');

    if (!fs.existsSync(filePath)) {
        console.log('  saleInvoiceRecord.txt not found, skipping sales migration.');
        return;
    }

    const employee = await Employee.findOne();
    if (!employee) {
        console.log('  No employees found; cannot migrate sales.');
        return;
    }

    const data = fs.readFileSync(filePath, 'utf8');
    const lines = data.split('\n').map(line => line.trim());
    const defaultTaxRate = TAX_RATES.DEFAULT || 0.06;
    let currentDate = null;
    let pendingItems = [];
    let migrated = 0;

    const flushTransaction = async (totalWithTax, timestamp) => {
        if (!pendingItems.length) return;

        const items = [];
        let subtotal = 0;

        for (const raw of pendingItems) {
            const itemDoc = await Item.findOne({ itemId: raw.itemId });
            if (!itemDoc) {
                console.log(`  Skipping unknown itemId ${raw.itemId}`);
                continue;
            }

            const quantity = raw.quantity > 0 ? raw.quantity : 1;
            const lineSubtotal = isNaN(raw.lineTotal) ? 0 : raw.lineTotal;
            const unitPrice = quantity > 0 ? lineSubtotal / quantity : itemDoc.price;

            subtotal += lineSubtotal;
            items.push({
                item: itemDoc._id,
                itemId: itemDoc.itemId,
                name: itemDoc.name,
                quantity,
                unitPrice,
                subtotal: lineSubtotal
            });
        }

        if (!items.length) return;

        const tax = subtotal * defaultTaxRate;
        const total = !isNaN(totalWithTax) ? totalWithTax : subtotal + tax;
        const created = timestamp || new Date();

        await Transaction.create({
            transactionType: 'sale',
            employee: employee._id,
            items,
            subtotal,
            taxRate: defaultTaxRate,
            tax,
            total,
            paymentMethod: 'cash',
            amountPaid: total,
            change: 0,
            status: 'completed',
            createdAt: created,
            completedAt: created
        });

        migrated += 1;
    };

    for (const line of lines) {
        if (!line) continue;

        if (/^\d{4}-\d{2}-\d{2}/.test(line)) {
            currentDate = new Date(line);
            continue;
        }

        const totalMatch = line.match(/^Total with tax:\s*([0-9.]+)/i);
        if (totalMatch) {
            const totalWithTax = parseFloat(totalMatch[1]);
            await flushTransaction(totalWithTax, currentDate);
            pendingItems = [];
            currentDate = null;
            continue;
        }

        const parts = line.split(/\s+/);
        if (parts.length >= 4) {
            pendingItems.push({
                itemId: parseInt(parts[0]),
                quantity: parseInt(parts[2]),
                lineTotal: parseFloat(parts[3])
            });
        }
    }

    console.log(`Sales migration complete! Created ${migrated} records.`);
}

async function migrateReturns() {
    console.log('Migrating returns from returnSale.txt...');
    const filePath = path.join(LEGACY_DB_PATH, 'returnSale.txt');

    if (!fs.existsSync(filePath)) {
        console.log('  returnSale.txt not found, skipping returns migration.');
        return;
    }

    const employee = await Employee.findOne();
    if (!employee) {
        console.log('  No employees found; cannot migrate returns.');
        return;
    }

    const data = fs.readFileSync(filePath, 'utf8');
    const lines = data.split('\n').map(line => line.trim()).filter(Boolean);
    const defaultTaxRate = TAX_RATES.DEFAULT || 0.06;
    const baseDate = fs.statSync(filePath).mtime || new Date();
    let migrated = 0;

    for (const line of lines) {
        const parts = line.split(/\s+/);
        if (parts.length < 4) continue;

        const itemId = parseInt(parts[0]);
        const quantity = parseInt(parts[2]);
        const lineTotal = parseFloat(parts[3]);
        const itemDoc = await Item.findOne({ itemId });

        if (!itemDoc) {
            console.log(`  Skipping return for unknown itemId ${itemId}`);
            continue;
        }

        const qty = quantity > 0 ? quantity : 1;
        const unitPrice = qty > 0 && !isNaN(lineTotal) ? lineTotal / qty : itemDoc.price;
        const subtotal = isNaN(lineTotal) ? unitPrice * qty : lineTotal;
        const tax = subtotal * defaultTaxRate;
        const total = subtotal + tax;
        const timestamp = new Date(baseDate.getTime() + migrated * 60000);

        await Transaction.create({
            transactionType: 'return',
            employee: employee._id,
            items: [{
                item: itemDoc._id,
                itemId: itemDoc.itemId,
                name: itemDoc.name,
                quantity: qty,
                unitPrice,
                subtotal
            }],
            subtotal,
            taxRate: defaultTaxRate,
            tax,
            total,
            paymentMethod: 'cash',
            amountPaid: 0,
            change: 0,
            status: 'completed',
            createdAt: timestamp,
            completedAt: timestamp
        });

        migrated += 1;
    }

    console.log(`Returns migration complete! Created ${migrated} records.`);
}

async function migrateAuditLogs() {
    console.log('Migrating audit logs from employeeLogfile.txt...');
    const filePath = path.join(LEGACY_DB_PATH, 'employeeLogfile.txt');

    if (!fs.existsSync(filePath)) {
        console.log('  employeeLogfile.txt not found, skipping audit log migration.');
        return;
    }

    const data = fs.readFileSync(filePath, 'utf8');
    const lines = data.split('\n').map(line => line.trim()).filter(Boolean);
    let migrated = 0;

    for (const line of lines) {
        // Example: "Debra Cooper (110002 Cashier) logs into POS System. Time: 2015-11-03 15:18:36.757"
        const match = line.match(/^(.+?) \((\d{6}) ([A-Za-z]+)\) logs (in|out) of POS System\. Time: (.+)$/);
        if (!match) continue;

        const [, name, username, position, direction, timestamp] = match;
        const employee = await Employee.findOne({ username });

        await AuditLog.create({
            employee: employee ? employee._id : null,
            employeeUsername: username,
            employeeName: name,
            action: direction === 'in' ? 'legacy_login' : 'legacy_logout',
            details: { position },
            createdAt: new Date(timestamp)
        });

        migrated += 1;
    }

    console.log(`Audit log migration complete! Created ${migrated} records.`);
}

async function reconcileInventoryFromTransactions() {
    console.log('Reconciling inventory quantities from migrated transactions...');

    const transactions = await Transaction.find({});
    if (!transactions.length) {
        console.log('  No transactions to reconcile.');
        return;
    }

    const deltas = new Map(); // itemId -> delta

    for (const tx of transactions) {
        for (const line of tx.items) {
            const current = deltas.get(line.itemId) || 0;
            const delta = tx.transactionType === 'return' ? line.quantity : -line.quantity;
            deltas.set(line.itemId, current + delta);
        }
    }

    for (const [itemId, delta] of deltas.entries()) {
        const item = await Item.findOne({ itemId });
        if (!item) {
            console.log(`  Skipping reconciliation for unknown itemId ${itemId}`);
            continue;
        }

        item.quantity = Math.max(0, (item.quantity || 0) + delta);
        await item.save();
    }

    console.log('Inventory reconciliation complete.');
}

async function runMigration() {
    console.log('='.repeat(50));
    console.log('POS System Data Migration');
    console.log('Migrating from legacy .txt files to MongoDB');
    console.log('='.repeat(50));

    await connectDB();

    await migrateEmployees();
    await migrateItems();
    await migrateCoupons();
    await migrateCustomers();
    await migrateSales();
    await migrateReturns();
    await migrateAuditLogs();
    await reconcileInventoryFromTransactions();

    console.log('='.repeat(50));
    console.log('Migration complete!');
    console.log('='.repeat(50));

    // Display summary
    const employeeCount = await Employee.countDocuments();
    const itemCount = await Item.countDocuments();
    const couponCount = await Coupon.countDocuments();
    const customerCount = await Customer.countDocuments();
    const transactionCount = await Transaction.countDocuments();

    console.log('\nSummary:');
    console.log(`  Employees: ${employeeCount}`);
    console.log(`  Items: ${itemCount}`);
    console.log(`  Coupons: ${couponCount}`);
    console.log(`  Customers: ${customerCount}`);
    console.log(`  Transactions: ${transactionCount}`);

    process.exit(0);
}

runMigration().catch(err => {
    console.error('Migration failed:', err);
    process.exit(1);
});
