import CatalogPage from './CatalogPage';

export default function Brands() {
  return (
    <CatalogPage
      endpoint="/brands"
      title="Marcas"
      fields={[{ key: 'name', label: 'Nombre', required: true }]}
    />
  );
}
