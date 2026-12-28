resource "google_bigquery_dataset" "optimise" {
  dataset_id  = "veloriax_optimise"
  location    = var.location
  description = "Tables optimisées, gérées par Terraform"

  labels = {
    gere_par = "terraform"
  }
}

resource "google_bigquery_table" "quittancement" {
  dataset_id  = google_bigquery_dataset.optimise.dataset_id
  table_id    = "quittancement"
  description = "Quittancement typé, partitionné par mois"

  deletion_protection      = var.protection_suppression
  require_partition_filter = true
  clustering               = ["lot_id"]

  time_partitioning {
    type  = "MONTH"
    field = "mois"
  }
  schema = file("${path.module}/schemas/quittancement.json")
}
