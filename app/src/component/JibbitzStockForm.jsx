import { useState } from "react";
import PropTypes from "prop-types";
import { Check } from "lucide-react";
import { notify } from "../services/alerts";
import { jibbitzApi } from "../services/jibbitzAdmin";

export default function JibbitzStockForm({ item, onSaved }) {
  const [direction, setDirection] = useState("1");
  const [quantity, setQuantity] = useState("");
  const [cost, setCost] = useState(item.cost_price);
  const [sku, setSku] = useState(item.sku || "");
  const [saving, setSaving] = useState(false);

  const body = {};
  if (Number(quantity) > 0) body.adjust = Number(quantity) * Number(direction);
  if (Number(cost) !== Number(item.cost_price)) body.cost_price = cost;
  if (sku.trim() !== (item.sku || "")) body.sku = sku;
  const result = Number(item.stock_quantity) + (body.adjust || 0);

  const save = async event => {
    event.preventDefault();
    setSaving(true);
    try {
      await jibbitzApi(`/${item.jibbitz_id}/stock`, { method: "PUT", body });
      notify(`Stock de ${item.name} atualizado.`, "success");
      setQuantity("");
      onSaved();
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  return <form className="jibbitz-stock-form" onSubmit={save}>
    <label>Movimento<select value={direction} onChange={event => setDirection(event.target.value)}>
      <option value="1">Adicionar</option><option value="-1">Retirar</option>
    </select></label>
    <label>Quantidade<input type="number" min="0" step="1" placeholder="0" value={quantity} onChange={event => setQuantity(event.target.value)} /></label>
    <label>Custo (MZN)<input type="number" min="0" step="0.01" required value={cost} onChange={event => setCost(event.target.value)} /></label>
    <label>SKU<input maxLength={100} value={sku} onChange={event => setSku(event.target.value)} /></label>
    <p role="status" className={result < 0 ? "jibbitz-stock-negative" : ""}>
      {result < 0 ? `Só há ${item.stock_quantity} unidades para retirar.` : body.adjust ? `Stock: ${item.stock_quantity} → ${result}` : `Stock atual: ${item.stock_quantity}`}
    </p>
    <button className="jibbitz-icon-button" disabled={saving || result < 0 || Object.keys(body).length === 0}><Check size={16} /> {saving ? "A guardar..." : "Guardar"}</button>
  </form>;
}

JibbitzStockForm.propTypes = { item: PropTypes.object.isRequired, onSaved: PropTypes.func.isRequired };
