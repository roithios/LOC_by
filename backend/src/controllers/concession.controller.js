const { pool } = require('../config/database');
const { AppError } = require('../middleware/errors');
const { requireConcessionOwner } = require('../services/access.service');

async function listConcessions(req, res) {
  const { rows } = await pool.query(
    `SELECT c.id, c.nom, c.adresse, c.prix_kwh, c.created_at,
      COUNT(DISTINCT sc.id)::int AS compteurs_actifs,
      COALESCE(SUM(CASE WHEN f.statut = 'paye' THEN f.montant_du ELSE 0 END), 0) AS total_encaisse,
      COALESCE(SUM(CASE WHEN f.statut = 'en_attente' THEN f.montant_du ELSE 0 END), 0) AS impayes
     FROM concessions c
     LEFT JOIN sous_compteurs sc ON sc.concession_id = c.id
     LEFT JOIN releves r ON r.sous_compteur_id = sc.id
     LEFT JOIN factures_locataires f ON f.releve_id = r.id
     WHERE c.proprietaire_id = $1
     GROUP BY c.id
     ORDER BY c.created_at DESC`,
    [req.user.id],
  );
  res.json({ concessions: rows });
}

async function getConcession(req, res) {
  const concession = await requireConcessionOwner(pool, req.params.id, req.user.id);
  const { rows: meters } = await pool.query(
    `SELECT sc.id, sc.numero_compteur, sc.nom_identifiant, sc.locataire_id,
      u.full_name AS locataire_nom, u.email AS locataire_email,
      last_reading.index_valeur AS dernier_index, last_reading.date_releve AS derniere_date_releve
     FROM sous_compteurs sc
     JOIN users u ON u.id = sc.locataire_id
     LEFT JOIN LATERAL (
       SELECT index_valeur, date_releve FROM releves WHERE sous_compteur_id = sc.id
       ORDER BY date_releve DESC, id DESC LIMIT 1
     ) last_reading ON true
     WHERE sc.concession_id = $1
     ORDER BY sc.nom_identifiant`,
    [concession.id],
  );
  res.json({ concession: { ...concession, sousCompteurs: meters } });
}

async function createConcession(req, res) {
  const { nom, adresse, prixKwh } = req.validatedBody;
  const { rows } = await pool.query(
    `INSERT INTO concessions (proprietaire_id, nom, adresse, prix_kwh)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [req.user.id, nom.trim(), adresse.trim(), prixKwh],
  );
  res.status(201).json({ concession: rows[0] });
}

async function updateConcession(req, res) {
  await requireConcessionOwner(pool, req.params.id, req.user.id);
  const fields = { nom: 'nom', adresse: 'adresse', prixKwh: 'prix_kwh' };
  const assignments = [];
  const values = [];
  for (const [key, column] of Object.entries(fields)) {
    if (req.validatedBody[key] !== undefined) {
      values.push(typeof req.validatedBody[key] === 'string' ? req.validatedBody[key].trim() : req.validatedBody[key]);
      assignments.push(`${column} = $${values.length}`);
    }
  }
  values.push(req.params.id);
  const { rows } = await pool.query(
    `UPDATE concessions SET ${assignments.join(', ')} WHERE id = $${values.length} RETURNING *`,
    values,
  );
  res.json({ concession: rows[0] });
}

async function deleteConcession(req, res) {
  const result = await pool.query(
    'DELETE FROM concessions WHERE id = $1 AND proprietaire_id = $2',
    [req.params.id, req.user.id],
  );
  if (!result.rowCount) throw new AppError(404, 'Concession introuvable ou accès non autorisé.');
  res.status(204).send();
}

module.exports = { listConcessions, getConcession, createConcession, updateConcession, deleteConcession };
