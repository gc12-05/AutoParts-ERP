import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Search, Trash2, ShoppingCart, ScanLine } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import Modal from '../components/Modal';
import BarcodeScanner from '../components/BarcodeScanner';

const money = (n) => `$${Number(n || 0).toFixed(2)}`;

export default function Sales() {
  const [search, setSearch] = useState('');
  const [results, setResults] = useState([]);
  const [cart, setCart] = useState([]);
  const [clients, setClients] = useState([]);
  const [clientId, setClientId] = useState('');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [history, setHistory] = useState([]);

  const loadHistory = useCallback(async () => {
    const { data } = await api.get('/sales', { params: { pageSize: 8 } });
    setHistory(data.data);
  }, []);

  useEffect(() => {
    api.get('/clients').then(({ data }) => setClients(data));
    loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    if (!search) return setResults([]);
    const t = setTimeout(async () => {
      const { data } = await api.get('/products', { params: { search, pageSize: 8 } });
      setResults(data.data);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  function addToCart(product) {
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) => (i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, { productId: product.id, name: product.name, sku: product.sku, unitPrice: Number(product.price), quantity: 1, stock: product.stock }];
    });
    setSearch('');
    setResults([]);
  }

  function updateQty(productId, qty) {
    setCart((prev) => prev.map((i) => (i.productId === productId ? { ...i, quantity: Math.max(1, qty) } : i)));
  }

  function removeItem(productId) {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  }

  const subtotal = cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const tax = subtotal * 0.16;
  const total = subtotal + tax;

  async function handleCheckout() {
    if (!cart.length) return toast.error('Agrega al menos un producto');
    setProcessing(true);
    try {
      await api.post('/sales', {
        clientId: clientId || null,
        items: cart.map((i) => ({ productId: i.productId, quantity: i.quantity, unitPrice: i.unitPrice })),
      });
      toast.success('Venta registrada correctamente');
      setCart([]);
      setClientId('');
      loadHistory();
    } catch (err) {
      toast.error(err.response?.data?.message || 'No se pudo procesar la venta');
    } finally {
      setProcessing(false);
    }
  }

  async function handleScan(code) {
    setScannerOpen(false);
    try {
      const { data } = await api.get(`/products/scan/${code}`);
      addToCart(data);
      toast.success(`${data.name} agregado`);
    } catch {
      toast.error('Producto no encontrado');
    }
  }

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      {/* Buscador + historial */}
      <div className="lg:col-span-2 space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold">Ventas</h1>
          <p className="text-steel-500 dark:text-steel-300 text-sm">Registra una nueva venta</p>
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-steel-500" />
            <input
              className="input-field pl-9"
              placeholder="Buscar producto por nombre o SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {results.length > 0 && (
              <div className="absolute z-10 mt-1 w-full panel max-h-72 overflow-y-auto">
                {results.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => addToCart(p)}
                    className="w-full flex items-center justify-between px-4 py-2.5 text-sm hover:bg-steel-50 dark:hover:bg-steel-700/40 text-left"
                  >
                    <div>
                      <p className="font-medium">{p.name}</p>
                      <p className="text-xs text-steel-500 dark:text-steel-300">
                        <span className="code-tag">{p.sku}</span> · Stock: {p.stock}
                      </p>
                    </div>
                    <span className="font-semibold">{money(p.price)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button onClick={() => setScannerOpen(true)} className="btn-secondary flex items-center gap-2 shrink-0">
            <ScanLine size={16} /> Escanear
          </button>
        </div>

        <div className="panel p-5">
          <h3 className="font-semibold text-sm mb-4">Últimas ventas</h3>
          <div className="space-y-2">
            {history.map((s) => (
              <div key={s.id} className="flex items-center justify-between text-sm border-b border-base-borderLight dark:border-base-border last:border-0 pb-2 last:pb-0">
                <div>
                  <span className="code-tag">{s.folio}</span>{' '}
                  <span className="text-steel-500 dark:text-steel-300 ml-1">{s.client?.name || 'Público general'}</span>
                </div>
                <span className="font-semibold">{money(s.total)}</span>
              </div>
            ))}
            {history.length === 0 && <p className="text-sm text-steel-500 dark:text-steel-300">Sin ventas registradas todavía.</p>}
          </div>
        </div>
      </div>

      {/* Carrito */}
      <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="panel p-5 h-fit sticky top-0">
        <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
          <ShoppingCart size={16} /> Carrito
        </h3>

        <div className="mb-4">
          <label className="label-field">Cliente (opcional)</label>
          <select className="input-field" value={clientId} onChange={(e) => setClientId(e.target.value)}>
            <option value="">Público general</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        <div className="space-y-3 max-h-80 overflow-y-auto mb-4">
          {cart.map((item) => (
            <div key={item.productId} className="flex items-center gap-2 text-sm">
              <div className="flex-1 min-w-0">
                <p className="truncate font-medium">{item.name}</p>
                <p className="text-xs text-steel-500 dark:text-steel-300">{money(item.unitPrice)} c/u</p>
              </div>
              <input
                type="number"
                min={1}
                max={item.stock}
                value={item.quantity}
                onChange={(e) => updateQty(item.productId, Number(e.target.value))}
                className="w-14 input-field px-2 py-1 text-center"
              />
              <button onClick={() => removeItem(item.productId)} className="text-danger hover:opacity-70">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          {cart.length === 0 && <p className="text-sm text-steel-500 dark:text-steel-300 text-center py-6">Carrito vacío</p>}
        </div>

        <div className="border-t border-base-borderLight dark:border-base-border pt-3 space-y-1 text-sm">
          <div className="flex justify-between text-steel-500 dark:text-steel-300"><span>Subtotal</span><span>{money(subtotal)}</span></div>
          <div className="flex justify-between text-steel-500 dark:text-steel-300"><span>IVA (16%)</span><span>{money(tax)}</span></div>
          <div className="flex justify-between font-bold text-base pt-1"><span>Total</span><span>{money(total)}</span></div>
        </div>

        <button onClick={handleCheckout} disabled={processing || !cart.length} className="btn-primary w-full mt-4">
          {processing ? 'Procesando...' : 'Cobrar venta'}
        </button>
      </motion.div>

      <Modal open={scannerOpen} onClose={() => setScannerOpen(false)} title="Escanear producto">
        {scannerOpen && <BarcodeScanner onDetected={handleScan} onClose={() => setScannerOpen(false)} />}
      </Modal>
    </div>
  );
}
