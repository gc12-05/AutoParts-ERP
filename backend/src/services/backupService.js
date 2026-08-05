const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');
const cron = require('node-cron');

/**
 * Ejecuta pg_dump para respaldar la base de datos completa.
 * Requiere que pg_dump esté disponible en el contenedor/servidor
 * (la imagen Docker oficial de postgres lo incluye).
 */
function runBackup() {
  const backupDir = path.resolve(process.env.BACKUP_DIR || './backups');
  fs.mkdirSync(backupDir, { recursive: true });

  const fileName = `backup_${new Date().toISOString().replace(/[:.]/g, '-')}.sql`;
  const filePath = path.join(backupDir, fileName);

  const dbUrl = process.env.DATABASE_URL;
  const cmd = `pg_dump "${dbUrl}" > "${filePath}"`;

  exec(cmd, (error) => {
    if (error) {
      console.error('[Backup] Error al generar respaldo:', error.message);
    } else {
      console.log(`[Backup] Respaldo generado: ${filePath}`);
    }
  });
}

/** Programa el respaldo automático según el cron definido en .env (por defecto 3am diario) */
function scheduleBackups() {
  const expression = process.env.BACKUP_CRON || '0 3 * * *';
  cron.schedule(expression, runBackup);
  console.log(`[Backup] Respaldos automáticos programados: "${expression}"`);
}

module.exports = { runBackup, scheduleBackups };
