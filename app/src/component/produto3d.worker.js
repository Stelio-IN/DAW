import { analisarPixeis } from "./produto3dAnalise";

self.onmessage = ({ data: { id, px, larg, alt } }) => {
  try {
    const r = analisarPixeis(px, larg, alt);
    self.postMessage({ id, r }, [r.px.buffer, r.relevo.buffer, r.sombra.buffer]);
  } catch (erro) {
    self.postMessage({ id, erro: erro.message });
  }
};
