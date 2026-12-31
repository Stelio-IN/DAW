import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "../../assets/style/home.css";
import "../../assets/style/slide.css";
import "../../assets/style/catalogo.css";

import { FiArrowLeft, FiArrowRight, FiHeart } from "react-icons/fi";
import { FaHeart } from "react-icons/fa";
// Images
import colecao_1 from "../../assets/img/col1.avif";
import colecao_2 from "../../assets/img/col2.avif";
import colecao_3 from "../../assets/img/col3.avif";
import colecao_4 from "../../assets/img/col4.avif";
import colecao_5 from "../../assets/img/col5.avif";
import colecao_6 from "../../assets/img/col6.avif";
import template from "../../assets/img/template5.webp";
import template2 from "../../assets/img/template4.webp";
import template3 from "../../assets/img/template3.webp";
import template4 from "../../assets/img/template6.webp";
import template5 from "../../assets/img/template7.webp";
//import crocs1 from '../assets/img/imgTeste.PNG';
import { useFavorites } from "../../context/FavoritesContext"; // Importa o contexto
const Home = () => {
  const [products, setProducts] = useState([]);
  const { favorites, toggleFavorite } = useFavorites();
  const [jibbitz, setJibbitz] = useState([]);
  const jibbitzCarousel = useRef(null);
  const productsCarousel = useRef(null);
  const featuredProductsCarousel = useRef(null);

  const scrollCarousel = (ref, direction) => {
    const carousel = ref.current;
    if (!carousel) return;
    const card = carousel.querySelector(".product");
    if (!card) return;
    carousel.scrollBy({
      left: direction * (card.getBoundingClientRect().width + 20),
      behavior: "smooth",
    });
  };

  // fetching jibbitz
  useEffect(() => {
    fetch("http://localhost:3005/api/jibbitz/jibs/")
      .then((response) => response.json())
      .then((data) => setJibbitz(data))
      .catch((error) => console.error("Erro ao buscar jibbitz:", error));
  }, []);

  useEffect(() => {
    // Fetching products from the API
    fetch("http://localhost:3005/api/products/pr")
      .then((response) => response.json())
      .then((data) => setProducts(data))
      .catch((error) => console.error("Erro ao buscar produtos:", error));
  }, []);

  // moeda conversao

  const [currency, setCurrency] = useState("MZN"); // Moeda padrão
  const [exchangeRates, setExchangeRates] = useState({}); // Taxas de câmbio

  // Função para buscar taxas de câmbio dinamicamente
  useEffect(() => {
    const fetchExchangeRates = async () => {
      try {
        const response = await fetch(
          "https://api.exchangerate-api.com/v4/latest/MZN",
        );
        const data = await response.json();
        setExchangeRates(data.rates); // Define todas as taxas disponíveis
      } catch (error) {
        console.error("Erro ao buscar taxas de câmbio:", error);
      }
    };

    fetchExchangeRates();
  }, []);

  // Função para converter o preço
  const convertPrice = (price, targetCurrency) => {
    if (targetCurrency === "MZN" || !exchangeRates[targetCurrency]) {
      return price.toFixed(2); // Retorna o preço original se for MZN ou a taxa não existir
    }
    return (price * exchangeRates[targetCurrency]).toFixed(2);
  };

  // Atualizar moeda selecionada
  const handleCurrencyChange = (newCurrency) => {
    setCurrency(newCurrency);
  };

  return (
    <div className="content">
      <main>
        <article>
          {/* Section 1 */}
          <div className="Container">
            <div className="home-container">
              <h2>Crocs Mozambique</h2>
              <p>
                Novos modelos, com os últimos crocs. <br />
                Mais confortáveis do que nunca
              </p>
              <button id="shop_now">Comprar</button>
            </div>

            <div className="home-container-img"> </div>
          </div>
          <br />
          <br />
          {/* Section 3 */}
          <div className="Container-promo">
            <img src={template} alt="" />
          </div>
          <div className="main home-product-carousel">
            <header>
              <h1></h1>
              <p>
                {" "}
                <b style={{ fontSize: "2rem" }}>CROCS™ | </b> NOVOS MODELOS
              </p>
              <div className="jibbitz-carousel-controls">
                <button type="button" aria-label="Produtos anteriores" onClick={() => scrollCarousel(productsCarousel, -1)}>
                  <FiArrowLeft size={24} />
                </button>
                <button type="button" aria-label="Próximos produtos" onClick={() => scrollCarousel(productsCarousel, 1)}>
                  <FiArrowRight size={24} />
                </button>
              </div>
            </header>

            {/**Carrosel produtos */}
            <section ref={productsCarousel} aria-label="Carrossel de produtos">
              {products.length > 0 ? (
                products.map((product, index) => (
                  <div className="product product-card" key={index}>
                    <picture>
                      <img
                        src={product.primary_image_url}
                        alt={product.product_name}
                        loading="lazy"
                      />
                    </picture>

                    <div className="detail">
                      <p>
                        <small>{product.product_name}</small>
                      </p>
                      <samp>
                        {currency === "MZN"
                          ? `${product.price} MZN`
                          : `${convertPrice(
                              product.price,
                              currency,
                            )} ${currency}`}
                      </samp>
                      {/* Dropdown para selecionar a moeda */}
                      {/**<select
                      value={currency}
                      onChange={(e) => handleCurrencyChange(e.target.value)}
                    >
                      <option value="MZN">MZN</option>
                      <option value="USD">USD</option>
                      <option value="ZAR">ZAR</option>
                    </select>*/}
                    </div>

                    <div className="button">
                      <div className="colors">
                        {Array.isArray(product.colors) &&
                          product.colors.length > 0 &&
                          product.colors.map((color, index) => (
                            <div
                              key={index}
                              className="color-box"
                              style={{ backgroundColor: color.hex_code }}
                              title={color.name}
                            />
                          ))}
                      </div>
                      <Link
                        className="product-button product-card-link"
                        to={`/produto/detalhes/${product.product_id}`}
                        aria-label={`Ver detalhes de ${product.product_name}`}
                      >
                        ver mais
                      </Link>
                      <button
                        className="btn_favoritoo"
                        onClick={() => {
                          console.log("Produto favorito clicado:", product);
                          toggleFavorite(product);
                        }}
                      >
                        {favorites.some(
                          (item) => item.product_id === product.product_id,
                        ) ? (
                          <FaHeart color={"gray"} />
                        ) : (
                          <FiHeart size={25} />
                        )}
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p>Carregando produtos...</p>
              )}
            </section>
          </div>
          {/* Popular Collections */}
          <section className="carrosel_1">
            <div className="slider">
              <p id="txt_colecao">
                <b style={{ fontSize: "2rem" }}>CROCS™ | </b> COLEÇÕES
              </p>
              <div className="slide-track">
                {[
                  colecao_1,
                  colecao_2,
                  colecao_3,
                  colecao_4,
                  colecao_5,
                  colecao_6,
                  colecao_1,
                  colecao_2,
                  colecao_3,
                  colecao_4,
                  colecao_5,
                  colecao_6,
                ].map((img, index) => (
                  <div className="slide" key={index}>
                    <img src={img} alt={`Coleção ${index + 1}`} />
                    <p>Coleçao {index + 1}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
          <div className="main home-jibbitz-carousel">
            <header>
              <p>
                <b style={{ fontSize: "2rem" }}>CROCS™ | </b> JIBBITZ™
              </p>
              <div className="jibbitz-carousel-controls">
                <button type="button" aria-label="Jibbitz anteriores" onClick={() => scrollCarousel(jibbitzCarousel, -1)}>
                  <FiArrowLeft size={24} />
                </button>
                <button type="button" aria-label="Próximos Jibbitz" onClick={() => scrollCarousel(jibbitzCarousel, 1)}>
                  <FiArrowRight size={24} />
                </button>
              </div>
            </header>


{/* JIBBITZ CARROSEL* */}
{/* JIBBITZ CARROSEL */}
<section ref={jibbitzCarousel} aria-label="Carrossel de Jibbitz">
  {jibbitz.length > 0 ? (
    jibbitz.map((jib) => {
      const isPromo = Number(jib.is_on_promotion) === 1;

      return (
        <div className="product jibbitz-card product-card" key={jib.jibbitz_id}>
          <picture>
            <img
              src={jib.primary_image_url}
              alt={jib.name}
              loading="lazy"
            />
          </picture>

          <div className="detail">
            <p>
              <small>{jib.name}</small>
            </p>

            {/* 💰 PREÇO */}
            <samp>
              {isPromo ? (
                <>
                  <span
                    style={{
                      textDecoration: "line-through",
                      color: "#888",
                      marginRight: "6px",
                      fontSize: "13px",
                    }}
                  >
                    {Number(jib.base_price).toLocaleString("pt-MZ", {
                      style: "currency",
                      currency: "MZN",
                    })}
                  </span>

                  <span style={{ color: "red", fontWeight: "bold" }}>
                    {Number(jib.promo_price).toLocaleString("pt-MZ", {
                      style: "currency",
                      currency: "MZN",
                    })}
                  </span>
                </>
              ) : (
                <span>
                  {Number(jib.base_price).toLocaleString("pt-MZ", {
                    style: "currency",
                    currency: "MZN",
                  })}
                </span>
              )}
            </samp>

            {/* 🏷️ Badge de promoção */}
            {isPromo && (
              <div
                style={{
                  fontSize: "11px",
                  color: "white",
                  background: "red",
                  display: "inline-block",
                  padding: "2px 6px",
                  borderRadius: "6px",
                  marginTop: "4px",
                }}
              >
                -{jib.discount_percentage}% {jib.promotion_name}
              </div>
            )}
          </div>

          <div className="button">
            <Link
              className="product-button product-card-link"
              to={`/jibbitz/detalhes/${jib.jibbitz_id}`}
              aria-label={`Ver detalhes de ${jib.name}`}
            >
              ver mais
            </Link>

            <button
              className="btn_favoritoo"
              onClick={() => toggleFavorite(jib)}
            >
              {favorites.some(
                (item) => item.jibbitz_id === jib.jibbitz_id
              ) ? (
                <FaHeart color={"gray"} />
              ) : (
                <FiHeart size={25} />
              )}
            </button>
          </div>
        </div>
      );
    })
  ) : (
    <p>Carregando jibbitz...</p>
  )}
</section>



          </div>
          {/* Section 4 */}
          <div className="Container-extended">
            <div>
              <img src={template5} alt="" />
              <h2>Novas cores, o mesmo conforto</h2>
              <p>
                Dê um toque de cor ao seu dia com estilos leves e descontraídos.
                Explore o catálogo e encontre o seu próximo par favorito.
              </p>
              <Link to="/loja" className="publicity-cta">Saiba mais</Link>
            </div>
            <div>
              <img src={template5} alt="" />
              <h2>Um estilo só seu</h2>
              <p>
                Dos passeios de fim de semana às combinações do dia a dia,
                descubra novas ideias para usar Crocs e dar personalidade ao seu visual.
              </p>
              <Link to="/loja" className="publicity-cta">Saiba mais</Link>
            </div>
          </div>
          {/* 
          <div className="Container_2">
            <div className="Container-content">
              <div className="promotion">
                <h1>SANDALIAS</h1>
                <h1>ESTILOSAS</h1>
              </div>
              <p> CROCS™ | SINTA-SE COMO NUNCA ANTES</p>
              <br />
              <p>
                {" "}
                Oferta especial. Obtenha desconto em qualquer pedido, apenas
                válido por hoje.
              </p>

              <button> Comprar agora</button>
            </div>

            <div className="Container-promocional">
              <div>
                <h1 style={{ fontSize: "40pt", color: "rgb(75, 134, 34)" }}>
                  25%
                </h1>
                <p style={{ color: "rgb(66, 67, 68)", lineHeight: 1.3 }}>
                  Oferta especial. Obtenha desconto em qualquer pedido, apenas
                  válido por hoje.
                </p>
              </div>
              <div>
                <img src={gif} />
              </div>
            </div>
          </div> */}
          {/* Popular Collections */}
          <section className="carrosel_1">
            <div className="slider">
              <p id="txt_colecao">
                <b style={{ fontSize: "2rem" }}>CROCS™ | </b> COLEÇÕES
              </p>
              <div className="slide-track">
                {[
                  colecao_1,
                  colecao_2,
                  colecao_3,
                  colecao_4,
                  colecao_5,
                  colecao_6,
                  colecao_1,
                  colecao_2,
                  colecao_3,
                  colecao_4,
                  colecao_5,
                  colecao_6,
                ].map((img, index) => (
                  <div className="slide" key={index}>
                    <img src={img} alt={`Coleção ${index + 1}`} />
                    <p>Coleçao {index + 1}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
          {/* Section 3 */}{" "}
          <div className="Container-promo">
            <img src={template4} alt="" />
          </div>
          <div className="main home-product-carousel">
            <header>
              <h1></h1>
              <p>
                {" "}
                <b style={{ fontSize: "2rem" }}>CROCS™ | </b> NOVOS MODELOS
              </p>
              <div className="jibbitz-carousel-controls">
                <button type="button" aria-label="Produtos anteriores" onClick={() => scrollCarousel(featuredProductsCarousel, -1)}>
                  <FiArrowLeft size={24} />
                </button>
                <button type="button" aria-label="Próximos produtos" onClick={() => scrollCarousel(featuredProductsCarousel, 1)}>
                  <FiArrowRight size={24} />
                </button>
              </div>
            </header>
            <section ref={featuredProductsCarousel} aria-label="Carrossel de produtos em destaque">
              {products.length > 0 ? (
                products
                  .filter((p) => Array.isArray(p.colors) && p.colors.length > 0)
                  .map((product, index) => (
                    <div className="product product-card" key={index}>
                      <picture>
                        <img
                          src={product.primary_image_url}
                          alt={product.product_name}
                          loading="lazy"
                        />
                      </picture>

                      <div className="detail">
                        <p>
                          <small>{product.product_name}</small>
                        </p>
                        <samp>
                          {currency === "MZN"
                            ? `${product.price} MZN`
                            : `${convertPrice(
                                product.price,
                                currency,
                              )} ${currency}`}
                        </samp>
                        {/* Dropdown para selecionar a moeda */}
                        {/**<select
                      value={currency}
                      onChange={(e) => handleCurrencyChange(e.target.value)}
                    >
                      <option value="MZN">MZN</option>
                      <option value="USD">USD</option>
                      <option value="ZAR">ZAR</option>
                    </select>*/}
                      </div>

                      <div className="button">
                        <div className="colors">
                          {Array.isArray(product.colors) &&
                            product.colors.map((color, index) => (
                              <div
                                key={index}
                                className="color-box"
                                style={{ backgroundColor: color.hex_code }}
                                title={color.name}
                              />
                            ))}
                        </div>
                        <Link
                          className="product-button product-card-link"
                          to={`/produto/detalhes/${product.product_id}`}
                          aria-label={`Ver detalhes de ${product.product_name}`}
                        >
                          ver mais
                        </Link>
                        <button
                          className="btn_favoritoo"
                          onClick={() => {
                            console.log("Produto favorito clicado:", product);
                            toggleFavorite(product);
                          }}
                        >
                          {favorites.some(
                            (item) => item.product_id === product.product_id,
                          ) ? (
                            <FaHeart color={"gray"} />
                          ) : (
                            <FiHeart size={25} />
                          )}
                        </button>
                      </div>
                    </div>
                  ))
              ) : (
                <p>Carregando produtos...</p>
              )}
            </section>
          </div>
          {/* Section 3 */}{" "}
          <div className="Container-promo">
            <img src={template4} alt="" />
          </div>
          <section className="categorias">
            <div className="social">
              <br />
              <h1>
                @CROCS_MOZAMBIQUE |{" "}
                <b style={{ fontSize: "15pt", fontWeight: "100" }}>
                  No Instagram
                </b>
              </h1>
              <button
                href="https://www.instagram.com/crocs_mozambique/?hl=en"
                target="blank"
              >
                Seguir @crocs_mozambique
              </button>
            </div>
            <div className="categore">
              <div className="categor">
                <img src={template} alt="" />
                <h2>Crocs</h2>
                <button>
                   <Link to="/loja" className="desktop-item" style={{
                  color: 'white',
                  fontWeight: "bold",
                }}>
                     Comprar
                    </Link>
                  </button>
              </div>
              <div className="categor">
                <img src={template4} alt="" />
                <h2>jibbitz</h2>
                <button> 
                  <Link to="/jibbitz" className="desktop-item" style={{
                  color: 'white',
                  fontWeight: "bold",
                }}>
                            Comprar
                  </Link></button>
              </div>
              <div className="categor">
                <img src={template4} alt="" />
                <h2>LOJAs</h2>
                <button>Ver lojas</button>
              </div>
            </div>
          </section>
        </article>
      </main>
    </div>
  );
};

export default Home;
