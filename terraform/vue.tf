resource "google_bigquery_table" "quittancement_mensuel" {
  dataset_id  = google_bigquery_dataset.optimise.dataset_id
  table_id    = "quittancement_mensuel"
  description = "Montant quittancé par mois et par type, précalculé"

  deletion_protection = var.protection_suppression

  time_partitioning {
    type  = "MONTH"
    field = "mois"
  }

  materialized_view {
    enable_refresh      = true
    refresh_interval_ms = 3600000

    query = <<-SQL
      SELECT mois, type_ligne,
             SUM(montant_centimes) AS montant_centimes,
             COUNT(*) AS lignes
      FROM `${var.project_id}.${google_bigquery_dataset.optimise.dataset_id}.${google_bigquery_table.quittancement.table_id}`
      GROUP BY mois, type_ligne
    SQL
  }
}
