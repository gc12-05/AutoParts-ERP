const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

const PERMISSIONS = [
  ['products.create', 'Productos'], ['products.update', 'Productos'], ['products.delete', 'Productos'],
  ['inventory.adjust', 'Inventario'],
  ['sales.create', 'Ventas'], ['sales.cancel', 'Ventas'],
  ['purchases.create', 'Compras'], ['purchases.receive', 'Compras'],
  ['quotes.create', 'Cotizaciones'],
  ['invoices.create', 'Facturación'],
  ['clients.create', 'Clientes'], ['clients.update', 'Clientes'], ['clients.delete', 'Clientes'],
  ['suppliers.create', 'Proveedores'], ['suppliers.update', 'Proveedores'], ['suppliers.delete', 'Proveedores'],
  ['brands.create', 'Marcas'], ['brands.update', 'Marcas'], ['brands.delete', 'Marcas'],
  ['categories.create', 'Categorías'], ['categories.update', 'Categorías'], ['categories.delete', 'Categorías'],
  ['reports.export', 'Reportes'],
];

const ROLE_PERMISSIONS = {
  Administrador: PERMISSIONS.map((p) => p[0]), // todos
  Gerente: PERMISSIONS.map((p) => p[0]).filter((c) => !c.startsWith('brands') || true), // casi todos (menos gestión de usuarios, ya restringida por rol)
  Vendedor: ['sales.create', 'quotes.create', 'invoices.create', 'clients.create', 'clients.update'],
  Almacenista: ['products.create', 'products.update', 'inventory.adjust', 'purchases.create', 'purchases.receive'],
};

async function main() {
  console.log('🌱 Sembrando base de datos...');

  // Permisos
  const permissionRecords = {};
  for (const [code, module] of PERMISSIONS) {
    const p = await prisma.permission.upsert({
      where: { code },
      update: {},
      create: { code, module },
    });
    permissionRecords[code] = p;
  }

  // Roles
  const roleNames = ['Administrador', 'Gerente', 'Vendedor', 'Almacenista'];
  const roleRecords = {};
  for (const name of roleNames) {
    const role = await prisma.role.upsert({ where: { name }, update: {}, create: { name } });
    roleRecords[name] = role;

    const codes = ROLE_PERMISSIONS[name] || [];
    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    await prisma.rolePermission.createMany({
      data: codes.map((code) => ({ roleId: role.id, permissionId: permissionRecords[code].id })),
      skipDuplicates: true,
    });
  }

  // Usuario administrador inicial
  const adminPassword = await bcrypt.hash('Admin123!', 12);
  await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      fullName: 'Administrador General',
      email: 'admin@autoparts.local',
      username: 'admin',
      passwordHash: adminPassword,
      roleId: roleRecords['Administrador'].id,
    },
  });

  // Catálogos demo
  const brand = await prisma.brand.upsert({ where: { name: 'Bosch' }, update: {}, create: { name: 'Bosch' } });
  const category = await prisma.category.upsert({ where: { name: 'Frenos' }, update: {}, create: { name: 'Frenos' } });

  await prisma.product.upsert({
    where: { sku: 'BR-0001' },
    update: {},
    create: {
      name: 'Balatas delanteras',
      model: 'Sentra 2018-2022',
      sku: 'BR-0001',
      barcode: '7501234567890',
      qrCode: 'BR-0001',
      brandId: brand.id,
      categoryId: category.id,
      cost: 250,
      price: 450,
      stock: 20,
      minStock: 5,
      warehouseZone: 'A-01-1',
    },
  });

  console.log('✅ Seed completado. Usuario: admin / Contraseña: Admin123!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
