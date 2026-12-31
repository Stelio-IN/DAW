import { Link } from "react-router-dom";
import { ArrowRight, Heart, Sparkles } from "lucide-react";
import clog from "../../assets/img/crocs1.webp";

export default function SobreNos() {
  return <section className="cx-page">
    <div className="cx-wrap">
      <div className="cx-story">
        <div>
          <span className="cx-tag">Crocs Moçambique</span>
          <h1>Sobre nós</h1>
          <p>Um par de Crocs pode acompanhar um passeio pela cidade, uma tarde na praia ou um dia em casa. O que o torna seu é a forma como o usa.</p>
          <p>Na nossa loja online, pode comparar modelos, escolher a cor e o tamanho e combinar o seu par com acessórios Jibbitz. Os preços estão em meticais.</p>
          <Link className="cx-primary" to="/loja">Ver calçado <ArrowRight /></Link>
        </div>
        <img src={clog} alt="Crocs cinzento com tira verde" />
      </div>
      <div className="cx-tiles">
        <Link to="/jibbitz"><Sparkles /><span><b>Personalize o seu par</b>Descubra os acessórios Jibbitz.</span><ArrowRight /></Link>
        <Link to="/favoritos"><Heart /><span><b>Guarde os seus favoritos</b>Volte aos modelos de que mais gostou.</span><ArrowRight /></Link>
      </div>
    </div>
  </section>;
}
