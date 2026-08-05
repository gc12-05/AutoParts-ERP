import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Wrench, Eye, EyeOff, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      await login(username, password);
      toast.success('Bienvenido de vuelta');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Credenciales inválidas');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex bg-base-light dark:bg-base">
      {/* Panel de marca — signature: patrón de "engranaje/rejilla" sutil evocando taller */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-steel-900 items-center justify-center overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(45deg, #F2A93B 0, #F2A93B 1px, transparent 1px, transparent 16px)',
          }}
        />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative z-10 max-w-md px-10 text-center"
        >
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-400/30 mb-6">
            <Wrench className="text-amber-400" size={28} />
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">AutoParts ERP</h1>
          <p className="mt-3 text-steel-300 text-sm leading-relaxed">
            Control total de ventas, inventario, compras y clientes para tu empresa de autopartes,
            en un solo lugar.
          </p>
        </motion.div>
      </div>

      {/* Panel de formulario */}
      <div className="flex-1 flex items-center justify-center px-6">
        <motion.form
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          onSubmit={handleSubmit}
          className="w-full max-w-sm"
        >
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-9 h-9 rounded-lg bg-amber-500 flex items-center justify-center">
              <Wrench className="text-steel-900" size={18} />
            </div>
            <span className="font-bold text-lg">AutoParts ERP</span>
          </div>

          <h2 className="text-2xl font-bold mb-1">Iniciar sesión</h2>
          <p className="text-steel-500 dark:text-steel-300 text-sm mb-8">
            Ingresa tus credenciales para continuar
          </p>

          <div className="mb-4">
            <label className="label-field" htmlFor="username">Usuario o correo</label>
            <input
              id="username"
              className="input-field"
              placeholder="admin"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
            />
          </div>

          <div className="mb-6">
            <label className="label-field" htmlFor="password">Contraseña</label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                className="input-field pr-10"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-steel-500 hover:text-steel-900 dark:hover:text-white"
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn-primary w-full flex items-center justify-center gap-2" disabled={loading}>
            {loading && <Loader2 className="animate-spin" size={16} />}
            {loading ? 'Ingresando...' : 'Ingresar'}
          </button>

          <p className="text-xs text-steel-500 dark:text-steel-300 mt-6 text-center">
            Demo: <span className="code-tag">admin</span> / <span className="code-tag">Admin123!</span>
          </p>
        </motion.form>
      </div>
    </div>
  );
}
