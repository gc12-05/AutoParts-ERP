import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import Modal from '../components/Modal';

/**
 * Página CRUD genérica para catálogos simples.
 * @param {string} endpoint - ruta del API, ej. "/clients"
 * @param {string} title
 * @param {Array} fields - [{ key, label, type }]
 */
export default function CatalogPage({ endpoint, title, fields }) {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (q = '') => {
    setLoading(true);
    try {
      const { data } = await api.get(endpoint, { params: { search: q } });
      setItems(Array.isArray(data) ? data : data.data || []);
    } catch {
      toast.error(`No se pudo cargar: ${title}`);
    } finally {
      setLoading(false);
    }
  }, [endpoint, title]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const t = setTimeout(() => load(search), 300);
    return () => clearTimeout(t);
  }, [search, load]);

  function openCreate() {
    setEditing(null);
    setForm(Object.fromEntries(fields.map((f) => [f.key, ''])));
    setModalOpen(true);
  }

  function openEdit(item) {
    setEditing(item);
    setForm(Object.fromEntries(fields.map((f) => [f.key, item[f.key] ?? ''])));
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.put(`${endpoint}/${editing.id}`, form);
        toast.success('Actualizado correctamente');
      } else {
        await api.post(endpoint, form);
        toast.success('Creado correctamente');
      }
      setModalOpen(false);
      load(search);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al guardar');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">{title}</h1>
          <p className="text-steel-500 dark:text-steel-300 text-sm">Gestión de {title.toLowerCase()}</p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Nuevo
        </button>
      </div>

      <div className="relative max-w-sm">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-steel-500" />
        <input className="input-field pl-9" placeholder="Buscar..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className="panel overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-steel-50 dark:bg-steel-700/30 text-left text-xs uppercase tracking-wide text-steel-500 dark:text-steel-300">
            <tr>
              {fields.map((f) => <th key={f.key} className="px-4 py-3">{f.label}</th>)}
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-t border-base-borderLight dark:border-base-border hover:bg-steel-50/60 dark:hover:bg-steel-700/20">
                {fields.map((f) => <td key={f.key} className="px-4 py-3">{item[f.key] || '—'}</td>)}
                <td className="px-4 py-3 text-right">
                  <button onClick={() => openEdit(item)} className="text-steel-500 hover:text-amber-500 transition-colors">
                    <Pencil size={15} />
                  </button>
                </td>
              </tr>
            ))}
            {!loading && items.length === 0 && (
              <tr><td colSpan={fields.length + 1} className="px-4 py-10 text-center text-steel-500 dark:text-steel-300">Sin registros.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Editar ${title.toLowerCase()}` : `Nuevo registro`}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {fields.map((f) => (
            <div key={f.key}>
              <label className="label-field">{f.label}</label>
              <input
                required={f.required}
                type={f.type || 'text'}
                className="input-field"
                value={form[f.key] ?? ''}
                onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
              />
            </div>
          ))}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancelar</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Guardando...' : 'Guardar'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
