import CatalogPage from './CatalogPage';

export default function Suppliers() {
  return (
    <CatalogPage
      endpoint="/suppliers"
      title="Proveedores"
      fields={[
        { key: 'name', label: 'Nombre', required: true },
        { key: 'rfc', label: 'RFC' },
        { key: 'email', label: 'Correo', type: 'email' },
        { key: 'phone', label: 'Teléfono' },
        { key: 'address', label: 'Dirección' },
      ]}
    />
  );
}
