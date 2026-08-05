import { motion } from 'framer-motion';

export default function KpiCard({ label, value, sub, icon: Icon, accent = 'amber', index = 0 }) {
  const accentClasses = {
    amber: 'bg-amber-500/10 text-amber-500 dark:text-amber-400',
    success: 'bg-success/10 text-success',
    danger: 'bg-danger/10 text-danger',
    steel: 'bg-steel-500/10 text-steel-500 dark:text-steel-300',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className="panel p-5"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-steel-500 dark:text-steel-300 uppercase tracking-wide">{label}</p>
          <p className="text-2xl font-extrabold mt-1.5 tabular-nums">{value}</p>
          {sub && <p className="text-xs text-steel-500 dark:text-steel-300 mt-1">{sub}</p>}
        </div>
        {Icon && (
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${accentClasses[accent]}`}>
            <Icon size={18} />
          </div>
        )}
      </div>
    </motion.div>
  );
}
