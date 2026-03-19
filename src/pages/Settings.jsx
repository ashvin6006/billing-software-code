import React, { useState, useEffect } from 'react';
import { db } from '../db';
import { useLiveQuery } from 'dexie-react-hooks';

export default function Settings() {
    const settings = useLiveQuery(() => db.settings.get(1));

    // We maintain local state to allow typing without jitter
    const [form, setForm] = useState({
        storeName: 'PICO',
        tagline: 'PICO MART VAZHAVATTA',
        footerText: 'Thank You. Please Visit Again.',
        printWidth: '80mm',
        logoBase64: '',
        useExternalScanner: true
    });

    // When settings fetch from DB initially, populate the form
    useEffect(() => {
        if (settings) {
            setForm({
                ...settings,
                useExternalScanner: settings.useExternalScanner !== undefined ? settings.useExternalScanner : true
            });
        }
    }, [settings]);

    const handleChange = (e) => {
        let val = e.target.value;
        if (e.target.name === 'useExternalScanner') {
            val = val === 'true';
        } else if (e.target.type === 'checkbox' || e.target.type === 'radio') {
            val = val === 'true';
        }
        setForm({ ...form, [e.target.name]: val });
    };

    const handleLogoUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onloadend = () => {
            setForm({ ...form, logoBase64: reader.result });
        };
        reader.readAsDataURL(file);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        try {
            await db.settings.put({
                ...form,
                id: 1 // ensure it's always the primary settings object
            });
            alert('Settings Saved Successfully!');
        } catch (error) {
            alert('Error saving settings: ' + error.message);
        }
    };

    return (
        <div>
            <h1 className="page-title">Bill & Print Settings</h1>

            <div className="glass-panel" style={{ maxWidth: 600 }}>
                <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

                    <div>
                        <label className="form-label">Store/Shop Name</label>
                        <input
                            className="input"
                            name="storeName"
                            value={form.storeName}
                            onChange={handleChange}
                            placeholder="e.g. My Super Shop"
                            required
                        />
                    </div>

                    <div>
                        <label className="form-label">Tagline / Sub-heading</label>
                        <input
                            className="input"
                            name="tagline"
                            value={form.tagline}
                            onChange={handleChange}
                            placeholder="e.g. Quality items at best prices!"
                        />
                    </div>

                    <div>
                        <label className="form-label">Print Width (Thermal / A4)</label>
                        <select
                            className="select"
                            name="printWidth"
                            value={form.printWidth}
                            onChange={handleChange}
                        >
                            <option value="100%">A4 / Full Width (100%)</option>
                            <option value="80mm">Thermal Printer (80mm)</option>
                            <option value="58mm">Thermal Printer (58mm)</option>
                            <option value="300px">Custom Mobile Width (300px)</option>
                        </select>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: 8 }}>
                            Controls the width of the bill when sending to the printer.
                        </p>
                    </div>

                    <div>
                        <label className="form-label">Footer Text (End of Bill)</label>
                        <input
                            className="input"
                            name="footerText"
                            value={form.footerText}
                            onChange={handleChange}
                            placeholder="Thank you. Please visit again."
                        />
                    </div>

                    <div>
                        <label className="form-label">Logo (Optional)</label>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={handleLogoUpload}
                            className="input"
                            style={{ padding: '8px' }}
                        />
                        {form.logoBase64 && (
                            <div style={{ marginTop: 12 }}>
                                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 4 }}>Preview:</div>
                                <img src={form.logoBase64} alt="Logo Preview" style={{ maxHeight: 100, objectFit: 'contain', background: 'white', padding: 8, borderRadius: 8 }} />
                                <div style={{ marginTop: 8 }}>
                                    <button type="button" className="btn" style={{ background: 'var(--danger)', color: 'white', padding: '4px 12px', fontSize: '0.85rem' }} onClick={() => setForm({ ...form, logoBase64: '' })}>Remove Logo</button>
                                </div>
                            </div>
                        )}
                    </div>

                    <div style={{ padding: '16px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '8px', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
                        <label className="form-label" style={{ color: 'var(--primary)' }}>Barcode Scanner Preference</label>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '12px' }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                <input
                                    type="radio"
                                    name="useExternalScanner"
                                    value="true"
                                    checked={form.useExternalScanner === true}
                                    onChange={handleChange}
                                    style={{ width: '20px', height: '20px' }}
                                />
                                <span>Yes, I have a physical Barcode Reader</span>
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                <input
                                    type="radio"
                                    name="useExternalScanner"
                                    value="false"
                                    checked={form.useExternalScanner === false}
                                    onChange={handleChange}
                                    style={{ width: '20px', height: '20px' }}
                                />
                                <span>No, I want to use my Device's Camera</span>
                            </label>
                        </div>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: 8 }}>
                            If 'Yes', you can plug in a USB scanner. If 'No', a camera button will appear.
                        </p>
                    </div>

                    <button type="submit" className="btn btn-primary" style={{ padding: '16px', fontSize: '1.1rem', marginTop: 16 }}>
                        Save Printing Preferences
                    </button>
                </form>
            </div>
        </div>
    );
}
