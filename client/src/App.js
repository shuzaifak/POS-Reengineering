import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Admin from './pages/Admin';
import Cashier from './pages/Cashier';
import Transaction from './pages/Transaction';

// Protected Route component
const ProtectedRoute = ({ children, adminOnly = false }) => {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <div className="flex-center" style={{ minHeight: '100vh' }}>
                <span className="spinner"></span>
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (adminOnly && user.position !== 'Admin') {
        return <Navigate to="/cashier" replace />;
    }

    return children;
};

// Redirect based on role
const RoleBasedRedirect = () => {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <div className="flex-center" style={{ minHeight: '100vh' }}>
                <span className="spinner"></span>
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (user.position === 'Admin') {
        return <Navigate to="/admin" replace />;
    }

    return <Navigate to="/cashier" replace />;
};

function App() {
    return (
        <AuthProvider>
            <Router>
                <Routes>
                    <Route path="/login" element={<Login />} />
                    <Route 
                        path="/admin" 
                        element={
                            <ProtectedRoute adminOnly>
                                <Admin />
                            </ProtectedRoute>
                        } 
                    />
                    <Route 
                        path="/cashier" 
                        element={
                            <ProtectedRoute>
                                <Cashier />
                            </ProtectedRoute>
                        } 
                    />
                    <Route 
                        path="/transaction/:type" 
                        element={
                            <ProtectedRoute>
                                <Transaction />
                            </ProtectedRoute>
                        } 
                    />
                    <Route path="/" element={<RoleBasedRedirect />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </Router>
        </AuthProvider>
    );
}

export default App;
