import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { format, isToday, isThisWeek, isThisMonth } from 'date-fns';
import { Download, FileText } from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { saveAndSharePDF } from '../utils/export';

export default function Dashboard() {
    const [filter, setFilter] = useState('daily'); // daily, weekly, monthly

    const sales = useLiveQuery(() => db.sales.toArray()) || [];
    const products = useLiveQuery(() => db.products.toArray()) || [];
    const vegetables = useLiveQuery(() => db.vegetables.toArray()) || [];

    const filteredSales = sales.filter(sale => {
        const d = new Date(sale.date);
        if (filter === 'daily') return isToday(d);
        if (filter === 'weekly') return isThisWeek(d);
        if (filter === 'monthly') return isThisMonth(d);
        return true;
    });

    const totalSales = filteredSales.reduce((acc, curr) => acc + curr.totalAmount, 0);
    const totalProfit = filteredSales.reduce((acc, curr) => {
        return acc + (curr.totalProfit || 0);
    }, 0);
    const totalRedeemed = filteredSales.reduce((acc, curr) => acc + (curr.pointsRedeemed || 0), 0);

    const totalStock = products.reduce((acc, curr) => acc + curr.stock, 0);
    const totalVegStock = vegetables.reduce((acc, curr) => acc + curr.stockKg, 0);
    const lowStockProducts = products.filter(p => p.stock < 10);
    const lowStockVeg = vegetables.filter(v => v.stockKg < 5);
    const lowStock = lowStockProducts.length + lowStockVeg.length;

    const downloadSalesReport = () => {
        const doc = new jsPDF();

        doc.setFontSize(20);
        doc.text('PICO - Sales Report', 14, 22);

        doc.setFontSize(10);
        doc.text(`Period: ${filter.toUpperCase()}`, 14, 30);
        doc.text(`Generated: ${format(new Date(), 'dd MMM yyyy, HH:mm')}`, 14, 36);

        const tableColumn = ["Date & Time", "Bill ID", "Type", "Items", "Payment", "MRP", "Amount", "Redeemed", "Profit"];
        const tableRows = [];

        filteredSales.forEach(sale => {
            const dateStr = format(new Date(sale.date), 'dd MMM yyyy HH:mm');
            const typeText = sale.type === 'vegetable' ? 'Veg' : 'Product';
            const itemsCount = sale.items?.length || 0;
            const saleData = [
                dateStr,
                `#${sale.id}`,
                typeText,
                itemsCount.toString(),
                sale.paymentType,
                `Rs. ${(sale.totalMRP || 0).toFixed(2)}`,
                `Rs. ${(sale.totalAmount || 0).toFixed(2)}`,
                `Rs. ${(sale.pointsRedeemed || 0).toFixed(2)}`,
                `Rs. ${(sale.totalProfit || 0).toFixed(2)}`
            ];
            tableRows.push(saleData);
        });

        autoTable(doc, {
            head: [tableColumn],
            body: tableRows,
            startY: 42,
            theme: 'striped',
            headStyles: { fillColor: [59, 130, 246] }, // Primary color
        });

        // Add Totals at the end
        const finalY = doc.lastAutoTable.finalY || 42;
        doc.setFontSize(12);
        doc.text(`Total Sales: Rs. ${totalSales.toFixed(2)}`, 14, finalY + 12);
        doc.text(`Total Redeemed Points: Rs. ${totalRedeemed.toFixed(2)}`, 14, finalY + 20);
        doc.text(`Total Profit: Rs. ${totalProfit.toFixed(2)}`, 14, finalY + 28);

        const fileName = `Sales_Report_${filter}_${format(new Date(), 'yyyy-MM-dd')}.pdf`;
        saveAndSharePDF(doc, fileName);
    };

    const downloadStockReport = () => {
        const doc = new jsPDF();

        doc.setFontSize(20);
        doc.text('PICO - Inventory Stock Report', 14, 22);

        doc.setFontSize(10);
        doc.text(`Generated: ${format(new Date(), 'dd MMM yyyy, HH:mm')}`, 14, 30);

        const tableColumn = ["Type", "Name", "Barcode", "Bought(Rs)", "MRP(Rs)", "Sell(Rs)", "Stock", "Status"];
        const tableRows = [];

        products.forEach(p => {
            const isLow = p.stock < 10;
            const status = isLow ? 'Low' : 'Okay';
            const stockStr = `${p.stock} Unit(s)`;
            const prodData = [
                "Product",
                p.name,
                p.barcode || '-',
                p.boughtPrice.toFixed(2),
                p.mrp.toFixed(2),
                p.prp.toFixed(2),
                stockStr,
                status
            ];
            tableRows.push(prodData);
        });

        vegetables.forEach(v => {
            const isLow = v.stockKg < 5;
            const status = isLow ? 'Low' : 'Okay';
            const stockStr = `${v.stockKg.toFixed(2)} KG`;
            const vegData = [
                "Veg",
                v.name,
                "-",
                v.boughtPricePerKg.toFixed(2),
                v.mrpPerKg.toFixed(2),
                v.prpPerKg.toFixed(2),
                stockStr,
                status
            ];
            tableRows.push(vegData);
        });

        autoTable(doc, {
            head: [tableColumn],
            body: tableRows,
            startY: 36,
            theme: 'striped',
            headStyles: { fillColor: [59, 130, 246] },
            didParseCell: function (data) {
                // Highlight rows that are low stock
                if (data.row.section === 'body') {
                    const statusVal = data.row.raw[7]; // Status column is index 7
                    if (statusVal === 'Low') {
                        data.cell.styles.textColor = [220, 38, 38]; // Danger red text
                        data.cell.styles.fontStyle = 'bold';
                    }
                }
            }
        });

        const fileName = `Inventory_Stock_Report_${format(new Date(), 'yyyy-MM-dd')}.pdf`;
        saveAndSharePDF(doc, fileName);
    };

    return (
        <div>
            <h1 className="page-title">Dashboard</h1>

            <div className="dashboard-header" style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                    <span style={{ fontWeight: 600 }}>Sales Period:</span>
                    <select value={filter} onChange={(e) => setFilter(e.target.value)} className="select" style={{ width: 200, marginBottom: 0 }}>
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                    </select>
                </div>

                <div className="dashboard-actions" style={{ display: 'flex', gap: '12px' }}>
                    <button className="btn btn-primary dashboard-export-btn" onClick={downloadSalesReport} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--success)' }}>
                        <FileText size={16} /> Sales Report
                    </button>
                    <button className="btn btn-primary dashboard-export-btn" onClick={downloadStockReport} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <FileText size={16} /> Stock Report
                    </button>
                </div>
            </div>

            <div className="grid">
                <div className="stat-card">
                    <div className="stat-title">Sales ({filter})</div>
                    <div className="stat-value">₹ {totalSales.toFixed(2)}</div>
                </div>
                <div className="stat-card">
                    <div className="stat-title">Profit ({filter})</div>
                    <div className="stat-value" style={{ color: 'var(--success)' }}>₹ {totalProfit.toFixed(2)}</div>
                    {totalRedeemed > 0 && (
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '-4px' }}>
                            Redeemed Points: ₹ {totalRedeemed.toFixed(2)}
                        </div>
                    )}
                </div>
                <div className="stat-card">
                    <div className="stat-title">Total Stock (Items + KG)</div>
                    <div className="stat-value">{totalStock} <span style={{ fontSize: '1rem' }}>+ {totalVegStock.toFixed(2)}KG</span></div>
                </div>
                <div className="stat-card">
                    <div className="stat-title">Low Stock Alerts</div>
                    <div className="stat-value" style={{ color: 'var(--danger)' }}>{lowStock}</div>
                </div>
            </div>

            <div className="glass-panel">
                <h2 style={{ marginBottom: 16 }}>Recent Transactions</h2>
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Bill ID</th>
                                <th>Items</th>
                                <th>Payment Type</th>
                                <th>Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredSales.slice().reverse().slice(0, 10).map(sale => (
                                <tr key={sale.id}>
                                    <td>{format(new Date(sale.date), `dd MMM yyyy HH:mm`)}</td>
                                    <td>#{sale.id} {sale.type !== 'vegetable' ? <span style={{ fontSize: '0.7em', padding: '2px 6px', background: 'var(--primary)', borderRadius: '4px', marginLeft: '4px' }}>P</span> : <span style={{ fontSize: '0.7em', padding: '2px 6px', background: 'var(--success)', borderRadius: '4px', marginLeft: '4px' }}>V</span>}</td>
                                    <td>{sale.items?.length || 0}</td>
                                    <td>{sale.paymentType}</td>
                                    <td>₹ {sale.totalAmount.toFixed(2)}</td>
                                </tr>
                            ))}
                            {filteredSales.length === 0 && (
                                <tr>
                                    <td colSpan="5" style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>
                                        No sales found for this period.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {lowStock > 0 && (
                <div className="glass-panel" style={{ marginTop: 24, border: '1px solid var(--danger)', background: 'rgba(239, 68, 68, 0.05)' }}>
                    <h2 style={{ marginBottom: 16, color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: 8 }}>
                        Low Stock Alert ({lowStock} Items)
                    </h2>
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Type</th>
                                    <th>Product Name</th>
                                    <th>Current Stock</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {lowStockProducts.map(p => (
                                    <tr key={'p' + p.id}>
                                        <td><span style={{ fontSize: '0.75rem', padding: '2px 8px', background: 'var(--primary)', borderRadius: '4px' }}>Product</span></td>
                                        <td>{p.name}</td>
                                        <td style={{ fontWeight: 700, color: 'var(--danger)' }}>{p.stock} Units</td>
                                        <td style={{ color: 'var(--danger)' }}>Runs out soon</td>
                                    </tr>
                                ))}
                                {lowStockVeg.map(v => (
                                    <tr key={'v' + v.id}>
                                        <td><span style={{ fontSize: '0.75rem', padding: '2px 8px', background: 'var(--success)', borderRadius: '4px' }}>Vegetable</span></td>
                                        <td>{v.name}</td>
                                        <td style={{ fontWeight: 700, color: 'var(--danger)' }}>{v.stockKg.toFixed(2)} KG</td>
                                        <td style={{ color: 'var(--danger)' }}>Runs out soon</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
