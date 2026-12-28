SELECT (SELECT value FROM UNNEST(labels) WHERE key = 'mesure') AS mesure,
       COUNT(*) AS executions,
       COUNTIF(cache_hit) AS en_cache,
       ROUND(AVG(total_bytes_processed) / POW(1024, 2), 2) AS mio_lus,
       ROUND(AVG(total_bytes_billed) / POW(1024, 2), 2) AS mio_factures,
       ROUND(AVG(total_slot_ms)) AS slot_ms
FROM `region-eu`.INFORMATION_SCHEMA.JOBS
WHERE creation_time > TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 1 DAY)
  AND EXISTS (SELECT 1 FROM UNNEST(labels) WHERE key = 'mesure')
GROUP BY mesure
ORDER BY mesure
