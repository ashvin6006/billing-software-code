import React from 'react';
import { HashRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom';
import { LayoutDashboard, ShoppingCart, Package, Menu, X, Settings as SettingsIcon, Users } from 'lucide-react';
import './App.css';

import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import POS from './pages/POS';
import Vegetables from './pages/Vegetables';
import VegPOS from './pages/VegPOS';
import Members from './pages/Members';
import Settings from './pages/Settings';
import { db } from './db';
import { useLiveQuery } from 'dexie-react-hooks';

function AppContent() {
  const settings = useLiveQuery(() => db.settings.get(1)) || { storeName: 'PICO MART' };
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const location = useLocation();

  React.useEffect(() => {
    document.title = settings.storeName;
  }, [settings.storeName]);

  // Close mobile menu on route change
  React.useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  return (
    <div className="app">
      {/* Mobile Header overlay */}
      <div className="mobile-header">
        <h1 style={{ fontSize: '1.2rem', margin: 0 }}>{settings.storeName}</h1>
        <button className="btn" style={{ padding: '8px' }} onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Sidebar Overlay */}
      {isMobileMenuOpen && (
        <div
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 900 }}
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      <aside className={`sidebar ${isMobileMenuOpen ? 'open' : ''}`}>
        <div className="sidebar-header" style={{ textTransform: 'uppercase' }}>
          {settings.storeName}
        </div>
        <nav className="nav-links">
          <NavLink to="/" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
            <LayoutDashboard size={20} />
            Dashboard
          </NavLink>
          <NavLink to="/pos" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
            <ShoppingCart size={20} />
            Point of Sale
          </NavLink>
          <NavLink to="/vegpos" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
            <ShoppingCart size={20} />
            Vege Sale
          </NavLink>
          <NavLink to="/products" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
            <Package size={20} />
            Products
          </NavLink>
          <NavLink to="/vegetables" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
            <Package size={20} />
            Vegetables
          </NavLink>
          <NavLink to="/members" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
            <Users size={20} />
            Members
          </NavLink>
          <div style={{ flex: 1 }}></div>
          <NavLink to="/settings" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"} style={{ marginTop: 'auto', borderTop: '1px solid var(--border)', borderRadius: 0, padding: '16px' }}>
            <SettingsIcon size={20} />
            Settings
          </NavLink>
        </nav>
      </aside>

      <main className="main-content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/pos" element={<POS />} />
          <Route path="/vegpos" element={<VegPOS />} />
          <Route path="/products" element={<Products />} />
          <Route path="/vegetables" element={<Vegetables />} />
          <Route path="/members" element={<Members />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <AppContent />
    </HashRouter>
  );
}
