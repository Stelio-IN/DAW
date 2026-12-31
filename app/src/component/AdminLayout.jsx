import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import AdminNav from './AdminNav';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { clearUser, getUser } from '../services/userStorage';
import { ChevronDown, LogOut, Menu, PanelLeftOpen, PanelLeftClose, UserRound } from 'lucide-react';
import '../assets/style/admin-theme.css';
import '../assets/style/adminlayout.css';

const AdminLayout = () => {
  const location = useLocation();
  const user = getUser();
  const navigate = useNavigate();
  const account = useRef(null);
  const accountButton = useRef(null);
  const [accountOpen, setAccountOpen] = useState(false);

  useEffect(() => {
    if (!accountOpen) return;
    const outside = event => {
      if (!account.current?.contains(event.target)) setAccountOpen(false);
    };
    const escape = event => {
      if (event.key === "Escape") {
        setAccountOpen(false);
        accountButton.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [accountOpen]);
  const [compact, setCompact] = useState(() => localStorage.getItem("admin-compact") === "true");
  const toggleCompact = () => {
    localStorage.setItem("admin-compact", String(!compact));
    setCompact(!compact);
  };
  const workspace = useRef(null);
  const contentRef = useRef(null);
  const menuButtonRef = useRef(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useLayoutEffect(() => {
    setMobileOpen(false);
    setAccountOpen(false);
    contentRef.current?.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [location.key]);

  useEffect(() => {
    if (!mobileOpen) return;
    const desktop = window.matchMedia("(min-width: 901px)");
    const closeOnResize = () => { if (desktop.matches) setMobileOpen(false); };
    desktop.addEventListener("change", closeOnResize);
    const content = workspace.current;
    content.inert = true;
    document.querySelector("#admin-sidebar .admin-mobile-close")?.focus();
    const handleEscape = (event) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', handleEscape);
    const opener = menuButtonRef.current;
    return () => {
      desktop.removeEventListener("change", closeOnResize);
      document.removeEventListener('keydown', handleEscape);
      content.inert = false;
      if (!desktop.matches) opener.focus({ preventScroll: true });
    };
  }, [mobileOpen]);

  return (
    <div className="admin-layout">
      {mobileOpen && (
        <button
          type="button"
          className="admin-sidebar-backdrop"
          aria-label="Fechar menu administrativo"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <AdminNav mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} compact={compact} expand={toggleCompact} />
      <div className="admin-workspace" ref={workspace}>
        <header className="admin-topbar">
          <button type="button" className="admin-mobile-trigger" ref={menuButtonRef}
            aria-label="Abrir menu administrativo" aria-controls="admin-sidebar"
            aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)}><Menu /></button>
          <button type="button" className="admin-desktop-toggle" aria-controls="admin-sidebar"
            aria-label={compact ? "Expandir menu" : "Recolher menu"} aria-expanded={!compact}
            onClick={toggleCompact}>{compact ? <PanelLeftOpen /> : <PanelLeftClose />}</button>
          <span>Administração</span>
          <div className="admin-account" ref={account}>
            <button type="button" className="admin-account-trigger" ref={accountButton}
              aria-label="Menu da conta" aria-expanded={accountOpen} aria-controls="admin-account-options"
              onClick={() => setAccountOpen(open => !open)}>
              <UserRound /><span>{user?.username || "Administrador"}</span><ChevronDown size={16} />
            </button>
            <div id="admin-account-options" hidden={!accountOpen}>
              <NavLink to="/admin/perfil" onClick={() => setAccountOpen(false)}><UserRound />Meu perfil</NavLink>
              <button type="button" onClick={() => {
                clearUser();
                navigate("/login", { replace: true });
              }}><LogOut />Terminar sessão</button>
            </div>
          </div>
        </header>
        <div className="admin-content" ref={contentRef}>
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default AdminLayout;
