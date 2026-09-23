const { pool } = require('../config/database');

async function ownerDashboard(req, res) {
  const [{ rows: metricRows }, { rows: concessions }, { rows: latestReadings }] = await Promise.all([
    pool.query(
      `SELECT
        COALESCE(SUM(CASE WHEN f.statut = 'paye' THEN f.montant_du ELSE 0 END), 0) AS total_encaisse,
        COALESCE(SUM(CASE WHEN f.statut = 'en_attente' THEN f.montant_du ELSE 0 END), 0) AS impayes,
        COUNT(DISTINCT sc.id)::int AS compteurs_actifs
       FROM concessions c
       LEFT JOIN sous_compteurs sc ON sc.concession_id = c.id
       LEFT JOIN releves r ON r.sous_compteur_id = sc.id
       LEFT JOIN factures_locataires f ON f.releve_id = r.id
       WHERE c.proprietaire_id = $1`,
      [req.user.id],
    ),
    pool.query(
      `SELECT c.id, c.nom, c.adresse, c.prix_kwh, COUNT(sc.id)::int AS compteurs_actifs
       FROM concessions c LEFT JOIN sous_compteurs sc ON sc.concession_id = c.id
       WHERE c.proprietaire_id = $1
       GROUP BY c.id ORDER BY c.created_at DESC`,
      [req.user.id],
    ),
    pool.query(
      `SELECT r.id, r.date_releve, r.index_valeur, sc.id AS sous_compteur_id,
        sc.nom_identifiant, sc.numero_compteur, c.nom AS concession_nom,
        f.id AS facture_id, f.montant_du, f.statut
       FROM releves r
       JOIN sous_compteurs sc ON sc.id = r.sous_compteur_id
       JOIN concessions c ON c.id = sc.concession_id
       JOIN factures_locataires f ON f.releve_id = r.id
       WHERE c.proprietaire_id = $1
       ORDER BY r.date_releve DESC LIMIT 8`,
      [req.user.id],
    ),
  ]);
  res.json({ kpis: metricRows[0], concessions, derniersReleves: latestReadings });
}

async function tenantDashboard(req, res) {
  const [{ rows: meterRows }, { rows: invoiceRows }] = await Promise.all([
    pool.query(
      `SELECT sc.id, sc.nom_identifiant, sc.numero_compteur,
        c.nom AS concession_nom, c.adresse AS concession_adresse, c.prix_kwh,
        latest.index_valeur AS dernier_index, latest.date_releve AS derniere_date_releve
       FROM sous_compteurs sc
       JOIN concessions c ON c.id = sc.concession_id
       LEFT JOIN LATERAL (
         SELECT index_valeur, date_releve FROM releves WHERE sous_compteur_id = sc.id
         ORDER BY date_releve DESC, id DESC LIMIT 1
       ) latest ON true
       WHERE sc.locataire_id = $1
       ORDER BY c.nom, sc.nom_identifiant`,
      [req.user.id],
    ),
    pool.query(
      `SELECT f.id, f.montant_du, f.statut, f.reçu_pdf_url AS recu_pdf_url, r.date_releve,
        sc.id AS sous_compteur_id, sc.nom_identifiant, sc.numero_compteur, c.nom AS concession_nom
       FROM factures_locataires f
       JOIN releves r ON r.id = f.releve_id
       JOIN sous_compteurs sc ON sc.id = r.sous_compteur_id
       JOIN concessions c ON c.id = sc.concession_id
       WHERE sc.locataire_id = $1
       ORDER BY r.date_releve DESC LIMIT 30`,
      [req.user.id],
    ),
  ]);
  const pending = invoiceRows.filter((invoice) => invoice.statut === 'en_attente')
    .reduce((sum, invoice) => sum + Number(invoice.montant_du), 0);
  res.json({ compteurs: meterRows, factures: invoiceRows, montantEnAttente: pending });
}

module.exports = { ownerDashboard, tenantDashboard };
