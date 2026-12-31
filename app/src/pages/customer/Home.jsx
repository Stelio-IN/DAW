import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useCatalogue } from "./useCatalogue";
import CatalogueCards from "./CatalogueCards";
import hero from "../../assets/img/template5.webp";
import charms from "../../assets/img/pose2.webp";

export default function Home() {
  const shoes = useCatalogue("products/pr/filters");
  const accessories = useCatalogue("jibbitz/jibs/");
  function collection(title, url, source) {
    const move = (event, direction) => {
      const track = event.currentTarget.closest(".market-collection").querySelector(".market-rail");
      track?.scrollBy({ left: direction * track.clientWidth * 0.85, behavior: "smooth" });
    };
    return <div className="market-collection">
      <div className="market-heading">
        <h2>{title}</h2>
        <Link to={url}>Ver tudo <ArrowUpRight /></Link>
        {source.items.length > 4 && <div>
          <button aria-label={"Anterior em " + title} onClick={e => move(e,-1)}><ChevronLeft /></button>
          <button aria-label={"Seguinte em " + title} onClick={e => move(e,1)}><ChevronRight /></button>
        </div>}
      </div>
      <CatalogueCards source={source} rail />
    </div>;
  }

  return <div className="cx-page market">
    <div className="market-wrap">
      <div className="market-hero">
        <div>
          <span className="cx-tag">Crocs Moçambique</span>
          <h1>Conforto à sua maneira.</h1>
          <p>Do clássico às plataformas, encontre o par que combina consigo.</p>
          <Link className="cx-primary" to="/loja">Explorar a loja <ArrowRight /></Link>
        </div>
        <div className="market-scene"><img src={hero} alt="Sandálias Crocs de plataforma em azul e rosa" /></div>
      </div>
      <div className="market-shortcuts">
        {[["Homem","/loja?gender=2"],["Mulher","/loja?gender=3"],["Unissex","/loja?gender=4"],["Jibbitz","/jibbitz"]].map(([name,url]) =>
          <Link key={name} to={url}>{name}<ArrowUpRight /></Link>)}
      </div>
      {collection("Calçado", "/loja", shoes)}
      <div className="market-feature">
        <img src={charms} loading="lazy" alt="Crocs com acessórios coloridos" />
        <div>
          <span className="cx-tag">Jibbitz</span>
          <h2>Um par, muitas combinações.</h2>
          <p>Escolha os pequenos detalhes que contam a sua história.</p>
          <Link className="cx-primary" to="/jibbitz">Ver acessórios <ArrowRight /></Link>
        </div>
      </div>
      {collection("Jibbitz", "/jibbitz", accessories)}
    </div>
  </div>;
}
