SELECT
  quittance_id,
  lot_id,
  CAST(mois AS DATE) AS mois,
  type_ligne,
  CAST(montant_centimes AS INT64) AS montant_centimes
FROM `veloriax_raw.fact_quittancement`
