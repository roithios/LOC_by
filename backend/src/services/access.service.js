const { AppError } = require('../middleware/errors');

async function requireConcessionOwner(client, concessionId, userId) {
  const { rows } = await client.query(
    'SELECT * FROM concessions WHERE id = $1 AND proprietaire_id = $2',
    [concessionId, userId],
  );
  if (!rows[0]) throw new AppError(404, 'Concession introuvable ou accès non autorisé.');
  return rows[0];
}

async function requireMeterAccess(client, meterId, user, lock = false) {
  const ownerFilter = user.role === 'proprietaire'
    ? 'c.proprietaire_id = $2'
    : 'sc.locataire_id = $2';
  const { rows } = await client.query(
    `SELECT
      sc.id, sc.concession_id, sc.locataire_id, sc.numero_compteur, sc.nom_identifiant,
      c.nom AS concession_nom, c.adresse AS concession_adresse, c.prix_kwh, c.proprietaire_id,
      u.full_name AS locataire_nom, u.email AS locataire_email,
      last_reading.index_valeur AS dernier_index,
      last_reading.date_releve AS derniere_date_releve
    FROM sous_compteurs sc
    JOIN concessions c ON c.id = sc.concession_id
    JOIN users u ON u.id = sc.locataire_id
    LEFT JOIN LATERAL (
      SELECT index_valeur, date_releve FROM releves
      WHERE sous_compteur_id = sc.id
      ORDER BY date_releve DESC, id DESC
      LIMIT 1
    ) last_reading ON true
    WHERE sc.id = $1 AND ${ownerFilter}${lock ? ' FOR UPDATE OF sc' : ''}`,
    [meterId, user.id],
  );
  if (!rows[0]) throw new AppError(404, 'Sous-compteur introuvable ou accès non autorisé.');
  return rows[0];
}

module.exports = { requireConcessionOwner, requireMeterAccess };
