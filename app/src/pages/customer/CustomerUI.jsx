import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ImageOff } from "lucide-react";
import PropTypes from "prop-types";

export function EmptyList({ icon: Icon, title, text }) {
  return <div className="cx-empty">
    <Icon size={36} />
    <h2>{title}</h2>
    <p>{text}</p>
    <Link className="cx-primary" to="/loja">Explorar a loja <ArrowRight /></Link>
  </div>;
}
EmptyList.propTypes = { icon: PropTypes.elementType, title: PropTypes.string, text: PropTypes.string };

export function ProductImage({ src }) {
  const [failed, setFailed] = useState(null);
  return <div className="cx-photo">
    {src && failed !== src ? <img src={src} alt="" loading="lazy" onError={() => setFailed(src)} />
      : <ImageOff aria-label="Imagem indisponível" />}
  </div>;
}
ProductImage.propTypes = { src: PropTypes.string };
