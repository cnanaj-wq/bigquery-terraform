# Contribuer

Les corrections et les idées sont les bienvenues.

## Signaler une anomalie ou proposer une idée

Ouvre une issue avec le modèle proposé. Indique ce que tu as lancé, ce que tu attendais et ce que tu as obtenu.

## Proposer une modification

1. Crée une branche à partir de `main`.
2. Lance les contrôles avant de pousser :

   ```powershell
   terraform -chdir=terraform init -backend=false
   uv run pre-commit run --all-files
   terraform -chdir=terraform test
   ```

3. Ouvre une pull request qui explique le pourquoi du changement.

## Règles

- Aucune donnée personnelle, aucun secret, aucun fichier d'application volumineux.
- Tout chiffre ajouté à la documentation doit pouvoir être recalculé par une commande du dépôt.
