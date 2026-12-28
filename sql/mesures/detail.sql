SELECT l.value AS mesure,
       FORMAT_TIMESTAMP('%H:%M:%S', creation_time, 'Europe/Paris') AS heure,
       cache_hit,
       total_bytes_processed AS octets_lus,
       total_bytes_billed AS octets_factures,
       (SELECT STRING_AGG(mv.table_reference.table_id)
        FROM UNNEST(materialized_view_statistics.materialized_view) AS mv
        WHERE mv.chosen) AS vue_utilisee
FROM `region-eu`.INFORMATION_SCHEMA.JOBS, UNNEST(labels) AS l
WHERE creation_time > TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 1 DAY)
  AND l.key = 'mesure'
ORDER BY creation_time
