import { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, FileDown } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import Modal from '../components/Modal';

const money = (n) => `$${Number(n || 0).toFixed(2)}`;

export default function Quotes() {
  const [quotes, setQuotes] = useState([]);
  const [clients, setClients] = useState([]);
  const [products, setProducts] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [clientId, setClientId] = useState('');
  const [items, setItems] = useState([]);
  const [productId, setProductId] = useState('');
  const [qty, setQty] = useState(1);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data } = await api.get('/quotes');
    setQuotes(data);
  }, []);

  useEffect(() => {
    load();
    api.get('/clients').then(({ data }) => setClients(data));
    api.get('/products', { params: { pageSize: 200 } }).then(({ data }) => setProducts(data.data));
  }, [load]);

  function addItem() {
    const product = products.find((p) => p.id === Number(productId));
    if (!product || !qty) return toast.error('Selecciona producto y cantidad');
    setItems((prev) => [...prev, { productId: product.id, name: product.name, quantity: Number(qty), unitPrice: Number(product.price) }]);
    setProductId(''); setQty(1);
  }

  const subtotal = items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  const tax = subtotal * 0.16;

  async function handleSubmit() {
    if (!clientId || !items.length) return toast.error('Selecciona cliente y agrega productos');
    setSaving(true);
    try {
      await api.post('/quotes', { clientId, items });
      toast.success('Cotización creada');
      setModalOpen(false);
      setItems([]); setClientId('');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al crear la cotización');
    } finally {
      setSaving(false);
    }
  }

  async function handleGeneratePdf(id) {
    try {
      const { data } = await api.post(`/quotes/${id}/pdf`);
      window.open(data.pdfUrl, '_blank');
      load();
    } catch {
      toast.error('No se pudo generar el PDF');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold">Cotizaciones</h1>
          <p className="text-steel-500 dark:text-steel-300 text-sm">Genera cotizaciones en PDF para tus clientes</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Nueva cotización
        </button>
      </div>

      <div className="panel overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-steel-50 dark:bg-steel-700/30 text-left text-xs uppercase tracking-wide text-steel-500 dark:text-steel-300">
            <tr>
              <th className="px-4 py-3">Folio</th>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3">Estatus</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {quotes.map((q) => (
              <tr key={q.id} className="border-t border-base-borderLight dark:border-base-border">
                <td className="px-4 py-3"><span className="code-tag">{q.folio}</span></td>
                <td className="px-4 py-3">{q.client?.name}</td>
                <td className="px-4 py-3 text-right font-medium">{money(q.total)}</td>
                <td className="px-4 py-3 text-xs text-steel-500 dark:text-steel-300">{q.status}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => handleGeneratePdf(q.id)} className="text-steel-500 hover:text-amber-500 flex items-center gap-1 text-xs">
                    <FileDown size={14} /> PDF
                  </button>
                </td>
              </tr>
            ))}
            {quotes.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-steel-500 dark:text-steel-300">Sin cotizaciones.</td></tr>}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Nueva cotización" wide>
        <div className="space-y-4">
          <div>
            <label className="label-field">Cliente</label>
            <select className="input-field" value={clientId} onChange={(e) => setClientId(e.target.value)}>
              <option value="">Selecciona...</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2 items-end">
            <div className="col-span-2">
              <label className="label-field">Producto</label>
              <select className="input-field" value={productId} onChange={(e) => setProductId(e.target.value)}>
                <option value="">Selecciona...</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name} — {money(p.price)}</option>)}
              </select>
            </div>
            <div>
              <label className="label-field">Cantidad</label>
              <input type="number" min={1} className="input-field" value={qty} onChange={(e) => setQty(e.target.value)} />
            </div>
          </div>
          <button onClick={addItem} className="btn-secondary text-sm">Agregar producto</button>

          <div className="space-y-2">
            {items.map((i, idx) => (
              <div key={idx} className="flex items-center justify-between text-sm border-b border-base-borderLight dark:border-base-border pb-2">
                <span>{i.name} × {i.quantity}</span>
                <div className="flex items-center gap-3">
                  <span className="font-medium">{money(i.quantity * i.unitPrice)}</span>
                  <button onClick={() => setItems((prev) => prev.filter((_, j) => j !== idx))} className="text-danger"><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
          </div>

          <div className="text-sm space-y-1">
            <div className="flex justify-between text-steel-500 dark:text-steel-300"><span>Subtotal</span><span>{money(subtotal)}</span></div>
            <div className="flex justify-between font-bold"><span>Total con IVA</span><span>{money(subtotal + tax)}</span></div>
          </div>

          <div className="flex justify-end gap-2">
            <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancelar</button>
            <button onClick={handleSubmit} disabled={saving} className="btn-primary">{saving ? 'Guardando...' : 'Crear cotización'}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
