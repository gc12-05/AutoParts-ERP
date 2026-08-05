import { useEffect, useState } from 'react';
import { Line, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, Tooltip, Legend, Filler,
} from 'chart.js';
import { motion } from 'framer-motion';
import { DollarSign, TrendingUp, ShoppingBag, PackageX, AlertTriangle, Users, Truck } from 'lucide-react';
import api from '../services/api';
import KpiCard from '../components/KpiCard';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Tooltip, Legend, Filler);

const money = (n) => `$${Number(n || 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })}`;

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [series, setSeries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [{ data: s }, { data: c }] = await Promise.all([
          api.get('/dashboard/summary'),
          api.get('/dashboard/charts?days=30'),
        ]);
        setSummary(s);
        setSeries(c.series);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="h-64 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const labels = series.map((s) => s.date.slice(5));

  const salesChartData = {
    labels,
    datasets: [
      {
        label: 'Ventas',
        data: series.map((s) => s.sales),
        borderColor: '#F2A93B',
        backgroundColor: 'rgba(242,169,59,0.15)',
        fill: true,
        tension: 0.35,
        pointRadius: 0,
      },
      {
        label: 'Compras',
        data: series.map((s) => s.purchases),
        borderColor: '#3B4B5C',
        backgroundColor: 'rgba(59,75,92,0.08)',
        fill: true,
        tension: 0.35,
        pointRadius: 0,
      },
    ],
  };

  const profitChartData = {
    labels,
    datasets: [{ label: 'Ganancia', data: series.map((s) => s.profit), backgroundColor: '#3DB56A', borderRadius: 4 }],
  };

  const inventoryChartData = {
    labels,
    datasets: [
      { label: 'Entradas', data: series.map((s) => s.stockIn), backgroundColor: '#3DB56A', borderRadius: 4 },
      { label: 'Salidas', data: series.map((s) => s.stockOut), backgroundColor: '#E5484D', borderRadius: 4 },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } } },
    scales: { y: { grid: { color: 'rgba(128,128,128,0.1)' } }, x: { grid: { display: false } } },
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">Dashboard</h1>
        <p className="text-steel-500 dark:text-steel-300 text-sm">Resumen general del negocio</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard index={0} label="Ventas hoy" value={money(summary.salesToday.total)} sub={`${summary.salesToday.count} tickets`} icon={DollarSign} accent="amber" />
        <KpiCard index={1} label="Ventas del mes" value={money(summary.salesMonth.total)} sub={`${summary.salesMonth.count} tickets`} icon={TrendingUp} accent="success" />
        <KpiCard index={2} label="Ganancia del mes" value={money(summary.salesMonth.profit)} icon={ShoppingBag} accent="amber" />
        <KpiCard index={3} label="Compras del mes" value={money(summary.purchasesMonth.total)} icon={Truck} accent="steel" />
        <KpiCard index={4} label="Sin stock" value={summary.outOfStockCount} sub="productos agotados" icon={PackageX} accent="danger" />
        <KpiCard index={5} label="Stock bajo" value={summary.lowStockCount} sub="requieren reabasto" icon={AlertTriangle} accent="danger" />
        <KpiCard index={6} label="Clientes frecuentes" value={summary.frequentClients.length} icon={Users} accent="steel" />
      </div>

      {/* Gráficas */}
      <div className="grid lg:grid-cols-3 gap-4">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="panel p-5 lg:col-span-2">
          <h3 className="font-semibold text-sm mb-4">Ventas vs. Compras (30 días)</h3>
          <Line data={salesChartData} options={chartOptions} />
        </motion.div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="panel p-5">
          <h3 className="font-semibold text-sm mb-4">Ganancia diaria</h3>
          <Bar data={profitChartData} options={chartOptions} />
        </motion.div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="panel p-5">
          <h3 className="font-semibold text-sm mb-4">Movimiento de inventario</h3>
          <Bar data={inventoryChartData} options={chartOptions} />
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="panel p-5">
          <h3 className="font-semibold text-sm mb-4">Productos más vendidos</h3>
          <div className="space-y-3">
            {summary.topProducts.map((t, i) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded bg-steel-100 dark:bg-steel-700 text-[10px] font-bold flex items-center justify-center">
                    {i + 1}
                  </span>
                  <span>{t.product?.name || 'Producto eliminado'}</span>
                </div>
                <span className="font-semibold tabular-nums">{t.unitsSold} uds.</span>
              </div>
            ))}
            {summary.topProducts.length === 0 && (
              <p className="text-sm text-steel-500 dark:text-steel-300">Sin ventas registradas todavía.</p>
            )}
          </div>
        </motion.div>
      </div>

      {/* Alertas de stock bajo */}
      {summary.lowStockProducts.length > 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="panel p-5">
          <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
            <AlertTriangle size={15} className="text-danger" /> Alertas de inventario bajo
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {summary.lowStockProducts.map((p) => (
              <div key={p.id} className="flex items-center justify-between border border-base-borderLight dark:border-base-border rounded-lg px-3 py-2">
                <span className="text-sm truncate">{p.name}</span>
                <span className={`text-xs font-bold px-2 py-0.5 rounded ${p.stock === 0 ? 'bg-danger/10 text-danger' : 'bg-amber-500/10 text-amber-500'}`}>
                  {p.stock} / {p.minStock}
                </span>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
