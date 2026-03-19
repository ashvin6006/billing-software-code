import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';

export default function Members() {
    const [searchTerm, setSearchTerm] = useState('');

    const members = useLiveQuery(() => db.members.toArray()) || [];
    const sales = useLiveQuery(() => db.sales.toArray()) || [];

    // Aggregate historical points and sort by insertion (approximated by first sale date)
    const memberStats = members.map(m => {
        const memberSales = sales.filter(s => s.memberPhone === m.phone);

        let totalEarned = 0;
        let totalRedeemed = 0;
        let firstSaleDate = new Date().toISOString();

        if (memberSales.length > 0) {
            // Sort sales by date ascending
            const sortedSales = [...memberSales].sort((a, b) => new Date(a.date) - new Date(b.date));
            firstSaleDate = sortedSales[0].date;
            totalEarned = sortedSales.reduce((acc, sale) => acc + (sale.pointsEarned || 0), 0);
            totalRedeemed = sortedSales.reduce((acc, sale) => acc + (sale.pointsRedeemed || 0), 0);
        }

        return {
            ...m,
            totalEarned,
            totalRedeemed,
            firstSaleDate
        };
    }).sort((a, b) => new Date(a.firstSaleDate) - new Date(b.firstSaleDate));

    const filteredMembers = memberStats.filter(m =>
        (m.name && m.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (m.phone && m.phone.includes(searchTerm))
    );

    return (
        <div>
            <h1 className="page-title">Members List</h1>

            <div className="glass-panel" style={{ marginBottom: 24 }}>
                <h2 style={{ marginBottom: 16 }}>Search Member</h2>
                <input
                    className="input"
                    placeholder="Search by name or phone..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{ marginBottom: 0 }}
                />
            </div>

            <div className="glass-panel">
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Name</th>
                                <th>Phone Number</th>
                                <th>Points Earned</th>
                                <th>Points Redeemed</th>
                                <th>Point Balance</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredMembers.map((m, index) => (
                                <tr key={m.phone} style={{ borderBottom: '1px solid var(--border)' }}>
                                    <td style={{ fontWeight: 600, color: 'var(--primary)' }}>{index + 1}</td>
                                    <td>{m.name || 'N/A'}</td>
                                    <td>{m.phone}</td>
                                    <td style={{ color: 'var(--success)', fontWeight: 600 }}>{m.totalEarned}</td>
                                    <td style={{ color: 'var(--danger)', fontWeight: 600 }}>{m.totalRedeemed}</td>
                                    <td style={{ fontWeight: 'bold' }}>{m.points}</td>
                                </tr>
                            ))}
                            {filteredMembers.length === 0 && (
                                <tr>
                                    <td colSpan="6" style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>
                                        No members found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
