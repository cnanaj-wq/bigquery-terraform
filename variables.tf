variable "project_id" {
  description = "Projet GCP cible"
  type        = string
}

variable "location" {
  description = "Région du dataset, identique à celle des données sources"
  type        = string
  default     = "EU"
}

variable "protection_suppression" {
  description = "Empêche Terraform de supprimer la table"
  type        = bool
  default     = true
}
