// Fichier généré par scripts/generer_demo.py : ne pas modifier à la main.
window.DEMO = {
  "mesures": {
    "mois-origine": {
      "lus": 22351163,
      "factures": 23068672
    },
    "mois-partition": {
      "lus": 420000,
      "factures": 10485760
    },
    "evolution-partition": {
      "lus": 20160000,
      "factures": 20971520
    },
    "evolution-vue": {
      "lus": 3360,
      "factures": 10485760
    },
    "mois-cache": {
      "lus": 0,
      "factures": 0
    }
  },
  "montants": [
    {
      "type": "Loyer",
      "avant": 828066724,
      "apres": 828066724
    },
    {
      "type": "Charges",
      "avant": 165611685,
      "apres": 165611685
    },
    {
      "type": "Taxe",
      "avant": 59145358,
      "apres": 59145358
    }
  ],
  "messages": [
    "Le filtre de partition doit rester obligatoire.",
    "La table doit être partitionnée sur la colonne mois.",
    "La partition doit être mensuelle.",
    "La table doit être clusterisée par lot_id.",
    "La protection contre la suppression doit être active par défaut."
  ],
  "refus": "Cannot query over table 'veloriax_optimise.quittancement' without a filter over column(s) 'mois' that can be used for partition elimination",
  "sql": {
    "avant": "SELECT type_ligne, SUM(CAST(montant_centimes AS INT64)) AS montant_centimes\nFROM `veloriax_raw.fact_quittancement`\nWHERE mois = '2026-09-01'\nGROUP BY type_ligne\nORDER BY type_ligne",
    "apres": "SELECT type_ligne, SUM(montant_centimes) AS montant_centimes\nFROM `veloriax_optimise.quittancement`\nWHERE mois = '2026-09-01'\nGROUP BY type_ligne\nORDER BY type_ligne",
    "evolution": "SELECT mois, type_ligne, SUM(montant_centimes) AS montant_centimes\nFROM `veloriax_optimise.quittancement`\nWHERE mois >= '2023-01-01'\nGROUP BY mois, type_ligne\nORDER BY mois, type_ligne"
  }
};
