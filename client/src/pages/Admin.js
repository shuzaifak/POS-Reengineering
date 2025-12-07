import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { employeesAPI } from '../services/api';
import './Admin.css';

const Admin = () => {
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [formData, setFormData] = useState({ name: '', position: 'Cashier', password: '' });
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        fetchEmployees();
    }, []);

    const fetchEmployees = async () => {
        try {
            const response = await employeesAPI.getAll();
            if (response.data.success) {
                setEmployees(response.data.employees);
            }
        } catch (error) {
            setError('Failed to load employees');
        }
        setLoading(false);
    };

    const handleAddEmployee = async (e) => {
        e.preventDefault();
        setError('');
        try {
            const response = await employeesAPI.create(formData);
            if (response.data.success) {
                setSuccess('Employee added successfully');
                setShowAddModal(false);
                setFormData({ name: '', position: 'Cashier', password: '' });
                fetchEmployees();
                setTimeout(() => setSuccess(''), 3000);
            }
        } catch (error) {
            setError(error.response?.data?.message || 'Failed to add employee');
        }
    };

    const handleUpdateEmployee = async (e) => {
        e.preventDefault();
        setError('');
        try {
            const updateData = {};
            if (formData.name) updateData.name = formData.name;
            if (formData.position) updateData.position = formData.position;
            if (formData.password) updateData.password = formData.password;

            const response = await employeesAPI.update(selectedEmployee.username, updateData);
            if (response.data.success) {
                setSuccess('Employee updated successfully');
                setShowEditModal(false);
                setSelectedEmployee(null);
                fetchEmployees();
                setTimeout(() => setSuccess(''), 3000);
            }
        } catch (error) {
            setError(error.response?.data?.message || 'Failed to update employee');
        }
    };

    const handleDeleteEmployee = async (username) => {
        if (!window.confirm('Are you sure you want to delete this employee?')) return;
        
        try {
            const response = await employeesAPI.delete(username);
            if (response.data.success) {
                setSuccess('Employee deleted successfully');
                fetchEmployees();
                setTimeout(() => setSuccess(''), 3000);
            }
        } catch (error) {
            setError(error.response?.data?.message || 'Failed to delete employee');
        }
    };

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    const openEditModal = (employee) => {
        setSelectedEmployee(employee);
        setFormData({ name: employee.name, position: employee.position, password: '' });
        setShowEditModal(true);
    };

    return (
        <div className="admin-container">
            <header className="admin-header">
                <div className="header-left">
                    <h1>🏪 SG Technologies</h1>
                    <span className="badge badge-admin">Administrator</span>
                </div>
                <div className="header-right">
                    <span className="user-name">Welcome, {user?.name}</span>
                    <button className="btn btn-secondary" onClick={() => navigate('/cashier')}>
                        Cashier View
                    </button>
                    <button className="btn btn-danger" onClick={handleLogout}>
                        Log Out
                    </button>
                </div>
            </header>

            <main className="admin-main">
                {error && <div className="alert alert-error">{error}</div>}
                {success && <div className="alert alert-success">{success}</div>}

                <div className="card">
                    <div className="card-header flex-between">
                        <h2 className="card-title">Employee Management</h2>
                        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
                            + Add Cashier
                        </button>
                    </div>

                    {loading ? (
                        <div className="flex-center p-lg">
                            <span className="spinner"></span>
                        </div>
                    ) : (
                        <div className="table-container">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Username</th>
                                        <th>Name</th>
                                        <th>Position</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {employees.map((emp) => (
                                        <tr key={emp.username}>
                                            <td>{emp.username}</td>
                                            <td>{emp.name}</td>
                                            <td>
                                                <span className={`badge badge-${emp.position.toLowerCase()}`}>
                                                    {emp.position}
                                                </span>
                                            </td>
                                            <td>
                                                <div className="flex gap-sm">
                                                    <button
                                                        className="btn btn-secondary"
                                                        onClick={() => openEditModal(emp)}
                                                    >
                                                        Edit
                                                    </button>
                                                    <button
                                                        className="btn btn-danger"
                                                        onClick={() => handleDeleteEmployee(emp.username)}
                                                    >
                                                        Delete
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </main>

            {/* Add Employee Modal */}
            {showAddModal && (
                <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <h3>Add New Employee</h3>
                        <form onSubmit={handleAddEmployee}>
                            <div className="form-group">
                                <label className="form-label">Full Name</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={formData.name}
                                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                                    placeholder="First Last"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Position</label>
                                <select
                                    className="form-input"
                                    value={formData.position}
                                    onChange={(e) => setFormData({...formData, position: e.target.value})}
                                >
                                    <option value="Cashier">Cashier</option>
                                    <option value="Admin">Admin</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Password</label>
                                <input
                                    type="password"
                                    className="form-input"
                                    value={formData.password}
                                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                                    placeholder="Password"
                                    required
                                />
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-primary">
                                    Add Employee
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Edit Employee Modal */}
            {showEditModal && (
                <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <h3>Edit Employee: {selectedEmployee?.username}</h3>
                        <form onSubmit={handleUpdateEmployee}>
                            <div className="form-group">
                                <label className="form-label">Full Name</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={formData.name}
                                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                                    placeholder="Leave blank to keep current"
                                />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Position</label>
                                <select
                                    className="form-input"
                                    value={formData.position}
                                    onChange={(e) => setFormData({...formData, position: e.target.value})}
                                >
                                    <option value="Cashier">Cashier</option>
                                    <option value="Admin">Admin</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">New Password</label>
                                <input
                                    type="password"
                                    className="form-input"
                                    value={formData.password}
                                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                                    placeholder="Leave blank to keep current"
                                />
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-primary">
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Admin;
