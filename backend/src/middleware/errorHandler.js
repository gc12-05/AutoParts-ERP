/* eslint-disable no-unused-vars */
function notFound(req, res, next) {
  res.status(404).json({ message: `Ruta no encontrada: ${req.method} ${req.originalUrl}` });
}

function errorHandler(err, req, res, next) {
  console.error(err);

  if (err.code === 'P2002') {
    // Prisma unique constraint
    return res.status(409).json({ message: `Ya existe un registro con ese ${err.meta?.target?.join(', ')}` });
  }
  if (err.code === 'P2025') {
    return res.status(404).json({ message: 'Registro no encontrado' });
  }

  const status = err.status || 500;
  res.status(status).json({
    message: err.message || 'Error interno del servidor',
  });
}

module.exports = { notFound, errorHandler };
