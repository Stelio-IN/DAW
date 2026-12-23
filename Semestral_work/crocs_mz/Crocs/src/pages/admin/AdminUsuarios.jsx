import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminFetch } from '../../services/adminFetch';

const API = 'http://localhost:3005/api/admin/customers';

export default function AdminUsuarios() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ customers: [], total: 0, limit: 20 });
  const [selection, setSelection] = useState(null);
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const response = await adminFetch(`${API}?search=${encodeURIComponent(search)}&page=${page}`, { signal: controller.signal });
        if (!response.ok) throw new Error('Não foi possível carregar clientes.');
        const data = await response.json();
        if (!controller.signal.aborted) setResult(data);
      } catch (err) {
        if (!controller.signal.aborted) { console.error(err); setError(err.message); }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [search, page]);

  useEffect(() => {
    if (!selection) return;
    const controller = new AbortController();
    setDetail(null);
    setError('');
    adminFetch(`${API}/${selection}/orders`, { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error('Não foi possível carregar o histórico.');
        return response.json();
      })
      .then(data => { if (!controller.signal.aborted) setDetail(data); })
      .catch(err => { if (!controller.signal.aborted) { console.error(err); setError(err.message); } });
    return () => controller.abort();
  }, [selection]);

  return <div className="admin-customers">
    <header className="product-page-heading"><p>CLIENTES</p><h1>Gestão de clientes</h1><span>Pesquise clientes e consulte os pedidos associados à respetiva conta.</span></header>
    {error && <p className="orders-feedback orders-feedback-error" role="alert">{error}</p>}
    <div className="customers-workspace">
      <div className="customers-list">
        <h2>Clientes</h2>
        <label>Pesquisar por nome ou email<input type="search" value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} /></label>
        {loading ? <p role="status">A carregar clientes...</p> : result.customers.length === 0 ? <p>Nenhum cliente encontrado.</p> :
          <ul>{result.customers.map(customer => <li key={customer.user_id}><button aria-pressed={selection === customer.user_id} onClick={() => setSelection(customer.user_id)}><strong>{customer.username}</strong><small>{customer.email}</small></button></li>)}</ul>}
        <div className="customers-pagination"><button disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</button><span>Página {page} · {result.total} clientes</span><button disabled={page * result.limit >= result.total} onClick={() => setPage(page + 1)}>Seguinte</button></div>
      </div>
      <div className="customers-detail">
        {!selection ? <p>Selecione um cliente para ver o contacto e os pedidos.</p> : !detail ? (!error && <p role="status">A carregar histórico...</p>) : <>
          <h2>{detail.customer.username}</h2><p>{detail.customer.email}</p>
          <h3>Histórico de pedidos</h3>
          <p>Os pedidos são apresentados conforme a conta registada no pedido.</p>
          {detail.orders.length === 0 ? <p>Sem pedidos associados.</p> :
            <div className="stock-table-scroll"><table className="stock-data-table"><thead><tr><th>Pedido</th><th>Data</th><th>Contacto no pedido</th><th>Pagamento</th><th>Total</th><th></th></tr></thead><tbody>
              {detail.orders.map(order => <tr key={order.order_id}><td>#{order.order_id}</td><td>{order.order_date ? new Date(order.order_date).toLocaleDateString('pt-PT') : '—'}</td><td>{order.phone || '—'}</td><td>{order.payment_status || '—'}</td><td>{order.total_amount} MZN</td><td><Link to={`/admin/pedido/detalhe/${order.order_id}`}>Detalhes</Link></td></tr>)}
            </tbody></table></div>}
        </>}
      </div>
    </div>
  </div>;
}
