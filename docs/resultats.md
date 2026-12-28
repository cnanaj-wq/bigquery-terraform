# Résultats mesurés

Table : 864 000 lignes, 48 mois. Mesures du 28/12/2026, une exécution par situation.

| Question | Situation | Octets lus | Octets facturés |
|---|---|---:|---:|
| Un mois | Table d'origine | 22 351 163 | 23 068 672 |
| Un mois | Table partitionnée | 420 000 | 10 485 760 |
| Depuis 2023 | Table partitionnée | 20 160 000 | 20 971 520 |
| Depuis 2023 | Vue matérialisée | 3 360 | 10 485 760 |
| Un mois | Cache | 0 | 0 |

Les totaux du mois de septembre 2026 sont identiques avant et après la partition.

## Ce que montrent ces mesures

- La partition réduit la lecture de 98 % quand on demande un seul mois.
- BigQuery utilise la vue matérialisée sans modification du SQL.
- Seul le cache ramène la facturation à zéro.

## Limites

- Sans cache, chaque requête est facturée au moins 10 Mio : le gain facturé est donc plus faible que le gain de lecture.
- La table est petite. Ces mesures valident la méthode, pas une économie en euros.
- Une seule exécution par situation : les temps de calcul ne sont pas comparés.
- Le gain du clustering n'a pas été mesuré : les partitions sont trop petites.

## Refaire les mesures

Les requêtes sont dans `sql/mesures/`. Le fichier `detail.sql` affiche chaque exécution des dernières 24 heures.
