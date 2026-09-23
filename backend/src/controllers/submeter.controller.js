const { pool, withTransaction } = require('../config/database');
const { AppError } = require('../middleware/errors');
const { requireConcessionOwner, requireMeterAccess } = require('../services/access.service');

async function ensureTenant(client, tenantId) {
  const { rows } = await client.query("SELECT id FROM users WHERE id = $1 AND role = 'locataire'", [tenantId]);
  if (!rows[0]) throw new AppError(400, 'Le locataire sélectionné est introuvable.');
}

async function listSubmeters(req, res) {
  const requestedConcession = req.query.concessionId;
  const values = [req.user.id];
  let accessFilter = req.user.role === 'proprietaire' ? 'c.proprietaire_id = $1' : 'sc.locataire_id = $1';
  if (requestedConcession) {
    values.push(requestedConcession);
    accessFilter += ` AND sc.concession_id = $${values.length}`;
  }
  const { rows } = await pool.query(
    `SELECT sc.id, sc.concession_id, sc.locataire_id, sc.numero_compteur, sc.nom_identifiant,
      c.nom AS concession_nom, c.adresse AS concession_adresse, c.prix_kwh,
      u.full_name AS locataire_nom, u.email AS locataire_email,
      last_reading.index_valeur AS dernier_index, last_reading.date_releve AS derniere_date_releve
     FROM sous_compteurs sc
     JOIN concessions c ON c.id = sc.concession_id
     JOIN users u ON u.id = sc.locataire_id
     LEFT JOIN LATERAL (
       SELECT index_valeur, date_releve FROM releves WHERE sous_compteur_id = sc.id
       ORDER BY date_releve DESC, id DESC LIMIT 1
     ) last_reading ON true
     WHERE ${accessFilter}
     ORDER BY c.nom, sc.nom_identifiant`,
    values,
  );
  res.json({ sousCompteurs: rows });
}

async function getSubmeter(req, res) {
  const meter = await requireMeterAccess(pool, req.params.id, req.user);
  res.json({ sousCompteur: meter });
}

async function createSubmeter(req, res) {
  const { concessionId, locataireId, numeroCompteur, nomIdentifiant } = req.validatedBody;
  const meter = await withTransaction(async (client) => {
    await requireConcessionOwner(client, concessionId, req.user.id);
    await ensureTenant(client, locataireId);
    const { rows } = await client.query(
      `INSERT INTO sous_compteurs (concession_id, locataire_id, numero_compteur, nom_identifiant)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [concessionId, locataireId, numeroCompteur.trim(), nomIdentifiant.trim()],
    );
    return rows[0];
  });
  res.status(201).json({ sousCompteur: meter });
}

async function updateSubmeter(req, res) {
  const meter = await withTransaction(async (client) => {
    const current = await requireMeterAccess(client, req.params.id, req.user, true);
    const body = req.validatedBody;
    if (body.concessionId && body.concessionId !== current.concession_id) {
      await requireConcessionOwner(client, body.concessionId, req.user.id);
    }
    if (body.locataireId && body.locataireId !== current.locataire_id) await ensureTenant(client, body.locataireId);
    const fields = { concessionId: 'concession_id', locataireId: 'locataire_id', numeroCompteur: 'numero_compteur', nomIdentifiant: 'nom_identifiant' };
    const assignments = [];
    const values = [];
    for (const [key, column] of Object.entries(fields)) {
      if (body[key] !== undefined) {
        values.push(typeof body[key] === 'string' && !key.endsWith('Id') ? body[key].trim() : body[key]);
        assignments.push(`${column} = $${values.length}`);
      }
    }
    values.push(req.params.id);
    const { rows } = await client.query(
      `UPDATE sous_compteurs SET ${assignments.join(', ')} WHERE id = $${values.length} RETURNING *`,
      values,
    );
    return rows[0];
  });
  res.json({ sousCompteur: meter });
}

async function deleteSubmeter(req, res) {
  await withTransaction(async (client) => {
    await requireMeterAccess(client, req.params.id, req.user, true);
    await client.query('DELETE FROM sous_compteurs WHERE id = $1', [req.params.id]);
  });
  res.status(204).send();
}

module.exports = { listSubmeters, getSubmeter, createSubmeter, updateSubmeter, deleteSubmeter };
