const { pool } = require('../config/database');
const { AppError } = require('../middleware/errors');
const { createReceiptPdf } = require('../services/receipt.service');

async function updateInvoiceStatus(req, res) {
  const { rows } = await pool.query(
    `SELECT f.id, f.statut, f.montant_du, f.reçu_pdf_url,
      r.date_releve, sc.numero_compteur, c.nom AS concession_name, u.full_name AS locataire_name
     FROM factures_locataires f
     JOIN releves r ON r.id = f.releve_id
     JOIN sous_compteurs sc ON sc.id = r.sous_compteur_id
     JOIN concessions c ON c.id = sc.concession_id
     JOIN users u ON u.id = sc.locataire_id
     WHERE f.id = $1 AND c.proprietaire_id = $2`,
    [req.params.id, req.user.id],
  );
  const invoice = rows[0];
  if (!invoice) throw new AppError(404, 'Facture introuvable ou accès non autorisé.');

  const { statut } = req.validatedBody;
  let receiptUrl = invoice.reçu_pdf_url;
  if (statut === 'paye' && !receiptUrl) receiptUrl = await createReceiptPdf(invoice);
  if (statut === 'en_attente') receiptUrl = null;

  const { rows: updatedRows } = await pool.query(
    `UPDATE factures_locataires SET statut = $1, reçu_pdf_url = $2
     WHERE id = $3
     RETURNING id, releve_id, montant_du, statut, reçu_pdf_url`,
    [statut, receiptUrl, invoice.id],
  );
  res.json({ facture: updatedRows[0] });
}

module.exports = { updateInvoiceStatus };
