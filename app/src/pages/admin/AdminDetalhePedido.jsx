import { useEffect, useState } from 'react';
import { adminFetch as fetch } from '../../services/adminFetch';
import OrderFulfillment from '../../component/OrderFulfillment';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, CalendarDays, CreditCard, MapPin, Package, Printer, Search, UserRound } from 'lucide-react';
import '../../assets/style/AdminDetalhePedido.css';
import '../../assets/style/AdminJibbitz.css';

const PAYMENT_LABELS = { PAID: 'Pago', PENDING: 'Pendente', CANCELLED: 'Cancelado' };
const formatMoney = (value) => Number(value).toLocaleString('pt-PT', {
  minimumFractionDigits: 2, maximumFractionDigits: 2,
});

const OrderDetailScreen = () => {
  const { IdPedido } = useParams();
  const [orderInfo, setOrderInfo] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(null);
  const [inputPedido, setInputPedido] = useState('');
  const [searchError, setSearchError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    const fetchDetalhesPedido = async () => {
      try {
        const response = await fetch(`http://localhost:3005/api/products/compras/${IdPedido}`);
        if (!response.ok) throw new Error('Erro ao buscar os detalhes do pedido');
        const data = await response.json();
        if (!data.orderInfo || !Array.isArray(data.items)) throw new Error('Dados inválidos do pedido');
        if (cancelled) return;
        setOrderInfo(data.orderInfo);
        setItems(data.items);
        setLoading(false);
      } catch (err) {
        if (cancelled) return;
        console.error(err);
        setErro(err.message);
        setLoading(false);
      }
    };

    if (IdPedido) {
      setLoading(true);
      setErro(null);
      fetchDetalhesPedido();
    }
    return () => { cancelled = true; };
  }, [IdPedido]);

  const searchOrder = (event) => {
    event.preventDefault();
    const id = inputPedido.trim();
    if (!id) {
      setSearchError('Introduza o ID do pedido que pretende consultar.');
      return;
    }
    setSearchError('');
    navigate(`/admin/pedido/detalhe/${encodeURIComponent(id)}`);
  };

  const lookup = (
    <div className="order-detail-card order-detail-lookup">
      <h3><Search size={18} /> Consultar outro pedido</h3>
      <form onSubmit={searchOrder}>
        <label htmlFor="order-detail-search">ID do pedido</label>
        <div><input id="order-detail-search" value={inputPedido} onChange={(event) => { setInputPedido(event.target.value); setSearchError(''); }} placeholder="Ex.: 300" /><button type="submit">Pesquisar</button></div>
      </form>
      {searchError && <p className="orders-feedback orders-feedback-error" role="alert">{searchError}</p>}
    </div>
  );

  const header = (
      <header className="product-page-heading product-heading-with-action">
        <div><p>VENDAS / PEDIDOS</p><h1>Detalhes do pedido</h1><span>Consulte os artigos, os dados do cliente e o pagamento.</span></div>
        <div className="order-actions">
          <Link className="product-secondary-link" to="/admin/pedidos"><ArrowLeft size={17} /> Todos os pedidos</Link>
          {IdPedido && orderInfo && !loading && !erro && <button className="order-detail-print" onClick={() => window.print()}><Printer size={17} /> Imprimir</button>}
        </div>
      </header>
  );

  if (!IdPedido || loading || erro || !orderInfo) {
    return <div className="order-detail-container admin-order-detail">
      {header}
      {!IdPedido ? <p className="empty-message">Selecione um pedido ou pesquise pelo ID.</p> :
        loading ? <p className="loading" role="status">Carregando detalhes do pedido...</p> :
        erro ? <p className="orders-feedback orders-feedback-error" role="alert">{erro}</p> :
        <p className="empty-message">Nenhum detalhe encontrado.</p>}
      {(!IdPedido || !loading) && lookup}
    </div>;
  }

  return (
    <div className="order-detail-container admin-order-detail">
      {header}
      <div className="order-detail-overview">
        <div><span className="order-detail-eyebrow">REFERÊNCIA</span><h2>Pedido #{orderInfo.order_id}</h2></div>
        <div className="order-detail-date"><CalendarDays size={18} /><span>{orderInfo.order_date ? new Date(orderInfo.order_date).toLocaleString('pt-PT', { dateStyle: 'medium', timeStyle: 'short' }) : 'Data não informada'}</span></div>
        <span className="orders-status-badge" data-status={orderInfo.payment_status}>{PAYMENT_LABELS[orderInfo.payment_status] || orderInfo.payment_status || 'Não informado'}</span>
      </div>
      <div className="order-detail-layout">
        <div className="order-detail-main">
        <div className="order-detail-card">
          <div className="order-detail-card-heading"><h3><Package size={19} /> Artigos do pedido</h3><span>{items.length} artigos</span></div>
          <div className="order-detail-items">
            {items.length === 0 && <p>Nenhum artigo registado neste pedido.</p>}
            {items.map((item, i) => (
              <div key={i} className="order-detail-item">
                <div className="order-detail-image">{item.primary_image_url ? <img src={item.primary_image_url} alt={item.nome_produto} /> : <Package size={30} />}</div>
                <div className="order-detail-item-copy">
                  <h4>{item.jibbitz_id ? <Link className="jibbitz-name-link" to={`/admin/jibbitz/detalhe/${item.jibbitz_id}`}>{item.nome_produto}</Link> : item.nome_produto}</h4>
                  <p>{item.description || 'Sem descrição.'}</p>
                  <div className="order-detail-attributes">
                    {item.jibbitz_id ? <span className="order-detail-type">Jibbitz</span> : <>
                      <span>{item.hex_code && <i style={{ backgroundColor: item.hex_code }} />} Cor: {item.color_name || 'N/A'}</span>
                      <span>Gênero: {item.gender_name || 'N/A'}</span>
                    </>}
                    <span>Quantidade: {item.quantity}</span>
                  </div>
                </div>
                <div className="order-detail-item-price">
                  <span>Preço unitário</span><strong>{formatMoney(item.preco_unitario)} MZN</strong>
                  <span>Total pago do artigo</span><strong>{formatMoney(item.valor_pago || 0)} MZN</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="order-detail-total">
          <div><h3>Total do pedido</h3><p>Valor registado no pedido, sem recálculo de taxas.</p></div><strong>{formatMoney(orderInfo.total_amount)} MZN</strong>
        </div>
        </div>
        <aside className="order-detail-aside">
          <OrderFulfillment orderId={IdPedido} />
          <div className="order-detail-card">
            <h3><UserRound size={18} /> Cliente</h3>
            <p className="order-detail-customer-name">{orderInfo.customer_name || 'Não informado'}</p>
            <dl className="order-detail-facts"><div><dt>Telefone</dt><dd>{orderInfo.phone || 'Não informado'}</dd></div></dl>
          </div>
          <div className="order-detail-card">
            <h3><MapPin size={18} /> Endereço de Entrega</h3>
            <div className="order-detail-address"><p>{orderInfo.address || 'Não informado'}</p><p>{[orderInfo.city, orderInfo.province].filter(Boolean).join(', ')}</p><p>{orderInfo.postal_code}</p></div>
            <div className="order-detail-billing"><h4>Endereço de Faturamento</h4><p>{orderInfo.address || 'Não informado'}</p><p>{[orderInfo.city, orderInfo.province, orderInfo.postal_code].filter(Boolean).join(', ')}</p></div>
          </div>
          <div className="order-detail-card">
            <h3><CreditCard size={18} /> Pagamento</h3>
            <dl className="order-detail-facts"><div><dt>Método</dt><dd>{orderInfo.payment_method || 'Não informado'}</dd></div><div><dt>Estado</dt><dd><span className="orders-status-badge" data-status={orderInfo.payment_status}>{PAYMENT_LABELS[orderInfo.payment_status] || orderInfo.payment_status || 'Não informado'}</span></dd></div></dl>
          </div>
          {lookup}
        </aside>
      </div>
    </div>
  );
};

export default OrderDetailScreen;