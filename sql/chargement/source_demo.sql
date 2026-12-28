-- Données synthétiques : 6 000 lots x 48 mois x 3 types = 864 000 lignes.
-- Tout est en STRING, comme dans la table d'origine de l'audit.
CREATE SCHEMA IF NOT EXISTS `veloriax_raw` OPTIONS (location = 'EU');

CREATE TABLE IF NOT EXISTS `veloriax_raw.fact_quittancement` AS
SELECT FORMAT('Q%02d%06d%d', DATE_DIFF(mois, '2023-01-01', MONTH), lot, rang) AS quittance_id,
       FORMAT('L%07d', lot) AS lot_id,
       CAST(mois AS STRING) AS mois,
       type_ligne,
       CAST(DIV((50000 + MOD(lot * 7919, 70000)) * taux, 100) AS STRING) AS montant_centimes
FROM UNNEST(GENERATE_ARRAY(1, 6000)) AS lot,
     UNNEST(GENERATE_DATE_ARRAY('2023-01-01', '2026-12-01', INTERVAL 1 MONTH)) AS mois,
     UNNEST([STRUCT('LOYER' AS type_ligne, 100 AS taux), ('CHARGES', 20), ('TAXE', 7)]) WITH OFFSET AS rang;
