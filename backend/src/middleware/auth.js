const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');

/**
 * Verifica el JWT y adjunta el usuario (con rol y permisos) a req.user
 */
async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;

    if (!token) {
      return res.status(401).json({ message: 'Token no proporcionado' });
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET);

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      include: { role: { include: { permissions: { include: { permission: true } } } } },
    });

    if (!user || !user.active) {
      return res.status(401).json({ message: 'Usuario inactivo o inexistente' });
    }

    req.user = {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      username: user.username,
      role: user.role.name,
      permissions: user.role.permissions.map((rp) => rp.permission.code),
    };

    next();
  } catch (err) {
    return res.status(401).json({ message: 'Token inválido o expirado' });
  }
}

/**
 * Middleware factory: exige uno o varios permisos (código granular, ej. "products.create")
 * Los Administradores tienen acceso total implícito.
 */
function requirePermission(...permissionCodes) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: 'No autenticado' });
    if (req.user.role === 'Administrador') return next();

    const hasPermission = permissionCodes.some((code) => req.user.permissions.includes(code));
    if (!hasPermission) {
      return res.status(403).json({ message: 'No tienes permiso para realizar esta acción' });
    }
    next();
  };
}

/**
 * Middleware factory: exige uno de los roles indicados
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: 'No autenticado' });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Rol insuficiente para esta acción' });
    }
    next();
  };
}

module.exports = { authenticate, requirePermission, requireRole };
