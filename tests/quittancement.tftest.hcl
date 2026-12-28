mock_provider "google" {}

variables {
  project_id = "projet-de-test"
}

run "regles_finops" {
  command = plan

  assert {
    condition     = google_bigquery_table.quittancement.require_partition_filter
    error_message = "Le filtre de partition doit rester obligatoire."
  }

  assert {
    condition     = google_bigquery_table.quittancement.time_partitioning[0].field == "mois"
    error_message = "La table doit être partitionnée sur la colonne mois."
  }

  assert {
    condition     = google_bigquery_table.quittancement.time_partitioning[0].type == "MONTH"
    error_message = "La partition doit être mensuelle."
  }

  assert {
    condition     = google_bigquery_table.quittancement.clustering[0] == "lot_id"
    error_message = "La table doit être clusterisée par lot_id."
  }

  assert {
    condition     = google_bigquery_table.quittancement.deletion_protection
    error_message = "La protection contre la suppression doit être active par défaut."
  }
}
