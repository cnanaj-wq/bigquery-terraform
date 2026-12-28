<h1 align="center">Optimiser une table BigQuery et empêcher le problème de revenir</h1>

<p align="center">
Pour les Data Engineers et Tech Leads : une table qui lit 98 % d'octets en moins sur une requête mensuelle, avec des règles testées par Terraform.
</p>

<p align="center"><b>Français</b> · <a href="README.en.md">English</a></p>

<p align="center">
  <img src="https://github.com/cnanaj-wq/bigquery-terraform/actions/workflows/ci.yml/badge.svg" alt="État de la CI">
  <img src="https://img.shields.io/badge/licence-MIT-1967d2" alt="Licence MIT">
  <img src="https://img.shields.io/badge/Terraform-%E2%89%A5%201.5-7b42bc" alt="Terraform 1.5 ou plus">
  <img src="https://img.shields.io/badge/donn%C3%A9es-synth%C3%A9tiques-1967d2" alt="Données synthétiques">
</p>

<p align="center">
  <a href="#démarrage-rapide">Démarrage</a> · <a href="#résultats">Résultats</a> · <a href="#architecture">Architecture</a> · <a href="docs/resultats.md">Mesures détaillées</a>
</p>

<p align="center">
  <img src="docs/images/mesures.png" alt="Octets lus et facturés pour chaque mesure, relevés dans INFORMATION_SCHEMA.JOBS" width="900">
</p>

## Pourquoi ce projet

Une table de quittancement de 864 000 lignes était stockée sans partition, avec toutes ses colonnes en texte. Demander un seul mois lisait les 48.

Corriger la table à la main règle le problème une fois. Ici, la structure est décrite dans Terraform et des tests échouent si quelqu'un retire une règle.

## Résultats

| Question | Avant | Après | Levier |
|---|---:|---:|---|
| Un mois | 21,32 Mio lus | 0,40 Mio lus | Partition mensuelle |
| Depuis 2023 | 19,23 Mio lus | 3 360 octets lus | Vue matérialisée |
| Même requête relancée | 10 Mio facturés | 0 facturé | Cache |

Les montants sont identiques avant et après la partition. BigQuery utilise la vue sans modification du SQL.

## Architecture

```mermaid
flowchart LR
    A[Table source<br/>tout en texte] -->|SQL de chargement| B[quittancement<br/>partition par mois]
    B -->|rafraîchissement automatique| C[quittancement_mensuel<br/>vue matérialisée]
    T[Terraform] -.->|crée et protège| B
    T -.->|crée| C
```

Terraform gère la structure. Le SQL gère les données.

## Démarrage rapide

Prérequis : un projet Google Cloud, `gcloud`, `bq`, Terraform 1.5 ou plus et [uv](https://docs.astral.sh/uv/). Les commandes sont en PowerShell, à lancer depuis la racine du dépôt.

**1. Se connecter et choisir le projet**

```powershell
gcloud auth application-default login
$env:GCP_PROJECT = "mon-projet-gcp"
$env:TF_VAR_project_id = $env:GCP_PROJECT
```

**2. Créer la table source de démonstration**

```powershell
Get-Content sql/chargement/source_demo.sql -Raw | bq query --project_id=$env:GCP_PROJECT --location=EU --use_legacy_sql=false
```

**3. Créer la table optimisée et la vue**

```powershell
terraform -chdir=terraform init
terraform -chdir=terraform apply
```

**4. Charger les données**

```powershell
("INSERT INTO veloriax_optimise.quittancement (quittance_id, lot_id, mois, type_ligne, montant_centimes) " + (Get-Content sql/chargement/quittancement.sql -Raw)) | bq query --project_id=$env:GCP_PROJECT --location=EU --use_legacy_sql=false
```

Résultat attendu : `Number of affected rows: 864000`. Ne lance cette étape qu'une fois, sinon les lignes sont doublées.

## Choisis ta prochaine étape

| Je veux… | Aller à |
|---|---|
| Vérifier les chiffres | [docs/resultats.md](docs/resultats.md) |
| Refaire les mesures | [sql/mesures](sql/mesures) |
| Adapter la table à mon besoin | [terraform/main.tf](terraform/main.tf) |
| Voir les règles protégées | [terraform/tests](terraform/tests) |
| Surveiller les partitions | [sql/observabilite](sql/observabilite) |

## Ce qu'il y a dedans

| Élément | Compte | Rôle |
|---|---:|---|
| Ressources Terraform | 3 | Dataset, table et vue matérialisée |
| Règles vérifiées par `terraform test` | 5 | Filtre obligatoire, partition, cluster, protection |
| Tests Python | 5 | 3 hors ligne, 2 à blanc dans BigQuery |

Lancer les contrôles qui ne demandent aucun accès à Google Cloud, après `terraform init` :

```powershell
uv sync
uv run pytest
terraform -chdir=terraform test
```

## Plan du dépôt

```text
terraform/           structure : table, vue, schéma et tests
sql/chargement/      données : source de démonstration et chargement
sql/mesures/         preuves : requêtes avant et après
sql/observabilite/   suivi des partitions
tests/               tests Python
docs/                résultats et captures
```

## Limites

- La table est petite : ces mesures valident la méthode, pas une économie en euros.
- Sans cache, une requête sur la table est facturée au moins 10 Mio.
- Le gain du clustering n'a pas été mesuré.
- L'état Terraform est local. En équipe, utilise un état distant, par exemple dans un bucket Cloud Storage.
- Les données de démonstration ont le même volume de lignes que celles des mesures, pas les mêmes montants.

## Contribuer

Voir [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md) et le [journal des changements](CHANGELOG.md).

## Licence et auteur

Code sous licence [MIT](LICENSE). Données entièrement synthétiques.

**Cédric NANA**, Consultant BI & Data | Modern Cloud Architecture | Agentic Analytics · [GitHub](https://github.com/cnanaj-wq)
