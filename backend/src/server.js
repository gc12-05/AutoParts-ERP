require('dotenv').config();
const app = require('./app');
const { scheduleBackups } = require('./services/backupService');

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`🚀 AutoParts ERP API corriendo en http://localhost:${PORT}`);
  if (process.env.NODE_ENV === 'production') scheduleBackups();
});
