import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Layers,
  Package,
  Palette,
  ChevronDown,
  ChevronUp,
  Menu,
  Users,
  BarChart3,
  X,
} from 'lucide-react';
import '../assets/style/adminlayout.css';

const AdminNav = ({ mobileOpen, onClose }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [expanded, setExpanded] = useState({});

  useEffect(() => {
    if (mobileOpen) setCollapsed(false);
  }, [mobileOpen]);

  const toggleExpand = (label) => {
    setExpanded((prev) => ({
      ...prev,
      [label]: !prev[label],
    }));
  };

  const items = [
    { label: 'Dashboard', path: 'dashboard', icon: LayoutDashboard },
    {
      label: 'Pedidos',
      icon: Layers,
      children: [
        { label: 'Todos os Pedidos', path: 'pedidos' },
       // { label: 'Detalhe do Pedido', path: 'pedido/detalhe' },
      ],
    },
    {
      label: 'Produtos',
      icon: Package,
      children: [
        { label: 'Todos Produtos', path: 'produtos' },
        //{ label: 'Detalhe do Produto', path: 'produto/detalhe' },
        { label: 'Adicionar Produto', path: 'produto/adicionar' },
        { label: 'Associar produto a cor', path: 'produto/associar-produto-cor' },
        { label: 'Associar produto a tamanho', path: 'produto/associar-produto-tamanho' },
        { label: 'Associar produto a imagem', path: 'produto/associar-produto-imagem' },
      ],
    },
    {
      label: 'Clientes',
      icon: Users,
      children: [
        { label: 'Todos os clientes', path: 'usuarios' },
      ],
    },
    {
      label: 'Gestão de Estoque',
      icon: BarChart3,
      children: [
        { label: 'Visão Geral', path: 'produto/estoque-visao-geral' },
      //  { label: 'Estoque do Produto', path: 'produto/estoque-produto' },
        { label: 'Promoção', path: 'produto/promotion' },
      ],
    },
  ];

  return (
    <aside 
      id="admin-sidebar"
      className={`admin-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}
    >
      <div className="sidebar-header">
        {!collapsed && <span>Crocs Admin</span>}
        <button 
          className="toggle-btn admin-desktop-toggle"
          onClick={() => setCollapsed(!collapsed)}
          title={collapsed ? "Expandir menu" : "Recolher menu"}
          aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
          aria-expanded={!collapsed}
        >
          <Menu size={20} />
        </button>
        <button
          type="button"
          className="toggle-btn admin-mobile-close"
          aria-label="Fechar painel administrativo"
          onClick={onClose}
        >
          <X size={22} />
        </button>
      </div>

  
        <nav className='navbar' aria-label="Menu administrativo">

          <div className='logo-admin'>
            <img src="/img/crocs_log.png" alt="Crocs Mozambique" id="imagem"/>
          </div>
          {items.map(({ label, path, icon: Icon, children }, index) => (
            <div key={label} style={{ '--item-index': index }}>
              {path ? (
                <NavLink
                  to={`/admin/${path}`}
                  className="menu-link"
                  onClick={() => {
                    if (collapsed) setCollapsed(false);
                    onClose();
                  }}
                >
                  <Icon size={20} />
                  {!collapsed && <span>{label}</span>}
                </NavLink>
              ) : (
                <button
                  type="button"
                  className="menu-link"
                  aria-label={label}
                  aria-expanded={!collapsed && !!expanded[label]}
                  onClick={() => {
                    if (collapsed) setCollapsed(false);
                    toggleExpand(label);
                  }}
                >
                  <Icon size={20} />
                  {!collapsed && (
                    <>
                      <span>{label}</span>
                      {expanded[label] ? (
                        <ChevronUp size={16} className="submenu-icon rotate" />
                      ) : (
                        <ChevronDown size={16} className="submenu-icon" />
                      )}
                    </>
                  )}
                </button>
              )}

              {!collapsed && children && (
                <div className={`submenu-wrapper ${expanded[label] ? 'open' : 'closed'}`}>
                  <div className="submenu">
                    {children.map((child, childIndex) => (
                      <NavLink
                        key={child.path}
                        to={`/admin/${child.path}`}
                        className="submenu-link"
                        onClick={onClose}
                        style={{ '--item-index': index + childIndex * 0.1 }}
                      >
                        {child.label}
                      </NavLink>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </nav>
      
      
      {/* Footer com versão */}
      {!collapsed && (
        <div className="sidebar-footer">
          <div className="version-info">
            v1.0.0
          </div>
        </div>
      )}
    </aside>
  );
};

AdminNav.propTypes = {
  mobileOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default AdminNav;