import React, { useState, useRef, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { Search, Plus, Trash2, Printer, Camera } from 'lucide-react';
import { format } from 'date-fns';
import CameraScanner from '../components/CameraScanner';
import { playBeep } from '../utils/audio';
import { printOrShareElement } from '../utils/export';

export default function POS() {
    const [searchTerm, setSearchTerm] = useState('');
    const [cart, setCart] = useState([]);
    const [paymentType, setPaymentType] = useState('Cash');
    const [showScanner, setShowScanner] = useState(false);
    const [billPrinted, setBillPrinted] = useState(false);
    const [lastSaleId, setLastSaleId] = useState(null);
    const [memberPhone, setMemberPhone] = useState('');
    const [memberName, setMemberName] = useState('');
    const [memberPoints, setMemberPoints] = useState(0);
    const [memberExists, setMemberExists] = useState(false);
    const [redeemPoints, setRedeemPoints] = useState(false);
    const [currentReceiptPoints, setCurrentReceiptPoints] = useState({ redeemed: 0, earned: 0, balance: 0 });
    const searchInputRef = useRef(null);

    const products = useLiveQuery(() => db.products.toArray()) || [];
    const settings = useLiveQuery(() => db.settings.get(1)) || {
        storeName: 'PICO',
        tagline: 'PICO MART VAZHAVATTA',
        footerText: 'Thank You. Please Visit Again.',
        printWidth: '80mm',
        logoBase64: ''
    };

    const searchedProducts = React.useMemo(() => {
        if (!searchTerm) return [];
        return products.filter(p =>
            p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.barcode.includes(searchTerm)
        );
    }, [searchTerm, products]);

    const handleSearchKeyDown = (e) => {
        if (e.key === 'Enter') {
            const match = products.find(p => p.barcode === searchTerm);
            if (match) {
                addToCart(match);
            } else if (searchedProducts.length === 1) {
                addToCart(searchedProducts[0]);
            }
        }
    };

    const handleCameraScan = (decodedText) => {
        setShowScanner(false);
        const match = products.find(p => p.barcode === decodedText);
        if (match) {
            addToCart(match);
        } else {
            setSearchTerm(decodedText);
        }
    };

    const addToCart = (product) => {
        // Play beep sound explicitly on Add To Cart
        playBeep();

        setCart(prev => {
            const existing = prev.find(item => item.id === product.id);
            if (existing) {
                if (existing.qty >= product.stock) {
                    alert('Cannot add more than available stock.');
                    return prev;
                }
                return prev.map(item => item.id === product.id ? { ...item, qty: item.qty + 1 } : item);
            }
            if (product.stock < 1) {
                alert('Out of stock.');
                return prev;
            }
            return [...prev, { ...product, qty: 1 }];
        });
        setSearchTerm('');
        setTimeout(() => searchInputRef.current?.focus(), 10);
    };

    const removeFromCart = (id) => setCart(cart.filter(c => c.id !== id));
    const updateQty = (id, delta, stock) => {
        setCart(cart.map(c => {
            if (c.id === id) {
                const newQty = c.qty + delta;
                if (newQty < 1) return c;
                if (newQty > stock) {
                    alert('Exceeds stock!');
                    return c;
                }
                return { ...c, qty: newQty };
            }
            return c;
        }));
    };

    const totalMRP = cart.reduce((acc, c) => acc + (c.mrp * c.qty), 0);
    const totalAmount = cart.reduce((acc, c) => acc + (c.prp * c.qty), 0);
    const totalSaved = totalMRP - totalAmount;
    const totalBoughtCost = cart.reduce((acc, c) => acc + (c.boughtCost || c.boughtPrice) * c.qty, 0); // Cost of goods sold
    const totalProfit = totalAmount - totalBoughtCost;

    const checkout = async () => {
        if (cart.length === 0) return alert('Cart is empty.');

        let finalAmount = totalAmount;
        let pointsRedeemedVal = 0;

        if (memberPhone.length >= 10 && redeemPoints && memberPoints >= 20) {
            pointsRedeemedVal = Math.min(memberPoints, Math.floor(totalAmount));
            finalAmount -= pointsRedeemedVal;
        }

        const pointsEarnedVal = Math.floor(finalAmount * 0.008);

        const sale = {
            items: cart,
            date: new Date().toISOString(),
            totalMRP,
            totalPRP: totalAmount,
            totalSaved,
            totalAmount: finalAmount,
            pointsRedeemed: pointsRedeemedVal,
            pointsEarned: pointsEarnedVal,
            memberPhone: memberPhone.length >= 10 ? memberPhone : null,
            totalProfit: finalAmount - totalBoughtCost,
            paymentType,
        };

        try {
            let finalBalanceToRender = 0;

            await db.transaction('rw', db.products, db.sales, db.members, async () => {
                const saleId = await db.sales.add(sale);
                setLastSaleId(saleId);

                for (let item of cart) {
                    const product = await db.products.get(item.id);
                    await db.products.update(item.id, {
                        stock: product.stock - item.qty
                    });
                }

                if (memberPhone.length >= 10) {
                    const member = await db.members.get(memberPhone);
                    if (member) {
                        let newPoints = member.points || 0;
                        if (redeemPoints && newPoints >= 20) {
                            newPoints -= pointsRedeemedVal;
                        }
                        newPoints += pointsEarnedVal;
                        finalBalanceToRender = newPoints;
                        await db.members.update(memberPhone, { points: newPoints, name: memberName || member.name });
                        setMemberPoints(newPoints);
                        setMemberName(memberName || member.name);
                    } else {
                        finalBalanceToRender = pointsEarnedVal;
                        const finalName = memberName || "Member";
                        await db.members.put({ phone: memberPhone, name: finalName, points: pointsEarnedVal });
                        setMemberPoints(pointsEarnedVal);
                        setMemberName(finalName);
                    }
                }
            });

            if (memberPhone.length >= 10) {
                setCurrentReceiptPoints({ redeemed: pointsRedeemedVal, earned: pointsEarnedVal, balance: finalBalanceToRender });
            } else {
                setCurrentReceiptPoints({ redeemed: 0, earned: 0, balance: 0 });
            }

            setBillPrinted(true);
        } catch (err) {
            alert('Error during checkout: ' + err.message);
        }
    };

    const printBill = async () => {
        await printOrShareElement('printableArea', `PICO_Receipt_${lastSaleId}`);
        setCart([]);
        setMemberPhone('');
        setMemberName('');
        setMemberPoints(0);
        setMemberExists(false);
        setRedeemPoints(false);
        setCurrentReceiptPoints({ redeemed: 0, earned: 0, balance: 0 });
        setBillPrinted(false);
    };

    return (
        <div className="app-layout pos-container" style={{ display: 'flex', gap: '24px', height: 'calc(100vh - 100px)' }}>
            {/* Search & Products */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
                <h1 className="page-title">Point of Sale</h1>
                <div style={{ display: 'flex', gap: '12px', marginBottom: 24 }}>
                    <div style={{ position: 'relative', flex: 1 }}>
                        <Search style={{ position: 'absolute', top: 12, left: 12, color: 'var(--text-muted)' }} size={20} />
                        <input
                            ref={searchInputRef}
                            className="input"
                            style={{ paddingLeft: 40 }}
                            placeholder="Scan Barcode or Search"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onKeyDown={handleSearchKeyDown}
                            autoFocus
                        />

                        {searchedProducts.length > 0 && (
                            <div className="glass-panel" style={{ position: 'absolute', top: 56, left: 0, right: 0, zIndex: 10, padding: 0 }}>
                                {searchedProducts.map(p => (
                                    <div
                                        key={p.id}
                                        style={{ padding: 16, borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', cursor: 'pointer' }}
                                        onClick={() => addToCart(p)}
                                    >
                                        <div>
                                            <div style={{ fontWeight: 600 }}>{p.name}</div>
                                            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Stock: {p.stock} | Barcode: {p.barcode}</div>
                                        </div>
                                        <div style={{ textAlign: 'right' }}>
                                            <div style={{ fontWeight: 600, color: 'var(--primary)' }}>₹{p.prp.toFixed(2)}</div>
                                            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', textDecoration: 'line-through' }}>₹{p.mrp.toFixed(2)}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                    {settings.useExternalScanner === false && (
                        <button className="btn btn-primary" style={{ padding: '0 16px' }} onClick={() => setShowScanner(true)}>
                            <Camera size={24} />
                        </button>
                    )}
                </div>

                {showScanner && <CameraScanner onScan={handleCameraScan} onClose={() => setShowScanner(false)} />}

                <div className="glass-panel product-grid-scroll">
                    <h2 style={{ marginBottom: 16, fontSize: '1.2rem' }}>Quick Pick (All items)</h2>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '16px' }}>
                        {products.map(p => (
                            <div
                                key={p.id}
                                style={{
                                    padding: 16,
                                    background: 'rgba(255,255,255,0.05)',
                                    borderRadius: 12,
                                    border: '1px solid var(--border)',
                                    cursor: 'pointer',
                                    opacity: p.stock > 0 ? 1 : 0.5
                                }}
                                onClick={() => addToCart(p)}
                            >
                                <div style={{ fontWeight: 600, marginBottom: 4 }}>{p.name}</div>
                                <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: 8 }}>Stock: {p.stock}</div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                        <span style={{ fontWeight: 700, color: 'var(--primary)' }}>₹{p.prp}</span>
                                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>MRP: <span style={{ textDecoration: 'line-through' }}>₹{p.mrp}</span></span>
                                    </div>
                                    <Plus size={16} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Cart details */}
            <div className="glass-panel pos-cart-panel" style={{ width: 400, display: 'flex', flexDirection: 'column', height: '100%', padding: '24px' }}>
                <h2 style={{ marginBottom: 24, paddingBottom: 16, borderBottom: '1px solid var(--border)' }}>Current Order</h2>

                <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {cart.map(c => (
                        <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <div style={{ fontWeight: 500 }}>{c.name}</div>
                                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>₹{c.prp} x {c.qty}</div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                                    <button onClick={() => updateQty(c.id, -1, c.stock)} className="btn" style={{ padding: '4px 8px', background: 'rgba(255,255,255,0.1)' }}>-</button>
                                    <span style={{ width: 24, textAlign: 'center' }}>{c.qty}</span>
                                    <button onClick={() => updateQty(c.id, 1, c.stock)} className="btn" style={{ padding: '4px 8px', background: 'rgba(255,255,255,0.1)' }}>+</button>
                                </div>
                                <span style={{ fontWeight: 600, width: 60, textAlign: 'right' }}>₹{(c.prp * c.qty).toFixed(2)}</span>
                                <button onClick={() => removeFromCart(c.id)} style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer' }}>
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        </div>
                    ))}
                    {cart.length === 0 && <div style={{ textAlign: 'center', color: 'var(--text-muted)', marginTop: 40 }}>Cart is empty</div>}
                </div>

                <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, color: 'var(--text-muted)' }}>
                        <span>Total MRP</span>
                        <span style={{ textDecoration: 'line-through' }}>₹{totalMRP.toFixed(2)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, color: 'var(--success)' }}>
                        <span>Total Saved</span>
                        <span>₹{totalSaved.toFixed(2)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16, fontSize: '1.2rem', fontWeight: 700 }}>
                        <span>Total Amount</span>
                        <span>₹{totalAmount.toFixed(2)}</span>
                    </div>

                    <select value={paymentType} onChange={e => setPaymentType(e.target.value)} className="select" style={{ marginBottom: 16 }}>
                        <option>Cash</option>
                        <option>Card</option>
                        <option>UPI</option>
                    </select>

                    <div className="glass-panel" style={{ marginBottom: 16, padding: '12px', background: 'rgba(255,255,255,0.05)' }}>
                        <div style={{ fontWeight: 600, marginBottom: 8, fontSize: '0.9rem' }}>Membership (Optional)</div>
                        <input className="input" placeholder="Phone Number" value={memberPhone} onChange={async (e) => {
                            const val = e.target.value;
                            setMemberPhone(val);
                            if (val.length >= 10) {
                                const member = await db.members.get(val);
                                if (member) {
                                    setMemberExists(true);
                                    setMemberName(member.name || '');
                                    setMemberPoints(member.points || 0);
                                } else {
                                    setMemberExists(false);
                                    setMemberName('');
                                    setMemberPoints(0);
                                    setRedeemPoints(false);
                                }
                            } else {
                                setMemberExists(false);
                                setMemberName('');
                                setMemberPoints(0);
                                setRedeemPoints(false);
                            }
                        }} style={{ marginBottom: 8, padding: '8px 12px' }} />
                        {memberPhone.length >= 10 && !memberExists && (
                            <input className="input" placeholder="Enter Name to Create Member" value={memberName} onChange={e => setMemberName(e.target.value)} style={{ marginBottom: 8, padding: '8px 12px' }} />
                        )}
                        {memberExists && memberPoints < 20 && (
                            <div style={{ fontSize: '0.85rem', color: 'var(--success)', marginBottom: 8 }}>
                                {memberName} found. Balance: {memberPoints} pts (Need minimum 20 to redeem)
                            </div>
                        )}
                        {memberExists && memberPoints >= 20 && (
                            <div style={{ fontSize: '0.85rem', color: 'var(--success)', marginBottom: 4 }}>
                                {memberName} found. Balance: {memberPoints} pts
                            </div>
                        )}
                        {memberPoints >= 20 && (
                            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', cursor: 'pointer', background: 'rgba(52, 211, 153, 0.1)', padding: '8px', borderRadius: '4px', marginBottom: 8 }}>
                                <input type="checkbox" checked={redeemPoints} onChange={e => setRedeemPoints(e.target.checked)} style={{ width: 16, height: 16 }} />
                                Redeem {Math.min(memberPoints, Math.floor(totalAmount))} points (-₹{Math.min(memberPoints, Math.floor(totalAmount))})
                            </label>
                        )}
                    </div>

                    {!billPrinted ? (
                        <button className="btn btn-primary" style={{ width: '100%', padding: 16, fontSize: '1.1rem' }} onClick={checkout}>
                            Complete Sale
                        </button>
                    ) : (
                        <div style={{ display: 'flex', gap: 8 }}>
                            <button className="btn btn-primary" style={{ flex: 1, padding: 16 }} onClick={printBill}>
                                <Printer size={18} /> Print Bill
                            </button>
                            <button className="btn" style={{ flex: 1, padding: 16, background: 'var(--danger)', color: 'white' }} onClick={() => { setCart([]); setBillPrinted(false); }}>
                                New Sale
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Bill Print Section */}
            <div className={`bill-print ${billPrinted ? 'visible-for-capture' : ''}`} id="printableArea" style={{
                width: settings.printWidth || '80mm',
                minHeight: '150mm', /* Standard minimum receipt length */
                margin: '0 auto',
                fontSize: '0.85rem',
                backgroundColor: 'white',
                color: 'black',
                padding: '8px 8px 24px 8px', /* Extra padding at bottom for clean cut */
                boxSizing: 'border-box',
                fontFamily: 'monospace',
                display: 'flex',
                flexDirection: 'column'
            }}>
                <div style={{ textAlign: 'center', marginBottom: 20 }}>
                    {settings.logoBase64 && <img src={settings.logoBase64} alt="Logo" style={{ maxHeight: 60, marginBottom: 8 }} />}
                    <h1 style={{ fontSize: '1.4rem', marginBottom: 4, margin: '0' }}>{settings.storeName}</h1>
                    <p style={{ fontSize: '0.9rem', margin: 0 }}>{settings.tagline}</p>
                    <div style={{ borderBottom: '1px dashed #000', margin: '8px 0' }}></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                        <span>Bill No: #{lastSaleId}</span>
                        <span>{format(new Date(), 'dd/MM/yy HH:mm')}</span>
                    </div>
                    <div style={{ textAlign: 'left', fontSize: '0.8rem', marginTop: 4 }}>Pay Mode: {paymentType}</div>
                    <div style={{ borderBottom: '1px dashed #000', margin: '8px 0' }}></div>
                </div>

                <table style={{ width: '100%', fontSize: '0.8rem', textAlign: 'left', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
                    <thead>
                        <tr>
                            <th style={{ width: '38%', borderBottom: '1px dashed #000', paddingBottom: 4 }}>Item</th>
                            <th style={{ width: '14%', textAlign: 'center', borderBottom: '1px dashed #000', paddingBottom: 4 }}>Q</th>
                            <th style={{ width: '15%', textAlign: 'right', borderBottom: '1px dashed #000', paddingBottom: 4 }}>MRP</th>
                            <th style={{ width: '15%', textAlign: 'right', borderBottom: '1px dashed #000', paddingBottom: 4 }}>PRP</th>
                            <th style={{ width: '18%', textAlign: 'right', borderBottom: '1px dashed #000', paddingBottom: 4 }}>T</th>
                        </tr>
                    </thead>
                    <tbody>
                        {cart.map((c, i) => (
                            <tr key={i}>
                                <td style={{ padding: '4px 0', borderBottom: '1px dotted #ccc', wordWrap: 'break-word', verticalAlign: 'top' }}>
                                    {c.name}
                                </td>
                                <td style={{ textAlign: 'center', padding: '4px 0', borderBottom: '1px dotted #ccc', verticalAlign: 'top' }}>
                                    <div style={{ textAlign: 'center', width: '100%' }}>{c.qty}</div>
                                </td>
                                <td style={{ textAlign: 'right', padding: '4px 0', borderBottom: '1px dotted #ccc', verticalAlign: 'top' }}>{c.mrp.toFixed(2).replace(/\.00$/, '')}</td>
                                <td style={{ textAlign: 'right', padding: '4px 0', borderBottom: '1px dotted #ccc', verticalAlign: 'top' }}>{c.prp.toFixed(2).replace(/\.00$/, '')}</td>
                                <td style={{ textAlign: 'right', padding: '4px 0', borderBottom: '1px dotted #ccc', verticalAlign: 'top' }}>{(c.prp * c.qty).toFixed(2).replace(/\.00$/, '')}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <div style={{ marginTop: 12, fontSize: '0.85rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                        <span>Total MRP:</span>
                        <span>₹{totalMRP.toFixed(2)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                        <span>Discount/Saved:</span>
                        <span>₹{totalSaved.toFixed(2)}</span>
                    </div>
                    {currentReceiptPoints.redeemed > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2, color: '#333' }}>
                            <span>Points Redeemed:</span>
                            <span>-₹{currentReceiptPoints.redeemed.toFixed(2)}</span>
                        </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontWeight: 'bold', fontSize: '1rem' }}>
                        <span>Net Amount:</span>
                        <span>₹{(totalAmount - currentReceiptPoints.redeemed).toFixed(2)}</span>
                    </div>
                </div>

                {memberPhone.length >= 10 && (
                    <div style={{ marginTop: 8, fontSize: '0.8rem', borderTop: '1px dashed #ccc', paddingTop: 8 }}>
                        <div style={{ fontWeight: 'bold', marginBottom: 2 }}>Member: {memberName} ({memberPhone})</div>
                        {currentReceiptPoints.earned > 0 && (
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span>Earned on this bill:</span>
                                <span>{currentReceiptPoints.earned} pts</span>
                            </div>
                        )}
                        {currentReceiptPoints.redeemed > 0 && (
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span>Points Redeemed:</span>
                                <span>-{currentReceiptPoints.redeemed} pts</span>
                            </div>
                        )}
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', marginTop: 2 }}>
                            <span>Available Balance:</span>
                            <span>{currentReceiptPoints.balance} pts</span>
                        </div>
                    </div>
                )}

                <div style={{ marginTop: 'auto' }}>
                    <div style={{ borderTop: '1px dashed #000', margin: '12px 0' }}></div>
                    <div style={{ textAlign: 'center', fontWeight: 'bold', fontSize: '0.85rem', marginBottom: 8 }}>{settings.footerText}</div>
                </div>
            </div>
        </div>
    );
}
