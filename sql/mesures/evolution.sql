SELECT mois, type_ligne, SUM(montant_centimes) AS montant_centimes
FROM `veloriax_optimise.quittancement`
WHERE mois >= '2023-01-01'
GROUP BY mois, type_ligne
ORDER BY mois, type_ligne
