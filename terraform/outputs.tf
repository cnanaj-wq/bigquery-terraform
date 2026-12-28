output "dataset_id" {
  description = "Dataset des tables optimisées"
  value       = google_bigquery_dataset.optimise.dataset_id
}

output "table_quittancement" {
  description = "Nom complet de la table, à utiliser dans les requêtes"
  value       = "${var.project_id}.${google_bigquery_table.quittancement.dataset_id}.${google_bigquery_table.quittancement.table_id}"
}
