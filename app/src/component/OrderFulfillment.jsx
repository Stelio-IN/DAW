import { confirmAction } from '../services/alerts';
import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { adminFetch } from '../services/adminFetch';

const LABELS = { NOT_RECORDED: 'Não registado', PENDING: 'Pendente', PREPARING: 'Em preparação', SHIPPED: 'Enviado', DELIVERED: 'Entregue', CANCELLED: 'Cancelado' };
const NEXT = { NOT_RECORDED: ['PENDING'], PENDING: ['PREPARING', 'CANCELLED'], PREPARING: ['SHIPPED', 'CANCELLED'], SHIPPED: ['DELIVERED', 'CANCELLED'], DELIVERED: [], CANCELLED: [] };

export default function OrderFulfillment({ orderId }) {
  const [info, setInfo] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [reload, setReload] = useState(0);
  const url = `http://localhost:3005/api/admin/orders/${encodeURIComponent(orderId)}/fulfillment`;
  useEffect(() => {
    const controller = new AbortController();
    setInfo(null);
    setError('');
    adminFetch(url, { signal: controller.signal }).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Falha ao consultar entrega.');
      if (!controller.signal.aborted) setInfo(data);
    }).catch(err => { if (!controller.signal.aborted) { console.error(err); setError(err.message); } });
    return () => controller.abort();
  }, [url, reload]);

  const update = async (status) => {
    if (status === 'CANCELLED' && !await confirmAction('Cancelar a entrega? Isto não altera pagamento nem devolve estoque automaticamente.')) return;
    setSaving(true);
    setError('');
    try {
      const response = await adminFetch(url, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Falha ao atualizar entrega.');
      setReload(value => value + 1);
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally { setSaving(false); }
  };

  return <div className="order-detail-card fulfillment-card">
    <h3>Preparação e entrega</h3>
    <p>Independente do estado de pagamento.</p>
    {error && <p role="alert" className="orders-feedback orders-feedback-error">{error}</p>}
    {!info && !error && <p role="status">A carregar estado...</p>}
    {info && <>
      <p>Estado: <strong>{LABELS[info.status] || info.status}</strong></p>
      <div className="fulfillment-actions">{(NEXT[info.status] || []).map(status => <button key={status} disabled={saving} onClick={() => update(status)}>{status === 'CANCELLED' ? 'Cancelar entrega' : status === 'PENDING' ? 'Iniciar acompanhamento' : `Marcar como ${LABELS[status].toLowerCase()}`}</button>)}</div>
      <h4>Histórico</h4>
      {info.history.length === 0 ? <p>Sem alterações registadas.</p> : <ul>{info.history.map((item, index) => <li key={index}><strong>{LABELS[item.new_status] || item.new_status}</strong><br />{new Date(item.changed_at).toLocaleString('pt-PT')} · {item.changed_by || 'Administrador'}</li>)}</ul>}
    </>}
  </div>;
}

OrderFulfillment.propTypes = { orderId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired };
