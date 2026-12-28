SELECT partition_id AS mois,
       total_rows AS lignes,
       ROUND(total_logical_bytes / POW(1024, 2), 2) AS mio,
       last_modified_time AS derniere_modif
FROM `veloriax_optimise`.INFORMATION_SCHEMA.PARTITIONS
WHERE table_name = 'quittancement'
ORDER BY partition_id DESC
LIMIT 12
