"""Contrôles à blanc dans BigQuery : aucune donnée lue, aucun coût."""

import json
import os
from pathlib import Path

import pytest

RACINE = Path(__file__).parent.parent
SOURCE = "`veloriax_raw.fact_quittancement`"

pytestmark = pytest.mark.bigquery


@pytest.fixture(scope="module")
def a_blanc():
    from google.cloud import bigquery

    client = bigquery.Client(project=os.environ["GCP_PROJECT"], location="EU")
    config = bigquery.QueryJobConfig(dry_run=True, use_query_cache=False)
    return lambda sql: client.query(sql, job_config=config)


def test_le_sql_produit_le_schema_terraform(a_blanc):
    attendu = json.loads(
        (RACINE / "terraform/schemas/quittancement.json").read_text(encoding="utf-8")
    )
    job = a_blanc((RACINE / "sql/chargement/quittancement.sql").read_text(encoding="utf-8"))

    obtenu = [(champ.name, champ.field_type) for champ in job.schema]

    assert obtenu == [(colonne["name"], colonne["type"]) for colonne in attendu]


def test_avant_optimisation_le_filtre_ne_reduit_rien(a_blanc):
    complet = a_blanc(f"SELECT * FROM {SOURCE}").total_bytes_processed
    un_mois = a_blanc(f"SELECT * FROM {SOURCE} WHERE mois = '2026-09-01'").total_bytes_processed

    assert un_mois == complet
