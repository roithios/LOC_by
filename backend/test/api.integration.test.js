const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const test = require('node:test');

const baseUrl = process.env.TEST_API_BASE_URL;

if (!baseUrl) {
  throw new Error('TEST_API_BASE_URL est requis, par exemple http://127.0.0.1:3100/api.');
}

async function request(path, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
  });
  const data = response.headers.get('content-type')?.includes('application/json')
    ? await response.json()
    : await response.text();
  return { status: response.status, data };
}

function readingForm(meterId, index, date, withPhoto = false) {
  const form = new FormData();
  form.append('sousCompteurId', meterId);
  form.append('indexValeur', `${index}`);
  form.append('dateReleve', date.toISOString());
  if (withPhoto) {
    form.append('photo', new Blob(['compteur'], { type: 'image/jpeg' }), 'compteur.jpg');
  }
  return form;
}

test('workflow propriétaire/locataire : concession, relevés, facture et historique', async () => {
  const suffix = crypto.randomUUID();
  const password = 'MotDePasse-Fiable-2026';
  const ownerRegistration = await request('/auth/register', {
    method: 'POST',
    body: {
      email: `proprietaire.${suffix}@ceet-connect.test`,
      password,
      fullName: 'Afi Propriétaire',
      role: 'proprietaire',
    },
  });
  assert.equal(ownerRegistration.status, 201);
  const ownerToken = ownerRegistration.data.token;

  const tenantRegistration = await request('/auth/register', {
    method: 'POST',
    body: {
      email: `locataire.${suffix}@ceet-connect.test`,
      password,
      fullName: 'Kossi Locataire',
      role: 'locataire',
    },
  });
  assert.equal(tenantRegistration.status, 201);
  const tenantToken = tenantRegistration.data.token;

  const concessionCreation = await request('/concessions', {
    method: 'POST',
    token: ownerToken,
    body: { nom: 'Villa Kégué', adresse: 'Kégué, Lomé', prixKwh: 125.5 },
  });
  assert.equal(concessionCreation.status, 201);
  const concessionId = concessionCreation.data.concession.id;

  const meterCreation = await request('/sous-compteurs', {
    method: 'POST',
    token: ownerToken,
    body: {
      concessionId,
      locataireId: tenantRegistration.data.user.id,
      numeroCompteur: `SC-${suffix.slice(0, 8)}`,
      nomIdentifiant: 'Chambre 1',
    },
  });
  assert.equal(meterCreation.status, 201);
  const meterId = meterCreation.data.sousCompteur.id;

  const start = new Date(Date.now() - 180_000);
  const initialReading = await request('/releves', {
    method: 'POST',
    token: ownerToken,
    body: readingForm(meterId, 100, start, true),
  });
  assert.equal(initialReading.status, 201);
  assert.equal(initialReading.data.calculation.isInitialReading, true);
  assert.equal(initialReading.data.calculation.montantDu, 0);
  assert.match(initialReading.data.reading.photo_url, /^\/uploads\/releve-/);

  const priceUpdate = await request(`/concessions/${concessionId}`, {
    method: 'PATCH',
    token: ownerToken,
    body: { prixKwh: 140 },
  });
  assert.equal(priceUpdate.status, 200);

  const billedReading = await request('/releves', {
    method: 'POST',
    token: ownerToken,
    body: readingForm(meterId, 150, new Date(Date.now() - 60_000)),
  });
  assert.equal(billedReading.status, 201);
  assert.equal(billedReading.data.calculation.consommation, 50);
  assert.equal(billedReading.data.calculation.montantDu, 7000);

  const blockedReading = await request('/releves', {
    method: 'POST',
    token: ownerToken,
    body: readingForm(meterId, 150, new Date()),
  });
  assert.equal(blockedReading.status, 422);

  const historyResponse = await request(`/sous-compteurs/${meterId}/historique`, { token: ownerToken });
  assert.equal(historyResponse.status, 200);
  assert.equal(historyResponse.data.historique.length, 2);
  const [latest, first] = historyResponse.data.historique;
  assert.equal(Number(latest.ancien_index), 100);
  assert.equal(Number(latest.nouveau_index), 150);
  assert.equal(Number(latest.consommation), 50);
  assert.equal(Number(latest.prix_unitaire), 140);
  assert.equal(Number(latest.montant_du), 7000);
  assert.equal(Number(first.prix_unitaire), 125.5);

  const payment = await request(`/factures/${latest.facture_id}/statut`, {
    method: 'PATCH',
    token: ownerToken,
    body: { statut: 'paye' },
  });
  assert.equal(payment.status, 200);
  assert.equal(payment.data.facture.statut, 'paye');
  assert.match(payment.data.facture['reçu_pdf_url'], /^\/receipts\/recu-/);

  const tenantDashboard = await request('/dashboard/locataire', { token: tenantToken });
  assert.equal(tenantDashboard.status, 200);
  assert.equal(tenantDashboard.data.compteurs.length, 1);
  assert.equal(tenantDashboard.data.factures.length, 2);

  const tenantWriteAttempt = await request('/concessions', {
    method: 'POST',
    token: tenantToken,
    body: { nom: 'Accès interdit', adresse: 'Lomé', prixKwh: 100 },
  });
  assert.equal(tenantWriteAttempt.status, 403);

  const deletion = await request(`/concessions/${concessionId}`, { method: 'DELETE', token: ownerToken });
  assert.equal(deletion.status, 204);
});
