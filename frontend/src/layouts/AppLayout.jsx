import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Users, Truck, Package, Tag, Layers, Boxes, ShoppingCart,
  Receipt, FileText, FileSpreadsheet, UserCog, ShieldCheck, BarChart3,
  Wrench, Moon, Sun, LogOut, Search, ChevronDown,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const NAV_GROUPS = [
  {
    label: 'Operación',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/ventas', label: 'Ventas', icon: ShoppingCart },
      { to: '/cotizaciones', label: 'Cotizaciones', icon: FileText },
      { to: '/facturacion', label: 'Facturación', icon: Receipt },
      { to: '/compras', label: 'Compras', icon: Truck },
      { to: '/inventario', label: 'Inventario', icon: Boxes },
    ],
  },
  {
    label: 'Catálogos',
    items: [
      { to: '/productos', label: 'Productos', icon: Package },
      { to: '/marcas', label: 'Marcas', icon: Tag },
      { to: '/categorias', label: 'Categorías', icon: Layers },
      { to: '/clientes', label: 'Clientes', icon: Users },
      { to: '/proveedores', label: 'Proveedores', icon: Truck },
    ],
  },
  {
    label: 'Administración',
    items: [
      { to: '/usuarios', label: 'Usuarios', icon: UserCog, roles: ['Administrador'] },
      { to: '/roles', label: 'Roles y permisos', icon: ShieldCheck, roles: ['Administrador'] },
      { to: '/reportes', label: 'Reportes', icon: BarChart3 },
    ],
  },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const { dark, toggle } = useTheme();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="flex h-screen bg-base-light dark:bg-base overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 border-r border-base-borderLight dark:border-base-border flex flex-col bg-base-surfaceLight dark:bg-base-surface">
        <div className="h-16 flex items-center gap-2 px-5 border-b border-base-borderLight dark:border-base-border">
          <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center shrink-0">
            <Wrench className="text-steel-900" size={16} />
          </div>
          <span className="font-bold text-sm tracking-tight">AutoParts ERP</span>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
          {NAV_GROUPS.map((group) => {
            const items = group.items.filter((i) => !i.roles || i.roles.includes(user?.role));
            if (!items.length) return null;
            return (
              <div key={group.label}>
                <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-steel-500 dark:text-steel-300 mb-2">
                  {group.label}
                </p>
                <div className="space-y-0.5">
                  {items.map(({ to, label, icon: Icon, end }) => (
                    <NavLink
                      key={to}
                      to={to}
                      end={end}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                          isActive
                            ? 'bg-amber-500/10 text-amber-500 dark:text-amber-400'
                            : 'text-steel-700 dark:text-steel-300 hover:bg-steel-100 dark:hover:bg-steel-700/50'
                        }`
                      }
                    >
                      <Icon size={17} />
                      {label}
                    </NavLink>
                  ))}
                </div>
              </div>
            );
          })}
        </nav>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <header className="h-16 shrink-0 border-b border-base-borderLight dark:border-base-border flex items-center justify-between px-6 bg-base-surfaceLight dark:bg-base-surface">
          <div className="relative w-80 max-w-xs">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-steel-500" />
            <input
              placeholder="Buscar producto, SKU, cliente..."
              className="w-full bg-steel-100/70 dark:bg-steel-700/40 border-none rounded-lg pl-9 pr-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-400/50"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={toggle}
              className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-steel-100 dark:hover:bg-steel-700/50 transition-colors"
              aria-label="Cambiar tema"
            >
              {dark ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            <div className="relative">
              <button
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-2 pl-2 pr-1 py-1 rounded-lg hover:bg-steel-100 dark:hover:bg-steel-700/50 transition-colors"
              >
                <div className="w-7 h-7 rounded-full bg-amber-500 text-steel-900 flex items-center justify-center text-xs font-bold">
                  {user?.fullName?.[0]?.toUpperCase() || 'U'}
                </div>
                <div className="text-left leading-tight hidden sm:block">
                  <p className="text-xs font-semibold">{user?.fullName}</p>
                  <p className="text-[10px] text-steel-500 dark:text-steel-300">{user?.role}</p>
                </div>
                <ChevronDown size={14} className="text-steel-500" />
              </button>

              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="absolute right-0 mt-2 w-44 panel py-1 z-20"
                >
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-danger hover:bg-danger/10 transition-colors"
                  >
                    <LogOut size={15} /> Cerrar sesión
                  </button>
                </motion.div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
