// Les écrans, les fenêtres, les commandes
"use strict";
let V = { n: "jour" }, filtre = { p: -1, bib: "notions", rech: "" };
const ENCADRE = (() => { try { return self !== top; } catch { return true; } })();
const INSTALLEE = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;

/* ---------- Briques ---------- */
function carteHTML(a, vue, bouton) {
  const ok = vue || S.cartes[a.id], m = rangMaitrise(a.id), t = bouton ? "button" : "div";
  return `<${t} class="carte p${a.p} r${a.r} ${ok ? "" : "non"}" ${bouton ? `data-a="fiche" data-v="${a.id}" aria-label="${ok ? esc(a.nom) : "Philosophe à découvrir"}"` : ""}><div class="img">${embleme(a.id)}</div><div class="nom">${ok ? esc(a.nom) : a.r === 4 ? "Maître à vaincre" : "À découvrir"}</div>${ok && m ? `<span class="mt m${m}" title="${MAITRISES[m]}"></span>` : ""}${bouton && S.neuves[a.id] ? '<span class="neuf">Nouveau</span>' : ""}</${t}>`;
}
const etoilesHTML = (n, max = 3) => `<span class="etoiles" aria-label="${n} étoiles sur ${max}">${Array.from({ length: max }, (_, i) => `<svg class="ic ${i < n ? "on" : "off"}" viewBox="0 0 24 24">${IC.etoile}</svg>`).join("")}</span>`;
const barre = (p, c) => `<div class="barre"><i style="width:${Math.max(0, Math.min(1, p)) * 100}%${c ? ";background:" + c : ""}"></i></div>`;
const tuile = (a, v, icone, t, d, large, droite = "") => `<button class="tuile ${large ? "large" : ""}" data-a="${a}" data-v="${v}">${ic(icone)}${large ? "<div>" : ""}<b>${ty(t)}</b><span>${ty(d)}</span>${large ? "</div>" + (droite || ic("fleche")) : ""}</button>`;
function feuille(h, seul) { $("#feuille").innerHTML = (seul ? "" : `<button class="rond fermer" data-a="fermer" aria-label="Fermer">${ic("croix")}</button>`) + h; $("#fond").classList.add("on"); $("#fond").dataset.seul = seul ? 1 : ""; $("#feuille").scrollTop = 0; $("#feuille").focus({ preventScroll: true }); }
let apresFermeture = null;
function fermer() { if (!$("#fond").classList.contains("on")) return; $("#fond").classList.remove("on"); $("#feuille").innerHTML = ""; const f = apresFermeture; apresFermeture = null; if (f) f(); }
function avis(icone, t) { const d = document.createElement("div"); d.innerHTML = ic(icone) + "<span></span>"; d.lastChild.textContent = t; $("#avis").append(d); setTimeout(() => d.remove(), 3400); }

/* ---------- Écrans ---------- */
const VUES = {
  jour() {
    const n = niveau(), d = degre(n.n), suiv = DEGRES[d + 1], p = suiv ? (n.n + n.p - DEGRES[d].n) / (suiv.n - DEGRES[d].n) : 1, c = conseil(), rev = aRevoir().length, q = quetesDuJour(), pa = stock.lire(CLE_PARTIE), gs = gradeSuivant(n.n);
    const auj = new Date(), lundi = numJour() - (auj.getDay() + 6) % 7, j = i => { const x = new Date((lundi + i) * 864e5); return x.toISOString().slice(0, 10); };
    const reg = D.domaines[c.m], et = c.i >= 0 ? D.parcours[c.m][c.i].t : "Disputatio avec " + A[BOSS[c.m][0]].nom;
    return `<div class="page hero0"><section class="tableau">${decor(d, p)}<div class="haut"><span class="puce" aria-label="Série de ${serieActuelle()} jours">${ic("flamme")}${serieActuelle()}</span><span class="puce" aria-label="${S.ob} oboles">${ic("obole")}${S.ob}</span><span class="grow"></span><button class="rond" data-a="aller" data-v="biblio" aria-label="Bibliothèque">${ic("loupe")}</button><button class="rond" data-a="reglages" aria-label="Réglages">${ic("reglages")}</button></div></section>
    <section class="rang"><div class="ligne"><div class="niv"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="26" fill="none" stroke="var(--creux)" stroke-width="6"/><circle cx="30" cy="30" r="26" fill="none" stroke="var(--or)" stroke-width="6" stroke-linecap="round" stroke-dasharray="${n.p * 163.4} 164"/></svg>${n.n}</div><div class="grow"><h1 style="font-size:1.45em">${esc(DEGRES[d].t)}</h1><p class="mut pt">${esc(grade(n.n))}${gs ? `, puis ${esc(gs[1][0].toLowerCase() + gs[1].slice(1))} au niveau ${gs[0]}` : ""}</p></div></div>
    <p class="serif">${ty(DEGRES[d].d)}</p><p class="mut pt">Encore ${n.c - n.r} XP avant le niveau ${n.n + 1}${suiv ? `. Prochain tableau, « ${esc(suiv.t)} », au niveau ${suiv.n}` : ""}.</p></section>
    ${pa ? `<button class="suite" style="background:var(--or);color:var(--card)" data-a="reprendre">${ic("retour")}<span class="grow"><small>Partie en cours</small><b>${ty(pa.titre || "Reprendre")}</b></span>${ic("fleche")}</button>` : ""}
    <button class="suite" data-a="${c.i >= 0 ? "etape" : "maitre"}" data-v="${c.m}${c.i >= 0 ? c.i : ""}">${embleme(ICDOM[c.m])}<span class="grow"><small>${esc(reg.nom)}</small><b>${ty(et)}</b></span>${ic("fleche")}</button>
    <div class="duo">${tuile("mode", "revision", "memoire", rev ? `Réviser ${pl(Math.min(15, rev), "question")}` : "Mémoire à jour", rev ? "Juste avant l'oubli" : Object.keys(S.srs).length ? "Revenez demain" : "Jouez, le reste suivra")}${tuile("sujet", "", "plume", "Sujet du jour", S.carnet[iso()] ? "Déjà travaillé" : D.jour[numJour() % D.jour.length])}</div>
    ${S.roul ? `<button class="btn or" data-a="ouvrir">${ic("rouleau")}Ouvrir ${S.roul > 1 ? "un de vos " + S.roul + " rouleaux" : "votre rouleau"}</button>` : ""}
    <section class="bloc"><div class="ligne"><h2 class="grow">Quêtes du jour</h2><span class="puce">${ic("rouleau")}${q.coffre ? "Reçu" : "Rouleau"}</span></div>${q.l.map(x => `<div class="quete ${x.f ? "fait" : ""}">${ic(x.f ? "coche" : "oeil")}<span>${ty(QUETES[x.k].t(x.n))}</span><b class="pt">${x.c} / ${x.n}</b>${barre(x.c / x.n, x.f ? "var(--ok)" : "")}</div>`).join("")}</section>
    <section class="bloc"><div class="ligne"><h2 class="grow">${serieActuelle() ? pl(serieActuelle(), "jour") + " de suite" : "Cette semaine"}</h2><span class="puce" title="Suspend la série un jour d'absence">Épochè × ${S.serie.epo}</span></div><div class="semaine">${"LMMJVSD".split("").map((l, i) => { const x = j(i), f = S.jours[x]; return `<div class="${f ? "fait" : ""} ${lundi + i === numJour() ? "auj" : ""}">${l}<b>${f ? ic("coche") : x.slice(8).replace(/^0/, "")}</b></div>`; }).join("")}</div><p class="mut pt">Une épochè suspend le temps : elle protège votre série un jour d'absence. Vous en gagnez une tous les sept jours.</p></section></div>`;
  },
  parcours() {
    return `<div class="page"><div class="titre"><div><h1>Parcours</h1><p class="mut">Huit régions, un maître au bout de chacune</p></div><span class="puce" style="color:var(--or)">${ic("etoile")}${totalEtoiles()} / ${maxEtoiles}</span></div>${ordreRegions().map(m => { const d = D.domaines[m], n = D.parcours[m].length, f = D.parcours[m].filter((_, i) => S.etapes[m + i]).length; return `<button class="region" style="--c:var(--${m})" data-a="region" data-v="${m}"><span class="sceau">${embleme(ICDOM[m])}</span><span><b>${esc(d.nom)}</b><span>${esc(d.sous)}</span><div class="barre"><i style="width:${(f + (S.boss[m] ? 1 : 0)) / (n + 1) * 100}%"></i></div></span><span class="pt" style="text-align:center;color:var(--or)"><svg class="ic" viewBox="0 0 24 24" style="fill:currentColor;margin:auto">${IC.etoile}</svg>${etoiles(m)}/${n * 3}</span></button>`; }).join("")}</div>`;
  },
  region({ m }) {
    const d = D.domaines[m], p = prochaineEtape(m), b = A[BOSS[m][0]], ouvert = bossOuvert(m);
    return `<div class="page" style="--c:var(--${m})"><div class="entete"><div class="ligne"><button class="rond" data-a="aller" data-v="parcours" aria-label="Retour au parcours" style="margin-left:-10px">${ic("retour")}</button><span class="grow"></span>${etoiles(m)} / ${D.parcours[m].length * 3} étoiles</div><div class="ligne"><div class="grow"><h1>${esc(d.nom)}</h1><p>${esc(d.sous)}</p></div>${embleme(ICDOM[m])}</div></div>
    <div class="chemin">${D.parcours[m].map((e, i) => { const n = S.etapes[m + i] || 0, libre = n || i === p || (i > 0 && S.etapes[m + (i - 1)]) || i === 0; return `<button class="etape ${n ? "fait" : ""} ${i === p ? "ici" : ""}" data-a="etape" data-v="${m}${i}" ${libre ? "" : "disabled"}><span class="pas">${libre ? i + 1 : ic("cadenas")}</span><span class="txt"><b>${ty(e.t)}</b><span class="mut pt">${ty(e.s)}</span>${n ? etoilesHTML(n) : ""}</span></button>`; }).join("")}
    <button class="etape maitre ${S.boss[m] ? "fait" : ouvert ? "ici" : ""}" data-a="maitre" data-v="${m}" ${ouvert ? "" : "disabled"}><span class="pas">${ouvert ? embleme(b.id) : ic("cadenas")}</span><span class="txt"><b>Disputatio avec ${esc(b.nom)}</b><span class="mut pt">${S.boss[m] ? "Vaincu. Vous pouvez le défier de nouveau." : ouvert ? "Il vous attend." : `S'ouvre après ${Math.min(4, D.parcours[m].length)} étapes réussies.`}</span></span></button></div>
    <button class="btn sec" data-a="domaine" data-v="${m}">${ic("jeu")}Entraînement libre dans cette région</button>${m === "agr" ? `<button class="btn sec" data-a="programme">${ic("concours")}Programme et épreuves</button>` : ""}</div>`;
  },
  jeu() {
    const r = aRevoir().length, f = Object.keys(S.fav).length, der = S.concours[S.concours.length - 1];
    return `<div class="page"><div class="titre"><div><h1>S'exercer</h1><p class="mut">Choisissez l'effort qui vous convient</p></div></div>
    <div class="duo">${tuile("mode", "revision", "memoire", "Révision du jour", r ? `${pl(r, "question")} à revoir` : "Tout est à jour", 1)}${tuile("concours", "", "concours", "Concours blanc", der ? `Dernière note : ${String(der.n).replace(".", ",")} / 20` : "30 questions, 25 minutes, un rapport", 1)}
    ${tuile("ateliers", "", "plume", "Atelier", "Problématiser et bâtir un plan")}${tuile("textes", "", "texte", "Explication", "Dix textes à expliquer")}
    ${tuile("mode", "sprint", "horloge", "Sprint", `Vrai ou faux, 60 secondes. Record : ${S.cpt.recordSprint || 0}`)}${tuile("mode", "doute", "doute", "Doute hyperbolique", `Trois erreurs et c'est fini. Record : ${S.cpt.recordDoute || 0}`)}
    ${tuile("mode", "frise", "frise", "Frise", "Remettre l'histoire dans l'ordre")}${tuile("mode", "paires", "liens", "Appariements", "Relier notions, œuvres et auteurs")}
    ${tuile("mode", "images", "oeil", "Les images", "Une image, un philosophe")}${tuile("mode", "marquees", "marque", "Questions marquées", f ? pl(f, "question") : "Marquez-en en jouant")}
    ${tuile("aller", "biblio", "livre", "Bibliothèque", `${D.concepts.length} notions, ${D.distinctions.length} distinctions, ${D.citations.length} citations`, 1)}</div>
    <h2 style="margin-top:8px">Par domaine</h2><div class="duo">${DOM.map(m => `<button class="tuile" data-a="domaine" data-v="${m}" style="--c:var(--${m})"><b>${esc(D.domaines[m].nom)}</b>${barre(maitrise(m), "var(--c)")}<span>${Math.round(maitrise(m) * 100)} % de maîtrise</span></button>`).join("")}</div></div>`;
  },
  cartes() {
    const l = D.auteurs.filter(a => filtre.p < 0 || a.p === filtre.p);
    return `<div class="page"><div class="titre"><div><h1>Collection</h1><p class="mut">${nbCartes()} philosophes sur ${D.auteurs.length}</p></div><span class="puce">${ic("obole")}${S.ob}</span></div>${barre(nbCartes() / D.auteurs.length, "var(--or)")}
    <div class="bloc"><div class="ligne"><div style="width:46px;height:46px;color:var(--or)"><svg class="ic" style="width:46px;height:46px" viewBox="0 0 24 24">${IC.rouleau}</svg></div><div class="grow"><b>${S.roul ? pl(S.roul, "rouleau", "rouleaux") + " à ouvrir" : "Aucun rouleau en réserve"}</b><p class="mut pt">Trois cartes par rouleau. On en gagne à chaque niveau et avec les quêtes.</p></div></div>${S.roul ? `<button class="btn or" data-a="ouvrir">Ouvrir un rouleau</button>` : `<button class="btn sec" data-a="acheter" ${S.ob < PRIX ? "disabled" : ""}>Échanger ${PRIX} oboles contre un rouleau</button>`}</div>
    <div class="scroll">${["Tous", ...D.periodes].map((p, i) => `<button class="onglet" data-a="periode" data-v="${i - 1}" aria-pressed="${filtre.p === i - 1}">${esc(p)}</button>`).join("")}</div>
    <div class="grille">${l.map(a => carteHTML(a, false, true)).join("")}</div><p class="mut pt">Point de bronze, d'argent ou d'or : votre maîtrise d'un philosophe, après 3, 8 et 15 bonnes réponses sur lui.</p></div>`;
  },
  profil() {
    const n = niveau(), d = degre(n.n), rep = Object.values(S.dom).reduce((a, x) => [a[0] + x[0], a[1] + x[1]], [0, 0]), tr = TROPHEES.filter(t => S.troph[t.id]).length, auj = numJour(), dec = (new Date().getDay() + 6) % 7;
    const debut = auj - dec - 7 * 15, chal = Array.from({ length: 7 * 15 + dec + 1 }, (_, i) => { const x = S.jours[new Date((debut + i) * 864e5).toISOString().slice(0, 10)] || 0; return `<i class="${x > 300 ? "c3" : x > 120 ? "c2" : x ? "c1" : ""}"></i>`; }).join("");
    const mem = Object.values(S.srs), anc = mem.filter(x => x[0] >= 4).length;
    return `<div class="page"><div class="titre"><div><h1>${esc(grade(n.n))}</h1><p class="mut">Niveau ${n.n}, ${S.xp} XP en tout</p></div><button class="rond" data-a="reglages" aria-label="Réglages" style="background:var(--creux)">${ic("reglages")}</button></div>
    <div class="titre-decor">${decor(d, .5)}</div>
    <div class="scroll" aria-label="Les degrés de l'ascension">${DEGRES.map((x, i) => `<span class="puce" style="${i === d ? "background:var(--or);color:var(--card)" : i > d ? "opacity:.6" : ""}">${i > d ? ic("cadenas") : ic("coche")}${esc(x.t)}<small>niv. ${x.n}</small></span>`).join("")}</div>
    <div class="trio"><div><b>${Object.keys(S.jours).length}</b>jours joués</div><div><b>${rep[1] ? Math.round(rep[0] / rep[1] * 100) : 0} %</b>de justesse</div><div><b>${S.serie.best}</b>meilleure série</div></div>
    ${INSTALLEE || ENCADRE ? "" : `<button class="btn" data-a="installer">${ic("telephone")}Installer sur mon téléphone</button>`}
    <section class="bloc"><h2>Maîtrise par domaine</h2>${DOM.map(m => `<div class="domaine" style="--c:var(--${m})"><span>${esc(D.domaines[m].nom)}</span><b>${Math.round(maitrise(m) * 100)} %</b>${barre(maitrise(m), "var(--c)")}</div>`).join("")}<p class="mut pt">Elle monte quand vous découvrez les questions d'un domaine, puis quand vous les retrouvez justes à plusieurs jours d'intervalle.</p></section>
    <section class="bloc"><h2>Seize semaines</h2><div class="chaleur" aria-label="Calendrier d'activité">${chal}</div><p class="mut pt">${pl(mem.length, "question rencontrée", "questions rencontrées")} sur ${Q.size}, dont ${anc} en mémoire longue.</p></section>
    ${S.concours.length ? `<section class="bloc"><h2>Concours blancs</h2><div class="liste">${S.concours.slice(-5).reverse().map(c => `<div class="ligne"><span class="grow">${c.f === "agreg" ? "Agrégation" : "Capes"}<span class="mut pt" style="display:block">${c.d.split("-").reverse().join("/")}, ${c.s} sur ${c.t}</span></span><b class="serif" style="font-size:1.3em">${String(c.n).replace(".", ",")}</b></div>`).join("")}</div></section>` : ""}
    <section class="bloc"><div class="ligne"><h2 class="grow">Trophées</h2><span class="puce">${tr} / ${TROPHEES.length}</span></div>${[...TROPHEES].sort((a, b) => !!S.troph[b.id] - !!S.troph[a.id] || b.v() / b.c - a.v() / a.c).map(t => { const v = Math.min(t.c, t.v()), on = S.troph[t.id]; return `<div class="troph ${on ? "on" : ""}"><span class="rond">${ic("trophee")}</span><span><b>${ty(t.nom)}</b><span class="mut pt" style="display:block">${ty(t.d)}</span>${on ? "" : barre(v / t.c, "var(--or)")}</span><span class="pt mut">${on ? "" : `${String(v).replace(".", ",")} / ${t.c}`}</span></div>`; }).join("")}</section>
    ${Object.keys(S.carnet).length ? `<section class="bloc"><h2>Carnet</h2><div class="liste">${Object.entries(S.carnet).sort().reverse().slice(0, 20).map(([j, c]) => `<div><p class="mut pt">${j.split("-").reverse().join("/")}</p><b>${ty(c.s)}</b><p style="white-space:pre-wrap">${ty(c.p)}</p>${c.l ? `<p class="pt mut" style="white-space:pre-wrap">${ty(c.l)}</p>` : ""}</div>`).join("")}</div></section>` : ""}</div>`;
  },
  biblio() {
    const o = { notions: "Notions", distinctions: "Distinctions", citations: "Citations", oeuvres: "Œuvres", concours: "Concours" };
    return `<div class="page"><div class="ligne"><button class="rond" data-a="aller" data-v="jeu" aria-label="Retour" style="margin-left:-10px">${ic("retour")}</button><h1 class="grow">Bibliothèque</h1></div>
    <div class="scroll">${Object.entries(o).map(([k, t]) => `<button class="onglet" data-a="bib" data-v="${k}" aria-pressed="${filtre.bib === k}">${t}</button>`).join("")}</div>
    ${filtre.bib === "concours" ? programmeHTML() : `<input class="champ" id="rech" type="search" placeholder="Chercher un mot, un auteur" aria-label="Chercher" value="${esc(filtre.rech)}" autocomplete="off"><div class="bloc"><div class="liste" id="resultats">${listeBib()}</div></div>`}</div>`;
  }
};
const plat = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
function listeBib() {
  const r = plat(filtre.rech.trim()), ok = (...x) => !r || plat(x.join(" ")).includes(r), auteur = a => `<button data-a="fiche" data-v="${a}" style="color:var(--acc);font-weight:600;min-height:32px">${esc(A[a].nom)}</button>`;
  const l = { notions: () => [...D.concepts].sort((a, b) => a.t.localeCompare(b.t, "fr")).filter(c => ok(c.t, c.d, A[c.a].nom, c.ref)).map(c => `<div><b class="serif" style="font-size:1.12em">${ty(c.t)}</b><p>${ty(c.d)}</p><p class="mut pt">${auteur(c.a)}. ${ty(c.ref)}</p></div>`),
    distinctions: () => D.distinctions.filter(d => ok(d.a, d.b, d.da, d.db, d.ref)).map(d => `<div><div class="duo"><div><b class="serif" style="font-size:1.1em">${ty(d.a)}</b><p class="pt">${ty(d.da)}</p></div><div><b class="serif" style="font-size:1.1em">${ty(d.b)}</b><p class="pt">${ty(d.db)}</p></div></div><p class="mut pt">${ty(d.ref)}</p></div>`),
    citations: () => D.citations.filter(c => ok(c.t, c.s, A[c.a].nom)).map(c => `<div><p class="serif" style="font-size:1.08em">« ${ty(c.t)} »</p><p class="mut pt">${auteur(c.a)}, ${ty(c.s)}</p></div>`),
    oeuvres: () => D.oeuvres.filter(o => ok(o.t, A[o.a].nom, o.y || "")).sort((a, b) => (a.y || A[a.a].b + 40) - (b.y || A[b.a].b + 40)).map(o => `<div class="ligne"><span class="grow"><i class="serif">${ty(o.t)}</i><br>${auteur(o.a)}</span><span class="mut pt">${o.y || esc(D.periodes[A[o.a].p])}</span></div>`) }[filtre.bib]();
  return l.join("") || '<p class="vide">Rien ne correspond à cette recherche.</p>';
}
function programmeHTML() {
  const lig = l => `<div class="liste">${l.map(x => `<div class="ligne"><span class="grow">${ty(x[0])}</span><span class="mut pt" style="text-align:right">${ty(x[1])}</span></div>`).join("")}</div>`;
  return `<section class="bloc"><h2>Agrégation externe 2027 : le programme</h2><div class="liste"><div><b>2e épreuve écrite</b><p>La vie</p></div><div><b>3e épreuve écrite, histoire de la philosophie</b><p>Plotin ; Marx</p></div><div><b>Oral, leçon 1</b><p>La morale</p></div><div><b>Oral, leçon 2</b><p>Métaphysique, esthétique, politique, sciences humaines, logique et épistémologie</p></div><div><b>Textes français</b><p>Fontenelle, <i>Entretiens sur la pluralité des mondes</i> ; Simondon, <i>Du mode d'existence des objets techniques</i></p></div><div><b>Textes en langue étrangère</b><p>Allemand : Schopenhauer, <i>Le Monde comme volonté et comme représentation</i>, livre III. Anglais : Locke, <i>Second traité du gouvernement</i>. Arabe : Averroès, <i>Discours décisif</i>. Grec : Sextus Empiricus, <i>Esquisses pyrrhoniennes</i>, livre I. Italien : Machiavel, <i>Le Prince</i>. Latin : Boèce, <i>Consolation de Philosophie</i>, livres III à V.</p></div></div></section>
  <section class="bloc"><h2>Agrégation externe : les épreuves</h2>${lig([["Composition sans programme", "7 h, coef. 2"], ["Composition sur une notion au programme", "7 h, coef. 2"], ["Commentaire de texte, histoire de la philosophie", "6 h, coef. 2"], ["Leçon 1", "5 h de préparation, coef. 1,5"], ["Leçon 2", "5 h de préparation, coef. 1,5"], ["Explication d'un texte français", "1 h 30 de préparation, coef. 1,5"], ["Traduction et explication", "1 h 30 de préparation, coef. 1,5"]])}</section>
  <section class="bloc"><h2>Capes externe : les épreuves</h2><h3>Concours à bac + 3</h3>${lig([["Dissertation", "5 h, coef. 3"], ["Explication de texte", "5 h, coef. 3"], ["Première épreuve orale", "2 h 30 de préparation, coef. 5"], ["Entretien", "35 min, coef. 3"]])}<h3>Concours à bac + 5, sessions 2026 et 2027</h3>${lig([["Composition", "6 h, coef. 2"], ["Explication de texte", "6 h, coef. 2"], ["Leçon", "6 h de préparation, coef. 5"], ["Entretien", "35 min, coef. 3"]])}<p class="mut pt">D'après devenirenseignant.gouv.fr, consulté le 22 décembre 2026. Vérifiez toujours la version en ligne avant de vous inscrire.</p><a href="https://www.devenirenseignant.gouv.fr/les-epreuves-de-l-agregation-externe-section-philosophie-937" target="_blank" rel="noopener">Page officielle des épreuves</a></section>`;
}

/* ---------- Fiches et fenêtres ---------- */
function fiche(id) {
  const a = A[id], ok = !!S.cartes[id]; delete S.neuves[id];
  if (!ok) return feuille(`<div class="fiche"><div class="hautf">${carteHTML(a)}<div><h2>${a.r === 4 ? "Un maître à vaincre" : "Philosophe à découvrir"}</h2><p class="mut">${esc(D.periodes[a.p])}. Carte ${D.raretes[a.r].toLowerCase()}.</p></div></div><p>${a.r === 4 ? `Cette carte se gagne en disputatio, au bout de la région « ${esc(D.domaines[DOM.find(m => BOSS[m][0] === id)].nom)} ».` : "Vous la trouverez dans un rouleau. En attendant, voici un indice : l'image vient de sa pensée."}</p>${J ? "" : `<button class="btn sec" data-a="reveler" data-v="${id}">Lire quand même la fiche</button>`}</div>`);
  evt("fiche"); sauver(); ficheOuverte(a);
}
function ficheOuverte(a) {
  const id = a.id, n = S.au[id] || 0, m = rangMaitrise(id), cible = [3, 8, 15, 15][m], oe = D.oeuvres.filter(o => o.a === id), ci = D.citations.filter(c => c.a === id), no = D.concepts.filter(c => c.a === id), nb = idsAuteur(id).length;
  feuille(`<div class="fiche"><div class="hautf">${carteHTML(a, true)}<div><h1 style="font-size:1.5em">${esc(a.nom)}</h1><p>${ty(a.dates)}</p><p class="mut pt">${esc(a.ecole)}</p><p class="mut pt">Carte ${D.raretes[a.r].toLowerCase()}</p></div></div>
  <p class="mut pt">L'image : ${ty(a.image)}</p><p class="serif" style="font-size:1.1em">${ty(a.these)}</p><div class="bloc" style="background:var(--or2)"><h3>Pour la copie</h3><p>${ty(a.copie)}</p></div>
  ${ci.length ? `<div class="bloc">${ci.map(c => `<div><blockquote>« ${ty(c.t)} »</blockquote><p class="mut pt">${ty(c.s)}</p></div>`).join("")}</div>` : ""}
  ${no.length ? `<div class="bloc"><h3>Notions</h3><div class="liste">${no.map(c => `<div><b>${ty(c.t)}</b><p class="pt">${ty(c.d)}</p></div>`).join("")}</div></div>` : ""}
  ${oe.length ? `<div class="bloc"><h3>Œuvres</h3><p class="serif">${oe.map(o => `<i>${ty(o.t)}</i>${o.y ? ` (${o.y})` : ""}`).join("<br>")}</p></div>` : ""}
  <div class="bloc"><div class="ligne"><h3 class="grow">Maîtrise : ${MAITRISES[m].toLowerCase()}</h3><span class="mut pt">${m === 3 ? pl(n, "bonne réponse", "bonnes réponses") : `${n} / ${cible}`}</span></div>${barre(n / cible, "var(--or)")}</div>
  <h3>À lire avec</h3><div class="scroll">${a.liens.map(l => `<button class="onglet" data-a="fiche" data-v="${l}">${S.cartes[l] ? esc(A[l].nom) : "À découvrir"}</button>`).join("")}</div>
  ${J || nb < 3 ? "" : `<button class="btn" data-a="auteur" data-v="${id}">S'entraîner sur ${esc(a.nom)}</button>`}</div>`);
}
let pioche = [];
function ouvrirRouleau() {
  if (!S.roul) return; S.roul--; pioche = [tirerCarte(), tirerCarte(), tirerCarte()]; verifierTrophees(); sauver(); son("tic");
  feuille(`<h1 style="text-align:center">Un rouleau s'ouvre</h1><p class="mut" style="text-align:center">Touchez chaque carte.</p><div class="pioche">${pioche.map((c, i) => `<button class="retourne" data-a="tourner" data-v="${i}" aria-label="Retourner la carte ${i + 1}"><span class="dos">${embleme("platon")}</span>${carteHTML(A[c.id], true)}</button>`).join("")}</div><p id="piochetxt" style="text-align:center;min-height:3em" role="status"></p><button class="btn" data-a="finpioche" id="finpioche">Tout retourner</button>`, true);
}
function tourner(i, el) {
  const c = pioche[i], a = A[c.id]; if (el.classList.contains("vu")) return fiche(c.id);
  el.classList.add("vu"); son(a.r > 1 && c.neuve ? "fin" : "tic"); $("#piochetxt").innerHTML = `<b>${esc(a.nom)}</b>, carte ${D.raretes[a.r].toLowerCase()}${c.neuve ? ", nouvelle" : ". Déjà connue : 10 oboles"}`;
  if ($$(".retourne.vu").length === 3) $("#finpioche").textContent = S.roul ? "Ouvrir le suivant" : "Ranger dans la collection";
}
function finPioche() { const r = $$(".retourne:not(.vu)"); if (r.length) return r.forEach((e, k) => setTimeout(() => tourner(+e.dataset.v, e), k * 260)); if (S.roul) return ouvrirRouleau(); fermer(); rendu(true); annoncesLegeres(); }
function feteNiveau(l) {
  const n = l[l.length - 1], neuf = l.find(x => x.deg >= 0), g = l.filter(x => x.grade).pop(), d = degre(n.n); son("niv");
  feuille(`<div class="titre-decor">${decor(d, neuf ? .1 : .5)}</div><div style="text-align:center;display:grid;gap:10px"><h1>${neuf ? ty(DEGRES[d].t) : "Niveau " + n.n}</h1>${neuf ? `<p class="serif" style="font-size:1.1em">${ty(DEGRES[d].d)}</p><p class="mut">Niveau ${n.n} : un nouveau degré de l'ascension.</p>` : ""}${g ? `<p>Nouveau grade : <b>${esc(g.grade)}</b></p>` : ""}<p class="mut">${pl(l.length, "rouleau offert", "rouleaux offerts")}</p></div><button class="btn or" data-a="ouvrir">${ic("rouleau")}Ouvrir maintenant</button><button class="btn sec" data-a="fermer">Plus tard</button>`, true);
}
function sujetDuJour() {
  const s = D.jour[numJour() % D.jour.length], c = S.carnet[iso()], b = stock.lire("anabase-brouillon"), br = b && b.j === iso() ? b : {};
  feuille(`<h2 style="padding-right:50px">Sujet du jour</h2><p class="cit droit">${ty(s)}</p><div class="bloc"><h3>Trois questions pour démarrer</h3><p>Que suppose la question sans le dire ? Quelles réponses, toutes deux fondées, s'opposent ? Que perdrait-on si l'on répondait trop vite ?</p></div><label for="pb"><b>Ma problématique</b></label><textarea class="champ" id="pb" placeholder="Une ou deux phrases">${esc(c ? c.p : br.p || "")}</textarea><label for="pl"><b>Trois temps possibles</b></label><textarea class="champ" id="pl" placeholder="Facultatif">${esc(c ? c.l : br.l || "")}</textarea><button class="btn" data-a="noterSujet">${c ? "Mettre à jour" : "Ranger dans mon carnet (+25 XP)"}</button>`);
}
function noterSujet() {
  const p = $("#pb").value.trim(), l = $("#pl").value.trim(); if (p.length < 40) return avis("plume", "Encore un effort : une phrase complète, au moins 40 signes.");
  const neuf = !S.carnet[iso()]; S.carnet[iso()] = { s: D.jour[numJour() % D.jour.length], p, l }; stock.ecrire("anabase-brouillon", null); if (neuf) { gagner(25, 5); marquerJour(); } verifierTrophees(); sauver(); fermer(); rendu(); avis("coche", neuf ? "Rangé dans votre carnet" : "Carnet mis à jour"); annoncesLegeres(); const n = annonces.filter(a => a.k === "niveau"); annonces.length = 0; if (n.length) feteNiveau(n);
}
const lignes = (l, a) => `<div class="bloc"><div class="liste">${l.map((x, i) => `<button class="ligne" data-a="${a}" data-v="${i}"><span class="grow"><b class="serif" style="font-size:1.08em">${ty(x[0])}</b><span class="mut pt" style="display:block">${ty(x[1])}</span></span>${x[2] ? `<span style="color:var(--ok)">${ic("coche")}</span>` : ic("fleche")}</button>`).join("")}</div></div>`;
function reglages() {
  const r = S.reg, sel = (k, l) => `<div class="scroll">${l.map(([v, t]) => `<button class="onglet" data-a="reg" data-v="${k}:${v}" aria-pressed="${String(k === "but" ? S.but : r[k]) === String(v)}">${t}</button>`).join("")}</div>`, b = (k, t) => `<div class="reglage"><span>${t}</span><button class="bascule" role="switch" aria-checked="${!!r[k]}" aria-label="${t}" data-a="reg" data-v="${k}:${r[k] ? 0 : 1}"></button></div>`;
  feuille(`<h2>Réglages</h2><div class="bloc"><h3>Je prépare</h3>${sel("but", [["agreg", "L'agrégation"], ["capes", "Le Capes"], ["master", "Mon master"]])}</div><div class="bloc"><h3>Apparence</h3>${sel("theme", [["auto", "Automatique"], ["light", "Claire"], ["dark", "Sombre"]])}<h3>Taille du texte</h3>${sel("texte", [[.92, "Petite"], [1, "Normale"], [1.12, "Grande"], [1.25, "Très grande"]])}</div><div class="bloc">${b("son", "Sons et vibrations")}${b("chrono", "Chronomètre en disputatio")}</div>
  <div class="bloc"><h3>Ma sauvegarde</h3><p class="mut pt">${nuage ? "Votre progression est aussi conservée dans votre compte Claude." : "Votre progression reste sur cet appareil. Copiez ce code pour la transférer ou la mettre à l'abri."}</p><button class="btn sec" data-a="exporter">Copier mon code de sauvegarde</button><textarea class="champ" id="code" placeholder="Coller un code ici pour restaurer" aria-label="Code de sauvegarde"></textarea><button class="btn sec" data-a="importer">Restaurer ce code</button><button class="btn sec" style="color:var(--ko)" data-a="effacer">Tout recommencer</button></div>
  ${ENCADRE || INSTALLEE ? "" : `<button class="btn" data-a="installer">${ic("telephone")}Installer sur mon téléphone</button>`}<p class="mut pt">Anabase fonctionne sans connexion et n'envoie aucune donnée. Les textes et citations sont donnés pour l'entraînement : vérifiez-les dans l'édition de référence avant de les citer.</p>`);
}
function bienvenue() {
  feuille(`<div class="titre-decor">${decor(0, .5)}</div><h1>Anabase</h1><p class="serif" style="font-size:1.1em">Au livre VII de la République, on quitte la caverne par degrés : les ombres, le feu, les reflets, les astres, le soleil. Chaque partie jouée vous fait monter.</p><h3>Que préparez-vous ?</h3><button class="btn" data-a="but" data-v="agreg">L'agrégation 2027</button><button class="btn sec" data-a="but" data-v="capes">Le Capes</button><button class="btn sec" data-a="but" data-v="master">Mon master, ou le plaisir</button><p class="mut pt">Ce choix règle l'ordre conseillé. Il se change dans les réglages.</p>`, true);
}
function installer() {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (invite) { invite.prompt(); invite = null; return; }
  const p = { ios: ["Ouvrez cette page dans Safari.", "Touchez le bouton Partager (le carré avec une flèche vers le haut).", "Choisissez « Sur l'écran d'accueil », puis « Ajouter ».", "Lancez Anabase depuis son icône une première fois avec une connexion. Ensuite, le mode avion ne change rien."], and: ["Ouvrez cette page dans Chrome.", "Ouvrez le menu à trois points, en haut à droite.", "Choisissez « Installer l'application » ou « Ajouter à l'écran d'accueil ».", "Lancez Anabase depuis son icône. Elle fonctionne ensuite sans connexion."] };
  const l = (t, x) => `<div class="bloc"><h3>${t}</h3><ol style="margin:0;padding-left:20px;display:grid;gap:8px">${x.map(y => `<li>${ty(y)}</li>`).join("")}</ol></div>`;
  feuille(`<h2>Installer Anabase</h2>${ios ? l("iPhone et iPad", p.ios) + l("Android", p.and) : l("Android", p.and) + l("iPhone et iPad", p.ios)}`);
}
let invite = null; addEventListener("beforeinstallprompt", e => { e.preventDefault(); invite = e; });

/* ---------- Commandes ---------- */
const ACTIONS = {
  aller: v => aller(v), region: v => aller("region", { m: v }), fermer: () => { fermer(); if (!J) rendu(true); }, reglages, sujet: sujetDuJour, noterSujet, ouvrir: ouvrirRouleau, tourner: (v, el) => tourner(+v, el), finpioche: finPioche,
  etape: v => jouerEtape(v.slice(0, 3), +v.slice(3)), maitre: v => jouerMaitre(v), mode: v => v === "revision" && !aRevoir().length ? avis("memoire", Object.keys(S.srs).length ? "Rien à revoir aujourd'hui. Votre mémoire est à jour." : "Jouez d'abord une étape : ses questions reviendront ici au bon moment.") : v === "marquees" && !Object.keys(S.fav).length ? avis("marque", "Touchez le marque-page après une réponse pour garder la question.") : MODES[v](),
  domaine: v => MODES.domaine(v), auteur: v => MODES.auteur(v), fiche: v => fiche(v), reveler: v => ficheOuverte(A[v]), periode: v => { filtre.p = +v; rendu(true); }, bib: v => { filtre.bib = v; filtre.rech = ""; rendu(); },
  programme: () => { filtre.bib = "concours"; aller("biblio"); }, acheter: () => { if (S.ob >= PRIX) { S.ob -= PRIX; S.roul++; ouvrirRouleau(); } },
  ateliers: () => feuille(`<h2>Atelier de dissertation</h2><p class="mut">Quatre gestes : analyser, problématiser, construire, mobiliser.</p>${lignes(D.sujets.map((s, i) => [s.q, D.domaines[s.m].nom, S.cpt.sujets && S.cpt.sujets[i]]), "atelier")}`), atelier: v => MODES.atelier(+v),
  textes: () => feuille(`<h2>Explication de texte</h2><p class="mut">Thèse, mouvement, enjeu : trois questions par texte.</p>${lignes(D.textes.map((t, i) => [A[t.a].nom, t.s, S.cpt.textes && S.cpt.textes[i]]), "texte")}`), texte: v => MODES.texte(+v),
  concours: () => feuille(`<h2>Concours blanc</h2><p>Trente questions en vingt-cinq minutes, sans correction en cours de route. Le jury rend une note sur 20 et un rapport par domaine.</p><button class="btn" data-a="lancerConcours" data-v="agreg">Agrégation 2027, avec le programme</button><button class="btn sec" data-a="lancerConcours" data-v="capes">Capes, tous domaines</button>`), lancerConcours: v => MODES.concours(v),
  quitter, abandon: () => { fermer(); if (J && J.phase !== "r") garder(); sortirJeu(); }, reprendre: () => { const p = stock.lire(CLE_PARTIE); if (!p || !p.qs) return rendu(); J = p; J.phase = "q"; ouvrirJeu(); (J.viesMax && J.vies <= 0) || (J.boss && J.hp <= 0) ? terminer() : question(); },
  commencer: () => { J.debut = 1; question(); }, repondre: v => repondre(+v), vf: v => vraiFaux(+v), ranger: v => ranger(+v), cocher: v => cocher(+v), probleme: v => probleme(+v), lier: (v, el) => lier(el.dataset.c, +v, el), controler, continuer, copie: v => copie(v), indice, suite, rejouer,
  marquer: (v, el) => { S.fav[v] ? delete S.fav[v] : S.fav[v] = 1; sauver(); $("svg", el).style.fill = S.fav[v] ? "currentColor" : "none"; el.setAttribute("aria-pressed", !!S.fav[v]); },
  reg: v => { const [k, x] = v.split(":"); if (k === "but") S.but = x; else S.reg[k] = k === "theme" ? x : +x; apparence(); sauver(); const y = $("#feuille").scrollTop; reglages(); $("#feuille").scrollTop = y; },
  but: v => { S.but = v; sauver(); fermer(); rendu(); }, installer,
  exporter: async () => { const c = btoa(unescape(encodeURIComponent(JSON.stringify(S)))); try { await navigator.clipboard.writeText(c); avis("coche", "Code copié. Collez-le dans une note."); } catch { $("#code").value = c; $("#code").select(); avis("oeil", "Sélectionnez le code affiché et copiez-le."); } },
  importer: () => { try { const o = JSON.parse(decodeURIComponent(escape(atob($("#code").value.trim())))); if (o.v !== 1 || typeof o.xp !== "number") throw 0; S = charger(o); sauver(); apparence(); fermer(); rendu(); avis("coche", "Sauvegarde restaurée"); } catch { avis("croix", "Ce code n'est pas une sauvegarde Anabase."); } },
  effacer: () => feuille(`<h2>Tout recommencer ?</h2><p>Votre niveau, vos cartes et votre carnet seront effacés. Cette action est définitive.</p><button class="btn sec" data-a="fermer">Garder ma progression</button><button class="btn" style="background:var(--ko);color:var(--card)" data-a="effacerOui">Tout effacer</button>`),
  effacerOui: () => { S = NEUF(); stock.ecrire(CLE_PARTIE, null); sauver(); apparence(); fermer(); aller("jour"); bienvenue(); }
};
document.addEventListener("click", e => {
  if (e.target.id === "fond" && !e.target.dataset.seul) return ACTIONS.fermer();
  const b = e.target.closest("[data-a]"); if (!b || b.disabled) return; const f = ACTIONS[b.dataset.a]; if (f) f(b.dataset.v, b);
});
document.addEventListener("input", e => {
  if (e.target.id === "rech") { filtre.rech = e.target.value; $("#resultats").innerHTML = listeBib(); }
  if (e.target.id === "pb" || e.target.id === "pl") stock.ecrire("anabase-brouillon", { j: iso(), p: $("#pb").value, l: $("#pl").value });
});
document.addEventListener("keydown", e => {
  if (/TEXTAREA|INPUT/.test(e.target.tagName)) return;
  if (e.key === "Escape") return $("#fond").classList.contains("on") ? !$("#fond").dataset.seul && ACTIONS.fermer() : J && quitter();
  if (J && !$("#fond").classList.contains("on") && J.phase === "q" && /^[1-7]$/.test(e.key)) { const b = $$("#scene .opt, #scene .vf .btn")[e.key - 1]; if (b && !b.disabled) b.click(); }
});

/* ---------- Navigation ---------- */
const ONGLETS = [["jour", "Aujourd'hui"], ["parcours", "Parcours"], ["jeu", "S'exercer"], ["cartes", "Collection"], ["profil", "Profil"]];
function rendu(garde) {
  const y = garde ? $("#vue").scrollTop : 0, x = $("#vue .scroll") ? $("#vue .scroll").scrollLeft : 0; $("#vue").innerHTML = VUES[V.n](V); $("#vue").scrollTop = y;
  const o = $('#vue .scroll [aria-pressed="true"]'), sc = o && o.parentElement; if (sc) { sc.scrollLeft = x; if (o.offsetLeft < sc.scrollLeft + 16 || o.offsetLeft + o.offsetWidth > sc.scrollLeft + sc.clientWidth - 16) sc.scrollLeft = o.offsetLeft - (sc.clientWidth - o.offsetWidth) / 2; }
  const act = V.n === "region" ? "parcours" : V.n === "biblio" ? "jeu" : V.n;
  $("nav").innerHTML = ONGLETS.map(([k, t]) => `<button data-a="aller" data-v="${k}" ${k === act ? 'aria-current="page"' : ""}>${ic(k)}${t}${k === "cartes" && (S.roul || Object.keys(S.neuves).length) ? "<i></i>" : k === "jeu" && aRevoir().length ? "<i></i>" : ""}</button>`).join("");
}
function aller(n, o = {}) { V = { n, ...o }; fermer(); rendu(); }
const themeHote = document.documentElement.dataset.theme || "";
function apparence() { const r = document.documentElement; if (S.reg.theme === "auto") themeHote ? r.dataset.theme = themeHote : delete r.dataset.theme; else r.dataset.theme = S.reg.theme; r.style.setProperty("--z", S.reg.texte || 1); }
if (!ENCADRE) { // touche retour d'Android
  history.replaceState({ a: 0 }, ""); history.pushState({ a: 1 }, "");
  addEventListener("popstate", () => { let g = true; if ($("#fond").classList.contains("on") && !$("#fond").dataset.seul) ACTIONS.fermer(); else if (J) quitter(); else if (V.n === "region") aller("parcours"); else if (V.n === "biblio") aller("jeu"); else if (V.n !== "jour") aller("jour"); else g = false; g ? history.pushState({ a: 1 }, "") : history.back(); });
}

/* ---------- Sauvegarde dans le compte Claude, quand elle existe ---------- */
async function brancherNuage() {
  if (!self.claude || !claude.use) return;
  try {
    const [db, user] = await Promise.all([claude.use("db"), claude.use("user")]); if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    const doc = db.doc("data/users/" + id + "/save"); let snap; for (let k = 0; k < 5; k++) { snap = await doc.get(); if (!(snap.metadata && snap.metadata.fromCache)) break; await new Promise(r => setTimeout(r, 2500)); }
    if (snap.metadata && snap.metadata.fromCache) return; // jamais écrire par-dessus une sauvegarde non relue
    if (snap.exists) { const o = JSON.parse(snap.data().json); if (o.xp > S.xp || (o.xp === S.xp && o.t > S.t && !S.xp)) { S = charger(o); stock.ecrire(CLE, S); apparence(); if (!J) { if ($("#fond").dataset.seul && S.but) fermer(); rendu(); } } }
    let att = null, occupe = false; const ecrire = async () => { if (occupe) { att = setTimeout(ecrire, 1500); return; } occupe = true; try { await doc.set({ json: JSON.stringify(S), xp: S.xp, t: S.t }); } catch { } occupe = false; };
    nuage = { plusTard() { clearTimeout(att); att = setTimeout(ecrire, 1800); } }; if (S.xp) nuage.plusTard();
  } catch { }
}

/* ---------- Départ ---------- */
apparence(); rendu(); if (!S.but) bienvenue(); brancherNuage();
let jourOuvert = iso(); document.addEventListener("visibilitychange", () => { if (document.hidden && J && (J.phase === "q" || J.phase === "intro") && J.mode !== "sprint") garder(); if (!document.hidden && iso() !== jourOuvert) { jourOuvert = iso(); quetesDuJour(); if (!J && !$("#fond").classList.contains("on")) rendu(); } });
if (!ENCADRE && "serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("sw.js").catch(() => { });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
}
