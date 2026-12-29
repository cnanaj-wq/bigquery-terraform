<h1 align="center">Optimize a BigQuery table and keep the problem from coming back</h1>

<p align="center">
A table that reads 98% fewer bytes on a monthly query, with rules tested by Terraform.
</p>

<p align="center"><a href="README.md">Français</a> · <b>English</b></p>

<p align="center">
  <img src="docs/images/mesures.png" alt="Bytes read and billed for each measurement, taken from INFORMATION_SCHEMA.JOBS" width="900">
</p>

## Why this project

An 864,000-row rent billing table was stored without partitions, with every column as text. Asking for one month read all 48.

Fixing the table by hand solves the problem once. Here, the structure is described in Terraform and tests fail if someone removes a rule.

## Results

| Question | Before | After | Lever |
|---|---:|---:|---|
| One month | 21.32 MiB read | 0.40 MiB read | Monthly partition |
| Since 2023 | 19.23 MiB read | 3,360 bytes read | Materialized view |
| Same query run again | 10 MiB billed | 0 billed | Cache |

Amounts are identical before and after partitioning. BigQuery uses the view without any change to the SQL.

## Quick start

Requirements: a Google Cloud project, `gcloud`, `bq`, Terraform 1.5 or later and [uv](https://docs.astral.sh/uv/). Commands are in PowerShell, run from the repository root.

```powershell
gcloud auth application-default login
$env:GCP_PROJECT = "my-gcp-project"
$env:TF_VAR_project_id = $env:GCP_PROJECT

# Demo source table
Get-Content sql/chargement/source_demo.sql -Raw | bq query --project_id=$env:GCP_PROJECT --location=EU --use_legacy_sql=false

# Optimized table and view
terraform -chdir=terraform init
terraform -chdir=terraform apply

# Load the data (run once only, or rows are duplicated)
("INSERT INTO veloriax_optimise.quittancement (quittance_id, lot_id, mois, type_ligne, montant_centimes) " + (Get-Content sql/chargement/quittancement.sql -Raw)) | bq query --project_id=$env:GCP_PROJECT --location=EU --use_legacy_sql=false
```

Expected result: `Number of affected rows: 864000`.

## Interactive demo

[Open the demo](https://cnanaj-wq.github.io/bigquery-terraform/?lang=en).

The demo replays the measurements with no connection to Google Cloud. It shows which months BigQuery reads and what the test reports when a rule is removed.

```powershell
uv run python -m http.server 8000 --directory docs
```

Then open `http://localhost:8000/?lang=en`.

## Limitations

- The table is small: these measurements validate the method, not a saving in euros.
- Without cache, a query on the table is billed for at least 10 MiB.
- The gain from clustering was not measured.
- Terraform state is local. In a team, use a remote state, for example in a Cloud Storage bucket.

## License and author

Code under the [MIT](LICENSE) license. Data is entirely synthetic.

**Cédric NANA**, BI & Data consultant · [GitHub](https://github.com/cnanaj-wq)
