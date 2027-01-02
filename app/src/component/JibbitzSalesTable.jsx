import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { ArrowRight, Package } from "lucide-react";
import { FULFILLMENT_LABELS, PAYMENT_LABELS, formatMoney } from "../services/jibbitzAdmin";

export default function JibbitzSalesTable({ sales, showItem = true, emptyMessage }) {
  const titles = [showItem && "Jibbitz", "Pedido", "Cliente", "Data", "Qtd.", "Total (MZN)", "Lucro (MZN)", "Pagamento", "Entrega", "Ações"].filter(Boolean);
  return <div className="orders-table-scroll">
    <table className="orders-data-table" aria-label="Vendas de jibbitz">
      <thead><tr>{titles.map(title => <th scope="col" key={title}>{title}</th>)}</tr></thead>
      <tbody>
        {sales.map(sale => <tr key={sale.id}>
          {showItem && <td><div className="orders-product-cell">
            <span className="orders-product-image">{sale.primary_image_url ? <img src={sale.primary_image_url} alt="" loading="lazy" /> : <Package size={20} />}</span>
            <span>{sale.jibbitz_name || `Jibbitz #${sale.jibbitz_id}`}</span>
          </div></td>}
          <td className="orders-id-cell">#{sale.order_id}</td>
          <td>{sale.customer_name || "N/A"}</td>
          <td className="orders-date-cell">{sale.order_date ? new Date(sale.order_date).toLocaleDateString("pt-PT") : "—"}</td>
          <td>{sale.quantity}</td>
          <td className="orders-amount-cell">{formatMoney(sale.total)}{Boolean(sale.is_on_promotion) && <small className="jibbitz-promo-note">Promoção: {sale.promotion_name || `${Number(sale.discount_percentage)}%`}</small>}</td>
          <td className="orders-amount-cell">{formatMoney(sale.profit)}</td>
          <td><span className="orders-status-badge" data-status={sale.payment_status}>{PAYMENT_LABELS[sale.payment_status] || "Não informado"}</span></td>
          <td><span className="orders-status-badge" data-delivery={sale.fulfillment_status}>{FULFILLMENT_LABELS[sale.fulfillment_status] || sale.fulfillment_status}</span></td>
          <td><Link className="jibbitz-row-link" to={`/admin/pedido/detalhe/${sale.order_id}`} aria-label={`Acompanhar pedido ${sale.order_id}`}>Acompanhar <ArrowRight size={15} /></Link></td>
        </tr>)}
        {sales.length === 0 && <tr><td colSpan={titles.length} className="orders-empty">{emptyMessage}</td></tr>}
      </tbody>
    </table>
  </div>;
}

JibbitzSalesTable.propTypes = {
  sales: PropTypes.arrayOf(PropTypes.object).isRequired, showItem: PropTypes.bool, emptyMessage: PropTypes.string.isRequired,
};
