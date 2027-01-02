import { useRef, useState } from "react";
import PropTypes from "prop-types";
import { Pencil, Star, Trash2, Upload } from "lucide-react";
import { confirmAction, notify } from "../services/alerts";
import { jibbitzApi } from "../services/jibbitzAdmin";
import "../assets/style/AdminProductImages.css";

const FILE_TYPES = "image/jpeg,image/png,image/webp,image/avif,image/gif";

export default function JibbitzGallery({ jibbitzId, name, images, onChange }) {
  const [url, setUrl] = useState("");
  const [primary, setPrimary] = useState(false);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const fileInput = useRef(null);

  const run = async (path, options, message) => {
    setBusy(true);
    try {
      await jibbitzApi(path, options);
      notify(message, "success");
      onChange();
      return true;
    } catch (error) {
      notify(error.message, "error");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const addUrl = async event => {
    event.preventDefault();
    if (await run(`/${jibbitzId}/imagens`, { method: "POST", body: { image_url: url, is_primary: primary } }, "Imagem adicionada.")) {
      setUrl("");
      setPrimary(false);
    }
  };

  const sendFile = async event => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return notify("A imagem deve ter no máximo 5 MB.", "error");
    const body = new FormData();
    body.append("is_primary", String(primary));
    body.append("image", file);
    if (await run(`/${jibbitzId}/imagens/upload`, { method: "POST", body }, "Imagem enviada.")) setPrimary(false);
  };

  const saveUrl = async event => {
    event.preventDefault();
    if (await run(`/imagens/${editing.id}`, { method: "PUT", body: { image_url: editing.url } }, "Imagem atualizada.")) setEditing(null);
  };

  const remove = async id => {
    if (await confirmAction("Eliminar esta imagem?")) run(`/imagens/${id}`, { method: "DELETE" }, "Imagem eliminada.");
  };

  return <div>
    <form className="form-group-row" onSubmit={addUrl}>
      <input type="text" inputMode="url" required maxLength={255} value={url} onChange={event => setUrl(event.target.value)}
        placeholder="URL da imagem (https://...)" aria-label="URL da imagem" />
      <label className="checkbox">
        <input type="checkbox" checked={primary} onChange={event => setPrimary(event.target.checked)} /> Principal
      </label>
      <input ref={fileInput} type="file" accept={FILE_TYPES} hidden onChange={sendFile} aria-label="Ficheiro de imagem" />
      <button type="button" className="jibbitz-secondary" disabled={busy} onClick={() => fileInput.current.click()}><Upload size={16} /> Enviar ficheiro</button>
      <button className="btn-primary" disabled={busy}>{busy ? "A guardar..." : "Adicionar URL"}</button>
    </form>
    {images.length === 0 && <p className="hint">Este jibbitz ainda não tem imagens. A primeira que adicionar fica como principal.</p>}
    <div className="gallery" role="region" aria-label={`Imagens de ${name}`}>
      {images.map(image => <div key={image.image_id} className="img-card">
        <img src={image.image_url} alt={name} loading="lazy" />
        {Boolean(image.is_primary) && <span className="badge-primary">Principal</span>}
        {editing?.id === image.image_id && <form className="edit-box" onSubmit={saveUrl}>
          <input type="text" required maxLength={255} value={editing.url} aria-label="Nova URL da imagem"
            onChange={event => setEditing({ ...editing, url: event.target.value })} />
          <button className="btn-small" disabled={busy}>Guardar</button>
        </form>}
        <div className="img-actions">
          <button type="button" className="btn-icon" disabled={busy || Boolean(image.is_primary)} aria-label="Definir como principal" title="Definir como principal"
            onClick={() => run(`/imagens/${image.image_id}/principal`, { method: "PUT" }, "Imagem principal atualizada.")}><Star size={16} /></button>
          <button type="button" className="btn-icon" disabled={busy} aria-label="Editar URL" title="Editar URL"
            onClick={() => setEditing(editing?.id === image.image_id ? null : { id: image.image_id, url: image.image_url })}><Pencil size={16} /></button>
          <button type="button" className="btn-icon" disabled={busy} aria-label="Eliminar imagem" title="Eliminar"
            onClick={() => remove(image.image_id)}><Trash2 size={16} /></button>
        </div>
      </div>)}
    </div>
  </div>;
}

JibbitzGallery.propTypes = {
  jibbitzId: PropTypes.number.isRequired, name: PropTypes.string.isRequired,
  images: PropTypes.arrayOf(PropTypes.object).isRequired, onChange: PropTypes.func.isRequired,
};
