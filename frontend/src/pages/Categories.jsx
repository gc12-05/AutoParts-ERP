import CatalogPage from './CatalogPage';

export default function Categories() {
  return (
    <CatalogPage
      endpoint="/categories"
      title="Categorías"
      fields={[{ key: 'name', label: 'Nombre', required: true }]}
    />
  );
}
