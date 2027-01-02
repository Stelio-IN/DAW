import { useState } from "react";
import PropTypes from "prop-types";
import { Check, Plus, Trash2 } from "lucide-react";
import JibbitzFeedback from "../../component/JibbitzFeedback";
import { useJibbitzData } from "../../component/useJibbitzData";
import { confirmAction, notify } from "../../services/alerts";
import { jibbitzApi } from "../../services/jibbitzAdmin";
import "../../assets/style/AdminPromotions.css";
import "../../assets/style/AdminJibbitz.css";

const GROUP_TYPES = { letters: "Letras", numbers: "Números", icons: "Ícones", custom: "Personalizado" };
const NEW_CATEGORY = { name: "", description: "", status: "ativo" };
const NEW_GROUP = { name: "", description: "", group_type: "custom" };

// Executa a operação, mostra o resultado e devolve null quando falha.
async function submit(path, options, message) {
  try {
    const result = await jibbitzApi(path, options);
    notify(message, "success");
    return result ?? true;
  } catch (error) {
    notify(error.message, "error");
    return null;
  }
}

function Picker({ title, items, idKey, selectedId, describe, onSelect, onNew, onRemove, newLabel }) {
  return <div className="promotion-picker">
    <div className="promotion-section-heading"><h2>{title}</h2><span>{items.length}</span></div>
    <button type="button" className="promotion-new-button" onClick={onNew}><Plus size={17} /> {newLabel}</button>
    <ul className="promotion-list">
      {items.map(item => <li key={item[idKey]}>
        <button type="button" className="promotion-option" aria-pressed={selectedId === item[idKey]} onClick={() => onSelect(item)}>
          <span className="promotion-option-copy"><strong>{item.name}</strong><small>{describe(item)}</small></span>
          {selectedId === item[idKey] && <Check size={17} />}
        </button>
        <button type="button" className="promotion-remove" aria-label={`Eliminar ${item.name}`} onClick={() => onRemove(item)}><Trash2 size={16} /></button>
      </li>)}
    </ul>
    {items.length === 0 && <p className="empty-message">Ainda não há registos.</p>}
  </div>;
}
Picker.propTypes = {
  title: PropTypes.string.isRequired, items: PropTypes.arrayOf(PropTypes.object).isRequired, idKey: PropTypes.string.isRequired,
  selectedId: PropTypes.number, describe: PropTypes.func.isRequired, onSelect: PropTypes.func.isRequired,
  onNew: PropTypes.func.isRequired, onRemove: PropTypes.func.isRequired, newLabel: PropTypes.string.isRequired,
};

function Categories() {
  const { data, error, reload } = useJibbitzData("/categorias");
  const [form, setForm] = useState(NEW_CATEGORY);
  if (!data) return <JibbitzFeedback loading error={error} onRetry={reload} />;
  const id = form.category_id;
  const set = key => event => setForm({ ...form, [key]: event.target.value });

  const save = async event => {
    event.preventDefault();
    if (await submit(`/categorias${id ? `/${id}` : ""}`, { method: id ? "PUT" : "POST", body: form }, "Categoria guardada.")) {
      setForm(NEW_CATEGORY);
      reload();
    }
  };
  const remove = async item => {
    if (!await confirmAction(`Eliminar a categoria "${item.name}"?`)) return;
    if (await submit(`/categorias/${item.category_id}`, { method: "DELETE" }, "Categoria eliminada.")) {
      if (id === item.category_id) setForm(NEW_CATEGORY);
      reload();
    }
  };

  return <div className="promotion-workspace">
    <Picker title="Categorias" newLabel="Nova categoria" items={data} idKey="category_id" selectedId={id}
      describe={item => `${item.jibbitz_count} jibbitz · ${item.status === "ativo" ? "Ativa" : "Inativa"}`}
      onSelect={item => setForm({ ...item, description: item.description || "" })} onNew={() => setForm(NEW_CATEGORY)} onRemove={remove} />
    <form className="promotion-editor" onSubmit={save}>
      <div className="promotion-section-heading"><div><h2>{id ? "Editar categoria" : "Nova categoria"}</h2><p>As categorias ativas servem de filtro na loja de jibbitz.</p></div></div>
      <div className="promotion-fields">
        <label>Nome<input required maxLength={150} value={form.name} onChange={set("name")} /></label>
        <label>Estado<select value={form.status} onChange={set("status")}><option value="ativo">Ativa</option><option value="inativo">Inativa</option></select></label>
        <label className="promotion-full-field">Descrição (opcional)<textarea rows={3} maxLength={2000} value={form.description} onChange={set("description")} /></label>
      </div>
      <div className="promotion-save-row"><button><Check size={17} /> Guardar categoria</button></div>
    </form>
  </div>;
}

function Groups() {
  const groups = useJibbitzData("/grupos");
  const catalogue = useJibbitzData("");
  const [form, setForm] = useState(NEW_GROUP);
  const [jibbitzId, setJibbitzId] = useState("");
  const [label, setLabel] = useState("");
  if (!groups.data || !catalogue.data) {
    return <JibbitzFeedback loading error={groups.error || catalogue.error} onRetry={() => { groups.reload(); catalogue.reload(); }} />;
  }
  const id = form.group_id;
  const members = groups.data.find(group => group.group_id === id)?.items || [];
  const available = catalogue.data.filter(item => !members.some(member => member.jibbitz_id === item.jibbitz_id));
  const set = key => event => setForm({ ...form, [key]: event.target.value });
  const choose = item => { setForm({ ...item, description: item.description || "" }); setJibbitzId(""); setLabel(""); };

  const save = async event => {
    event.preventDefault();
    const saved = await submit(`/grupos${id ? `/${id}` : ""}`, { method: id ? "PUT" : "POST", body: form }, "Grupo guardado.");
    if (saved) { choose(saved); groups.reload(); }
  };
  const remove = async item => {
    if (!await confirmAction(`Eliminar o grupo "${item.name}"? Os jibbitz não são eliminados, mas as promoções deixam de se aplicar a este grupo.`)) return;
    if (await submit(`/grupos/${item.group_id}`, { method: "DELETE" }, "Grupo eliminado.")) {
      if (id === item.group_id) setForm(NEW_GROUP);
      groups.reload();
    }
  };
  const addMember = async event => {
    event.preventDefault();
    if (await submit(`/grupos/${id}/itens`, { method: "POST", body: { jibbitz_id: jibbitzId, variant_label: label } }, "Jibbitz adicionado ao grupo.")) {
      setJibbitzId("");
      setLabel("");
      groups.reload();
    }
  };
  const removeMember = async member => {
    if (await submit(`/grupos/itens/${member.id}`, { method: "DELETE" }, "Jibbitz retirado do grupo.")) groups.reload();
  };

  return <div className="promotion-workspace">
    <Picker title="Grupos" newLabel="Novo grupo" items={groups.data} idKey="group_id" selectedId={id}
      describe={item => `${GROUP_TYPES[item.group_type]} · ${item.items.length} jibbitz`}
      onSelect={choose} onNew={() => choose(NEW_GROUP)} onRemove={remove} />
    <div className="promotion-editor">
      <form onSubmit={save}>
        <div className="promotion-section-heading"><div><h2>{id ? "Editar grupo" : "Novo grupo"}</h2><p>Os jibbitz do mesmo grupo são sugeridos entre si na loja.</p></div></div>
        <div className="promotion-fields">
          <label>Nome<input required maxLength={150} value={form.name} onChange={set("name")} /></label>
          <label>Tipo<select value={form.group_type} onChange={set("group_type")}>{Object.entries(GROUP_TYPES).map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></label>
          <label className="promotion-full-field">Descrição (opcional)<textarea rows={2} maxLength={2000} value={form.description} onChange={set("description")} /></label>
        </div>
        <div className="promotion-save-row"><button><Check size={17} /> Guardar grupo</button></div>
      </form>
      {id && <div className="promotion-associations">
        <div className="promotion-section-heading"><h3>Jibbitz do grupo</h3><span>{members.length}</span></div>
        <form className="promotion-associate-form" onSubmit={addMember}>
          <label>Jibbitz<select required value={jibbitzId} onChange={event => setJibbitzId(event.target.value)}>
            <option value="">Selecione</option>{available.map(item => <option key={item.jibbitz_id} value={item.jibbitz_id}>{item.name}</option>)}
          </select></label>
          <label>Etiqueta (opcional)<input maxLength={50} placeholder="Ex.: A" value={label} onChange={event => setLabel(event.target.value)} /></label>
          <button><Plus size={16} /> Adicionar ao grupo</button>
        </form>
        {members.length === 0 ? <p className="hint">Nenhum jibbitz neste grupo.</p> : <ul className="promotion-associated-list">
          {members.map(member => <li key={member.id}>
            <span className="promotion-associated-copy"><strong>{member.jibbitz_name || `Jibbitz #${member.jibbitz_id} (já não existe)`}</strong>{member.variant_label && <small>Etiqueta: {member.variant_label}</small>}</span>
            <button type="button" className="promotion-remove" aria-label={`Retirar ${member.jibbitz_name || member.jibbitz_id} do grupo`} onClick={() => removeMember(member)}><Trash2 size={16} /></button>
          </li>)}
        </ul>}
      </div>}
    </div>
  </div>;
}

export default function AdminJibbitzCategorias() {
  const [tab, setTab] = useState("categories");
  return <div className="admin-promotions-container admin-promotion-page">
    <header className="product-page-heading">
      <p>CATÁLOGO / JIBBITZ</p><h1>Categorias e grupos</h1><span>Organize os jibbitz por categoria e junte os que pertencem à mesma coleção.</span>
    </header>
    <div className="tab-items jibbitz-tabs" aria-label="Tipo de organização">
      {[["categories", "Categorias"], ["groups", "Grupos"]].map(([key, label]) => <button type="button" key={key} className={tab === key ? "active" : ""} aria-pressed={tab === key} onClick={() => setTab(key)}>{label}</button>)}
    </div>
    {tab === "categories" ? <Categories /> : <Groups />}
  </div>;
}
