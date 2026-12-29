# BigQuery FinOps avec Terraform

**Optimisation, industrialisation et contrôle des coûts d'une table BigQuery de quittancement immobilier.**

[![CI](https://github.com/cnanaj-wq/bigquery-terraform/actions/workflows/ci.yml/badge.svg)](https://github.com/cnanaj-wq/bigquery-terraform/actions/workflows/ci.yml)
[![Licence MIT](https://img.shields.io/badge/licence-MIT-1967d2)](LICENSE)
![Terraform 1.5 ou plus](https://img.shields.io/badge/Terraform-%E2%89%A5%201.5-7b42bc)
![Données synthétiques](https://img.shields.io/badge/donn%C3%A9es-synth%C3%A9tiques-1967d2)

[`Résultats`](docs/resultats.md) · [`Journal des changements`](CHANGELOG.md) · [`English`](README.en.md)

`BigQuery` `Terraform` `SQL` `FinOps` `GitHub Actions` `Python` `Data Quality` `Infrastructure as Code`

[![Octets lus et facturés pour chaque mesure](docs/images/mesures.png)](docs/images/mesures.png)

*Mesures relevées dans le journal des requêtes BigQuery, `INFORMATION_SCHEMA.JOBS`.*

---

## Présentation du projet

Pourquoi une requête sur un seul mois lit-elle quatre ans de données ?

Comment corriger le problème puis empêcher qu'il revienne à la prochaine modification ?

Ce projet répond à ces deux questions sur une table de 864 000 lignes. La structure est décrite dans Terraform, les règles sont testées automatiquement et chaque gain est mesuré avant et après.

### Objectifs

- Réduire les octets lus par les requêtes.
- Bloquer les requêtes qui parcourent toute la table.
- Précalculer les agrégats les plus demandés.
- Rendre la structure reproductible d'un projet à l'autre.
- Détecter le retrait d'une règle avant la mise en production.
- Vérifier que les montants restent identiques après l'optimisation.

> **Périmètre du démonstrateur**
>
> Les données sont synthétiques. La table est volontairement petite : les mesures valident la méthode et ne représentent pas une économie en euros.

### Résultats observés

Mesures du 28 décembre 2026, une exécution par situation.

| Question posée | Avant | Après | Levier |
|---|---:|---:|---|
| Montant d'un mois, octets lus | 21,32 Mio | **0,40 Mio** | Partition mensuelle |
| Évolution depuis 2023, octets lus | 19,23 Mio | **3 360 octets** | Vue matérialisée |
| Même requête relancée, octets facturés | 10 Mio | **0** | Cache |

### Par où commencer

| Objectif | Accès |
|---|---|
| Essayer la démo interactive | [Ouvrir la démo](https://cnanaj-wq.github.io/bigquery-terraform/) |
| Voir les gains mesurés | [Résultats détaillés](docs/resultats.md) |
| Comprendre quel levier choisir | [Leviers d'optimisation](#4-leviers-doptimisation) |
| Installer le projet | [Installation et démarrage](#8-installation-et-démarrage) |
| Adapter la table à un autre besoin | [terraform/main.tf](terraform/main.tf) |

---

## Sommaire

- [1. Contexte et besoin métier](#1-contexte-et-besoin-métier)
- [2. Architecture de la solution](#2-architecture-de-la-solution)
- [3. Arborescence du dépôt](#3-arborescence-du-dépôt)
- [4. Leviers d'optimisation](#4-leviers-doptimisation)
- [5. Garde-fous](#5-garde-fous)
- [6. Contrôles automatisés](#6-contrôles-automatisés)
- [7. Mesures et observabilité](#7-mesures-et-observabilité)
- [8. Installation et démarrage](#8-installation-et-démarrage)
- [9. Limites et évolutions](#9-limites-et-évolutions)

---

## 1. Contexte et besoin métier

Le quittancement regroupe les sommes demandées chaque mois aux locataires : loyer, charges et taxe.

La table d'origine contient 6 000 lots sur 48 mois. Toutes ses colonnes sont en texte et elle n'a pas de partition. BigQuery lit donc les 48 mois, même quand la question porte sur un seul.

### Contrôle des montants

L'optimisation ne doit modifier aucun chiffre. Les totaux de septembre 2026 ont été comparés sur les deux tables.

| Type | Table d'origine | Table optimisée |
|---|---:|---:|
| Loyer | 8 280 667,24 € | 8 280 667,24 € |
| Charges | 1 656 116,85 € | 1 656 116,85 € |
| Taxe | 591 453,58 € | 591 453,58 € |

Les montants sont stockés en centimes pour éviter les écarts d'arrondi.

---

## 2. Architecture de la solution

Terraform gère la structure. Le SQL gère les données.

```mermaid
flowchart LR
    A["Table source<br/>tout en texte"] -->|"SQL de chargement"| B["quittancement<br/>partition par mois"]
    B -->|"Rafraîchissement automatique"| C["quittancement_mensuel<br/>vue matérialisée"]
    T["Terraform"] -.->|"Crée et protège"| B
    T -.->|"Crée"| C
    G["GitHub Actions"] -.->|"Teste les règles"| T
```

### Technologies utilisées

| Technologie | Rôle |
|---|---|
| BigQuery | Stockage et calcul |
| Terraform | Description du dataset, de la table et de la vue |
| SQL | Chargement, mesures et suivi |
| Python et pytest | Contrôle du schéma et du SQL |
| pre-commit | Vérifications avant chaque commit |
| GitHub Actions | Vérifications à chaque push |

[![Vue matérialisée dans la console BigQuery](docs/images/vue-console.png)](docs/images/vue-console.png)

*La vue matérialisée créée par Terraform, dans la console BigQuery.*

---

## 3. Arborescence du dépôt

```text
bigquery-terraform/
│
├── .github/workflows/ci.yml       contrôles à chaque push
│
├── terraform/
│   ├── main.tf                    dataset et table partitionnée
│   ├── vue.tf                     vue matérialisée
│   ├── variables.tf, outputs.tf, versions.tf
│   ├── schemas/quittancement.json
│   └── tests/quittancement.tftest.hcl
│
├── sql/
│   ├── chargement/                source de démonstration et chargement
│   ├── mesures/                   requêtes avant et après
│   └── observabilite/             suivi des partitions
│
├── tests/                         tests Python
├── scripts/generer_demo.py        données de la démo, tirées du dépôt
└── docs/                          démo interactive, résultats et captures
```

---

## 4. Leviers d'optimisation

| Levier | Ce qu'il évite | Quand l'utiliser |
|---|---|---|
| Partition | Lire les lignes inutiles | Les requêtes filtrent souvent sur la même date |
| Vue matérialisée | Refaire le même calcul | Plusieurs requêtes partagent un agrégat bien plus petit que la source |
| Cache | Relancer la même requête | Le même utilisateur relance un texte identique |

### Partition

La table est découpée par mois car le quittancement est mensuel. Un découpage par jour n'apporterait rien.

### Vue matérialisée

La vue conserve 144 lignes, soit 48 mois et 3 types, au lieu de 864 000.

BigQuery l'utilise de lui-même : la requête continue d'interroger la table et son SQL ne change pas.

### Cache

Un commentaire ajouté ou un autre mois dans le filtre suffit à manquer le cache. Il complète les deux autres leviers mais ne les remplace pas.

---

## 5. Garde-fous

### Filtre obligatoire

Une requête sans filtre sur le mois est refusée avant d'être facturée.

```text
Cannot query over table 'veloriax_optimise.quittancement'
without a filter over column(s) 'mois' that can be used for partition elimination
```

### Protection contre la suppression

`deletion_protection` empêche Terraform de supprimer la table par erreur.

### Règles testées

| Règle | Conséquence si elle est retirée |
|---|---|
| Filtre de partition obligatoire | Test en échec |
| Partition sur la colonne `mois` | Test en échec |
| Découpage mensuel | Test en échec |
| Cluster sur `lot_id` | Test en échec |
| Protection contre la suppression | Test en échec |

Ces règles sont dans [quittancement.tftest.hcl](terraform/tests/quittancement.tftest.hcl).

---

## 6. Contrôles automatisés

| Contrôle | Nombre | Accès Google Cloud |
|---|---:|---|
| Règles `terraform test` | 5 | Non |
| Tests Python hors ligne | 3 | Non |
| Tests Python à blanc dans BigQuery | 2 | Oui, sans coût |
| Vérifications pre-commit | 12 | Non |

La CI part d'une machine vierge et ne possède aucun identifiant Google Cloud. Les tests BigQuery se lancent donc en local.

[![Contrôles avant commit](docs/images/controles.png)](docs/images/controles.png)

---

## 7. Mesures et observabilité

| Requête | Utilité |
|---|---|
| [avant.sql](sql/mesures/avant.sql) | Montant d'un mois sur la table d'origine |
| [apres.sql](sql/mesures/apres.sql) | La même question sur la table optimisée |
| [evolution.sql](sql/mesures/evolution.sql) | Évolution mensuelle depuis 2023 |
| [detail.sql](sql/mesures/detail.sql) | Octets, cache et vue utilisée pour chaque exécution |
| [partitions.sql](sql/observabilite/partitions.sql) | Lignes, volume et dernière modification par mois |

Chaque mesure porte un label, ce qui permet de la retrouver dans le journal BigQuery.

```powershell
Get-Content sql/mesures/apres.sql -Raw | bq query --project_id=$env:GCP_PROJECT --location=EU --use_legacy_sql=false --nouse_cache --label=mesure:2_partition
```

Le tableau complet est dans [docs/resultats.md](docs/resultats.md).

---

## 8. Installation et démarrage

### Prérequis

- Un projet Google Cloud.
- `gcloud` et `bq`.
- Terraform 1.5 ou plus.
- [uv](https://docs.astral.sh/uv/) pour les tests Python.

Les commandes sont en PowerShell, à lancer depuis la racine du dépôt.

### 1. Se connecter

```powershell
gcloud auth application-default login
$env:GCP_PROJECT = "mon-projet-gcp"
$env:TF_VAR_project_id = $env:GCP_PROJECT
```

### 2. Créer la source de démonstration

```powershell
Get-Content sql/chargement/source_demo.sql -Raw | bq query --project_id=$env:GCP_PROJECT --location=EU --use_legacy_sql=false
```

### 3. Créer la table et la vue

```powershell
terraform -chdir=terraform init
terraform -chdir=terraform apply
```

### 4. Charger les données

```powershell
("INSERT INTO veloriax_optimise.quittancement (quittance_id, lot_id, mois, type_ligne, montant_centimes) " + (Get-Content sql/chargement/quittancement.sql -Raw)) | bq query --project_id=$env:GCP_PROJECT --location=EU --use_legacy_sql=false
```

Résultat attendu : `Number of affected rows: 864000`. Cette étape ne se lance qu'une fois, sinon les lignes sont doublées.

### 5. Lancer les contrôles

```powershell
uv sync
uv run pytest
terraform -chdir=terraform test
```

### 6. Ouvrir la démo interactive

Elle est [en ligne](https://cnanaj-wq.github.io/bigquery-terraform/). Pour la lancer en local, suivre les étapes ci-dessous.

La démo rejoue les mesures du 28 décembre 2026, sans connexion à Google Cloud. Elle montre les mois lus par BigQuery et ce que signale le test quand une règle est retirée.

```powershell
uv run python -m http.server 8000 --directory docs
```

Ouvrir ensuite `http://localhost:8000`. Après une modification des mesures, du SQL ou des tests, régénérer les données :

```powershell
uv run python scripts/generer_demo.py
```

---

## 9. Limites et évolutions

- Sans cache, une requête sur la table est facturée au moins 10 Mio.
- Le gain du clustering n'a pas été mesuré car les partitions sont trop petites.
- Les temps de calcul ne sont pas comparés : une seule exécution par situation.
- Les données de démonstration ont le même nombre de lignes que celles des mesures mais pas les mêmes montants.

| Sujet | Statut |
|---|---|
| Partition, filtre obligatoire et vue matérialisée | Réalisé |
| Tests et intégration continue | Réalisé |
| Mesures avant et après | Réalisé |
| État Terraform partagé | À faire |
| Déploiement depuis GitHub Actions | À faire |

---

## Auteur et licence

**Cédric NANA**

Consultant Senior BI & Data | Expert Qlik | Data Engineering & Agentic AI

[Portfolio](https://cnanaj-wq.github.io/) · [GitHub](https://github.com/cnanaj-wq)

Code sous licence [MIT](LICENSE). Voir aussi [CONTRIBUTING.md](CONTRIBUTING.md) et [SECURITY.md](SECURITY.md).

---

*Projet de démonstration technique réalisé à partir de données synthétiques.*
