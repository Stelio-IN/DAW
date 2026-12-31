import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { criarMotor } from "./produto3dMotor";
import "../assets/style/produto3d.css";

// Mostra a foto do produto com volume, a flutuar. Enquanto o 3D não está
// pronto, ou se não for possível usá-lo, mostra a foto normal.
const Produto3D = ({ src, imagens, alt }) => {
  const canvasRef = useRef(null);
  const motorRef = useRef(null);
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    try {
      motorRef.current = criarMotor(canvasRef.current, {
        aoFicarPronto: () => setPronto(true),
        aoFalhar: (erro) => {
          console.warn("Produto 3D:", erro.message);
          setPronto(false);
        },
      });
    } catch (erro) {
      console.warn("Produto 3D:", erro.message);
    }
    return () => {
      motorRef.current?.destruir();
      motorRef.current = null;
    };
  }, []);

  const lista = imagens.join("|");
  useEffect(() => {
    if (src) motorRef.current?.mostrar(src, lista ? lista.split("|") : []);
  }, [src, lista]);

  const apontar = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    motorRef.current?.apontar(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      ((e.clientY - r.top) / r.height) * 2 - 1
    );
  };
  const largar = () => motorRef.current?.apontar(0, 0);

  return (
    <div
      className={`produto3d${pronto ? " produto3d--pronto" : ""}`}
      onPointerMove={apontar}
      onPointerLeave={largar}
      onPointerUp={(e) => e.pointerType !== "mouse" && largar()}
      onPointerCancel={largar}
    >
      <img className="produto3d__foto" src={src || "default.png"} alt={alt} draggable="false" />
      <canvas ref={canvasRef} className="produto3d__tela" aria-hidden="true" />
    </div>
  );
};

Produto3D.propTypes = {
  src: PropTypes.string,
  imagens: PropTypes.arrayOf(PropTypes.string).isRequired,
  alt: PropTypes.string,
};

export default Produto3D;
