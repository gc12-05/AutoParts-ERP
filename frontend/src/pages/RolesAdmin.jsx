import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function RolesAdmin() {
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [saving, setSaving] = useState(null);

  useEffect(() => {
    api.get('/roles').then(({ data }) => setRoles(data));
    api.get('/roles/permissions/all').then(({ data }) => setPermissions(data));
  }, []);

  function isChecked(role, permissionId) {
    return role.permissions.some((rp) => rp.permission.id === permissionId);
  }

  function togglePermission(role, permissionId) {
    setRoles((prev) =>
      prev.map((r) => {
        if (r.id !== role.id) return r;
        const has = isChecked(r, permissionId);
        return {
          ...r,
          permissions: has
            ? r.permissions.filter((rp) => rp.permission.id !== permissionId)
            : [...r.permissions, { permission: permissions.find((p) => p.id === permissionId) }],
        };
      })
    );
  }

  async function savePermissions(role) {
    setSaving(role.id);
    try {
      const permissionIds = role.permissions.map((rp) => rp.permission.id);
      await api.put(`/roles/${role.id}/permissions`, { permissionIds });
      toast.success(`Permisos de "${role.name}" actualizados`);
    } catch {
      toast.error('No se pudieron guardar los permisos');
    } finally {
      setSaving(null);
    }
  }

  const modules = [...new Set(permissions.map((p) => p.module))];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">Roles y permisos</h1>
        <p className="text-steel-500 dark:text-steel-300 text-sm">Configura el acceso granular por rol (Administrador tiene acceso total)</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {roles.map((role) => (
          <div key={role.id} className="panel p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold">{role.name}</h3>
              {role.name !== 'Administrador' && (
                <button onClick={() => savePermissions(role)} disabled={saving === role.id} className="btn-primary text-xs px-3 py-1.5">
                  {saving === role.id ? 'Guardando...' : 'Guardar'}
                </button>
              )}
            </div>

            {role.name === 'Administrador' ? (
              <p className="text-sm text-steel-500 dark:text-steel-300">Este rol tiene acceso completo a todos los módulos por diseño.</p>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {modules.map((mod) => (
                  <div key={mod}>
                    <p className="text-xs font-semibold uppercase text-steel-500 dark:text-steel-300 mb-1.5">{mod}</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {permissions.filter((p) => p.module === mod).map((p) => (
                        <label key={p.id} className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={isChecked(role, p.id)}
                            onChange={() => togglePermission(role, p.id)}
                            className="accent-amber-500"
                          />
                          {p.code}
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
