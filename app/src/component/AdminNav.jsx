import { useState } from "react";
import PropTypes from "prop-types";
import { NavLink, useLocation } from "react-router-dom";
import { Boxes, Images, LayoutDashboard, Package, PackagePlus, Palette,
  ChevronDown, FolderTree, Layers, Ruler, ShoppingBag, Sparkles, Tags, Users, X } from "lucide-react";

const groups = [
  ["Gestão", Layers, [
    ["dashboard", "Visão geral", LayoutDashboard],
    ["pedidos", "Pedidos", ShoppingBag, "pedido/"],
    ["usuarios", "Clientes", Users, "usuario/"],
    ["produto/estoque-visao-geral", "Stock", Boxes, "produto/estoque-produto"],
    ["produto/promotion", "Promoções", Tags],
  ]],
  ["Catálogo", Package, [
    ["produtos", "Produtos", Package, "produto/detalhe"],
    ["produto/adicionar", "Adicionar produto", PackagePlus],
    ["produto/associar-produto-cor", "Associar cores", Palette],
    ["produto/associar-produto-tamanho", "Associar tamanhos", Ruler],
    ["produto/associar-produto-imagem", "Associar imagens", Images],
  ]],
  ["Jibbitz", Sparkles, [
    ["jibbitz", "Todos os jibbitz", Sparkles, "jibbitz/detalhe", "jibbitz/editar"],
    ["jibbitz/adicionar", "Adicionar jibbitz", PackagePlus],
    ["jibbitz/stock", "Stock", Boxes],
    ["jibbitz/imagens", "Imagens", Images],
    ["jibbitz/categorias", "Categorias e grupos", FolderTree],
    ["jibbitz/promocoes", "Promoções", Tags],
    ["jibbitz/vendas", "Compras", ShoppingBag],
  ]],
];

export default function AdminNav({ mobileOpen, onClose, compact, expand }) {
  const { pathname } = useLocation();
  const collapsed = compact && !mobileOpen;
  const matches = ([path,,,...details]) => pathname.toLowerCase() === "/admin/" + path ||
    details.some(detail => pathname.toLowerCase().startsWith("/admin/" + detail));
  const currentGroup = groups.find(([,,links]) => links.some(matches))?.[0] || "Gestão";
  const [selection, setSelection] = useState(null);
  const opened = selection?.path === pathname ? selection.group : currentGroup;

  return <aside id="admin-sidebar" className={["admin-sidebar", collapsed && "collapsed", mobileOpen && "mobile-open"].filter(Boolean).join(" ")}>
    <div className="rail-top">
      {!collapsed && <strong>crocs <small>Admin</small></strong>}
      {collapsed && <strong aria-label="Crocs">c</strong>}
      <button className="admin-mobile-close" aria-label="Fechar painel administrativo" onClick={onClose}><X /></button>
    </div>
    <nav className="rail-scroll" aria-label="Menu administrativo">
      {groups.map(([title, GroupIcon, links], index) => {
        const open = !collapsed && opened === title;
        return <div key={title}>
          <button type="button" className="rail-group" aria-expanded={open} aria-label={title}
            aria-controls={"admin-links-" + index} title={collapsed ? title : undefined}
            onClick={() => {
              if (collapsed) expand();
              setSelection({ path: pathname, group: open ? null : title });
            }}>
            <GroupIcon />{!collapsed && <>{title}<ChevronDown /></>}
          </button>
          <div id={"admin-links-" + index} className="rail-links" hidden={!open}>
            {links.map(([path,label,Icon,...details]) => <NavLink key={path} end to={"/admin/" + path}
              className={matches([path,label,Icon,...details]) ? "selected" : ""}
              onClick={onClose}>
              <Icon /><span>{label}</span>
            </NavLink>)}
          </div>
        </div>;
      })}
    </nav>
  </aside>;
}

AdminNav.propTypes = {
  mobileOpen: PropTypes.bool.isRequired, onClose: PropTypes.func.isRequired,
  compact: PropTypes.bool.isRequired, expand: PropTypes.func.isRequired,
};
