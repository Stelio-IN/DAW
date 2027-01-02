import { useState } from "react";
import { Check, Plus, Tag, Trash2 } from "lucide-react";
import JibbitzFeedback from "../../component/JibbitzFeedback";
import { useJibbitzData } from "../../component/useJibbitzData";
import { confirmAction, notify } from "../../services/alerts";
import { jibbitzApi } from "../../services/jibbitzAdmin";
import "../../assets/style/AdminPromotions.css";
import "../../assets/style/AdminJibbitz.css";

const EMPTY = { name: "", description: "", discount_percentage: "", start_date: "", end_date: "", promo_stock_limit: "", status: "ativo" };

const toInput = value => {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const toForm = promotion => ({
  ...promotion, description: promotion.description || "", promo_stock_limit: promotion.promo_stock_limit ?? "",
  start_date: toInput(promotion.start_date), end_date: toInput(promotion.end_date),
});
const situation = promotion => {
  if (promotion.status !== "ativo") return promotion.status === "inativo" ? "Inativa" : "Expirada";
  if (new Date(promotion.end_date) < new Date()) return "Terminada";
  return new Date(promotion.start_date) > new Date() ? "Agendada" : "A decorrer";
};

export default function AdminJibbitzPromocoes() {
  const promotions = useJibbitzData("/promocoes");
  const catalogue = useJibbitzData("");
  const groups = useJibbitzData("/grupos");
  const [form, setForm] = useState(EMPTY);
  const [target, setTarget] = useState("jibbitz_id");
  const [targetId, setTargetId] = useState("");
  const [busy, setBusy] = useState(false);
  const sources = [promotions, catalogue, groups];
  const ready = sources.every(source => source.data);
  const id = form.promotion_id;
  const current = promotions.data?.find(promotion => promotion.promotion_id === id);
  const items = current?.items || [];
  const set = key => event => setForm({ ...form, [key]: event.target.value });
  const choose = next => { setForm(next); setTargetId(""); };

  const run = async (path, options, message) => {
    setBusy(true);
    try {
      const result = await jibbitzApi(path, options);
      notify(message, "success");
      promotions.reload();
      return result ?? true;
    } catch (error) {
      notify(error.message, "error");
      return null;
    } finally {
      setBusy(false);
    }
  };

  const save = async event => {
    event.preventDefault();
    const body = { ...form, start_date: new Date(form.start_date).toISOString(), end_date: new Date(form.end_date).toISOString() };
    const saved = await run(`/promocoes${id ? `/${id}` : ""}`, { method: id ? "PUT" : "POST", body }, id ? "Promoção atualizada." : "Promoção criada. Associe agora os jibbitz.");
    if (saved) choose(toForm(saved));
  };
  const remove = async promotion => {
    if (!await confirmAction(`Eliminar a promoção "${promotion.name}"?`)) return;
    if (await run(`/promocoes/${promotion.promotion_id}`, { method: "DELETE" }, "Promoção eliminada.") && id === promotion.promotion_id) choose(EMPTY);
  };
  const associate = async event => {
    event.preventDefault();
    if (await run(`/promocoes/${id}/itens`, { method: "POST", body: { [target]: targetId } }, "Associação criada.")) setTargetId("");
  };

  const options = !ready ? [] : (target === "jibbitz_id" ? catalogue.data : groups.data)
    .filter(option => !items.some(item => item[target] === option[target]));

  return <div className="admin-promotions-container admin-promotion-page">
    <header className="product-page-heading product-heading-with-action">
      <div><p>CATÁLOGO / JIBBITZ</p><h1>Promoções de jibbitz</h1><span>Crie campanhas e aplique-as a um jibbitz ou a um grupo inteiro.</span></div>
      <button type="button" className="promotion-new-button" onClick={() => choose(EMPTY)}><Plus size={17} /> Nova promoção</button>
    </header>
    {!ready ? <JibbitzFeedback loading error={sources.find(source => source.error)?.error} onRetry={() => sources.forEach(source => source.reload())} /> :
      <div className="promotion-workspace">
        <div className="promotion-picker">
          <div className="promotion-section-heading"><h2>Campanhas</h2><span>{promotions.data.length}</span></div>
          <ul className="promotion-list">
            {promotions.data.map(promotion => <li key={promotion.promotion_id}>
              <button type="button" className="promotion-option" aria-pressed={id === promotion.promotion_id} onClick={() => choose(toForm(promotion))}>
                <span className="promotion-discount"><Tag size={17} />{Number(promotion.discount_percentage)}%</span>
                <span className="promotion-option-copy"><strong>{promotion.name}</strong><small>{situation(promotion)} · {new Date(promotion.start_date).toLocaleDateString("pt-PT")} a {new Date(promotion.end_date).toLocaleDateString("pt-PT")}</small></span>
                {id === promotion.promotion_id && <Check size={17} />}
              </button>
              <button type="button" className="promotion-remove" aria-label={`Eliminar promoção ${promotion.name}`} onClick={() => remove(promotion)}><Trash2 size={16} /></button>
            </li>)}
          </ul>
          {promotions.data.length === 0 && <p className="empty-message">Ainda não há promoções.</p>}
        </div>
        <div className="promotion-editor">
          <form onSubmit={save}>
            <div className="promotion-section-heading"><div><h2>{id ? "Editar promoção" : "Nova promoção"}</h2>
              <p>{current ? `${situation(current)} · ${current.promo_stock_used || 0} unidades vendidas em promoção` : "Defina os dados da nova campanha."}</p></div></div>
            <div className="promotion-fields">
              <label className="promotion-full-field">Nome<input required maxLength={255} value={form.name} onChange={set("name")} /></label>
              <label className="promotion-full-field">Descrição (opcional)<textarea rows={2} maxLength={2000} value={form.description} onChange={set("description")} /></label>
              <label>Desconto (%)<input type="number" required min="0.01" max="99.99" step="0.01" value={form.discount_percentage} onChange={set("discount_percentage")} /></label>
              <label>Limite de unidades (opcional)<input type="number" min="1" step="1" placeholder="Sem limite" value={form.promo_stock_limit} onChange={set("promo_stock_limit")} /></label>
              <label>Início<input type="datetime-local" required value={form.start_date} onChange={set("start_date")} /></label>
              <label>Fim<input type="datetime-local" required min={form.start_date} value={form.end_date} onChange={set("end_date")} /></label>
              <label>Estado<select value={form.status} onChange={set("status")}><option value="ativo">Ativa</option><option value="inativo">Inativa</option><option value="expirado">Expirada</option></select></label>
            </div>
            <div className="promotion-save-row"><button disabled={busy}><Check size={17} /> Guardar promoção</button></div>
          </form>
          <div className="promotion-associations">
            <div className="promotion-section-heading"><h3>Jibbitz em promoção</h3><span>{items.length} {items.length === 1 ? "associação" : "associações"}</span></div>
            {!id ? <p className="hint">Guarde ou selecione uma promoção para associar jibbitz.</p> : <>
              <form className="promotion-associate-form" onSubmit={associate}>
                <label>Aplicar a<select value={target} onChange={event => { setTarget(event.target.value); setTargetId(""); }}><option value="jibbitz_id">Um jibbitz</option><option value="group_id">Um grupo</option></select></label>
                <label>{target === "jibbitz_id" ? "Jibbitz" : "Grupo"}<select required value={targetId} onChange={event => setTargetId(event.target.value)}>
                  <option value="">Selecione</option>{options.map(option => <option key={option[target]} value={option[target]}>{option.name}</option>)}
                </select></label>
                <button disabled={busy}><Plus size={16} /> Associar</button>
              </form>
              {items.length === 0 ? <p className="hint">Nenhum jibbitz associado. A promoção ainda não tem efeito na loja.</p> : <ul className="promotion-associated-list">
                {items.map(item => {
                  const name = item.group_id ? item.group_name || `Grupo #${item.group_id}` : item.jibbitz_name || `Jibbitz #${item.jibbitz_id}`;
                  return <li key={item.id}><span className="promotion-associated-copy"><strong>{name}</strong></span>
                    <span className="level-badge">{item.group_id ? "Grupo" : "Jibbitz"}</span>
                    <button type="button" className="promotion-remove" disabled={busy} aria-label={`Remover associação de ${name}`}
                      onClick={() => run(`/promocoes/itens/${item.id}`, { method: "DELETE" }, "Associação removida.")}><Trash2 size={16} /></button></li>;
                })}
              </ul>}
            </>}
          </div>
        </div>
      </div>}
  </div>;
}
