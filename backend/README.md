# API CEET-CONNECT

## Variables requises

Copiez `.env.example` vers `.env`. `DATABASE_URL` et `JWT_SECRET` sont obligatoires ; le secret JWT doit faire au moins 32 caractères.

## Commandes

```bash
docker compose up -d
npm install
npm run dev
```

Les fichiers image sont sauvegardés dans `storage/uploads` et les reçus PDF dans `storage/receipts`.

## Points d’API principaux

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- CRUD `/api/concessions`
- CRUD `/api/sous-compteurs`
- `POST /api/releves` (`multipart/form-data`, champ photo optionnel `photo`)
- `GET /api/sous-compteurs/:id/historique`
- `PATCH /api/factures/:id/statut` pour passer une facture à `paye` et générer son reçu

Les routes de gestion sont protégées par JWT. Un locataire ne consulte que ses compteurs et son historique ; un propriétaire ne gère que ses concessions.

## Test d’intégration

Avec une API démarrée sur une base de test isolée, exécutez :

```bash
TEST_API_BASE_URL=http://127.0.0.1:3100/api npm run test:integration
```

Le test couvre l’inscription, les rôles, les CRUD principaux, le relevé initial, le calcul de facture, l’historique `LAG()`, la photo, le reçu PDF et le contrôle d’accès.
