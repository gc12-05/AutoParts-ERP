import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, ScanLine, Pencil, ImageOff, QrCode } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import Modal from '../components/Modal';
import BarcodeScanner from '../components/BarcodeScanner';
import { useAuth } from '../context/AuthContext';

const emptyForm = {
  name: '', model: '', sku: '', barcode: '', brandId: '', categoryId: '',
  cost: '', price: '', stock: '', minStock: '5', warehouseZone: '',
};

export default function Products() {
  const { hasPermission } = useAuth();
  const [products, setProducts] = useState([]);
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [photo, setPhoto] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadProducts = useCallback(async (q = '') => {
    setLoading(true);
    try {
      const { data } = await api.get('/products', { params: { search: q, pageSize: 50 } });
      setProducts(data.data);
    } catch {
      toast.error('No se pudieron cargar los productos');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
    api.get('/brands').then(({ data }) => setBrands(data));
    api.get('/categories').then(({ data }) => setCategories(data));
  }, [loadProducts]);

  useEffect(() => {
    const t = setTimeout(() => loadProducts(search), 350);
    return () => clearTimeout(t);
  }, [search, loadProducts]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setPhoto(null);
    setModalOpen(true);
  }

  function openEdit(p) {
    setEditing(p);
    setForm({
      name: p.name, model: p.model || '', sku: p.sku, barcode: p.barcode || '',
      brandId: p.brandId, categoryId: p.categoryId, cost: p.cost, price: p.price,
      stock: p.stock, minStock: p.minStock, warehouseZone: p.warehouseZone || '',
    });
    setPhoto(null);
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (photo) fd.append('photo', photo);

      if (editing) {
        await api.put(`/products/${editing.id}`, fd);
        toast.success('Producto actualizado');
      } else {
        await api.post('/products', fd);
        toast.success('Producto creado, código QR generado');
      }
      setModalOpen(false);
      loadProducts(search);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al guardar el producto');
    } finally {
      setSaving(false);
    }
  }

  async function handleScan(code) {
    setScannerOpen(false);
    try {
      const { data } = await api.get(`/products/scan/${code}`);
      toast.success(`Encontrado: ${data.name}`);
      openEdit(data);
    } catch {
      toast.error('Ningún producto coincide con ese código');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Productos</h1>
          <p className="text-steel-500 dark:text-steel-300 text-sm">Catálogo, inventario y códigos</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setScannerOpen(true)} className="btn-secondary flex items-center gap-2">
            <ScanLine size={16} /> Escanear
          </button>
          {hasPermission('products.create') && (
            <button onClick={openCreate} className="btn-primary flex items-center gap-2">
              <Plus size={16} /> Nuevo producto
            </button>
          )}
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-steel-500" />
        <input
          className="input-field pl-9"
          placeholder="Buscar por nombre, SKU, modelo o código..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="panel overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-steel-50 dark:bg-steel-700/30 text-left text-xs uppercase tracking-wide text-steel-500 dark:text-steel-300">
            <tr>
              <th className="px-4 py-3">Producto</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Marca / Categoría</th>
              <th className="px-4 py-3 text-right">Costo</th>
              <th className="px-4 py-3 text-right">Precio</th>
              <th className="px-4 py-3 text-right">Stock</th>
              <th className="px-4 py-3">Ubicación</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <motion.tr
                key={p.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="border-t border-base-borderLight dark:border-base-border hover:bg-steel-50/60 dark:hover:bg-steel-700/20"
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {p.photoUrl ? (
                      <img src={p.photoUrl} alt={p.name} className="w-9 h-9 rounded-lg object-cover" />
                    ) : (
                      <div className="w-9 h-9 rounded-lg bg-steel-100 dark:bg-steel-700 flex items-center justify-center">
                        <ImageOff size={14} className="text-steel-500" />
                      </div>
                    )}
                    <div>
                      <p className="font-medium">{p.name}</p>
                      {p.model && <p className="text-xs text-steel-500 dark:text-steel-300">{p.model}</p>}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3"><span className="code-tag">{p.sku}</span></td>
                <td className="px-4 py-3 text-steel-600 dark:text-steel-300">
                  {p.brand?.name} · {p.category?.name}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">${Number(p.cost).toFixed(2)}</td>
                <td className="px-4 py-3 text-right tabular-nums font-medium">${Number(p.price).toFixed(2)}</td>
                <td className="px-4 py-3 text-right">
                  <span className={`font-semibold tabular-nums ${p.stock <= p.minStock ? 'text-danger' : ''}`}>
                    {p.stock}
                  </span>
                </td>
                <td className="px-4 py-3 text-steel-500 dark:text-steel-300">{p.warehouseZone || '—'}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => openEdit(p)} className="text-steel-500 hover:text-amber-500 transition-colors">
                    <Pencil size={15} />
                  </button>
                </td>
              </motion.tr>
            ))}
            {!loading && products.length === 0 && (
              <tr><td colSpan={8} className="px-4 py-10 text-center text-steel-500 dark:text-steel-300">Sin productos encontrados.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal formulario */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Editar producto' : 'Nuevo producto'} wide>
        <form onSubmit={handleSubmit} className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="label-field">Nombre</label>
            <input required className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="label-field">Modelo compatible</label>
            <input className="input-field" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />
          </div>
          <div>
            <label className="label-field">SKU (código interno)</label>
            <input required disabled={!!editing} className="input-field font-mono" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
          </div>
          <div>
            <label className="label-field">Código de barras</label>
            <input className="input-field font-mono" value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} />
          </div>
          <div>
            <label className="label-field">Ubicación en almacén</label>
            <input className="input-field" placeholder="A-01-1" value={form.warehouseZone} onChange={(e) => setForm({ ...form, warehouseZone: e.target.value })} />
          </div>
          <div>
            <label className="label-field">Marca</label>
            <select required className="input-field" value={form.brandId} onChange={(e) => setForm({ ...form, brandId: e.target.value })}>
              <option value="">Selecciona...</option>
              {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label-field">Categoría</label>
            <select required className="input-field" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
              <option value="">Selecciona...</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label-field">Costo</label>
            <input required type="number" step="0.01" className="input-field" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} />
          </div>
          <div>
            <label className="label-field">Precio de venta</label>
            <input required type="number" step="0.01" className="input-field" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
          </div>
          <div>
            <label className="label-field">Stock inicial</label>
            <input type="number" disabled={!!editing} className="input-field" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
          </div>
          <div>
            <label className="label-field">Stock mínimo</label>
            <input type="number" className="input-field" value={form.minStock} onChange={(e) => setForm({ ...form, minStock: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <label className="label-field">Fotografía</label>
            <input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files[0])} className="text-sm" />
          </div>

          {editing && (
            <div className="sm:col-span-2 flex items-center gap-2 text-xs text-steel-500 dark:text-steel-300 bg-steel-50 dark:bg-steel-700/30 rounded-lg px-3 py-2">
              <QrCode size={14} /> El código QR se generó automáticamente a partir del SKU al crear el producto.
            </div>
          )}

          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancelar</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Guardando...' : 'Guardar producto'}</button>
          </div>
        </form>
      </Modal>

      {/* Modal escáner */}
      <Modal open={scannerOpen} onClose={() => setScannerOpen(false)} title="Escanear QR o código de barras">
        {scannerOpen && <BarcodeScanner onDetected={handleScan} onClose={() => setScannerOpen(false)} />}
      </Modal>
    </div>
  );
}
