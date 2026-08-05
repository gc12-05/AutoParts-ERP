import { useEffect, useState, useCallback } from 'react';
import { Plus, KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import Modal from '../components/Modal';

const emptyForm = { fullName: '', email: '', username: '', password: '', roleId: '' };

export default function UsersAdmin() {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [resetModal, setResetModal] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data } = await api.get('/users');
    setUsers(data);
  }, []);

  useEffect(() => {
    load();
    api.get('/roles').then(({ data }) => setRoles(data));
  }, [load]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/users', form);
      toast.success('Usuario creado');
      setModalOpen(false);
      setForm(emptyForm);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error al crear usuario');
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(user) {
    try {
      await api.put(`/users/${user.id}`, { active: !user.active });
      toast.success(user.active ? 'Usuario desactivado' : 'Usuario activado');
      load();
    } catch {
      toast.error('No se pudo actualizar el usuario');
    }
  }

  async function handleResetPassword() {
    try {
      await api.patch(`/users/${resetModal.id}/password`, { newPassword });
      toast.success('Contraseña actualizada');
      setResetModal(null);
      setNewPassword('');
    } catch {
      toast.error('No se pudo restablecer la contraseña');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold">Usuarios</h1>
          <p className="text-steel-500 dark:text-steel-300 text-sm">Gestión de cuentas del sistema</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Nuevo usuario
        </button>
      </div>

      <div className="panel overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-steel-50 dark:bg-steel-700/30 text-left text-xs uppercase tracking-wide text-steel-500 dark:text-steel-300">
            <tr>
              <th className="px-4 py-3">Nombre</th>
              <th className="px-4 py-3">Usuario</th>
              <th className="px-4 py-3">Rol</th>
              <th className="px-4 py-3">Estatus</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t border-base-borderLight dark:border-base-border">
                <td className="px-4 py-3">{u.fullName}</td>
                <td className="px-4 py-3"><span className="code-tag">{u.username}</span></td>
                <td className="px-4 py-3">{u.role?.name}</td>
                <td className="px-4 py-3">
                  <button onClick={() => toggleActive(u)} className={`text-xs font-semibold px-2 py-0.5 rounded ${u.active ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'}`}>
                    {u.active ? 'Activo' : 'Inactivo'}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => setResetModal(u)} className="text-steel-500 hover:text-amber-500 flex items-center gap-1 text-xs ml-auto">
                    <KeyRound size={14} /> Restablecer clave
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Nuevo usuario">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-field">Nombre completo</label>
            <input required className="input-field" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          </div>
          <div>
            <label className="label-field">Correo</label>
            <input required type="email" className="input-field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <label className="label-field">Usuario</label>
            <input required className="input-field" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
          </div>
          <div>
            <label className="label-field">Contraseña temporal</label>
            <input required type="password" className="input-field" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <div>
            <label className="label-field">Rol</label>
            <select required className="input-field" value={form.roleId} onChange={(e) => setForm({ ...form, roleId: e.target.value })}>
              <option value="">Selecciona...</option>
              {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancelar</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Creando...' : 'Crear usuario'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!resetModal} onClose={() => setResetModal(null)} title={`Restablecer clave — ${resetModal?.fullName || ''}`}>
        <div className="space-y-4">
          <div>
            <label className="label-field">Nueva contraseña</label>
            <input type="password" className="input-field" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setResetModal(null)} className="btn-secondary">Cancelar</button>
            <button onClick={handleResetPassword} className="btn-primary">Guardar</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
