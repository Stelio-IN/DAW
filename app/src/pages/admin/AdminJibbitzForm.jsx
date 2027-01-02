import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Check, Package } from "lucide-react";
import JibbitzFeedback from "../../component/JibbitzFeedback";
import { useJibbitzData } from "../../component/useJibbitzData";
import { notify } from "../../services/alerts";
import { JIBBITZ_STATUS, formatMoney, jibbitzApi } from "../../services/jibbitzAdmin";
import "../../assets/style/AdminAdicionarProduto.css";
import "../../assets/style/AdminJibbitz.css";

const EMPTY = { name: "", description: "", category_id: "", price: "", status: "ativo", stock_quantity: "", cost_price: "", sku: "", image_url: "" };

function Field({ id, label, children }) {
  return <div className="product-editor-field"><label htmlFor={id}>{label}</label>{children}</div>;
}
Field.propTypes = { id: PropTypes.string.isRequired, label: PropTypes.string.isRequired, children: PropTypes.node.isRequired };

function Editor({ item, categories }) {
  const navigate = useNavigate();
  const editing = Boolean(item);
  const [form, setForm] = useState(() => editing
    ? { name: item.name, description: item.description || "", category_id: String(item.category_id), price: item.price, status: item.status }
    : EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const input = key => ({ id: `jibbitz-${key}`, value: form[key], onChange: event => setForm({ ...form, [key]: event.target.value }) });
  const category = categories.find(option => String(option.category_id) === form.category_id);
  const image = editing ? item.primary_image_url : form.image_url;
  const [brokenImage, setBrokenImage] = useState("");

  useEffect(() => { setError(""); }, [form]);

  const save = async event => {
    event.preventDefault();
    setSaving(true);
    try {
      const saved = await jibbitzApi(editing ? `/${item.jibbitz_id}` : "", { method: editing ? "PUT" : "POST", body: form });
      notify(editing ? "Jibbitz atualizado." : "Jibbitz cadastrado.", "success");
      navigate(`/admin/jibbitz/detalhe/${saved.jibbitz_id}`);
    } catch (failure) {
      setError(failure.message);
      setSaving(false);
    }
  };

  return <div className="product-editor-layout">
    <form className="form-section product-editor-form" onSubmit={save}>
      <h2>Informações do jibbitz</h2>
      <section className="product-editor-section">
        <h3><span className="product-step">1</span> Identificação</h3>
        <Field id="jibbitz-name" label="Nome"><input {...input("name")} required maxLength={255} placeholder="Ex.: Letra A" /></Field>
        <Field id="jibbitz-description" label="Descrição (opcional)"><textarea {...input("description")} rows={4} maxLength={5000} placeholder="Descreva o jibbitz..." /></Field>
      </section>
      <section className="product-editor-section">
        <h3><span className="product-step">2</span> Categoria, preço e estado</h3>
        <div className="product-editor-fields">
          <Field id="jibbitz-category_id" label="Categoria"><select {...input("category_id")} required>
            <option value="">Selecione</option>
            {categories.map(option => <option key={option.category_id} value={option.category_id}>{option.name}{option.status === "inativo" ? " (inativa)" : ""}</option>)}
          </select></Field>
          <Field id="jibbitz-price" label="Preço (MZN)"><input {...input("price")} type="number" required min="0.01" step="0.01" placeholder="0,00" /></Field>
          <Field id="jibbitz-status" label="Estado"><select {...input("status")}>
            {Object.entries(JIBBITZ_STATUS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select></Field>
        </div>
        <p className="product-panel-note">Falta uma categoria? <Link to="/admin/jibbitz/categorias">Gerir categorias</Link></p>
      </section>
      {!editing && <section className="product-editor-section">
        <h3><span className="product-step">3</span> Stock e imagem</h3>
        <div className="product-editor-fields">
          <Field id="jibbitz-stock_quantity" label="Stock inicial"><input {...input("stock_quantity")} type="number" min="0" step="1" placeholder="0" /></Field>
          <Field id="jibbitz-cost_price" label="Custo por unidade (MZN)"><input {...input("cost_price")} type="number" min="0" step="0.01" placeholder="0,00" /></Field>
          <Field id="jibbitz-sku" label="SKU (opcional)"><input {...input("sku")} maxLength={100} placeholder="Ex.: JIB-A" /></Field>
          <Field id="jibbitz-image_url" label="URL da imagem (opcional)"><input {...input("image_url")} maxLength={255} placeholder="https://..." /></Field>
        </div>
      </section>}
      {error && <p className="orders-feedback orders-feedback-error" role="alert">{error}</p>}
      <div className="product-editor-actions">
        <span>{editing ? "O stock e as imagens são geridos na página de detalhes." : "Pode enviar ficheiros de imagem e ajustar o stock depois do cadastro."}</span>
        <button className="publish-btn" disabled={saving}><Check size={18} /> {saving ? "A guardar..." : editing ? "Guardar alterações" : "Cadastrar jibbitz"}</button>
      </div>
    </form>
    <aside className="product-editor-preview">
      <p className="product-preview-label">PRÉ-VISUALIZAÇÃO</p>
      <div className="product-preview-image">{image && image !== brokenImage
        ? <img src={image} alt="" onError={() => setBrokenImage(image)} /> : <Package size={56} />}</div>
      <span className={`status-badge ${form.status}`}>{JIBBITZ_STATUS[form.status]}</span>
      <h2>{form.name || "Nome do jibbitz"}</h2>
      <p className="product-preview-category">{category?.name || "Selecione uma categoria"}</p>
      <p className="catalog-detail-price">{formatMoney(form.price)} MZN</p>
      <p className="product-preview-description">{form.description || "Sem descrição."}</p>
    </aside>
  </div>;
}
Editor.propTypes = { item: PropTypes.object, categories: PropTypes.arrayOf(PropTypes.object).isRequired };

function EditJibbitz({ id, categories }) {
  const { data, error, reload } = useJibbitzData(`/${encodeURIComponent(id)}`);
  return data ? <Editor item={data} categories={categories} /> : <JibbitzFeedback loading error={error} onRetry={reload} />;
}
EditJibbitz.propTypes = { id: PropTypes.string.isRequired, categories: PropTypes.arrayOf(PropTypes.object).isRequired };

export default function AdminJibbitzForm() {
  const { id } = useParams();
  const categories = useJibbitzData("/categorias");
  return <div className="admin-product-workspace product-editor-page">
    <header className="product-page-heading product-heading-with-action">
      <div><p>CATÁLOGO / JIBBITZ</p><h1>{id ? "Editar jibbitz" : "Adicionar jibbitz"}</h1><span>{id ? "Atualize os dados apresentados na loja." : "Preencha os dados do novo jibbitz."}</span></div>
      <Link className="product-secondary-link" to={id ? `/admin/jibbitz/detalhe/${id}` : "/admin/jibbitz"}><ArrowLeft size={17} /> {id ? "Voltar aos detalhes" : "Voltar ao catálogo"}</Link>
    </header>
    {!categories.data ? <JibbitzFeedback loading error={categories.error} onRetry={categories.reload} />
      : id ? <EditJibbitz key={id} id={id} categories={categories.data} /> : <Editor key="new" categories={categories.data} />}
  </div>;
}
