import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, MapPin, Phone, Store } from "lucide-react";

const stores = [
  {
    name: "Amilcar Cabral",
    address: "Amilcar Cabral, Loja no. 664",
    phone: "85 612 1165",
    telephone: "+258856121165",
    mapQuery: "Crocs Amilcar Cabral 664 Maputo Moçambique",
  },
  {
    name: "Baia Mall",
    address: "Baia Mall",
    phone: "85 773 0257",
    telephone: "+258857730257",
    mapQuery: "Crocs Baia Mall Moçambique",
  },
  {
    name: "Novarre Matola Mall",
    address: "Novarre Matola Mall",
    phone: "85 711 1249",
    telephone: "+258857111249",
    mapQuery: "Crocs Novarre Matola Mall Moçambique",
  },
];

export default function Lojas() {
  return (
    <section className="cx-page stores-page" aria-labelledby="stores-title">
      <div className="cx-wrap">
        <header className="stores-heading">
          <div>
            <span className="cx-tag">Crocs Moçambique · Lojas físicas</span>
            <h1 id="stores-title">O seu próximo par está perto.</h1>
            <p>Conheça as nossas três lojas. Escolha onde nos visitar e contacte a equipa para saber mais.</p>
          </div>
          <span className="stores-emblem" aria-hidden="true"><Store /></span>
        </header>
        <div className="stores-grid">
          {stores.map((store, index) => (
            <article className="store-card" key={store.name} aria-labelledby={`store-${index}`}>
              <div className="store-card-top">
                <span className="store-pin" aria-hidden="true"><MapPin /></span>
                <span className="cx-tag">Loja 0{index + 1}</span>
              </div>
              <h2 id={`store-${index}`}>{store.name}</h2>
              <address>{store.address}</address>
              <a className="store-phone" href={`tel:${store.telephone}`} aria-label={`Ligar para ${store.name}: ${store.phone}`}>
                <Phone aria-hidden="true" /> {store.phone}
              </a>
              <a
                className="cx-primary"
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(store.mapQuery)}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Ver ${store.name} no mapa (abre numa nova aba)`}
              >
                Ver no mapa <ArrowUpRight aria-hidden="true" />
              </a>
            </article>
          ))}
        </div>
        <div className="stores-online">
          <div>
            <h2>Prefere comprar online?</h2>
            <p>Explore os modelos e acessórios, onde quer que esteja.</p>
          </div>
          <Link className="cx-primary" to="/loja">Explorar a loja <ArrowRight aria-hidden="true" /></Link>
        </div>
      </div>
    </section>
  );
}
