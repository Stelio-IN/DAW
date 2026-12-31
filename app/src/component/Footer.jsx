import { Link } from "react-router-dom";
import { ArrowUp, ArrowUpRight, Clock, Mail, MapPin, Phone } from "lucide-react";
import { FaInstagram, FaWhatsapp } from "react-icons/fa";
import { isAuthenticated } from "../services/userStorage";
import "../assets/style/footer.css";

const support = "suporte@crocsmz.co.mz";

export default function Footer() {
  return <footer className="store-footer">
    <div className="foot-wrap">
      <div className="foot-grid">
        <div className="foot-brand">
          <Link to="/" aria-label="Crocs · Início">crocs<sup>™</sup></Link>
          <span><MapPin /> Moçambique · MZN</span>
          <div>
            <a href="https://www.instagram.com/crocs_mozambique/" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><FaInstagram /></a>
            <a href="https://wa.link/yf8ouz" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><FaWhatsapp /></a>
          </div>
        </div>
        <div className="foot-list">
          <h2>Explorar</h2>
          <Link to="/loja">Calçado</Link>
          <Link to="/jibbitz">Jibbitz</Link>
          <Link to="/sobre-nos">Sobre nós</Link>
        </div>
        <div className="foot-list">
          <h2>Minha conta</h2>
          {isAuthenticated() ? <Link to="/perfil">Meu perfil</Link> : <Link to="/login">Iniciar sessão</Link>}
          <Link to="/minhasCompras">Minhas compras</Link>
          <Link to="/favoritos">Favoritos</Link>
          <Link to="/carrinho">Carrinho</Link>
        </div>
        <div className="foot-list foot-help">
          <h2>Apoio ao cliente</h2>
          <a href={"mailto:" + support}><Mail />{support}</a>
          <a href="tel:+258821234567"><Phone />+258 82 123 4567</a>
          <div><Clock /><span>Segunda a sexta · 07h00–21h00<br />Sábado e domingo · 08h15–20h00</span></div>
        </div>
      </div>
      <div className="foot-base">
        <span>© {new Date().getFullYear()} Crocs Moçambique</span>
        <a href={"mailto:" + support + "?subject=" + encodeURIComponent("Pedido de inscrição na newsletter")}>
          Pedir a newsletter por e-mail <ArrowUpRight />
        </a>
        <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "instant" })}>
          Voltar ao topo <ArrowUp />
        </button>
      </div>
    </div>
  </footer>;
}
