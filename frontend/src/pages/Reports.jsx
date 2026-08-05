import { motion } from 'framer-motion';
import { FileSpreadsheet, TrendingUp, Boxes, Truck } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

const REPORTS = [
  { key: 'sales', label: 'Reporte de ventas', desc: 'Folio, cliente, totales y ganancia por venta', icon: TrendingUp, endpoint: '/reports/sales/export' },
  { key: 'inventory', label: 'Reporte de inventario', desc: 'Stock, costos y precios actuales de todo el catálogo', icon: Boxes, endpoint: '/reports/inventory/export' },
  { key: 'purchases', label: 'Reporte de compras', desc: 'Órdenes de compra por proveedor y estatus', icon: Truck, endpoint: '/reports/purchases/export' },
];

export default function Reports() {
  async function handleExport(endpoint, key) {
    try {
      const res = await api.get(endpoint, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${key}_${Date.now()}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Archivo Excel descargado');
    } catch {
      toast.error('No se pudo generar el reporte');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">Reportes</h1>
        <p className="text-steel-500 dark:text-steel-300 text-sm">Exporta la información del sistema a Excel</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {REPORTS.map((r, i) => (
          <motion.div
            key={r.key}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="panel p-5 flex flex-col"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center mb-3">
              <r.icon size={18} />
            </div>
            <h3 className="font-semibold text-sm">{r.label}</h3>
            <p className="text-xs text-steel-500 dark:text-steel-300 mt-1 flex-1">{r.desc}</p>
            <button onClick={() => handleExport(r.endpoint, r.key)} className="btn-secondary text-sm mt-4 flex items-center justify-center gap-2">
              <FileSpreadsheet size={15} /> Exportar Excel
            </button>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
