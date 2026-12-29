/* Démo BigQuery FinOps : rejoue les mesures de donnees.js, sans connexion à Google Cloud. */
(function () {
  const D = window.DEMO, S = window.Socle, $ = (s) => document.querySelector(s);
  const MOIS = 48, VISE = 44; // janvier 2023 à décembre 2026 ; septembre 2026
  const el = (tag, texte, attrs = {}) => { const n = document.createElement(tag); if (texte != null) n.textContent = texte; Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); return n; };

  const QUESTIONS = {
    mois: ["Combien a-t-on quittancé en septembre 2026 ?", "How much was invoiced in September 2026?"],
    evolution: ["Comment le montant évolue-t-il depuis 2023 ?", "How has the amount changed since 2023?"],
    libre: ["Même calcul, sans préciser de mois", "Same calculation, without naming a month"],
  };
  const SITUATIONS = {
    origine: ["Table d'origine", "Original table"],
    partition: ["Table partitionnée par mois", "Table partitioned by month"],
    vue: ["Vue matérialisée", "Materialized view"],
    cache: ["Cache, requête relancée à l'identique", "Cache, identical query run again"],
  };
  /* Part de chaque mois lue : 1 = tout le mois, 0 = rien. */
  const CAS = {
    "mois-origine": { sql: "avant", lu: () => 1, texte: ["Les 48 mois sont lus. La table n'a pas de partition : BigQuery ne peut pas écarter les 47 autres.", "All 48 months are read. The table has no partition, so BigQuery cannot skip the other 47."] },
    "mois-partition": { sql: "apres", juste: true, lu: (i) => (i === VISE ? 1 : 0), texte: ["Un seul mois est lu : celui de la question. La facture s'arrête au minimum de 10 Mio.", "Only one month is read: the one in the question. Billing stops at the 10 MiB minimum."] },
    "mois-cache": { sql: "apres", juste: true, lu: () => 0, texte: ["Rien n'est lu ni facturé. Un autre mois ou un commentaire ajouté suffit à manquer le cache.", "Nothing is read or billed. Another month or one added comment is enough to miss the cache."] },
    "evolution-partition": { sql: "evolution", lu: () => 1, texte: ["La question porte sur les 48 mois : la partition n'aide pas, tout est lu.", "The question covers all 48 months: partitioning does not help, everything is read."] },
    "evolution-vue": { sql: "evolution", juste: true, lu: () => 0.08, texte: ["BigQuery lit 144 lignes déjà calculées, trois par mois, au lieu de 864 000. Le SQL n'a pas changé.", "BigQuery reads 144 precomputed rows, three per month, instead of 864,000. The SQL did not change."] },
    "libre-partition": { sql: "libre", refus: true, lu: () => 0, texte: ["Requête refusée avant d'être facturée. Message de BigQuery :", "Query rejected before being billed. BigQuery's message:"] },
  };
  const REGLES = [
    ["Filtre de partition obligatoire", "Mandatory partition filter", "require_partition_filter = true", "The partition filter must stay mandatory."],
    ["Partition sur la colonne mois", "Partition on the mois column", 'field = "mois"', "The table must be partitioned on the mois column."],
    ["Découpage mensuel", "Monthly partitions", 'type = "MONTH"', "The partition must be monthly."],
    ["Cluster sur le lot", "Clustering on the unit", 'clustering = ["lot_id"]', "The table must be clustered by lot_id."],
    ["Protection contre la suppression", "Deletion protection", "deletion_protection = var.protection_suppression", "Deletion protection must be on by default."],
  ];

  const etat = { question: "mois", situation: "origine" };
  const actives = REGLES.map(() => true);
  const L = (paire) => S.t(paire[0], paire[1]);
  const cle = () => `${etat.question}-${etat.situation}`;
  function octets(n) {
    if (n < 100000) return `${S.nombre(n)} ${n > 1 ? S.t("octets", "bytes") : S.t("octet", "bytes")}`;
    const mio = n / 1048576;
    return `${S.nombre(mio, Number.isInteger(mio) ? 0 : 2)} ${S.t("Mio", "MiB")}`;
  }

  /* ---------- Calendrier ---------- */
  const cal = $("#calendrier"), cases = [];
  function dessinerCalendrier() {
    cal.replaceChildren(el("span", ""));
    cases.length = 0;
    const initiales = S.t("JFMAMJJASOND", "JFMAMJJASOND");
    [...initiales].forEach((m) => cal.append(el("span", m)));
    for (let i = 0; i < MOIS; i++) {
      if (i % 12 === 0) cal.append(el("span", 2023 + i / 12, { class: "an" }));
      const c = el("i"); cases.push(c); cal.append(c);
    }
  }

  /* ---------- Choix ---------- */
  function dessinerChoix(hote, nom, options, choisi, dispo) {
    const box = $(hote), focus = box.contains(document.activeElement) ? document.activeElement.value : null;
    box.querySelectorAll("label").forEach((n) => n.remove());
    Object.entries(options).forEach(([id, paire]) => {
      const lab = el("label"), inp = el("input", null, { type: "radio", name: nom, value: id }), txt = el("span", L(paire));
      const ok = dispo(id);
      inp.checked = id === choisi; inp.disabled = !ok;
      if (!ok) txt.append(el("small", S.t("Non mesuré pour cette question", "Not measured for this question")));
      inp.addEventListener("change", () => choisir(nom, id));
      lab.append(inp, txt); box.append(lab);
      if (id === focus) inp.focus();
    });
  }
  function choisir(nom, id) {
    etat[nom] = id;
    if (!CAS[cle()]) etat.situation = Object.keys(SITUATIONS).find((s) => CAS[`${etat.question}-${s}`]);
    afficher(true);
  }

  /* ---------- Résultat ---------- */
  let anims = [];
  function afficher(anime) {
    dessinerChoix("#questions", "question", QUESTIONS, etat.question, () => true);
    dessinerChoix("#situations", "situation", SITUATIONS, etat.situation, (s) => !!CAS[`${etat.question}-${s}`]);
    const cas = CAS[cle()], mes = D.mesures[cle()];
    cal.classList.toggle("juste", !!cas.juste);
    cal.classList.toggle("refus", !!cas.refus);
    cases.forEach((c, i) => c.classList.toggle("vise", etat.question === "mois" && i === VISE));

    anims.forEach((a) => a.stop()); anims = [];
    const M = anime && S.motion;
    cases.forEach((c, i) => {
      const but = cas.lu(i);
      c.style.setProperty("--lu", M && but ? 0 : but);
      if (M && but) anims.push(M.animate(0, but, { duration: 0.35, delay: but === 1 && !cas.juste ? i * 0.014 : 0, ease: [0.2, 0.7, 0.2, 1], onUpdate: (v) => c.style.setProperty("--lu", v) }));
    });

    const constat = $("#constat");
    constat.replaceChildren(L(cas.texte));
    if (cas.refus) constat.append(el("br"), el("code", D.refus, { lang: S.lang === "en" ? "en" : "", translate: "no" }));
    cal.setAttribute("aria-label", `${S.t("Calendrier des 48 mois de la table.", "Calendar of the table's 48 months.")} ${L(cas.texte)}`);
    $("#lus").textContent = mes ? octets(mes.lus) : S.t("Aucun", "None");
    $("#factures").textContent = mes ? octets(mes.factures) : S.t("Aucun", "None");
    $("#sql").textContent = cas.sql === "libre" ? D.sql.apres.split("\n").filter((l) => !l.startsWith("WHERE")).join("\n") : D.sql[cas.sql];
    dessinerMesures();
  }
  function dessinerMesures() {
    $("#mesures tbody").replaceChildren(...Object.entries(D.mesures).map(([k, m]) => {
      const [q, s] = k.split("-"), tr = el("tr");
      if (k === cle()) { tr.className = "actif"; tr.setAttribute("aria-current", "true"); }
      tr.append(el("th", q === "mois" ? S.t("Un mois", "One month") : S.t("Depuis 2023", "Since 2023"), { scope: "row" }),
        el("td", L(SITUATIONS[s]).split(",")[0]), el("td", octets(m.lus), { class: "n" }), el("td", octets(m.factures), { class: "n" }));
      return tr;
    }));
  }

  /* ---------- Règles ---------- */
  function dessinerRegles() {
    $("#listeRegles").replaceChildren(...REGLES.map((r, i) => {
      const li = el("li"), lab = el("label"), txt = el("span", S.t(r[0], r[1]));
      const inp = el("input", null, { type: "checkbox", role: "switch" });
      txt.append(el("code", r[2]));
      inp.checked = actives[i];
      inp.addEventListener("change", () => { actives[i] = inp.checked; dessinerVerdict(true); });
      lab.append(txt, inp); li.append(lab);
      return li;
    }));
  }
  function dessinerVerdict(anime) {
    const box = $("#verdict"), rates = REGLES.map((r, i) => i).filter((i) => !actives[i]);
    box.classList.toggle("echec", rates.length > 0);
    if (!rates.length) {
      box.replaceChildren(el("h3", S.t("Test réussi", "Test passed")), el("p", S.t("Les cinq règles sont en place.", "All five rules are in place.")));
    } else {
      const ul = el("ul");
      rates.forEach((i) => ul.append(el("li", S.t(D.messages[i], REGLES[i][3]))));
      box.replaceChildren(el("h3", S.t("Test en échec", "Test failed")), ul,
        el("p", S.t("La CI passe au rouge : la règle retirée est signalée avant la mise en production.", "The CI turns red: the removed rule is reported before it reaches production.")));
    }
    if (anime && S.motion) S.motion.animate(box, { opacity: [0.4, 1] }, { duration: 0.25 });
  }

  /* ---------- Montants ---------- */
  function dessinerTotaux() {
    const euros = (c) => (c / 100).toLocaleString(S.lang === "en" ? "en-GB" : "fr-FR", { style: "currency", currency: "EUR" });
    const noms = { Loyer: "Rent", Charges: "Service charges", Taxe: "Tax" };
    $("#totaux tbody").replaceChildren(...D.montants.map((m) => {
      const tr = el("tr");
      tr.append(el("th", S.t(m.type, noms[m.type]), { scope: "row" }), ...[m.avant, m.apres, m.apres - m.avant].map((v) => el("td", euros(v), { class: "n" })));
      return tr;
    }));
  }

  function tout(anime) { dessinerCalendrier(); afficher(anime); dessinerRegles(); dessinerVerdict(false); dessinerTotaux(); }
  S.onLang(() => tout(false));
  tout(true);
})();
