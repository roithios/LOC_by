# CEET-CONNECT — Option Sous-Compteurs

Solution complète de répartition des factures électriques d’une concession : API Node.js/PostgreSQL, application mobile Flutter/Riverpod et portail d’administration Angular.

## Arborescence

```text
backend/          API Express, migration PostgreSQL, stockage des photos et reçus
mobile_flutter/   Application Android/iOS Flutter avec Riverpod
web_angular/      Portail Angular de gestion des concessions
```

## Démarrage rapide

1. Démarrer PostgreSQL depuis `backend` : `docker compose up -d`.
2. Copier `backend/.env.example` en `backend/.env`, puis remplacer `JWT_SECRET` par une valeur aléatoire longue.
3. Installer et lancer l’API : `npm install` puis `npm run dev` dans `backend`.
4. Lancer l’application web : `npm install` puis `npm start` dans `web_angular`.
5. Lancer l’app Flutter dans `mobile_flutter` : `flutter pub get`, puis `flutter run --dart-define=API_BASE_URL=http://10.0.2.2:3000/api` pour un émulateur Android.

L’API écoute sur `http://localhost:3000` et la version web sur `http://localhost:4200`.

## Règle de facturation

Le premier relevé d’un sous-compteur initialise son index et produit une facture à `0 FCFA`. Chaque relevé suivant doit être strictement supérieur au précédent : la consommation est calculée automatiquement, puis multipliée par le tarif de la concession dans une transaction PostgreSQL. Le tarif est figé sur chaque facture (`prix_kwh_applique`) : changer le prix du kWh plus tard ne modifie jamais l’historique facturé.

Le script complet de création de la base et la requête historique utilisant `LAG()` sont dans `backend/database/migrations/001_initial_schema.sql`.
