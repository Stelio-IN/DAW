import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import AdminNav from '../component/AdminNav'; // Rename was AdminNavigation
import { Outlet, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import '../assets/style/adminlayout.css';
import '../assets/style/admin-theme.css';

const AdminLayout = () => {
  const location = useLocation();
  const contentRef = useRef(null);
  const menuButtonRef = useRef(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useLayoutEffect(() => {
    setMobileOpen(false);
    contentRef.current?.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [location.key]);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        menuButtonRef.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [mobileOpen]);

  return (
    <div className="admin-layout">
      <header className="admin-mobile-header">
        <button
          type="button"
          ref={menuButtonRef}
          aria-label="Abrir menu administrativo"
          aria-controls="admin-sidebar"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen(true)}
        >
          <Menu size={22} />
        </button>
        <span>Crocs Admin</span>
      </header>
      {mobileOpen && (
        <button
          type="button"
          className="admin-sidebar-backdrop"
          aria-label="Fechar menu administrativo"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <AdminNav mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <main className="admin-content" ref={contentRef}>
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;
