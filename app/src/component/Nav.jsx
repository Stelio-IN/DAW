import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, Heart, LogOut, Menu, Package, Search, ShoppingCart, UserRound, X } from "lucide-react";
import { useFavorites } from "../context/FavoritesContext.jsx";
import { getUser, clearUser } from "../services/userStorage.js";
import "../assets/style/menu.css";

function cartCount() {
  const cart = JSON.parse(localStorage.getItem("cart")) || [];
  return cart.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
}

export default function Navbar() {
  const { favorites } = useFavorites();
  const [count, setCount] = useState(cartCount);
  const [panel, setPanel] = useState("");
  const root = useRef(null);
  const trigger = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const user = getUser();
  const name = user?.username || user?.email || "Minha conta";
  const accountActions = <>
    <Link to="/perfil" aria-current={location.pathname === "/perfil" ? "page" : undefined}>
      <UserRound />Meu perfil
    </Link>
    <Link to="/minhasCompras"><Package />Minhas compras</Link>
    <button type="button" onClick={() => {
      clearUser();
      setPanel("");
      navigate("/login", { replace: true });
    }}><LogOut />Terminar sessão</button>
  </>;

  useEffect(() => {
    setPanel("");
    const sync = () => setCount(cartCount());
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("cart-change", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("cart-change", sync);
    };
  }, [location]);

  useEffect(() => {
    if (!panel) return;
    const outside = event => {
      if (!root.current.contains(event.target)) setPanel("");
    };
    const escape = event => {
      if (event.key === "Escape") {
        setPanel("");
        trigger.current?.focus();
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
  }, [panel]);

  const toggle = id => ({
    type: "button",
    "aria-expanded": panel === id,
    onClick: event => {
      trigger.current = event.currentTarget;
      setPanel(panel === id ? "" : id);
    },
  });
  const gender = new URLSearchParams(location.search).get("gender");
  const current = location.pathname === "/loja" && ["2", "3", "4"].includes(gender)
    ? "/loja?gender=" + gender : location.pathname;
  const links = [
    ["/", "Início"], ["/loja", "Loja"], ["/loja?gender=2", "Homem"],
    ["/loja?gender=3", "Mulher"], ["/loja?gender=4", "Unissex"],
    ["/jibbitz", "Jibbitz"], ["/sobre-nos", "Sobre nós"],
  ].map(([url, title]) => (
    <Link key={url} to={url} aria-current={current === url ? "page" : undefined}>{title}</Link>
  ));
  const shortcut = (url, label, Icon, total) => (
    <Link className="shop-icon" to={url} aria-label={label + " (" + total + ")"} title={label}
      aria-current={location.pathname === url ? "page" : undefined}>
      <Icon />
      {total > 0 && <span className="shop-count">{total > 99 ? "99+" : total}</span>}
    </Link>
  );

  return (
    <nav className="shop-nav" ref={root} aria-label="Navegação principal">
      <div className="shop-bar">
        <button className="shop-icon shop-mobile" {...toggle("menu")} aria-label={panel === "menu" ? "Fechar menu" : "Abrir menu"}>
          {panel === "menu" ? <X /> : <Menu />}
        </button>
        {panel === "menu" && <div className="shop-pop shop-mobile shop-wide">
          {links}
        </div>}
        <Link to="/" className="shop-brand" aria-label="Crocs · Início">crocs<sup>™</sup></Link>
        <div className="shop-links">
          {links}
        </div>
        <div className="shop-actions">
          <button className="shop-icon" {...toggle("search")} aria-label="Pesquisar calçado" title="Pesquisar calçado">
            {panel === "search" ? <X /> : <Search />}
          </button>
          {panel === "search" && <form className="shop-pop shop-wide" role="search" onSubmit={event => {
            event.preventDefault();
            const term = event.currentTarget.elements.term.value.trim();
            if (term) navigate("/loja?search=" + encodeURIComponent(term));
          }}>
            <input autoFocus required name="term" type="search" placeholder="Pesquisar calçado…" aria-label="Pesquisar calçado" />
            <button type="submit" aria-label="Ver resultados"><Search /></button>
          </form>}
          {user?.token && shortcut("/favoritos", "Favoritos", Heart, favorites.length)}
          {user?.token && shortcut("/carrinho", "Carrinho", ShoppingCart, count)}
          {user?.token ? <>
            <div className="shop-user">
              <button className="shop-account" {...toggle("account")} aria-label={"Opções da conta de " + name}>
                <UserRound /><span>{name}</span><ChevronDown />
              </button>
            </div>
            {panel === "account" && <div className="shop-pop shop-profile">
              <strong>{name}</strong>
              {accountActions}
            </div>}
          </> : <Link className="shop-account" to="/login" aria-label="Entrar"><UserRound /><span>Entrar</span></Link>}
        </div>
      </div>
    </nav>
  );
}
