import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Boxes, Images, Info, Pencil, ShoppingBag, Tags, Trash2 } from "lucide-react";
import JibbitzFeedback from "../../component/JibbitzFeedback";
import JibbitzGallery from "../../component/JibbitzGallery";
import JibbitzSalesTable from "../../component/JibbitzSalesTable";
import JibbitzStockForm from "../../component/JibbitzStockForm";
import { useJibbitzData } from "../../component/useJibbitzData";
import { confirmAction, notify } from "../../services/alerts";
import { JIBBITZ_STATUS, formatMoney, isInStore, jibbitzApi } from "../../services/jibbitzAdmin";
import "../../assets/style/AdminJibbitz.css";

export default function AdminJibbitzDetalhe() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: item, error, reload } = useJibbitzData(`/${encodeURIComponent(id)}`);
  const [deleting, setDeleting] = useState(false);

  const remove = async () => {
    if (!await confirmAction(`Eliminar "${item.name}"? O stock, as imagens e as associações também serão eliminados.`)) return;
    setDeleting(true);
    try {
      await jibbitzApi(`/${item.jibbitz_id}`, { method: "DELETE" });
      notify("Jibbitz eliminado.", "success");
      navigate("/admin/jibbitz");
    } catch (failure) {
      notify(failure.message, "error");
      setDeleting(false);
    }
  };

  const paid = (item?.sales || []).filter(sale => sale.payment_status === "PAID");
  const sum = key => paid.reduce((total, sale) => total + Number(sale[key] || 0), 0);

  return <div className="admin-product-workspace">
    <header className="product-page-heading product-heading-with-action">
      <div><p>CATÁLOGO / JIBBITZ</p><h1>{item?.name || "Detalhes do jibbitz"}</h1><span>{item ? `Jibbitz #${item.jibbitz_id} · ${item.category_name || "Sem categoria"}` : "Dados, stock, imagens e vendas."}</span></div>
      <div className="jibbitz-actions">
        <Link className="product-secondary-link" to="/admin/jibbitz"><ArrowLeft size={17} /> Catálogo</Link>
        {item && <>
          <Link className="product-primary-link" to={`/admin/jibbitz/editar/${item.jibbitz_id}`}><Pencil size={16} /> Editar</Link>
          <button type="button" className="delete-btn jibbitz-icon-button" disabled={deleting} onClick={remove}><Trash2 size={16} /> Eliminar</button>
        </>}
      </div>
    </header>
    <JibbitzFeedback loading={!item} error={error} onRetry={reload} />
    {item && <>
      <div className="orders-metrics jibbitz-metrics">
        <div><Boxes size={20} /><span>Em stock<strong>{item.stock_quantity}</strong></span></div>
        <div><ShoppingBag size={20} /><span>Unidades vendidas<strong>{item.units_sold}</strong></span></div>
        <div><span>Receita paga<strong>{formatMoney(sum("total"))} MZN</strong></span></div>
        <div><span>Lucro registado<strong>{formatMoney(sum("profit"))} MZN</strong></span></div>
      </div>
      <div className="jibbitz-detail-grid">
        <div className="order-detail-card">
          <h3><Info size={18} /> Informações</h3>
          <dl className="order-detail-facts">
            <div><dt>Preço</dt><dd>{formatMoney(item.price)} MZN</dd></div>
            <div><dt>Custo por unidade</dt><dd>{formatMoney(item.cost_price)} MZN</dd></div>
            <div><dt>SKU</dt><dd>{item.sku || "—"}</dd></div>
            <div><dt>Estado</dt><dd>{JIBBITZ_STATUS[item.status]}</dd></div>
            <div><dt>Na loja</dt><dd>{isInStore(item) ? "Visível" : item.status !== "ativo" ? "Oculto: estado não é ativo" : "Oculto: sem stock"}</dd></div>
            <div><dt>Cadastrado em</dt><dd>{item.created_at ? new Date(item.created_at).toLocaleDateString("pt-PT") : "—"}</dd></div>
          </dl>
          <p className="jibbitz-description">{item.description || "Sem descrição."}</p>
        </div>
        <div className="order-detail-card">
          <h3><Boxes size={18} /> Stock</h3>
          <JibbitzStockForm key={`${item.sku}-${item.cost_price}`} item={item} onSaved={reload} />
        </div>
        <div className="order-detail-card">
          <h3><Tags size={18} /> Grupos e promoções</h3>
          {item.groups.length + item.promotions.length === 0 && <p className="jibbitz-description">Sem grupos nem promoções.</p>}
          <dl className="order-detail-facts">
            {item.groups.map(group => <div key={`g${group.group_id}`}><dt>Grupo</dt><dd>{group.name}{group.variant_label && ` (${group.variant_label})`}</dd></div>)}
            {item.promotions.map(promotion => <div key={`p${promotion.promotion_id}`}><dt>{promotion.name}</dt>
              <dd>{Number(promotion.discount_percentage)}% até {new Date(promotion.end_date).toLocaleDateString("pt-PT")}{promotion.status !== "ativo" && ` (${promotion.status})`}</dd></div>)}
          </dl>
          <div className="jibbitz-actions">
            <Link className="jibbitz-row-link" to="/admin/jibbitz/categorias">Gerir grupos</Link>
            <Link className="jibbitz-row-link" to="/admin/jibbitz/promocoes">Gerir promoções</Link>
          </div>
        </div>
      </div>
      <div className="order-detail-card jibbitz-block">
        <h3><Images size={18} /> Imagens</h3>
        <JibbitzGallery jibbitzId={item.jibbitz_id} name={item.name} images={item.images} onChange={reload} />
      </div>
      <div className="order-detail-card jibbitz-block">
        <h3><ShoppingBag size={18} /> Compras deste jibbitz</h3>
        <JibbitzSalesTable sales={item.sales} showItem={false} emptyMessage="Este jibbitz ainda não foi comprado." />
      </div>
    </>}
  </div>;
}
