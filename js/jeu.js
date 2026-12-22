// La partie : affichage des questions, réponses, bilan
"use strict";
let J = null, tic = null;
const LETTRES = ["A", "B", "C", "D", "E", "F", "G"];

/* ---------- Son et vibration ---------- */
let audio = null;
function son(n) {
  if (navigator.vibrate && S.reg.son) navigator.vibrate(n === "ko" ? [30, 40, 30] : n === "ok" ? 12 : 20);
  if (!S.reg.son) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === "suspended") audio.resume();
    const notes = { ok: [[659, 0], [880, .09]], ko: [[233, 0], [196, .12]], fin: [[523, 0], [659, .1], [784, .2], [1047, .32]], niv: [[392, 0], [523, .12], [659, .24], [784, .36], [1047, .5]], tic: [[740, 0]] }[n];
    for (const [f, d] of notes) {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + d;
      o.type = n === "ko" ? "triangle" : "sine"; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(n === "tic" ? .04 : .09, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + .34);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .36);
    }
  } catch { }
}

/* ---------- Déroulement ---------- */
function lancer(o) {
  if (!o.qs.length) return avis("oeil", "Rien à travailler ici pour le moment.");
  J = { mode: "libre", i: 0, ok: 0, ok1: 0, n1: o.qs.length, rep: 0, serie: 0, best: 0, err: [], xp: 0, vies: 0, phase: "q", aides: 0, ...o };
  J.qs.forEach(q => { delete q.re; });
  fermer(); ouvrirJeu(); J.boss && !J.debut ? introMaitre() : question();
}
function ouvrirJeu() { $("#jeu").classList.add("on"); clearInterval(tic); let avant = Date.now(); tic = setInterval(() => { const n = Date.now(), d = Math.min(1.5, (n - avant) / 1000); avant = n; if (J && J.reste > 0 && J.phase === "q" && !$("#fond").classList.contains("on")) { J.reste -= d; const t = $("#temps"); if (t) t.textContent = duree(J.reste); if (J.reste <= 0) tempsEcoule(); } }, 250); }
const duree = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
function tempsEcoule() { if (J.boss) return valider(false, "Le temps est écoulé."); J.fini = 1; terminer(); }
function garder() { stock.ecrire(CLE_PARTIE, J && J.mode !== "sprint" ? J : null); }
function quitter() {
  if (!J) return;
  if (J.phase === "bilan") return suite();
  const garde = J.mode !== "sprint";
  feuille(`<h2>Quitter la partie ?</h2><p>${garde ? "Vous pourrez la reprendre où elle en est, depuis l'accueil." : "Un sprint interrompu n'est pas compté."}</p><button class="btn" data-a="fermer">Continuer à jouer</button><button class="btn sec" data-a="abandon">Quitter</button>`);
}
function sortirJeu() { clearInterval(tic); $("#jeu").classList.remove("on"); J = null; rendu(); }

function entetePartie() {
  const p = J.boss ? 1 - J.hp / J.hpMax : J.mode === "doute" ? 0 : J.i / J.qs.length;
  const vies = J.vies !== undefined && J.viesMax ? `<span class="vies" aria-label="${J.vies} vies">${Array.from({ length: J.viesMax }, (_, i) => `<svg class="ic ${i < J.vies ? "" : "off"}" viewBox="0 0 24 24">${IC.coeur}</svg>`).join("")}</span>` : "";
  const milieu = J.mode === "doute" ? `<b class="grow">${pl(J.ok, "bonne réponse", "bonnes réponses")}</b>` : J.boss ? '<b class="grow">Disputatio</b>' : J.mode === "sprint" ? `<b class="grow">${pl(J.ok, "bonne réponse", "bonnes réponses")}</b>` : `<div class="barre" role="progressbar" aria-valuenow="${J.i}" aria-valuemax="${J.qs.length}"><i style="width:${p * 100}%"></i></div>`;
  const q = J.qs[J.i], aide = q && q.k === "qcm" && ["etape", "libre", "revision", "doute", "auteur"].includes(J.mode) ? `<button class="rond" data-a="indice" aria-label="Indice : écarter deux réponses, 5 oboles">${ic("indice")}</button>` : "";
  $("#jeu header").innerHTML = `<button class="rond" data-a="quitter" aria-label="Quitter">${ic("croix")}</button>${milieu}${J.serie > 2 ? `<span class="combo">× ${J.serie}</span>` : ""}${vies}${J.reste > 0 ? `<span class="temps" id="temps">${duree(J.reste)}</span>` : ""}${aide}`;
}
function introMaitre() {
  const a = A[J.boss]; J.phase = "intro"; entetePartie(); $("#pied").className = "";
  $("#scene").innerHTML = `<div class="q p${a.p}" style="text-align:center"><div style="width:190px;margin:8px auto">${carteHTML(a, true)}</div><h1>${esc(a.nom)} vous attend</h1><p class="cit droit">${ty(BOSS[J.m][1])}</p><p class="mut">${J.hpMax} bonnes réponses pour l'emporter. À la troisième erreur, la partie est perdue. Votre prix : sa carte légendaire.</p><p class="mut pt">Les répliques sont imaginées pour le jeu.</p></div>`;
  $("#pied").innerHTML = `<div><button class="btn" data-a="commencer">Commencer la disputatio</button></div>`;
}
function question() {
  if (J.i >= J.qs.length) { if (J.mode === "doute") J.qs.push(...lotDoute()); else if (J.boss) J.qs.push(...questionsDomaine(J.m, 12)); else return terminer(); }
  const q = J.qs[J.i]; J.phase = "q"; J.sel = null; J.ordre = []; J.multi = []; J.lie = { n: 0, faux: 0, g: null }; J.caches = [];
  if (J.boss && S.reg.chrono) J.reste = 45;
  entetePartie(); $("#pied").className = ""; $("#pied").innerHTML = "";
  $("#scene").innerHTML = `<div class="q">${maitreHTML()}${corps(q)}</div>`; $("#scene").scrollTop = 0;
  if (J.mode === "concours") piedConcours(); if (q.k === "ordre" || q.k === "multi") piedValider(false);
}
const maitreHTML = () => { if (!J.boss) return ""; const a = A[J.boss]; return `<div class="maitreb p${a.p}">${embleme(J.boss)}<div><p>${ty(J.mot || BOSS[J.m][1])}</p><div class="barre"><i style="width:${J.hp / J.hpMax * 100}%"></i></div></div></div>`; };
function corps(q) {
  const tag = `<div class="tag"><span>${esc(q.re ? "On y revient" : q.tag || "")}</span>${J.mode !== "sprint" && J.mode !== "doute" && !J.boss ? `<span>${J.i + 1} sur ${J.qs.length}</span>` : ""}</div>`;
  const avant = (q.txt !== undefined ? `<div class="texte">${ty(D.textes[q.txt].t)}<p class="mut pt" style="margin-top:8px;font-family:var(--sans)">${esc(A[D.textes[q.txt].a].nom)}, ${ty(D.textes[q.txt].s)}</p></div>` : "")
    + (q.img ? `<div class="image">${embleme(q.img)}</div>` : "") + (q.sujet ? `<p class="cit droit">${ty(q.sujet)}</p>` : "");
  const cit = q.cit ? `<p class="cit ${q.guil || q.ital ? "" : "droit"}">${q.guil ? "«\u00a0" + ty(q.cit) + "\u00a0»" : ty(q.cit)}</p>` : "";
  if (q.k === "vf") return tag + `<p class="cit droit">${ty(q.t)}</p><div class="vf"><button class="btn sec" data-a="vf" data-v="1">Vrai</button><button class="btn sec" data-a="vf" data-v="0">Faux</button></div>`;
  if (q.k === "paires") return tag + `<h2>${ty(q.q)}</h2><div class="paires"><div>${q.g.map(i => `<button class="opt" data-a="lier" data-c="g" data-v="${i}">${ty(q.p[i][0])}</button>`).join("")}</div><div>${q.dr.map(i => `<button class="opt" data-a="lier" data-c="d" data-v="${i}">${ty(q.p[i][1])}</button>`).join("")}</div></div>`;
  if (q.k === "ordre") return tag + avant + `<h2>${ty(q.q)}</h2><p class="mut pt">Touchez les éléments dans l'ordre voulu. Touchez de nouveau pour retirer.</p><div class="opts">${q.it.map((x, i) => `<button class="opt" data-a="ranger" data-v="${i}"><b></b><span>${ty(x.t)}${x.s ? `<small>${esc(x.s)}</small>` : ""}</span></button>`).join("")}</div>`;
  if (q.k === "multi") return tag + avant + `<h2>${ty(q.q)}</h2><div class="opts">${q.o.map((x, i) => `<button class="opt" data-a="cocher" data-v="${i}" aria-pressed="false"><b></b><span>${ty(x[0])}</span></button>`).join("")}</div>`;
  if (q.k === "pb") return tag + avant + `<h2>${ty(q.q)}</h2><div class="opts">${q.o.map((x, i) => `<button class="opt" data-a="probleme" data-v="${i}"><b>${LETTRES[i]}</b><span>${ty(x[0])}</span></button>`).join("")}</div>`;
  return tag + avant + (q.img ? "" : cit) + `<h2>${ty(q.q)}</h2><div class="opts">${q.o.map((x, i) => `<button class="opt" data-a="repondre" data-v="${i}"><b>${LETTRES[i]}</b><span>${ty(x)}</span></button>`).join("")}</div>`;
}
const opts = () => $$("#scene .opt");
function repondre(i) {
  if (J.phase !== "q") return; const q = J.qs[J.i];
  if (J.mode === "concours") { J.sel = i; opts().forEach((b, k) => b.classList.toggle("choisi", k === i)); return piedConcours(); }
  opts()[q.ok].classList.add("bon"); if (i !== q.ok) opts()[i].classList.add("faux"); marquer(q.ok, i);
  valider(i === q.ok);
}
function marquer(bon, i) { const l = opts(); if (l[bon]) $("b", l[bon]).innerHTML = ic("coche"); if (i !== undefined && i !== bon && l[i]) $("b", l[i]).innerHTML = ic("croix"); }
function vraiFaux(v) {
  if (J.phase !== "q") return; const q = J.qs[J.i], ok = !!v === q.v;
  if (J.mode === "sprint") { $$("#scene .vf .btn")[v ? 0 : 1].style.background = ok ? "var(--ok2)" : "var(--ko2)"; return valider(ok); }
  if (J.mode === "concours") { J.sel = v ? 1 : 0; $$("#scene .vf .btn").forEach((b, k) => b.classList.toggle("sec", (k === 0) !== !!v)); return piedConcours(); }
  $$("#scene .vf .btn").forEach((b, k) => { const bon = (k === 0) === q.v; b.className = "btn"; b.style.background = bon ? "var(--ok)" : "var(--creux)"; b.style.color = bon ? "var(--card)" : "var(--mut)"; });
  valider(ok, ok ? "" : q.v ? "L'énoncé est exact." : "L'énoncé est inexact.");
}
function ranger(i) {
  if (J.phase !== "q") return; const k = J.ordre.indexOf(i); k >= 0 ? J.ordre.splice(k, 1) : J.ordre.push(i);
  opts().forEach((b, n) => { const p = J.ordre.indexOf(n); b.classList.toggle("choisi", p >= 0); $("b", b).textContent = p >= 0 ? p + 1 : ""; });
  piedValider(J.ordre.length === J.qs[J.i].it.length);
}
function cocher(i) { if (J.phase !== "q") return; const k = J.multi.indexOf(i); k >= 0 ? J.multi.splice(k, 1) : J.multi.push(i); const b = opts()[i]; b.classList.toggle("choisi", k < 0); b.setAttribute("aria-pressed", k < 0); $("b", b).innerHTML = k < 0 ? ic("coche") : ""; piedValider(J.multi.length > 0); }
function piedValider(ok) { $("#pied").innerHTML = `<div><button class="btn" data-a="controler" ${ok ? "" : "disabled"}>Valider</button></div>`; }
function controler() {
  const q = J.qs[J.i]; if (J.phase !== "q") return;
  if (q.k === "ordre") { const rang = J.ordre.map(i => q.it[i].t), ok = rang.every((t, i) => t === q.bon[i]); opts().forEach((b, n) => { const p = J.ordre.indexOf(n), bon = q.bon[p] === q.it[n].t; b.classList.remove("choisi"); b.classList.add(bon ? "bon" : "faux"); $("b", b).textContent = q.bon.indexOf(q.it[n].t) + 1; }); return valider(ok, ok ? "" : "Les numéros affichés donnent l'ordre attendu."); }
  let faux = 0; opts().forEach((b, n) => { const p = J.multi.includes(n), bon = !!q.o[n][1]; b.classList.remove("choisi"); if (bon) { b.classList.add(p ? "bon" : "moyen"); if (!p) faux++; $("b", b).innerHTML = ic("coche"); } else if (p) { b.classList.add("faux"); faux++; $("b", b).innerHTML = ic("croix"); } });
  valider(faux <= 1, faux === 0 ? "" : faux === 1 ? "Une seule hésitation." : pl(faux, "écart") + " : en doré, les références qu'il fallait aussi retenir.");
}
function probleme(i) {
  if (J.phase !== "q") return; const q = J.qs[J.i];
  opts().forEach((b, n) => { const x = q.o[n]; b.classList.add(x[1] === 2 ? "bon" : x[1] === 1 ? "moyen" : n === i ? "faux" : "vu"); $("span", b).insertAdjacentHTML("beforeend", `<small>${ty(x[2])}</small>`); });
  const n = q.o[i][1]; valider(n === 2, n === 1 ? "Une piste recevable, mais incomplète." : "");
}
function lier(c, i, el) {
  if (J.phase !== "q" || el.classList.contains("bon")) return; const L = J.lie, q = J.qs[J.i];
  if (!L.g || L.g.c === c) { opts().forEach(b => b.classList.remove("choisi", "faux")); L.g = { c, i }; el.classList.add("choisi"); return; }
  const autre = $(`#scene .opt[data-c="${L.g.c}"][data-v="${L.g.i}"]`); autre.classList.remove("choisi");
  if (L.g.i === i) { el.classList.add("bon"); autre.classList.add("bon"); L.n++; son("tic"); } else { L.faux++; el.classList.add("faux"); autre.classList.add("faux"); setTimeout(() => { el.classList.remove("faux"); autre.classList.remove("faux"); }, 380); son("ko"); }
  L.g = null; if (L.n === q.p.length) valider(L.faux <= 1, L.faux ? pl(L.faux, "erreur") + " en chemin." : "");
}
function indice() {
  const q = J.qs[J.i]; if (J.phase !== "q" || q.k !== "qcm" || J.caches.length) return;
  if (S.ob < 5) return avis("obole", "Il faut 5 oboles pour un indice.");
  S.ob -= 5; J.aides++; J.caches = melange([0, 1, 2, 3].filter(i => i !== q.ok)).slice(0, 2); J.caches.forEach(i => { opts()[i].classList.add("barre0"); opts()[i].disabled = true; }); sauver();
}

function valider(ok, note = "") {
  const q = J.qs[J.i]; J.phase = "r"; J.rep++;
  J.serie = ok ? J.serie + 1 : 0; J.best = Math.max(J.best, J.serie);
  const pts = ok ? (q.re ? 5 : 10 + Math.min(10, (J.serie - 1) * 2)) : 0;
  if (ok) { J.ok++; if (!q.re) J.ok1++; J.xp += pts; } else { J.err.push(q); if (["etape", "revision", "libre", "auteur"].includes(J.mode) && !q.re) J.qs.push({ ...(q.id ? faire(q.id) : q), re: 1 }); }
  noter(q, ok, J.serie); if (ok && q.frise) evt("frise");
  if (J.viesMax && !ok) J.vies--; if (J.boss) { if (ok) J.hp--; J.mot = BOSS[J.m][ok ? 2 : 3]; }
  son(ok ? "ok" : "ko");
  if (J.mode === "sprint") { setTimeout(() => { if (J && !J.fini) { J.i++; question(); } }, 260); return; }
  entetePartie(); sauver();
  const rep = !ok && q.k === "qcm" ? `Réponse : ${q.o[q.ok]}` : note;
  $("#pied").className = ok ? "ok" : "ko";
  $("#pied").innerHTML = `<div><div class="ligne"><div class="verdict grow" role="status">${ic(ok ? "coche" : "croix")}${ok ? ["Juste", "Exactement", "C'est cela", "Bien vu"][alea(4)] : q.k === "pb" && note ? "Presque" : "Pas tout à fait"}${ok ? `<span class="pt" style="font-family:var(--sans)">+${pts} XP</span>` : ""}</div>${q.id ? `<button class="rond" data-a="marquer" data-v="${q.id}" aria-label="Marquer cette question" aria-pressed="${!!S.fav[q.id]}" style="width:40px;height:40px"><svg class="ic" viewBox="0 0 24 24" ${S.fav[q.id] ? 'style="fill:currentColor"' : ""}>${IC.marque}</svg></button>` : ""}</div>${rep ? `<p><b>${ty(rep)}</b></p>` : ""}<div class="expl">${ty(q.e || "")}</div><div class="ligne">${q.a ? `<button class="btn sec" style="width:auto" data-a="fiche" data-v="${q.a}">Fiche</button>` : ""}<button class="btn grow" data-a="continuer" id="continuer">Continuer</button></div></div>`;
  $("#continuer").focus({ preventScroll: true }); garderApres();
}
function garderApres() { const c = { ...J, i: J.i + 1, phase: "q" }; stock.ecrire(CLE_PARTIE, c); }
function continuer() { if (!J || J.phase !== "r") return; if ((J.viesMax && J.vies <= 0) || (J.boss && J.hp <= 0)) return terminer(); J.i++; question(); }
function piedConcours() { $("#pied").innerHTML = `<div class="ligne" style="display:flex"><button class="btn sec" data-a="copie" data-v="passer" style="width:auto">Passer</button><button class="btn grow" data-a="copie" data-v="ok" ${J.sel === null || J.sel === undefined ? "disabled" : ""}>${J.i === J.qs.length - 1 ? "Rendre la copie" : "Suivant"}</button></div>`; }
function copie(v) {
  const q = J.qs[J.i], rep = v === "ok" ? J.sel : null, ok = rep !== null && (q.k === "vf" ? !!rep === q.v : rep === q.ok);
  J.rep++; if (ok) { J.ok++; J.ok1++; J.xp += 10; J.serie++; } else { J.err.push(q); J.serie = 0; }
  J.parDom = J.parDom || {}; const d = J.parDom[q.m] = J.parDom[q.m] || [0, 0]; d[1]++; if (ok) d[0]++;
  noter(q, ok, J.serie); J.i++; sauver(); garder(); J.i >= J.qs.length ? terminer() : question();
}

/* ---------- Bilan ---------- */
function terminer() {
  if (J.phase === "bilan") return; J.phase = "bilan"; clearInterval(tic); stock.ecrire(CLE_PARTIE, null);
  const taux = J.mode === "concours" ? J.ok / J.qs.length : J.ok1 / Math.max(1, J.n1); let titre = "Partie terminée", tete = "", bonus = 20, ob = J.ok, recommencer = "", mot = "";
  const parfait = !J.err.length && J.rep >= 5;
  if (J.mode === "etape") {
    const f = J.n1 - J.ok1, e = f <= 1 ? 3 : f <= 3 ? 2 : taux >= .5 ? 1 : 0, cle = J.m + J.e, avant = S.etapes[cle] || 0;
    S.etapes[cle] = Math.max(avant, e); if (!S.etapes[cle]) delete S.etapes[cle]; S.dernier = J.m; if (e) evt("etape");
    titre = e === 3 ? "Étape maîtrisée" : e ? "Étape réussie" : "À reprendre"; bonus = [0, 20, 35, 50][e]; ob += e * 5;
    tete = `<div class="gros" aria-label="${e} étoiles sur 3">${[1, 2, 3].map(i => `<svg class="ic ${i <= e ? "on" : "off"}" style="animation-delay:${i * .18}s" viewBox="0 0 24 24">${IC.etoile}</svg>`).join("")}</div>`;
    mot = e === 3 ? "" : e ? "Une erreur au plus vaut trois étoiles." : "Il faut la moitié de bonnes réponses au premier passage pour ouvrir l'étape suivante.";
  } else if (J.boss) {
    const g = J.hp <= 0, a = A[J.boss]; titre = g ? `${a.nom} s'incline` : `${a.nom} garde le dernier mot`; bonus = g ? 80 : 10; ob += g ? 30 : 0;
    if (g) { const deja = S.boss[J.m]; S.boss[J.m] = 1; if (!deja) donnerCarte(J.boss); }
    tete = `<div style="width:170px;margin:0 auto">${carteHTML(a, true)}</div>`; mot = g ? "Sa carte légendaire rejoint votre collection." : "Revoyez les points ci-dessous, puis redemandez audience.";
  } else if (J.mode === "sprint") {
    const r = S.cpt.recordSprint || 0; evt("sprint"); evt("recordSprint", J.ok, true); titre = J.ok > r ? "Nouveau record" : "Temps écoulé"; tete = `<p class="note">${J.ok}</p>`; mot = J.ok > r ? "" : `Votre record : ${r}.`;
  } else if (J.mode === "doute") {
    const r = S.cpt.recordDoute || 0; evt("recordDoute", J.ok, true); titre = J.ok > r ? "Nouveau record" : "Le doute l'emporte"; tete = `<p class="note">${J.ok}</p>`; mot = J.ok > r ? "" : `Votre record : ${r}.`;
  } else if (J.mode === "concours") {
    const n = Math.round(Math.max(0, (taux - .25) / .75) * 40) / 2; S.concours.push({ d: iso(), n, f: J.type, s: J.ok, t: J.qs.length }); evt("concours"); bonus = 60; ob += 20;
    titre = "Rapport du jury"; tete = `<p class="note">${String(n).replace(".", ",")}<span class="mut" style="font-size:.4em"> / 20</span></p>`;
    mot = (n >= 16 ? "Copie remarquable : connaissances précises, distinctions sûres." : n >= 12 ? "Bon ensemble. Des points restent à consolider avant l'écrit." : n >= 8 ? "Les bases sont là. Travaillez en priorité les domaines les plus faibles ci-dessous." : "Reprenez les étapes du parcours : l'ensemble manque encore d'assise.") + " Note indicative : elle ne mesure que les connaissances et corrige la part du hasard.";
  } else if (J.mode === "revision") { evt("revision"); titre = "Révision faite"; bonus = 30; mot = aRevoir().length ? `Il reste ${pl(aRevoir().length, "question")} à revoir aujourd'hui.` : "Votre mémoire est à jour."; }
  else if (J.mode === "atelier") { S.cpt.sujets = { ...S.cpt.sujets, [J.ref]: 1 }; evt("atelier"); titre = J.ok === 4 ? "Un plan solide" : "Atelier terminé"; bonus = 40; ob += 10; tete = `<p class="note">${J.ok}<span class="mut" style="font-size:.4em"> / 4</span></p>`; mot = "Au brouillon, reformulez maintenant la problématique avec vos propres mots."; }
  else if (J.mode === "texte") { S.cpt.textes = { ...S.cpt.textes, [J.ref]: 1 }; evt("texte"); titre = "Texte expliqué"; bonus = 30; ob += 5; }
  if (parfait) { evt("parfait"); ob += 5; }
  const actif = J.rep > 0; if (!actif) bonus = 0;
  const xp = J.xp + bonus; gagner(xp, ob); if (actif) { evt("partie"); marquerJour(); } verifierTrophees(); sauver(); son("fin");
  recommencer = { etape: "rejouer", sprint: "rejouer", doute: "rejouer", libre: J.gen ? "rejouer" : "" }[J.mode] || (J.boss ? "rejouer" : "");
  const doms = J.parDom ? `<div class="bloc"><h3>Par domaine</h3>${Object.entries(J.parDom).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).map(([m, d]) => `<div class="domaine" style="--c:var(--${m})"><span>${esc(D.domaines[m].nom)}</span><b>${d[0]} / ${d[1]}</b><div class="barre"><i style="width:${d[0] / d[1] * 100}%"></i></div></div>`).join("")}</div>` : "";
  const vus = new Set(), err = J.err.filter(q => { const k = q.id || q.t || q.q; if (vus.has(k)) return false; vus.add(k); return true; });
  const fautes = err.length ? `<div class="bloc"><h3>À retenir</h3><div class="liste">${err.slice(0, 30).map(q => `<div><p class="pt mut">${ty(q.k === "vf" ? q.t : (q.cit ? "« " + q.cit + " » " : "") + q.q)}</p><p><b>${ty(q.k === "qcm" ? q.o[q.ok] : q.k === "vf" ? (q.v ? "Vrai" : "Faux") : "")}</b></p><p class="pt">${ty(q.e || "")}</p></div>`).join("")}</div></div>` : "";
  $("#jeu header").innerHTML = ""; $("#pied").className = "";
  $("#scene").innerHTML = `<div class="bilan">${tete}<h1>${ty(titre)}</h1>${mot ? `<p class="mut">${ty(mot)}</p>` : ""}<div class="trio"><div><b>+${xp}</b>XP</div><div><b>+${ob}</b>oboles</div><div><b>${J.rep ? Math.round(J.ok / J.rep * 100) : 0} %</b>de justesse</div></div>${barreNiveau()}${doms}${fautes}</div>`; $("#scene").scrollTop = 0;
  $("#pied").innerHTML = `<div class="ligne" style="display:flex">${recommencer ? `<button class="btn sec" data-a="rejouer" style="width:auto">Rejouer</button>` : ""}<button class="btn grow" data-a="suite" id="continuer">Continuer</button></div>`;
  annoncesLegeres();
}
function barreNiveau() { const n = niveau(); return `<div class="bloc"><div class="ligne"><b class="grow">Niveau ${n.n}</b><span class="mut pt">${n.r} / ${n.c} XP</span></div><div class="barre"><i style="width:${n.p * 100}%"></i></div></div>`; }
function annoncesLegeres() {
  for (let i = annonces.length - 1; i >= 0; i--) { const a = annonces[i]; if (a.k === "niveau") continue; annonces.splice(i, 1);
    if (a.k === "quete") avis("coche", "Quête accomplie, +15 XP : " + a.t); if (a.k === "coffre") avis("rouleau", "Toutes les quêtes du jour : un rouleau offert"); if (a.k === "trophee") avis("trophee", "Trophée : " + a.t.nom); if (a.k === "serie" && a.n > 1) avis("flamme", `${a.n} jours de suite`); }
}
function suite() { const f = J && J.gagneCarte; sortirJeu(); const n = annonces.filter(a => a.k === "niveau"); annonces.length = 0; if (n.length) feteNiveau(n); }
function rejouer() { const o = { ...J }; sortirJeu(); if (o.mode === "etape") jouerEtape(o.m, o.e); else if (o.boss) jouerMaitre(o.m); else if (o.mode === "sprint") MODES.sprint(); else if (o.mode === "doute") MODES.doute(); else if (o.gen) MODES[o.gen](o.arg); }

/* ---------- Modes ---------- */
const lotDoute = () => melange([...Q.keys()].filter(id => id[0] !== "x")).slice(0, 14).map(faire).concat([frise()]);
function jouerEtape(m, e) { lancer({ mode: "etape", m, e, titre: D.parcours[m][e].t, qs: questionsEtape(m, e) }); }
function jouerMaitre(m) { lancer({ mode: "maitre", m, boss: BOSS[m][0], titre: "Disputatio avec " + A[BOSS[m][0]].nom, hp: 8, hpMax: 8, vies: 3, viesMax: 3, qs: questionsDomaine(m, 14) }); }
const MODES = {
  revision() { const l = aRevoir().slice(0, 15); lancer({ mode: "revision", titre: "Révision du jour", qs: melange(l).map(faire) }); },
  sprint() { lancer({ mode: "sprint", titre: "Sprint", reste: 60, qs: serieVF(60) }); },
  doute() { lancer({ mode: "doute", titre: "Doute hyperbolique", vies: 3, viesMax: 3, qs: lotDoute() }); },
  frise() { lancer({ mode: "libre", gen: "frise", titre: "Frise", qs: Array.from({ length: 5 }, frise) }); },
  paires() { lancer({ mode: "libre", gen: "paires", titre: "Appariements", qs: Array.from({ length: 4 }, () => appariement()) }); },
  domaine(m) { lancer({ mode: "libre", gen: "domaine", arg: m, titre: D.domaines[m].nom, m, qs: [...questionsDomaine(m, 11), appariement(m)] }); },
  images() { lancer({ mode: "libre", gen: "images", titre: "Les images", qs: melange(D.auteurs).slice(0, 10).map(a => faire("e" + a.id)) }); },
  marquees() { lancer({ mode: "libre", titre: "Questions marquées", qs: melange(Object.keys(S.fav).filter(id => Q.has(id))).slice(0, 15).map(faire) }); },
  auteur(a) { lancer({ mode: "auteur", titre: A[a].nom, qs: melange(idsAuteur(a)).slice(0, 10).map(faire) }); },
  texte(i) { const t = D.textes[i]; lancer({ mode: "texte", ref: i, titre: A[t.a].nom, qs: t.ids.map(faire) }); },
  concours(type) { lancer({ mode: "concours", type, titre: "Concours blanc", reste: 25 * 60, qs: concours(type) }); },
  atelier(i) {
    const s = D.sujets[i], o = { m: s.m, sujet: s.q, id: null };
    lancer({ mode: "atelier", ref: i, titre: s.q, qs: [
      { ...choix({ ...o, tag: "1. Analyser", q: "Qu'est-ce qui demande d'abord attention dans ce sujet ?", e: "Analyser les termes et leur relation évite de traiter un autre sujet que celui qui est posé." }, s.piege[0], s.piege[1]), id: null },
      { ...o, k: "pb", tag: "2. Problématiser", q: "Quelle problématique retenir ?", o: melange(s.pb), e: "Une problématique montre pourquoi la question résiste : elle oppose deux exigences également fondées." },
      { ...o, k: "ordre", tag: "3. Construire", q: "Ordonnez ce plan en trois temps", it: melange(s.plan.map(t => ({ t }))), bon: s.plan, e: "Chaque partie naît de la difficulté laissée par la précédente. D'autres plans sont recevables." },
      { ...o, k: "multi", tag: "4. Mobiliser", q: "Quelles références serviraient vraiment ce sujet ?", o: melange(s.refs), e: "Une référence se choisit pour l'argument qu'elle apporte, jamais pour allonger une liste." }
    ] });
  }
};
