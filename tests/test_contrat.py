"""Contrôles hors ligne : le schéma et le SQL respectent les règles de l'audit."""

import json
import re
from pathlib import Path

RACINE = Path(__file__).parent.parent
SCHEMA = json.loads((RACINE / "terraform/schemas/quittancement.json").read_text(encoding="utf-8"))
SQL = (RACINE / "sql/chargement/quittancement.sql").read_text(encoding="utf-8")
TYPES = {colonne["name"]: colonne["type"] for colonne in SCHEMA}


def test_colonnes_uniques():
    assert len(TYPES) == len(SCHEMA)


def test_date_et_montant_sont_types():
    assert TYPES["mois"] == "DATE"
    assert TYPES["montant_centimes"] == "INTEGER"


def test_pas_de_select_etoile():
    assert not re.search(r"select\s+\*", SQL, flags=re.IGNORECASE)
