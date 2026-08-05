import { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, PackageCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import Modal from '../components/Modal';

const money = (n) => `$${Number(n || 0).toFixed(2)}`;

const statusLabel = { PENDING: 'Pendiente', RECEIVED: 'Recibida', CANCELLED: 'Cancelada' };
const statusColor = { PENDING: 'bg-amber-500/10 text-amber-500', RECEIVED: 'bg-success/10 text-success', CANCELLED: 'bg-danger/10 text-danger' };

export default function Purchases() {
  const [purchases, setPurchases] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [supplierId, setSupplierId] = useState('');
  const [items, setItems] = useState([]);
  const [productId, setProductId] = useState('');
  const [qty, setQty] = useState(1);
  const [cost, setCost] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data } = await api.get('/purchases');
    setPurchases(data.data);
  }, []);

  useEffect(() => {
    load();
    api.get('/suppliers').then(({ data }) => setSuppliers(data));
    api.get('/products', { params: { pageSize: 200 } }).then(({ data }) => setProducts(data.data));
  }, [load]);

  function addItem() {
    const product = products.find((p) => p.id === Number(productId));
    if (!product || !qty || !cost) return toast.error('Completa producto, cantidad y costo');
    setItems((prev) => [...prev, { productId: product.id, name: product.name, quantity: Number(qty), unitCost: Number(cost) }]);
    setProductId(''); setQty(1); setCost('');
  }

  const total = items.reduce((s, i) => s + i.quantity * i.unitCost, 0);

  async function handleSubmit() {
    if (!supplierId || !items.length) return toast.error('Selecciona proveedor y agrega productos');
    setSaving(true);
    try {
      await api.post('/purchases', { supplierId, items, receiveNow: true });
      toast.success('Compra registrada y stock actualizado');
      setModalOpen(false);
      setItems([]); setSupplierId('');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al registrar la compra');
    } finally {
      setSaving(false);
    }
  }

  async function handleReceive(id) {
    try {
      await api.patch(`/purchases/${id}/receive`);
      toast.success('Compra recibida, stock actualizado');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al recibir la compra');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold">Compras</h1>
          <p className="text-steel-500 dark:text-steel-300 text-sm">Órdenes de compra a proveedores</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Nueva compra
        </button>
      </div>

      <div className="panel overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-steel-50 dark:bg-steel-700/30 text-left text-xs uppercase tracking-wide text-steel-500 dark:text-steel-300">
            <tr>
              <th className="px-4 py-3">Folio</th>
              <th className="px-4 py-3">Proveedor</th>
              <th className="px-4 py-3">Fecha</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3">Estatus</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {purchases.map((p) => (
              <tr key={p.id} className="border-t border-base-borderLight dark:border-base-border">
                <td className="px-4 py-3"><span className="code-tag">{p.folio}</span></td>
                <td className="px-4 py-3">{p.supplier?.name}</td>
                <td className="px-4 py-3 text-steel-500 dark:text-steel-300">{new Date(p.createdAt).toLocaleDateString('es-MX')}</td>
                <td className="px-4 py-3 text-right font-medium">{money(p.total)}</td>
                <td className="px-4 py-3"><span className={`text-xs font-semibold px-2 py-0.5 rounded ${statusColor[p.status]}`}>{statusLabel[p.status]}</span></td>
                <td className="px-4 py-3 text-right">
                  {p.status === 'PENDING' && (
                    <button onClick={() => handleReceive(p.id)} className="text-steel-500 hover:text-success flex items-center gap-1 text-xs">
                      <PackageCheck size={14} /> Recibir
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {purchases.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-steel-500 dark:text-steel-300">Sin compras registradas.</td></tr>}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Nueva orden de compra" wide>
        <div className="space-y-4">
          <div>
            <label className="label-field">Proveedor</label>
            <select className="input-field" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
              <option value="">Selecciona...</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-4 gap-2 items-end">
            <div className="col-span-2">
              <label className="label-field">Producto</label>
              <select className="input-field" value={productId} onChange={(e) => setProductId(e.target.value)}>
                <option value="">Selecciona...</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label-field">Cantidad</label>
              <input type="number" min={1} className="input-field" value={qty} onChange={(e) => setQty(e.target.value)} />
            </div>
            <div>
              <label className="label-field">Costo unitario</label>
              <input type="number" step="0.01" className="input-field" value={cost} onChange={(e) => setCost(e.target.value)} />
            </div>
          </div>
          <button onClick={addItem} className="btn-secondary text-sm">Agregar producto</button>

          <div className="space-y-2">
            {items.map((i, idx) => (
              <div key={idx} className="flex items-center justify-between text-sm border-b border-base-borderLight dark:border-base-border pb-2">
                <span>{i.name} × {i.quantity}</span>
                <div className="flex items-center gap-3">
                  <span className="font-medium">{money(i.quantity * i.unitCost)}</span>
                  <button onClick={() => setItems((prev) => prev.filter((_, j) => j !== idx))} className="text-danger"><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-between font-bold pt-2">
            <span>Total</span><span>{money(total)}</span>
          </div>

          <div className="flex justify-end gap-2">
            <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancelar</button>
            <button onClick={handleSubmit} disabled={saving} className="btn-primary">{saving ? 'Guardando...' : 'Registrar compra'}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
