"""Génère docs/donnees.js à partir des mesures, des tests et du SQL du dépôt.

Lancer : uv run python scripts/generer_demo.py
"""

import json
import re
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent


def lire(chemin: str) -> str:
    return (RACINE / chemin).read_text(encoding="utf-8")


def lignes_tableau(texte: str, entete: str) -> list[list[str]]:
    bloc = texte.split(entete, 1)[1].split("\n\n", 1)[0]
    lignes = bloc.strip().splitlines()[1:]
    return [[c.strip() for c in ligne.strip("|").split("|")] for ligne in lignes]


def mesures() -> dict:
    cles = {
        ("Un mois", "Table d'origine"): "mois-origine",
        ("Un mois", "Table partitionnée"): "mois-partition",
        ("Depuis 2023", "Table partitionnée"): "evolution-partition",
        ("Depuis 2023", "Vue matérialisée"): "evolution-vue",
        ("Un mois", "Cache"): "mois-cache",
    }
    entete = "| Question | Situation | Octets lus | Octets facturés |"
    resultat = {}
    for question, situation, lus, factures in lignes_tableau(lire("docs/resultats.md"), entete):
        resultat[cles[question, situation]] = {
            "lus": int(lus.replace(" ", "")),
            "factures": int(factures.replace(" ", "")),
        }
    return resultat


def montants() -> list[dict]:
    def centimes(valeur: str) -> int:
        return int(re.sub(r"\D", "", valeur))

    entete = "| Type | Table d'origine | Table optimisée |"
    return [
        {"type": nom, "avant": centimes(avant), "apres": centimes(apres)}
        for nom, avant, apres in lignes_tableau(lire("README.md"), entete)
    ]


def main() -> None:
    tests = lire("terraform/tests/quittancement.tftest.hcl")
    erreur = re.search(r"Cannot query over table .*?elimination", lire("README.md"), re.S)
    donnees = {
        "mesures": mesures(),
        "montants": montants(),
        "messages": re.findall(r'error_message = "(.*?)"', tests),
        "refus": re.sub(r"\s+", " ", erreur.group(0)),
        "sql": {
            nom: lire(f"sql/mesures/{nom}.sql").strip() for nom in ("avant", "apres", "evolution")
        },
    }
    contenu = json.dumps(donnees, ensure_ascii=False, indent=2)
    sortie = "// Fichier généré par scripts/generer_demo.py : ne pas modifier à la main.\n"
    sortie += f"window.DEMO = {contenu};\n"
    (RACINE / "docs/donnees.js").write_text(sortie, encoding="utf-8", newline="\n")
    print(f"{len(donnees['mesures'])} mesures, {len(donnees['messages'])} règles")


if __name__ == "__main__":
    main()
