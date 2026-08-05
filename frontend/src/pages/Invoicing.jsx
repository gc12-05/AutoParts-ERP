import { useEffect, useState, useCallback } from 'react';
import { Plus, FileDown } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import Modal from '../components/Modal';

const money = (n) => `$${Number(n || 0).toFixed(2)}`;

export default function Invoicing() {
  const [invoices, setInvoices] = useState([]);
  const [sales, setSales] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [saleId, setSaleId] = useState('');
  const [fiscalRegime, setFiscalRegime] = useState('');
  const [usoCfdi, setUsoCfdi] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data } = await api.get('/invoices');
    setInvoices(data);
  }, []);

  useEffect(() => {
    load();
    // Solo ventas con cliente asociado pueden facturarse
    api.get('/sales', { params: { pageSize: 100 } }).then(({ data }) => {
      setSales(data.data.filter((s) => s.clientId && s.status === 'COMPLETED'));
    });
  }, [load]);

  async function handleSubmit() {
    if (!saleId) return toast.error('Selecciona una venta');
    setSaving(true);
    try {
      await api.post('/invoices', { saleId, fiscalRegime, usoCfdi });
      toast.success('Factura generada');
      setModalOpen(false);
      setSaleId(''); setFiscalRegime(''); setUsoCfdi('');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al generar la factura');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold">Facturación</h1>
          <p className="text-steel-500 dark:text-steel-300 text-sm">Genera facturas a partir de ventas completadas</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Nueva factura
        </button>
      </div>

      <div className="panel overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-steel-50 dark:bg-steel-700/30 text-left text-xs uppercase tracking-wide text-steel-500 dark:text-steel-300">
            <tr>
              <th className="px-4 py-3">Folio</th>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3">Fecha</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((inv) => (
              <tr key={inv.id} className="border-t border-base-borderLight dark:border-base-border">
                <td className="px-4 py-3"><span className="code-tag">{inv.folio}</span></td>
                <td className="px-4 py-3">{inv.client?.name}</td>
                <td className="px-4 py-3 text-right font-medium">{money(inv.total)}</td>
                <td className="px-4 py-3 text-steel-500 dark:text-steel-300">{new Date(inv.createdAt).toLocaleDateString('es-MX')}</td>
                <td className="px-4 py-3 text-right">
                  {inv.pdfUrl && (
                    <a href={inv.pdfUrl} target="_blank" rel="noreferrer" className="text-steel-500 hover:text-amber-500 flex items-center gap-1 text-xs">
                      <FileDown size={14} /> PDF
                    </a>
                  )}
                </td>
              </tr>
            ))}
            {invoices.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-steel-500 dark:text-steel-300">Sin facturas generadas.</td></tr>}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Generar factura">
        <div className="space-y-4">
          <div>
            <label className="label-field">Venta a facturar</label>
            <select className="input-field" value={saleId} onChange={(e) => setSaleId(e.target.value)}>
              <option value="">Selecciona...</option>
              {sales.map((s) => (
                <option key={s.id} value={s.id}>{s.folio} — {s.client?.name} — {money(s.total)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-field">Régimen fiscal (opcional)</label>
            <input className="input-field" value={fiscalRegime} onChange={(e) => setFiscalRegime(e.target.value)} placeholder="Ej. 601 - General de Ley" />
          </div>
          <div>
            <label className="label-field">Uso de CFDI (opcional)</label>
            <input className="input-field" value={usoCfdi} onChange={(e) => setUsoCfdi(e.target.value)} placeholder="Ej. G03 - Gastos en general" />
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setModalOpen(false)} className="btn-secondary">Cancelar</button>
            <button onClick={handleSubmit} disabled={saving} className="btn-primary">{saving ? 'Generando...' : 'Generar factura'}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
