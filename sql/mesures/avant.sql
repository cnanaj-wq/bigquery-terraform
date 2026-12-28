SELECT type_ligne, SUM(CAST(montant_centimes AS INT64)) AS montant_centimes
FROM `veloriax_raw.fact_quittancement`
WHERE mois = '2026-09-01'
GROUP BY type_ligne
ORDER BY type_ligne
