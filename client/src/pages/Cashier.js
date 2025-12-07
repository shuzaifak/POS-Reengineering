import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Cashier.css';

const Cashier = () => {
    const { user, logout, isAdmin } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    const startTransaction = (type) => {
        navigate(`/transaction/${type}`);
    };

    return (
        <div className="cashier-container">
            <header className="cashier-header">
                <div className="header-left">
                    <h1>🏪 SG Technologies</h1>
                    <span className={`badge badge-${user?.position?.toLowerCase()}`}>
                        {user?.position}
                    </span>
                </div>
                <div className="header-right">
                    <span className="user-name">Welcome, {user?.name}</span>
                    {isAdmin() && (
                        <button className="btn btn-secondary" onClick={() => navigate('/admin')}>
                            Admin View
                        </button>
                    )}
                    <button className="btn btn-danger" onClick={handleLogout}>
                        Log Out
                    </button>
                </div>
            </header>

            <main className="cashier-main">
                <h2 className="page-title">Select Transaction Type</h2>
                
                <div className="transaction-options">
                    <button 
                        className="transaction-card sale"
                        onClick={() => startTransaction('sale')}
                    >
                        <span className="transaction-icon">🛒</span>
                        <span className="transaction-title">Sale</span>
                        <span className="transaction-desc">Process a regular sale</span>
                    </button>

                    <button 
                        className="transaction-card rental"
                        onClick={() => startTransaction('rental')}
                    >
                        <span className="transaction-icon">📦</span>
                        <span className="transaction-title">Rental</span>
                        <span className="transaction-desc">Rent items to customer</span>
                    </button>

                    <button 
                        className="transaction-card return"
                        onClick={() => startTransaction('return')}
                    >
                        <span className="transaction-icon">↩️</span>
                        <span className="transaction-title">Returns</span>
                        <span className="transaction-desc">Process item returns</span>
                    </button>
                </div>
            </main>
        </div>
    );
};

export default Cashier;
