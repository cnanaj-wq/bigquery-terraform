SELECT type_ligne, SUM(montant_centimes) AS montant_centimes
FROM `veloriax_optimise.quittancement`
WHERE mois = '2026-09-01'
GROUP BY type_ligne
ORDER BY type_ligne
