const app = require('./app');
const { pool } = require('./config/database');
const env = require('./config/env');

async function start() {
  await pool.query('SELECT 1');
  app.listen(env.port, () => {
    console.log(`CEET-CONNECT API disponible sur http://localhost:${env.port}`);
  });
}

start().catch((error) => {
  console.error('Impossible de démarrer l’API :', error);
  process.exit(1);
});
