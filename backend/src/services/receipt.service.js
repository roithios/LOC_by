const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const { receiptsDir } = require('./storage.service');

const number = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

// Les polices standard du PDF ne connaissent pas l'espace fine (U+202F) et l'affichent « / ».
const formatAmount = (value) => number.format(value).replace(/\u202f/g, '\u00a0');

function createReceiptPdf(invoice) {
  const filename = `recu-${invoice.id}.pdf`;
  const filePath = path.join(receiptsDir, filename);

  return new Promise((resolve, reject) => {
    const document = new PDFDocument({ margin: 48 });
    const stream = fs.createWriteStream(filePath);
    document.pipe(stream);
    document.fillColor('#126E5B').fontSize(22).text('LOC_by', { align: 'center' });
    document.fillColor('#1F2937').fontSize(14).text('Reçu de paiement', { align: 'center' }).moveDown(2);
    document.fontSize(11)
      .text(`N° facture : ${invoice.id}`)
      .text(`Locataire : ${invoice.locataire_name}`)
      .text(`Concession : ${invoice.concession_name}`)
      .text(`Compteur : ${invoice.numero_compteur}`)
      .text(`Relevé du : ${new Date(invoice.date_releve).toLocaleDateString('fr-FR')}`)
      .moveDown();
    document.fontSize(15).fillColor('#126E5B').text(`Montant réglé : ${formatAmount(invoice.montant_du)} FCFA`);
    document.fillColor('#4B5563').fontSize(10).moveDown(2)
      .text(`Document généré le ${new Date().toLocaleString('fr-FR')}.`)
      .text('Merci pour votre paiement.');
    document.end();
    stream.on('finish', () => resolve(`/receipts/${filename}`));
    stream.on('error', reject);
  });
}

module.exports = { createReceiptPdf };
