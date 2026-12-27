const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const zlib = require('node:zlib');

// Les reçus sont écrits dans un dossier temporaire, sans base de données.
process.chdir(fs.mkdtempSync(path.join(os.tmpdir(), 'recus-')));
process.env.DATABASE_URL = 'postgresql://localhost/inutilisee';
process.env.JWT_SECRET = 'valeur-factice-pour-les-tests-uniquement';
const { createReceiptPdf } = require('../src/services/receipt.service');

function pdfText(file) {
  const raw = fs.readFileSync(file).toString('latin1');
  return [...raw.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)]
    .map(([, stream]) => {
      try {
        return zlib.inflateSync(Buffer.from(stream, 'latin1')).toString('latin1');
      } catch {
        return '';
      }
    })
    .join('\n')
    .replace(/\[(.*?)\] TJ/g, (_, parts) =>
      [...parts.matchAll(/<([0-9a-f]+)>/gi)].map(([, hex]) => Buffer.from(hex, 'hex').toString('latin1')).join(''));
}

async function receiptText(montant) {
  const url = await createReceiptPdf({
    id: `test-${montant}`,
    locataire_name: 'Ama Lawson',
    concession_name: 'Résidence Tokoin',
    numero_compteur: 'SC-0102',
    date_releve: '2026-12-05T09:00:00Z',
    montant_du: montant,
  });
  return pdfText(path.join(process.cwd(), 'storage', url));
}

for (const [montant, attendu] of [
  [560, '560 FCFA'],
  ['7560.00', '7\u00a0560 FCFA'],
  [1234567.5, '1\u00a0234\u00a0567,5 FCFA'],
]) {
  test(`le reçu écrit ${montant} sous la forme « ${attendu} »`, async () => {
    const text = await receiptText(montant);
    assert.ok(text.includes(`Montant réglé : ${attendu}`), text.match(/Montant.*/)?.[0]);
  });
}
