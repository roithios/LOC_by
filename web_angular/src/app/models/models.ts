export type UserRole = 'proprietaire' | 'locataire';
export type InvoiceStatus = 'en_attente' | 'paye';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface Kpis {
  total_encaisse: number | string;
  impayes: number | string;
  compteurs_actifs: number;
}

export interface Concession {
  id: string;
  nom: string;
  adresse: string;
  prix_kwh: number | string;
  compteurs_actifs?: number;
  total_encaisse?: number | string;
  impayes?: number | string;
}

export interface Tenant {
  id: string;
  full_name: string;
  email: string;
}

export interface Submeter {
  id: string;
  concession_id: string;
  locataire_id?: string;
  numero_compteur: string;
  nom_identifiant: string;
  concession_nom: string;
  concession_adresse?: string;
  prix_kwh: number | string;
  locataire_nom?: string;
  dernier_index: number | string | null;
  derniere_date_releve: string | null;
}

export interface ReadingHistoryItem {
  id: string;
  date: string;
  ancien_index: number | string;
  nouveau_index: number | string;
  consommation: number | string;
  prix_unitaire: number | string;
  facture_id: string;
  montant_du: number | string;
  etat_paiement: InvoiceStatus;
  photo_url?: string | null;
  recu_pdf_url?: string | null;
}

export interface MeterHistory {
  sousCompteur: Submeter;
  historique: ReadingHistoryItem[];
}

export interface OwnerDashboard {
  kpis: Kpis;
  concessions: Concession[];
}

export interface TenantInvoice {
  id: string;
  montant_du: number | string;
  statut: InvoiceStatus;
  date_releve: string;
  sous_compteur_id: string;
  nom_identifiant: string;
  concession_nom: string;
  recu_pdf_url?: string | null;
}

export interface TenantDashboard {
  compteurs: Submeter[];
  factures: TenantInvoice[];
  montantEnAttente: number;
}
