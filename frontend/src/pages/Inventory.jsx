import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import api from '../services/api';

const typeLabel = { IN: 'Entrada', OUT: 'Salida', ADJUSTMENT: 'Ajuste', RETURN: 'Devolución' };
const typeColor = {
  IN: 'bg-success/10 text-success', OUT: 'bg-danger/10 text-danger',
  ADJUSTMENT: 'bg-amber-500/10 text-amber-500', RETURN: 'bg-steel-500/10 text-steel-500 dark:text-steel-300',
};

export default function Inventory() {
  const [movements, setMovements] = useState([]);
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    api.get('/inventory/movements', { params: { pageSize: 40 } }).then(({ data }) => setMovements(data.data));
    api.get('/inventory/alerts').then(({ data }) => setAlerts(data));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">Inventario</h1>
        <p className="text-steel-500 dark:text-steel-300 text-sm">Historial de movimientos y alertas de stock</p>
      </div>

      {alerts.length > 0 && (
        <div className="panel p-5">
          <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
            <AlertTriangle size={15} className="text-danger" /> Alertas activas ({alerts.length})
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {alerts.map((a) => (
              <div key={a.productId} className="flex items-center justify-between border border-base-borderLight dark:border-base-border rounded-lg px-3 py-2 text-sm">
                <span className="truncate">{a.name}</span>
                <span className={`text-xs font-bold px-2 py-0.5 rounded ${a.severity === 'critical' ? 'bg-danger/10 text-danger' : 'bg-amber-500/10 text-amber-500'}`}>
                  {a.stock}/{a.minStock}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="panel overflow-hidden">
        <div className="px-5 py-4 border-b border-base-borderLight dark:border-base-border">
          <h3 className="font-semibold text-sm">Historial de movimientos</h3>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-steel-50 dark:bg-steel-700/30 text-left text-xs uppercase tracking-wide text-steel-500 dark:text-steel-300">
            <tr>
              <th className="px-4 py-3">Producto</th>
              <th className="px-4 py-3">Tipo</th>
              <th className="px-4 py-3 text-right">Cantidad</th>
              <th className="px-4 py-3">Motivo</th>
              <th className="px-4 py-3">Usuario</th>
              <th className="px-4 py-3">Fecha</th>
            </tr>
          </thead>
          <tbody>
            {movements.map((m) => (
              <tr key={m.id} className="border-t border-base-borderLight dark:border-base-border">
                <td className="px-4 py-3">
                  {m.product?.name} <span className="code-tag ml-1">{m.product?.sku}</span>
                </td>
                <td className="px-4 py-3">
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded ${typeColor[m.type]}`}>{typeLabel[m.type]}</span>
                </td>
                <td className="px-4 py-3 text-right tabular-nums font-medium">{m.quantity}</td>
                <td className="px-4 py-3 text-steel-500 dark:text-steel-300">{m.reason || '—'}</td>
                <td className="px-4 py-3">{m.user?.fullName}</td>
                <td className="px-4 py-3 text-steel-500 dark:text-steel-300">{new Date(m.createdAt).toLocaleString('es-MX')}</td>
              </tr>
            ))}
            {movements.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-steel-500 dark:text-steel-300">Sin movimientos registrados.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
