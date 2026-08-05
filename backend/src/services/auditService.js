const prisma = require('../config/prisma');

/**
 * Registra una acción en la bitácora del sistema.
 * Se usa en controladores tras crear/editar/eliminar/loguear.
 */
async function logAction({ userId, action, entity, entityId, detail, ip }) {
  try {
    await prisma.auditLog.create({
      data: { userId, action, entity, entityId, detail, ip },
    });
  } catch (err) {
    // La bitácora nunca debe tumbar la operación principal
    console.error('No se pudo escribir en la bitácora:', err.message);
  }
}

module.exports = { logAction };
