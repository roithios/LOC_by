const { pool } = require('../config/database');

async function listTenants(req, res) {
  const { rows } = await pool.query(
    `SELECT id, full_name, email
     FROM users
     WHERE role = 'locataire'
     ORDER BY full_name ASC`,
  );
  res.json({ locataires: rows });
}

module.exports = { listTenants };
