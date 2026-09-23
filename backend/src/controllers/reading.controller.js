const { pool, withTransaction } = require('../config/database');
const { AppError } = require('../middleware/errors');
const { requireMeterAccess } = require('../services/access.service');
const { photoPublicUrl, deleteUploadedFile } = require('../services/storage.service');

function decimal(value, digits) {
  return Number(Number(value).toFixed(digits));
}

async function createReading(req, res) {
  try {
    const { sousCompteurId, indexValeur, dateReleve } = req.validatedBody;
    const result = await withTransaction(async (client) => {
      // Le verrou sur le sous-compteur sérialise deux saisies concurrentes.
      const meter = await requireMeterAccess(client, sousCompteurId, req.user, true);
      const { rows: previousRows } = await client.query(
        `SELECT id, index_valeur, date_releve FROM releves
         WHERE sous_compteur_id = $1
         ORDER BY date_releve DESC, id DESC
         LIMIT 1`,
        [sousCompteurId],
      );
      const previous = previousRows[0];
      const readAt = dateReleve ? new Date(dateReleve) : new Date();
      if (Number.isNaN(readAt.valueOf())) throw new AppError(400, 'Date de relevé invalide.');
      if (previous && readAt <= new Date(previous.date_releve)) {
        throw new AppError(422, 'La date du relevé doit être postérieure au dernier relevé.');
      }

      const oldIndex = previous ? Number(previous.index_valeur) : Number(indexValeur);
      const newIndex = Number(indexValeur);
      if (previous && newIndex <= oldIndex) {
        throw new AppError(422, 'Le nouvel index doit être strictement supérieur au dernier index enregistré.');
      }

      // Le tout premier relevé est une initialisation : il ne produit pas de facture à payer.
      const consumption = previous ? decimal(newIndex - oldIndex, 3) : 0;
      const unitPrice = Number(meter.prix_kwh);
      const amountDue = decimal(consumption * unitPrice, 2);
      const photoUrl = photoPublicUrl(req.file);
      const { rows: readingRows } = await client.query(
        `INSERT INTO releves (sous_compteur_id, index_valeur, date_releve, photo_url)
         VALUES ($1, $2, $3, $4)
         RETURNING id, sous_compteur_id, index_valeur, date_releve, photo_url`,
        [sousCompteurId, newIndex, readAt, photoUrl],
      );
      const reading = readingRows[0];
      const { rows: invoiceRows } = await client.query(
        `INSERT INTO factures_locataires (releve_id, montant_du, prix_kwh_applique)
         VALUES ($1, $2, $3)
         RETURNING id, releve_id, montant_du, prix_kwh_applique, statut, reçu_pdf_url`,
        [reading.id, amountDue, unitPrice],
      );
      return {
        reading,
        invoice: invoiceRows[0],
        calculation: {
          ancienIndex: oldIndex,
          nouveauIndex: newIndex,
          consommation: consumption,
          prixUnitaire: unitPrice,
          montantDu: amountDue,
          isInitialReading: !previous,
        },
      };
    });
    res.status(201).json(result);
  } catch (error) {
    // Multer a déjà écrit le fichier à ce stade ; éviter un fichier orphelin si la transaction échoue.
    deleteUploadedFile(req.file);
    throw error;
  }
}

async function getHistory(req, res) {
  const meter = await requireMeterAccess(pool, req.params.id, req.user);
  const { rows } = await pool.query(
    `WITH releves_ordonnes AS (
       SELECT r.id, r.sous_compteur_id, r.date_releve, r.index_valeur AS nouveau_index,
         LAG(r.index_valeur) OVER (
           PARTITION BY r.sous_compteur_id ORDER BY r.date_releve ASC, r.id ASC
         ) AS ancien_index,
         r.photo_url
       FROM releves r
       WHERE r.sous_compteur_id = $1
     )
     SELECT ro.id, ro.date_releve AS date,
       COALESCE(ro.ancien_index, ro.nouveau_index) AS ancien_index,
       ro.nouveau_index,
       ro.nouveau_index - COALESCE(ro.ancien_index, ro.nouveau_index) AS consommation,
       f.prix_kwh_applique AS prix_unitaire,
       f.id AS facture_id, f.montant_du, f.statut AS etat_paiement,
       ro.photo_url, f.reçu_pdf_url AS recu_pdf_url
     FROM releves_ordonnes ro
     JOIN factures_locataires f ON f.releve_id = ro.id
     ORDER BY ro.date_releve DESC, ro.id DESC`,
    [req.params.id],
  );
  res.json({ sousCompteur: meter, historique: rows });
}

module.exports = { createReading, getHistory };
