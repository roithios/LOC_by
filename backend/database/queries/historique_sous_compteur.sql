-- Voir aussi la migration 001_initial_schema.sql. Paramètre : $1 = UUID sous_compteur.
WITH releves_ordonnes AS (
  SELECT r.id, r.sous_compteur_id, r.date_releve, r.index_valeur AS nouveau_index,
         LAG(r.index_valeur) OVER (
           PARTITION BY r.sous_compteur_id ORDER BY r.date_releve ASC, r.id ASC
         ) AS ancien_index,
         r.photo_url
  FROM releves r
  WHERE r.sous_compteur_id = $1
)
SELECT ro.date_releve AS date,
       COALESCE(ro.ancien_index, ro.nouveau_index) AS ancien_index,
       ro.nouveau_index,
       ro.nouveau_index - COALESCE(ro.ancien_index, ro.nouveau_index) AS consommation,
       f.prix_kwh_applique AS prix_unitaire,
       f.montant_du,
       f.statut AS etat_paiement,
       ro.photo_url,
       f.reçu_pdf_url AS recu_pdf_url
FROM releves_ordonnes ro
JOIN factures_locataires f ON f.releve_id = ro.id
ORDER BY ro.date_releve DESC, ro.id DESC;
