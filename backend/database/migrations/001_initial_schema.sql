-- CEET-CONNECT - schéma PostgreSQL initial
-- Exécuter avec : psql "$DATABASE_URL" -f database/migrations/001_initial_schema.sql

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('proprietaire', 'locataire');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE invoice_status AS ENUM ('en_attente', 'paye');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role user_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT users_email_unique UNIQUE (email),
  CONSTRAINT users_email_not_blank CHECK (length(trim(email)) > 3),
  CONSTRAINT users_full_name_not_blank CHECK (length(trim(full_name)) > 1)
);

CREATE TABLE IF NOT EXISTS concessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proprietaire_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  nom TEXT NOT NULL,
  adresse TEXT NOT NULL,
  prix_kwh DECIMAL(12, 3) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT concessions_nom_not_blank CHECK (length(trim(nom)) > 1),
  CONSTRAINT concessions_adresse_not_blank CHECK (length(trim(adresse)) > 2),
  CONSTRAINT concessions_prix_kwh_positive CHECK (prix_kwh > 0)
);

CREATE TABLE IF NOT EXISTS sous_compteurs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  concession_id UUID NOT NULL REFERENCES concessions(id) ON DELETE CASCADE,
  locataire_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  numero_compteur TEXT NOT NULL,
  nom_identifiant TEXT NOT NULL,
  CONSTRAINT sous_compteurs_numero_unique UNIQUE (numero_compteur),
  CONSTRAINT sous_compteurs_numero_not_blank CHECK (length(trim(numero_compteur)) > 1),
  CONSTRAINT sous_compteurs_nom_not_blank CHECK (length(trim(nom_identifiant)) > 1)
);

CREATE TABLE IF NOT EXISTS releves (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sous_compteur_id UUID NOT NULL REFERENCES sous_compteurs(id) ON DELETE CASCADE,
  index_valeur DECIMAL(14, 3) NOT NULL,
  date_releve TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  photo_url TEXT,
  CONSTRAINT releves_index_positive CHECK (index_valeur >= 0)
);

CREATE TABLE IF NOT EXISTS factures_locataires (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  releve_id UUID NOT NULL REFERENCES releves(id) ON DELETE CASCADE,
  montant_du DECIMAL(14, 2) NOT NULL,
  prix_kwh_applique DECIMAL(12, 3) NOT NULL,
  statut invoice_status NOT NULL DEFAULT 'en_attente',
  reçu_pdf_url TEXT,
  CONSTRAINT factures_locataires_releve_unique UNIQUE (releve_id),
  CONSTRAINT factures_locataires_montant_positive CHECK (montant_du >= 0),
  CONSTRAINT factures_locataires_prix_kwh_positive CHECK (prix_kwh_applique > 0)
);

CREATE INDEX IF NOT EXISTS idx_concessions_proprietaire ON concessions(proprietaire_id);
CREATE INDEX IF NOT EXISTS idx_sous_compteurs_concession ON sous_compteurs(concession_id);
CREATE INDEX IF NOT EXISTS idx_sous_compteurs_locataire ON sous_compteurs(locataire_id);
CREATE INDEX IF NOT EXISTS idx_releves_compteur_date ON releves(sous_compteur_id, date_releve DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_factures_statut ON factures_locataires(statut);

-- La requête paramétrée d'historique, utilisant LAG(), est disponible dans :
-- database/queries/historique_sous_compteur.sql
