import React, { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { Camera, Upload, Download } from 'lucide-react';
import CameraScanner from '../components/CameraScanner';
import { playBeep } from '../utils/audio';
import { saveAndShareJSON } from '../utils/export';

export default function Products() {
    const products = useLiveQuery(() => db.products.toArray()) || [];
    const settings = useLiveQuery(() => db.settings.get(1)) || { useExternalScanner: true };
    const [showScanner, setShowScanner] = useState(false);
    const [scannerTarget, setScannerTarget] = useState('form');
    const [message, setMessage] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    const [form, setForm] = useState({
        barcode: '',
        name: '',
        boughtPrice: '',
        mrp: '',
        prp: '',
        stock: ''
    });

    const [editId, setEditId] = useState(null);
    const barcodeInputRef = React.useRef(null);

    const handleEditClick = (product) => {
        setForm({
            barcode: product.barcode || '',
            name: product.name,
            boughtPrice: product.boughtPrice,
            mrp: product.mrp,
            prp: product.prp,
            stock: product.stock
        });
        setEditId(product.id);
        setMessage('');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleCancelEdit = () => {
        setForm({ barcode: '', name: '', boughtPrice: '', mrp: '', prp: '', stock: '' });
        setEditId(null);
        setMessage('');
        setTimeout(() => barcodeInputRef.current?.focus(), 10);
    };

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const showMessage = (msg) => {
        setMessage(msg);
        setTimeout(() => setMessage(''), 3000);
    };

    const handleAddProduct = async (e) => {
        e.preventDefault();
        if (!form.name) return showMessage('Name required');

        try {
            const productData = {
                ...form,
                boughtPrice: Number(form.boughtPrice),
                mrp: Number(form.mrp),
                prp: Number(form.prp),
                stock: Number(form.stock)
            };

            if (editId) {
                await db.products.update(editId, productData);
                showMessage('Product Updated successfully!');
            } else {
                await db.products.add(productData);
                showMessage('Product Added successfully!');
            }

            setForm({ barcode: '', name: '', boughtPrice: '', mrp: '', prp: '', stock: '' });
            setEditId(null);
        } catch (err) {
            showMessage('Error saving product: ' + err.message);
        }
        setTimeout(() => barcodeInputRef.current?.focus(), 10);
    };

    const handleExport = () => {
        const code = window.prompt("Enter secret code to export products:");
        if (code === "Ashpico@321") {
            saveAndShareJSON(products, `PICO_Products_${new Date().toISOString().slice(0, 10)}.json`);
        } else if (code !== null) {
            alert("Incorrect secret code.");
        }
    };

    const handleImport = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (event) => {
            try {
                const data = JSON.parse(event.target.result);
                if (Array.isArray(data)) {
                    await db.products.bulkPut(data);
                    showMessage("Products imported successfully!");
                } else {
                    alert("Invalid file format. Must be a JSON list of products.");
                }
            } catch (err) {
                alert("Error parsing file: " + err.message);
            }
            e.target.value = ''; // reset input
        };
        reader.readAsText(file);
    };

    return (
        <div>
            {showScanner && (
                <CameraScanner
                    onScan={(code) => {
                        playBeep();
                        if (scannerTarget === 'search') {
                            setSearchTerm(code);
                        } else {
                            setForm({ ...form, barcode: code });
                        }
                        setShowScanner(false);
                    }}
                    onClose={() => setShowScanner(false)}
                />
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
                <h1 className="page-title" style={{ marginBottom: 0 }}>Manage Products</h1>
                <div style={{ display: 'flex', gap: 12 }}>
                    <input
                        type="file"
                        accept=".json"
                        style={{ display: 'none' }}
                        id="import-json"
                        onChange={handleImport}
                    />
                    <label htmlFor="import-json" className="btn btn-primary" style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
                        <Upload size={16} /> Import List
                    </label>
                    <button className="btn btn-primary" style={{ background: 'var(--success)', display: 'flex', alignItems: 'center', gap: 8 }} onClick={handleExport}>
                        <Download size={16} /> Export List
                    </button>
                </div>
            </div>

            {message && (
                <div style={{ background: 'var(--primary)', color: 'white', padding: '12px 16px', borderRadius: '8px', marginBottom: '16px', fontWeight: 'bold' }}>
                    {message}
                </div>
            )}

            <div className="glass-panel" style={{ marginBottom: 24 }}>
                <h2 style={{ marginBottom: 16 }}>{editId ? 'Edit Product' : 'Add New Product'}</h2>
                <form onSubmit={handleAddProduct} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                    <div>
                        <label className="form-label">Barcode (Optional)</label>
                        <div style={{ display: 'flex', gap: 8 }}>
                            <input ref={barcodeInputRef} className="input" name="barcode" value={form.barcode} onChange={handleChange} placeholder="Barcode (Optional)" autoFocus onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); document.querySelector('[name="name"]').focus(); } }} />
                            {settings.useExternalScanner === false && (
                                <button type="button" className="btn btn-primary" style={{ padding: '0 12px' }} onClick={() => { setScannerTarget('form'); setShowScanner(true); }}>
                                    <Camera size={20} />
                                </button>
                            )}
                        </div>
                    </div>
                    <div>
                        <label className="form-label">Product Name</label>
                        <input className="input" name="name" value={form.name} onChange={handleChange} placeholder="Product Name" required />
                    </div>
                    <div>
                        <label className="form-label">Bought Price (₹)</label>
                        <input type="number" step="0.01" className="input" name="boughtPrice" value={form.boughtPrice} onChange={handleChange} placeholder="Bought Price (₹)" required />
                    </div>
                    <div>
                        <label className="form-label">MRP (₹)</label>
                        <input type="number" step="0.01" className="input" name="mrp" value={form.mrp} onChange={handleChange} placeholder="MRP (₹)" required />
                    </div>
                    <div>
                        <label className="form-label">Selling Price (PRP) (₹)</label>
                        <input type="number" step="0.01" className="input" name="prp" value={form.prp} onChange={handleChange} placeholder="Selling Price (PRP) (₹)" required />
                    </div>
                    <div>
                        <label className="form-label">Initial Stock</label>
                        <input type="number" step="1" className="input" name="stock" value={form.stock} onChange={handleChange} placeholder="Initial Stock" required />
                    </div>

                    <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '16px' }}>
                        <button type="submit" className="btn btn-primary" style={{ maxWidth: 200 }}>
                            {editId ? 'Update Product' : 'Save Product'}
                        </button>
                        {editId && (
                            <button type="button" className="btn" style={{ maxWidth: 200, background: 'rgba(255,255,255,0.1)' }} onClick={handleCancelEdit}>
                                Cancel
                            </button>
                        )}
                    </div>
                </form>
            </div>

            <div className="glass-panel" style={{ marginBottom: 24 }}>
                <h2 style={{ marginBottom: 16 }}>Search Product</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                    <div>
                        <label className="form-label">Search by Name</label>
                        <input
                            className="input"
                            placeholder="Type product name..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            style={{ marginBottom: 0 }}
                        />
                    </div>
                    <div>
                        <label className="form-label">Search by Barcode</label>
                        <div style={{ display: 'flex', gap: 8 }}>
                            <input
                                className="input"
                                placeholder="Scan or enter barcode..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                style={{ marginBottom: 0 }}
                            />
                            {settings.useExternalScanner === false && (
                                <button type="button" className="btn btn-primary" style={{ padding: '0 12px' }} onClick={() => { setScannerTarget('search'); setShowScanner(true); }}>
                                    <Camera size={20} />
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="glass-panel">
                <h2 style={{ marginBottom: 16 }}>Inventory</h2>
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Barcode</th>
                                <th>Name</th>
                                <th>Bought ₹</th>
                                <th>MRP ₹</th>
                                <th>Selling (PRP) ₹</th>
                                <th>Stock</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {[...products]
                                .filter(p => {
                                    if (!searchTerm) return true;
                                    const term = searchTerm.toLowerCase();
                                    const matchName = p.name && p.name.toLowerCase().includes(term);
                                    const matchBarcode = p.barcode && p.barcode.toLowerCase().includes(term);
                                    return matchName || matchBarcode;
                                })
                                .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
                                .map(p => (
                                    <tr key={p.id}>
                                        <td>{p.barcode}</td>
                                        <td>{p.name}</td>
                                        <td>{p.boughtPrice.toFixed(2)}</td>
                                        <td>{p.mrp.toFixed(2)}</td>
                                        <td>{p.prp.toFixed(2)}</td>
                                        <td>
                                            <span style={{ color: p.stock < 10 ? 'var(--danger)' : 'inherit', fontWeight: p.stock < 10 ? 'bold' : 'normal' }}>
                                                {p.stock}
                                            </span>
                                        </td>
                                        <td>
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                <button className="btn btn-primary" style={{ padding: '6px 12px' }} onClick={() => handleEditClick(p)}>
                                                    Edit
                                                </button>
                                                <button className="btn btn-primary" style={{ padding: '6px 12px', background: 'var(--danger)' }} onClick={() => db.products.delete(p.id)}>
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
