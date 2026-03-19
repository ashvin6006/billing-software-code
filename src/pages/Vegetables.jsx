import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';

export default function Vegetables() {
    const vegetables = useLiveQuery(() => db.vegetables.toArray()) || [];
    const [message, setMessage] = useState('');

    const [form, setForm] = useState({
        name: '',
        boughtPricePerKg: '',
        mrpPerKg: '',
        prpPerKg: '',
        stockKg: ''
    });

    const [editId, setEditId] = useState(null);

    const handleEditClick = (veg) => {
        setForm({
            name: veg.name,
            boughtPricePerKg: veg.boughtPricePerKg,
            mrpPerKg: veg.mrpPerKg,
            prpPerKg: veg.prpPerKg,
            stockKg: veg.stockKg
        });
        setEditId(veg.id);
        setMessage('');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleCancelEdit = () => {
        setForm({ name: '', boughtPricePerKg: '', mrpPerKg: '', prpPerKg: '', stockKg: '' });
        setEditId(null);
        setMessage('');
    };

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const showMessage = (msg) => {
        setMessage(msg);
        setTimeout(() => setMessage(''), 3000);
    };

    const handleAddVegetable = async (e) => {
        e.preventDefault();
        if (!form.name) return showMessage('Name required');

        try {
            const vegData = {
                name: form.name,
                boughtPricePerKg: Number(form.boughtPricePerKg),
                mrpPerKg: Number(form.mrpPerKg),
                prpPerKg: Number(form.prpPerKg),
                stockKg: Number(form.stockKg)
            };

            if (editId) {
                await db.vegetables.update(editId, vegData);
                showMessage('Vegetable Updated successfully!');
            } else {
                await db.vegetables.add(vegData);
                showMessage('Vegetable Added successfully!');
            }

            setForm({ name: '', boughtPricePerKg: '', mrpPerKg: '', prpPerKg: '', stockKg: '' });
            setEditId(null);
        } catch (err) {
            showMessage('Error saving vegetable: ' + err.message);
        }
    };

    return (
        <div>
            <h1 className="page-title">Manage Vegetables</h1>

            {message && (
                <div style={{ background: 'var(--primary)', color: 'white', padding: '12px 16px', borderRadius: '8px', marginBottom: '16px', fontWeight: 'bold' }}>
                    {message}
                </div>
            )}

            <div className="glass-panel" style={{ marginBottom: 24 }}>
                <h2 style={{ marginBottom: 16 }}>{editId ? 'Edit Vegetable' : 'Add New Vegetable'}</h2>
                <form onSubmit={handleAddVegetable} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                    <div>
                        <label className="form-label">Vegetable Name</label>
                        <input className="input" name="name" value={form.name} onChange={handleChange} placeholder="e.g. Tomato" required autoFocus />
                    </div>
                    <div>
                        <label className="form-label">Bought Price per KG (₹)</label>
                        <input type="number" step="0.01" className="input" name="boughtPricePerKg" value={form.boughtPricePerKg} onChange={handleChange} placeholder="Price per KG" required />
                    </div>
                    <div>
                        <label className="form-label">MRP per KG (₹)</label>
                        <input type="number" step="0.01" className="input" name="mrpPerKg" value={form.mrpPerKg} onChange={handleChange} placeholder="MRP per KG" required />
                    </div>
                    <div>
                        <label className="form-label">Selling Price (PRP) per KG (₹)</label>
                        <input type="number" step="0.01" className="input" name="prpPerKg" value={form.prpPerKg} onChange={handleChange} placeholder="Selling Price per KG" required />
                    </div>
                    <div>
                        <label className="form-label">Current Stock (KG)</label>
                        <input type="number" step="0.01" className="input" name="stockKg" value={form.stockKg} onChange={handleChange} placeholder="Available KG" required />
                    </div>

                    <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '16px' }}>
                        <button type="submit" className="btn btn-primary" style={{ maxWidth: 200 }}>
                            {editId ? 'Update Vegetable' : 'Save Vegetable'}
                        </button>
                        {editId && (
                            <button type="button" className="btn" style={{ maxWidth: 200, background: 'rgba(255,255,255,0.1)' }} onClick={handleCancelEdit}>
                                Cancel
                            </button>
                        )}
                    </div>
                </form>
            </div>

            <div className="glass-panel">
                <h2 style={{ marginBottom: 16 }}>Vegetable Inventory Table</h2>
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Bought ₹/KG</th>
                                <th>MRP ₹/KG</th>
                                <th>Selling (PRP) ₹/KG</th>
                                <th>Stock (KG)</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {vegetables.map(v => (
                                <tr key={v.id}>
                                    <td>{v.name}</td>
                                    <td>{v.boughtPricePerKg.toFixed(2)}</td>
                                    <td>{v.mrpPerKg.toFixed(2)}</td>
                                    <td>{v.prpPerKg.toFixed(2)}</td>
                                    <td>
                                        <span style={{ color: v.stockKg < 5 ? 'var(--danger)' : 'inherit', fontWeight: v.stockKg < 5 ? 'bold' : 'normal' }}>
                                            {v.stockKg.toFixed(2)}
                                        </span>
                                    </td>
                                    <td>
                                        <div style={{ display: 'flex', gap: '8px' }}>
                                            <button className="btn btn-primary" style={{ padding: '6px 12px' }} onClick={() => handleEditClick(v)}>
                                                Edit
                                            </button>
                                            <button className="btn btn-primary" style={{ padding: '6px 12px', background: 'var(--danger)' }} onClick={() => db.vegetables.delete(v.id)}>
                                                Delete
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
