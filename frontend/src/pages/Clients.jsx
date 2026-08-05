import CatalogPage from './CatalogPage';

export default function Clients() {
  return (
    <CatalogPage
      endpoint="/clients"
      title="Clientes"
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
