// Moteur : sauvegarde, progression, révision espacée, quêtes, trophées, fabrique de questions
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ty = s => esc(s).replace(/ ([?!:;»])/g, "\u00a0$1").replace(/« /g, "«\u00a0").replace(/§ /g, "§\u00a0").replace(/[\wÀ-ÿ]+-(?:t-)?(?:ils?|elles?|on|ce|je|tu|nous|vous)(?![\wÀ-ÿ-])/g, '<span class="ins">$&</span>');
const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
const alea = n => Math.floor(Math.random() * n);
const melange = (a, r = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const graine = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const iso = (d = new Date()) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const numJour = (s = iso()) => { const [y, m, d] = s.split("-").map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
const pl = (n, un, des) => n + " " + (n > 1 ? des || un + "s" : un);

const A = Object.fromEntries(D.auteurs.map(a => [a.id, a]));
const DOM = Object.keys(D.domaines);

/* ---------- Sauvegarde ---------- */
const CLE = "anabase-v1", CLE_PARTIE = "anabase-partie";
const NEUF = () => ({
  v: 1, t: 0, but: "", xp: 0, ob: 30, roul: 1, cartes: {}, neuves: {}, etapes: {}, boss: {}, srs: {}, au: {}, dom: {}, jours: {},
  serie: { n: 0, best: 0, last: "", epo: 1 }, quetes: { j: "", l: [], coffre: 0 }, cpt: {}, troph: {}, concours: [], carnet: {}, fav: {},
  reg: { son: 1, theme: "auto", texte: 1, chrono: 1 }, dernier: ""
});
let S = NEUF();
const stock = {
  lire(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  ecrire(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }
};
function charger(o) {
  const n = NEUF();
  if (!o || typeof o !== "object" || o.v !== 1) return n;
  for (const k in n) if (o[k] !== undefined && typeof o[k] === typeof n[k]) n[k] = n[k] && typeof n[k] === "object" && !Array.isArray(n[k]) ? { ...n[k], ...o[k] } : o[k];
  return n;
}
S = charger(stock.lire(CLE));
let nuage = null; // sauvegarde privée du compte, quand la page est ouverte dans Claude
function sauver() { S.t = Date.now(); stock.ecrire(CLE, S); if (nuage) nuage.plusTard(); }

/* ---------- Niveaux ---------- */
const cout = n => 100 + 25 * (n - 1);
function niveau(xp = S.xp) { let n = 1, r = xp; while (r >= cout(n)) { r -= cout(n); n++; } return { n, r, c: cout(n), p: r / cout(n) }; }
const GRADES = [[1, "Première écoute"], [3, "Licence"], [6, "Master"], [9, "Préparation au Capes"], [12, "Admissibilité au Capes"], [15, "Capes"], [19, "Préparation à l'agrégation"], [24, "Admissibilité à l'agrégation"], [30, "Agrégation"], [36, "Doctorat"], [43, "Chaire de philosophie"], [50, "Sagesse"]];
const grade = n => GRADES.filter(g => g[0] <= n).pop()[1];
const gradeSuivant = n => GRADES.find(g => g[0] > n);
const DEGRES = [
  { n: 1, t: "Les ombres", d: "Enchaîné au fond de la caverne, on prend les ombres pour les choses." },
  { n: 5, t: "Le feu", d: "On se retourne : les ombres avaient une cause." },
  { n: 10, t: "La montée", d: "Le chemin est rude et escarpé, mais la lumière est devant." },
  { n: 17, t: "Les reflets", d: "Dehors, on regarde d'abord les images dans l'eau." },
  { n: 26, t: "Les astres", d: "On lève les yeux vers le ciel, encore de nuit." },
  { n: 37, t: "Le soleil", d: "On contemple enfin ce qui fait voir toutes choses." }
];
const degre = n => { let i = 0; DEGRES.forEach((d, k) => { if (n >= d.n) i = k; }); return i; };

/* ---------- Annonces (niveaux, trophées, quêtes) ---------- */
const annonces = [];
function gagner(xp, ob = 0) {
  const a = niveau().n; S.xp += xp; S.ob += ob;
  const j = iso(); S.jours[j] = (S.jours[j] || 0) + xp;
  const b = niveau().n;
  if (b > a) { S.roul += b - a; annonces.push({ k: "niveau", n: b, deg: degre(b) > degre(a) ? degre(b) : -1, grade: grade(b) !== grade(a) ? grade(b) : "" }); }
}

/* ---------- Quêtes ---------- */
const QUETES = {
  juste: { t: n => `Donner ${n} bonnes réponses`, n: 25 },
  etape: { t: n => `Réussir ${n} étapes du parcours`, n: 2 },
  revision: { t: () => "Faire une révision du jour", n: 1 },
  affilee: { t: n => `Enchaîner ${n} bonnes réponses`, n: 8 },
  sprint: { t: () => "Jouer un sprint", n: 1 },
  frise: { t: n => `Remettre ${n} séries dans l'ordre`, n: 3 },
  agr: { t: n => `${n} bonnes réponses sur le programme 2027`, n: 8 },
  mor: { t: n => `${n} bonnes réponses en morale`, n: 6 },
  met: { t: n => `${n} bonnes réponses en métaphysique`, n: 6 },
  log: { t: n => `${n} bonnes réponses en logique`, n: 6 },
  fiche: { t: n => `Lire ${n} fiches de philosophes`, n: 3 },
  atelier: { t: () => "Construire un plan à l'atelier", n: 1 },
  texte: { t: () => "Expliquer un texte", n: 1 }
};
function quetesDuJour() {
  const j = iso();
  if (S.quetes.j !== j) {
    const r = graine(numJour(j) * 7919), dispo = melange(Object.keys(QUETES).filter(k => k !== "juste"), r).slice(0, 2);
    S.quetes = { j, coffre: 0, l: ["juste", ...dispo].map(k => ({ k, n: QUETES[k].n, c: 0, f: 0 })) };
  }
  return S.quetes;
}
function evt(k, n = 1, max = false) {
  S.cpt[k] = max ? Math.max(S.cpt[k] || 0, n) : (S.cpt[k] || 0) + n;
  for (const q of quetesDuJour().l) if (q.k === k && !q.f) {
    q.c = Math.min(q.n, max ? Math.max(q.c, n) : q.c + n);
    if (q.c >= q.n) { q.f = 1; S.ob += 15; S.xp += 0; gagner(15); annonces.push({ k: "quete", t: QUETES[k].t(q.n) }); }
  }
  if (!S.quetes.coffre && S.quetes.l.every(q => q.f)) { S.quetes.coffre = 1; S.roul++; annonces.push({ k: "coffre" }); }
}

/* ---------- Série de jours ---------- */
function marquerJour() {
  const j = iso(), s = S.serie; if (s.last === j) return;
  const ecart = s.last ? numJour(j) - numJour(s.last) : 0;
  if (ecart === 1) s.n++;
  else if (ecart > 1 && ecart - 1 <= s.epo) { s.epo -= ecart - 1; s.n++; }
  else s.n = 1;
  s.last = j; s.best = Math.max(s.best, s.n);
  if (s.n % 7 === 0 && s.epo < 3) s.epo++;
  annonces.push({ k: "serie", n: s.n });
}
function serieActuelle() { const s = S.serie; if (!s.last) return 0; const e = numJour() - numJour(s.last); return e <= 1 || e - 1 <= s.epo ? s.n : 0; }

/* ---------- Trophées ---------- */
const nbCartes = () => Object.keys(S.cartes).length;
const etoiles = m => D.parcours[m].reduce((n, _, i) => n + (S.etapes[m + i] || 0), 0);
const totalEtoiles = () => DOM.reduce((n, m) => n + etoiles(m), 0);
const maxEtoiles = DOM.reduce((n, m) => n + D.parcours[m].length * 3, 0);
const TROPHEES = [
  ["etonnement", "L'étonnement", "Terminer une première partie", () => S.cpt.partie || 0, 1],
  ["maieutique", "Maïeutique", "Donner 100 bonnes réponses", () => S.cpt.juste || 0, 100],
  ["dialectique", "Dialectique ascendante", "Donner 500 bonnes réponses", () => S.cpt.juste || 0, 500],
  ["encyclopedie", "Encyclopédie", "Donner 2 000 bonnes réponses", () => S.cpt.juste || 0, 2000],
  ["evidence", "Évidence", "Enchaîner 10 bonnes réponses", () => S.cpt.affilee || 0, 10],
  ["chaine", "Longues chaînes de raisons", "Enchaîner 25 bonnes réponses", () => S.cpt.affilee || 0, 25],
  ["sansfaute", "Science intuitive", "Réussir 5 parties sans faute", () => S.cpt.parfait || 0, 5],
  ["habitude", "L'habitude", "Jouer 3 jours de suite", () => S.serie.best, 3],
  ["conatus", "Conatus", "Persévérer 7 jours de suite", () => S.serie.best, 7],
  ["duree", "La durée", "Jouer 30 jours de suite", () => S.serie.best, 30],
  ["retour", "Éternel retour", "Jouer 100 jours en tout", () => Object.keys(S.jours).length, 100],
  ["reminiscence", "Réminiscence", "Faire 10 révisions du jour", () => S.cpt.revision || 0, 10],
  ["memoire", "Matière et mémoire", "Ancrer 60 questions en mémoire longue", () => Object.values(S.srs).filter(x => x[0] >= 4).length, 60],
  ["sprint", "L'instant", "Réussir 20 réponses dans un sprint", () => S.cpt.recordSprint || 0, 20],
  ["doute", "Doute hyperbolique", "Tenir 25 questions au doute", () => S.cpt.recordDoute || 0, 25],
  ["historien", "Raison dans l'histoire", "Remettre 30 séries dans l'ordre", () => S.cpt.frise || 0, 30],
  ["herme", "Herméneute", "Expliquer tous les textes", () => Object.keys(S.cpt.textes || {}).length, D.textes.length],
  ["archi", "Architectonique", "Mener à bien tous les ateliers", () => Object.keys(S.cpt.sujets || {}).length, D.sujets.length],
  ["carnet", "Pensées détachées", "Problématiser 10 sujets du jour", () => Object.keys(S.carnet).length, 10],
  ["admissible", "Admissible", "Obtenir 12 à un concours blanc", () => Math.max(0, ...S.concours.map(c => c.n)), 12],
  ["major", "Major", "Obtenir 17 à un concours blanc", () => Math.max(0, ...S.concours.map(c => c.n)), 17],
  ["etoile", "Le ciel étoilé", "Réunir 40 étoiles", totalEtoiles, 40],
  ["cosmos", "Cosmos", "Réunir toutes les étoiles", totalEtoiles, maxEtoiles],
  ["disputatio", "Disputatio", "Vaincre un premier maître", () => Object.keys(S.boss).length, 1],
  ["agon", "Agôn", "Vaincre les huit maîtres", () => Object.keys(S.boss).length, 8],
  ["cabinet", "Le cabinet", "Découvrir 20 philosophes", nbCartes, 20],
  ["banquet", "Le Banquet", "Découvrir 50 philosophes", nbCartes, 50],
  ["pantheon", "Le Panthéon", "Découvrir tous les philosophes", nbCartes, D.auteurs.length],
  ["disciple", "Disciple", "Maîtriser un philosophe à l'or", () => Object.values(S.au).filter(n => n >= 15).length, 1],
  ["programme", "Au programme", "Réussir toutes les étapes de l'agrégation 2027", () => D.parcours.agr.filter((_, i) => S.etapes["agr" + i]).length, D.parcours.agr.length]
].map(t => ({ id: t[0], nom: t[1], d: t[2], v: t[3], c: t[4] }));
function verifierTrophees() { for (const t of TROPHEES) if (!S.troph[t.id] && t.v() >= t.c) { S.troph[t.id] = iso(); S.ob += 20; annonces.push({ k: "trophee", t }); } }

/* ---------- Révision espacée ---------- */
const DELAIS = [0, 1, 3, 7, 16, 35, 90];
function noterMemoire(id, ok) {
  if (!id || !Q.has(id)) return;
  const j = numJour(), x = S.srs[id];
  if (!x) S.srs[id] = ok ? [2, j + DELAIS[2]] : [1, j + 1];
  else if (!ok) S.srs[id] = [1, j + 1];
  else if (x[1] <= j) { const b = Math.min(6, x[0] + 1); S.srs[id] = [b, j + DELAIS[b]]; }
}
const aRevoir = () => { const j = numJour(); return Object.keys(S.srs).filter(id => S.srs[id][1] <= j && Q.has(id)).sort((a, b) => S.srs[a][0] - S.srs[b][0] || S.srs[a][1] - S.srs[b][1]); };
let parDomaine = null; // chaque question compte selon son ancrage : vue puis retrouvée juste à plusieurs jours d'intervalle
function maitrise(m) {
  if (!parDomaine) { parDomaine = {}; for (const id of Q.keys()) (parDomaine[faire(id).m] ||= []).push(id); }
  const l = parDomaine[m] || []; return l.length ? l.reduce((s, id) => s + (S.srs[id] ? Math.min(5, S.srs[id][0]) / 5 : 0), 0) / l.length : 0;
}
function noter(q, ok, combo) {
  const m = q.m;
  if (m) { const d = S.dom[m] || [0, 0, .5]; S.dom[m] = [d[0] + (ok ? 1 : 0), d[1] + 1, d[2] * .95 + (ok ? .05 : 0)]; }
  noterMemoire(q.id, ok);
  if (ok) { if (q.a) S.au[q.a] = (S.au[q.a] || 0) + 1; evt("juste"); if (m) evt(m); evt("affilee", combo, true); }
}

/* ---------- Fabrique de questions ---------- */
const Q = new Map(); // identifiant stable → fonction qui construit la question
const choix = (o, bon, faux) => { const l = melange([bon, ...faux.slice(0, 3)]); return { k: "qcm", ...o, o: l, ok: l.indexOf(bon) }; };
const autres = (liste, n, garder) => melange(liste.filter(garder)).slice(0, n);
const freres = { socrate: "platon", platon: "socrate" };
function leurresAuteurs(id, n = 3) {
  const a = A[id], ok = x => x.id !== id && freres[id] !== x.id;
  const proches = autres(D.auteurs, 9, x => ok(x) && x.p === a.p), loin = autres(D.auteurs, 6, x => ok(x) && Math.abs(x.p - a.p) === 1);
  return melange([...proches.slice(0, n - 1), ...(loin.length ? loin : proches.slice(n - 1))].slice(0, n + 1)).slice(0, n).map(x => x.nom);
}
for (const m of DOM) D.parcours[m].forEach((e, i) => { e.ids = e.q.map(x => { const id = "q" + hash(x[0]); Q.set(id, () => choix({ id, q: x[0], e: x[2], a: x[3], m, tag: D.domaines[m].court }, x[1][0], x[1].slice(1))); return id; }); });
D.vf.forEach(v => { v.id = "v" + hash(v.t); Q.set(v.id, () => ({ k: "vf", id: v.id, t: v.t, v: v.v, e: v.e, m: v.m, tag: "Vrai ou faux" })); });
D.concepts.forEach(c => {
  c.id = "c" + hash(c.t + c.a);
  Q.set(c.id, () => {
    const e = `${c.t} : ${c.d} ${c.ref}.`, base = { id: c.id, e, a: c.a, m: c.m, tag: "Notion" };
    let v = autres(D.concepts, 3, x => x.t !== c.t && x.m === c.m); if (v.length < 3) v = autres(D.concepts, 3, x => x.t !== c.t);
    return Math.random() < .55 ? choix({ ...base, q: "Quelle notion répond à cette définition ?", cit: c.d }, c.t, v.map(x => x.t)) : choix({ ...base, q: `Que désigne « ${c.t} » chez ${A[c.a].nom} ?` }, c.d, v.map(x => x.d));
  });
});
D.citations.forEach(c => { c.id = "t" + hash(c.t); Q.set(c.id, () => choix({ id: c.id, q: "Qui parle ainsi ?", cit: c.t, guil: 1, e: `${c.s}. ${A[c.a].these}`, a: c.a, m: "his", tag: "Citation" }, A[c.a].nom, leurresAuteurs(c.a))); });
D.oeuvres.forEach(o => { o.id = "o" + hash(o.t + o.a); Q.set(o.id, () => choix({ id: o.id, q: "Qui est l'auteur de cette œuvre ?", cit: o.t, ital: 1, e: `${o.t}${o.y ? " (" + o.y + ")" : ""}. ${A[o.a].these}`, a: o.a, m: "his", tag: "Œuvre" }, A[o.a].nom, leurresAuteurs(o.a))); });
D.distinctions.forEach(d => {
  d.id = "d" + hash(d.a + d.b);
  Q.set(d.id, () => { const p = Math.random() < .5, v = autres(D.distinctions, 2, x => x !== d && x.a !== d.a); return choix({ id: d.id, q: `Dans le couple « ${d.a} » et « ${d.b} », que désigne « ${p ? d.a : d.b} » ?`, e: `${d.a} : ${d.da.toLowerCase()}. ${d.b} : ${d.db.toLowerCase()}. ${d.ref}.`, m: d.m, tag: "Distinction" }, p ? d.da : d.db, [p ? d.db : d.da, v[0].da, v[1].db]); });
});
D.auteurs.forEach(a => Q.set("e" + a.id, () => choix({ id: "e" + a.id, q: "À quel philosophe cette image renvoie-t-elle ?", img: a.id, e: `${a.image}. ${a.these}`, a: a.id, m: "his", tag: "Image" }, a.nom, leurresAuteurs(a.id))));
D.textes.forEach((t, i) => { t.i = i; t.ids = t.q.map(x => { const id = "x" + hash(t.s + x[0]); Q.set(id, () => choix({ id, q: x[0], txt: i, e: x[2], a: t.a, m: t.m, tag: "Explication de texte" }, x[1][0], x[1].slice(1))); return id; }); });
const faire = id => Q.get(id)();

function vfAuto(vrai) {
  const r = alea(3), l = r === 0 ? D.citations : r === 1 ? D.oeuvres : D.concepts, x = l[alea(l.length)];
  const nom = vrai ? A[x.a].nom : leurresAuteurs(x.a, 3)[0], de = /^[AEIOUHÉÈ]/.test(nom) ? "d'" : "de ";
  const t = r === 0 ? `« ${x.t} » Cette phrase est ${de}${nom}.` : r === 1 ? `${x.t} est une œuvre ${de}${nom}.` : `La notion « ${x.t} » appartient à la philosophie ${de}${nom}.`;
  return { k: "vf", id: null, t, v: vrai, e: r === 0 ? `${A[x.a].nom}, ${x.s}.` : r === 1 ? `${x.t} : ${A[x.a].nom}${x.y ? ", " + x.y : ""}.` : `${x.t} (${A[x.a].nom}) : ${x.d}`, a: x.a, m: r === 2 ? x.m : "his", tag: "Vrai ou faux" };
}
function serieVF(n) { // autant de vrais que de faux
  const part = v => { const main = melange(D.vf.filter(x => x.v === v)).slice(0, Math.ceil(n * .3)).map(x => faire(x.id)); while (main.length < n / 2) main.push(vfAuto(v)); return main; };
  return melange([...part(true), ...part(false)]);
}
function frise() {
  const oeuvres = Math.random() < .6, base = oeuvres ? melange(D.oeuvres.filter(o => o.y)) : melange(D.auteurs), l = [];
  for (const x of base) { const y = oeuvres ? x.y : x.b, a = oeuvres ? x.a : x.id; if (l.every(z => Math.abs(z.y - y) >= (oeuvres ? 9 : 14) && z.a !== a)) l.push({ t: oeuvres ? x.t : x.nom, s: oeuvres ? A[x.a].nom : x.ecole, y, a, l: oeuvres ? String(x.y) : x.dates }); if (l.length === 4) break; }
  const bon = [...l].sort((a, b) => a.y - b.y);
  return { k: "ordre", id: null, q: oeuvres ? "Rangez ces œuvres, de la plus ancienne à la plus récente" : "Rangez ces philosophes selon leur naissance", it: melange(l), bon: bon.map(x => x.t), e: bon.map(x => `${x.t} (${x.l})`).join(", puis ") + ".", m: "his", tag: "Frise", frise: 1 };
}
function appariement(m) {
  const src = m === "his" ? D.oeuvres : m ? D.concepts.filter(c => c.m === m) : Math.random() < .5 ? D.concepts : D.oeuvres, vus = new Set(), p = [];
  for (const x of melange(src)) if (!vus.has(x.a)) { vus.add(x.a); p.push([x.t, A[x.a].nom, x.a]); if (p.length === 5) break; }
  return { k: "paires", id: null, q: src === D.oeuvres ? "Reliez chaque œuvre à son auteur" : "Reliez chaque notion à son philosophe", p, g: melange(p.map((_, i) => i)), dr: melange(p.map((_, i) => i)), e: "Toutes les paires sont reliées.", m: m || "his", tag: "Appariement" };
}
const reserve = m => m === "his" ? [...D.citations, ...D.oeuvres].map(x => x.id).concat(D.auteurs.map(a => "e" + a.id)) : [...D.concepts, ...D.distinctions].filter(x => x.m === m).map(x => x.id);
function questionsEtape(m, i) { const e = D.parcours[m][i]; const l = [...e.ids, ...melange(reserve(m)).slice(0, 2)].map(faire); return melange(l); }
function questionsDomaine(m, n) { return melange([...D.parcours[m].flatMap(e => e.ids), ...reserve(m), ...D.vf.filter(v => v.m === m).map(v => v.id)]).slice(0, n).map(faire); }
function idsAuteur(a) { return [...DOM.flatMap(m => D.parcours[m].flatMap(e => e.ids.filter((_, i) => e.q[i][3] === a))), ...[...D.concepts, ...D.citations, ...D.oeuvres].filter(x => x.a === a).map(x => x.id), ...D.textes.filter(t => t.a === a).flatMap(t => t.ids), "e" + a]; }
function concours(type) {
  const part = type === "agreg" ? { agr: 10, mor: 5, met: 3, log: 3, pol: 3, est: 2, shu: 2, his: 2 } : { met: 5, log: 5, mor: 5, pol: 5, est: 3, shu: 3, his: 4 };
  return melange(Object.entries(part).flatMap(([m, n]) => { const l = melange(D.parcours[m].flatMap(e => e.ids)).slice(0, Math.ceil(n * .7)); return [...l, ...melange(reserve(m)).slice(0, n - l.length)].map(faire); }));
}

/* ---------- Cartes ---------- */
function tirerCarte() {
  const dispo = D.auteurs.filter(a => a.r < 4), neuves = dispo.filter(a => !S.cartes[a.id]);
  const pool = neuves.length && Math.random() < .78 ? neuves : dispo, r = Math.random(), rar = r < .12 ? 3 : r < .46 ? 2 : 1;
  let l = pool.filter(a => a.r === rar); if (!l.length) l = pool;
  return donnerCarte(l[alea(l.length)].id);
}
function donnerCarte(id) { const neuve = !S.cartes[id]; S.cartes[id] = (S.cartes[id] || 0) + 1; if (neuve) S.neuves[id] = 1; else S.ob += 10; return { id, neuve }; }
const PRIX = 60;
const rangMaitrise = id => { const n = S.au[id] || 0; return n >= 15 ? 3 : n >= 8 ? 2 : n >= 3 ? 1 : 0; };
const MAITRISES = ["À étudier", "Bronze", "Argent", "Or"];

/* ---------- Étape conseillée ---------- */
function ordreRegions() { return S.but === "agreg" ? ["agr", "mor", "his", "met", "pol", "log", "est", "shu"] : S.but === "capes" ? ["his", "mor", "pol", "met", "log", "est", "shu", "agr"] : ["his", "met", "log", "mor", "pol", "est", "shu", "agr"]; }
const prochaineEtape = m => D.parcours[m].findIndex((_, i) => !S.etapes[m + i]);
const bossOuvert = m => D.parcours[m].filter((_, i) => S.etapes[m + i]).length >= Math.min(4, D.parcours[m].length);
function conseil() {
  const o = ordreRegions(), l = S.dernier && prochaineEtape(S.dernier) >= 0 ? [S.dernier, ...o] : o;
  for (const m of l) { const i = prochaineEtape(m); if (i >= 0) return { m, i }; }
  for (const m of o) if (!S.boss[m]) return { m, i: -1 };
  let pire = null; for (const m of o) D.parcours[m].forEach((_, i) => { const e = S.etapes[m + i] || 0; if (e < 3 && (!pire || e < pire.e)) pire = { m, i, e }; });
  return pire || { m: o[0], i: 0 };
}
const BOSS = {
  met: ["aristote", "Distinguez, et je vous écouterai. Confondez, et je conclurai.", "Voilà qui est bien distingué.", "Vous prenez un accident pour la substance."],
  log: ["wittgenstein", "Je ne veux pas de thèses. Montrez-moi comment vous vous servez des mots.", "Oui. À présent, vous pouvez continuer.", "Le langage est parti en vacances."],
  mor: ["kant", "Votre maxime résistera-t-elle à l'examen ? Procédons dans l'ordre.", "Le principe est correctement établi.", "Vous confondez le mobile et la règle."],
  pol: ["hobbes", "Sans règles, cette discussion tournerait à la guerre. Commençons par les définitions.", "Je vous accorde ce point.", "Un mot absurde, et l'édifice s'écroule."],
  est: ["hegel", "Votre certitude est immédiate : elle va devoir faire son expérience.", "Cette détermination est conservée.", "Voici votre position niée par elle-même."],
  shu: ["foucault", "D'où parlez-vous ? Et qu'est-ce qui rend votre question possible ?", "Vous déplacez le problème, c'est bien.", "Vous prenez pour éternel ce qui a une date."],
  his: ["platon", "Répondez brièvement, et seulement ce que vous croyez vrai.", "Par le chien, tu dis vrai.", "C'est une opinion, elle s'enfuira."],
  agr: ["marx", "Allons à la racine. Le jury ne se contentera pas d'une belle phrase.", "Voilà une analyse concrète.", "Vous prenez l'apparence pour le rapport réel."]
};
verifierTrophees(); quetesDuJour(); annonces.length = 0;
