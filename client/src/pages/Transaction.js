import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { transactionsAPI, inventoryAPI, customersAPI } from '../services/api';
import './Transaction.css';

const Transaction = () => {
    const { type } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    
    const [transaction, setTransaction] = useState(null);
    const [items, setItems] = useState([]);
    const [cart, setCart] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [showPhoneModal, setShowPhoneModal] = useState(false);
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [couponCode, setCouponCode] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('cash');
    const [cashAmount, setCashAmount] = useState('');
    const [selectedItem, setSelectedItem] = useState(null);
    const [quantity, setQuantity] = useState(1);

    useEffect(() => {
        if (type === 'rental' || type === 'return') {
            setShowPhoneModal(true);
        } else {
            initializeTransaction();
        }
        fetchItems();
    }, [type]);

    const fetchItems = async () => {
        try {
            let response;
            if (type === 'sale') {
                response = await inventoryAPI.getSaleItems();
            } else {
                response = await inventoryAPI.getRentalItems();
            }
            if (response.data.success) {
                setItems(response.data.items);
            }
        } catch (error) {
            setError('Failed to load items');
        }
        setLoading(false);
    };

    const initializeTransaction = async (phone = null) => {
        try {
            const data = { type };
            if (phone) data.phoneNumber = phone;
            
            const response = await transactionsAPI.create(data);
            if (response.data.success) {
                setTransaction(response.data.transaction);
            }
        } catch (error) {
            setError('Failed to create transaction');
        }
    };

    const handlePhoneSubmit = async () => {
        if (!/^\d{10}$/.test(phoneNumber)) {
            setError('Please enter a valid 10-digit phone number');
            return;
        }
        setShowPhoneModal(false);
        await initializeTransaction(phoneNumber);
        setError('');
    };

    const addItemToCart = async () => {
        if (!selectedItem || quantity < 1) return;
        
        try {
            const response = await transactionsAPI.addItem(
                transaction._id, 
                selectedItem.itemId, 
                quantity
            );
            if (response.data.success) {
                setCart(response.data.transaction.items);
                setTransaction(response.data.transaction);
                setSelectedItem(null);
                setQuantity(1);
            }
        } catch (error) {
            setError(error.response?.data?.message || 'Failed to add item');
        }
    };

    const removeItem = async (itemId) => {
        try {
            const response = await transactionsAPI.removeItem(transaction._id, itemId);
            if (response.data.success) {
                setCart(response.data.transaction.items);
                setTransaction(response.data.transaction);
            }
        } catch (error) {
            setError('Failed to remove item');
        }
    };

    const applyCoupon = async () => {
        if (!couponCode.trim()) return;
        
        try {
            const response = await transactionsAPI.applyCoupon(transaction._id, couponCode);
            if (response.data.success) {
                setTransaction(response.data.transaction);
                setCouponCode('');
                alert(`Coupon applied! ${response.data.discount}% discount`);
            } else {
                setError(response.data.message);
            }
        } catch (error) {
            setError('Invalid coupon code');
        }
    };

    const handlePayment = async () => {
        try {
            const paymentData = { method: paymentMethod };
            if (paymentMethod === 'cash') {
                paymentData.amount = parseFloat(cashAmount) || transaction.total;
            } else {
                paymentData.amount = transaction.total;
            }

            const response = await transactionsAPI.complete(transaction._id, paymentData);
            if (response.data.success) {
                const completedTrans = response.data.transaction;
                setShowPaymentModal(false);
                
                // Show receipt summary
                alert(`Transaction Complete!\n\nTotal: $${completedTrans.total.toFixed(2)}\nPayment: ${paymentMethod.toUpperCase()}\n${paymentMethod === 'cash' ? `Change: $${completedTrans.change.toFixed(2)}` : ''}`);
                
                navigate('/cashier');
            }
        } catch (error) {
            setError(error.response?.data?.message || 'Payment failed');
        }
    };

    const cancelTransaction = async () => {
        if (window.confirm('Are you sure you want to cancel this transaction?')) {
            if (transaction?._id) {
                await transactionsAPI.cancel(transaction._id);
            }
            navigate('/cashier');
        }
    };

    const getTypeTitle = () => {
        switch (type) {
            case 'sale': return 'Sale Transaction';
            case 'rental': return 'Rental Transaction';
            case 'return': return 'Return Transaction';
            default: return 'Transaction';
        }
    };

    if (showPhoneModal) {
        return (
            <div className="transaction-container">
                <div className="phone-modal fade-in">
                    <h2>Customer Phone Number</h2>
                    <p className="text-muted">Enter customer's 10-digit phone number</p>
                    {error && <div className="alert alert-error">{error}</div>}
                    <input
                        type="text"
                        className="form-input"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="1234567890"
                        maxLength={10}
                        autoFocus
                    />
                    <div className="modal-actions">
                        <button className="btn btn-secondary" onClick={() => navigate('/cashier')}>
                            Cancel
                        </button>
                        <button className="btn btn-primary" onClick={handlePhoneSubmit}>
                            Continue
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="transaction-container">
            <header className="transaction-header">
                <div className="header-left">
                    <h1>🏪 {getTypeTitle()}</h1>
                    {phoneNumber && <span className="customer-phone">📱 {phoneNumber}</span>}
                </div>
                <button className="btn btn-danger" onClick={cancelTransaction}>
                    Cancel Transaction
                </button>
            </header>

            <main className="transaction-main">
                {error && <div className="alert alert-error">{error}</div>}

                <div className="transaction-grid">
                    {/* Left: Item Selection */}
                    <div className="card">
                        <div className="card-header">
                            <h2 className="card-title">Add Item</h2>
                        </div>
                        
                        <div className="item-selector">
                            <div className="form-group">
                                <label className="form-label">Select Item</label>
                                <select
                                    className="form-input"
                                    value={selectedItem?.itemId || ''}
                                    onChange={(e) => {
                                        const item = items.find(i => i.itemId === parseInt(e.target.value));
                                        setSelectedItem(item);
                                    }}
                                >
                                    <option value="">-- Select an item --</option>
                                    {items.map((item) => (
                                        <option key={item.itemId} value={item.itemId}>
                                            {item.itemId} - {item.name} (${item.price.toFixed(2)}) - Stock: {item.quantity}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-group">
                                <label className="form-label">Quantity</label>
                                <input
                                    type="number"
                                    className="form-input"
                                    value={quantity}
                                    onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                                    min="1"
                                />
                            </div>

                            <button 
                                className="btn btn-primary btn-block"
                                onClick={addItemToCart}
                                disabled={!selectedItem || !transaction}
                            >
                                Add to Cart
                            </button>
                        </div>

                        {type === 'sale' && (
                            <div className="coupon-section mt-lg">
                                <h3>Apply Coupon</h3>
                                <div className="flex gap-sm">
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={couponCode}
                                        onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                                        placeholder="Enter coupon code"
                                    />
                                    <button className="btn btn-secondary" onClick={applyCoupon}>
                                        Apply
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Right: Cart */}
                    <div className="card cart-card">
                        <div className="card-header">
                            <h2 className="card-title">Cart ({cart.length} items)</h2>
                        </div>
                        
                        <div className="cart-items">
                            {cart.length === 0 ? (
                                <p className="text-muted text-center p-lg">Cart is empty</p>
                            ) : (
                                cart.map((item, index) => (
                                    <div key={index} className="cart-item">
                                        <div className="cart-item-info">
                                            <span className="item-name">{item.name}</span>
                                            <span className="item-details">
                                                ${item.unitPrice.toFixed(2)} × {item.quantity}
                                            </span>
                                        </div>
                                        <div className="cart-item-actions">
                                            <span className="item-subtotal">${item.subtotal.toFixed(2)}</span>
                                            <button 
                                                className="btn btn-danger"
                                                onClick={() => removeItem(item.itemId)}
                                            >
                                                ×
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        {transaction && (
                            <div className="cart-totals">
                                <div className="total-row">
                                    <span>Subtotal:</span>
                                    <span>${(transaction.subtotal || 0).toFixed(2)}</span>
                                </div>
                                <div className="total-row">
                                    <span>Tax ({((transaction.taxRate || 0.06) * 100).toFixed(0)}%):</span>
                                    <span>${(transaction.tax || 0).toFixed(2)}</span>
                                </div>
                                {transaction.discount > 0 && (
                                    <div className="total-row text-success">
                                        <span>Discount:</span>
                                        <span>-{(transaction.discount * 100).toFixed(0)}%</span>
                                    </div>
                                )}
                                <div className="total-row total-final">
                                    <span>Total:</span>
                                    <span>${(transaction.total || 0).toFixed(2)}</span>
                                </div>
                            </div>
                        )}

                        <button 
                            className="btn btn-success btn-block btn-lg mt-lg"
                            onClick={() => setShowPaymentModal(true)}
                            disabled={cart.length === 0}
                        >
                            Proceed to Payment
                        </button>
                    </div>
                </div>
            </main>

            {/* Payment Modal */}
            {showPaymentModal && (
                <div className="modal-overlay" onClick={() => setShowPaymentModal(false)}>
                    <div className="modal payment-modal" onClick={(e) => e.stopPropagation()}>
                        <h3>Payment</h3>
                        <p className="total-display">Total: ${transaction?.total?.toFixed(2)}</p>
                        
                        <div className="form-group">
                            <label className="form-label">Payment Method</label>
                            <div className="payment-methods">
                                <button 
                                    className={`payment-btn ${paymentMethod === 'cash' ? 'active' : ''}`}
                                    onClick={() => setPaymentMethod('cash')}
                                >
                                    💵 Cash
                                </button>
                                <button 
                                    className={`payment-btn ${paymentMethod === 'card' ? 'active' : ''}`}
                                    onClick={() => setPaymentMethod('card')}
                                >
                                    💳 Card
                                </button>
                            </div>
                        </div>

                        {paymentMethod === 'cash' && (
                            <div className="form-group">
                                <label className="form-label">Cash Amount</label>
                                <input
                                    type="number"
                                    className="form-input"
                                    value={cashAmount}
                                    onChange={(e) => setCashAmount(e.target.value)}
                                    placeholder={`Minimum: $${transaction?.total?.toFixed(2)}`}
                                    step="0.01"
                                />
                                {cashAmount && parseFloat(cashAmount) >= transaction?.total && (
                                    <p className="change-display">
                                        Change: ${(parseFloat(cashAmount) - transaction.total).toFixed(2)}
                                    </p>
                                )}
                            </div>
                        )}

                        <div className="modal-actions">
                            <button 
                                className="btn btn-secondary" 
                                onClick={() => setShowPaymentModal(false)}
                            >
                                Back
                            </button>
                            <button 
                                className="btn btn-success"
                                onClick={handlePayment}
                                disabled={paymentMethod === 'cash' && parseFloat(cashAmount) < transaction?.total}
                            >
                                Confirm Payment
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Transaction;
