import { Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Sales from './pages/Sales';
import Purchases from './pages/Purchases';
import Quotes from './pages/Quotes';
import Invoicing from './pages/Invoicing';
import Clients from './pages/Clients';
import Suppliers from './pages/Suppliers';
import Brands from './pages/Brands';
import Categories from './pages/Categories';
import Inventory from './pages/Inventory';
import Reports from './pages/Reports';
import UsersAdmin from './pages/UsersAdmin';
import RolesAdmin from './pages/RolesAdmin';
import AppLayout from './layouts/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Dashboard />} />
        <Route path="/productos" element={<Products />} />
        <Route path="/ventas" element={<Sales />} />
        <Route path="/compras" element={<Purchases />} />
        <Route path="/cotizaciones" element={<Quotes />} />
        <Route path="/facturacion" element={<Invoicing />} />
        <Route path="/clientes" element={<Clients />} />
        <Route path="/proveedores" element={<Suppliers />} />
        <Route path="/marcas" element={<Brands />} />
        <Route path="/categorias" element={<Categories />} />
        <Route path="/inventario" element={<Inventory />} />
        <Route path="/reportes" element={<Reports />} />
        <Route
          path="/usuarios"
          element={
            <ProtectedRoute roles={['Administrador']}>
              <UsersAdmin />
            </ProtectedRoute>
          }
        />
        <Route
          path="/roles"
          element={
            <ProtectedRoute roles={['Administrador']}>
              <RolesAdmin />
            </ProtectedRoute>
          }
        />
      </Route>
    </Routes>
  );
}
