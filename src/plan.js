/* ---------- Plan de l'appartement + placement automatique des meubles + vue 3D ----------
   Unités : centimètres. Origine : coin intérieur haut-gauche du séjour-cuisine.
   Plan relevé sur le plan coté fourni (T2, 40,15 m² + loggia 6,95 m², échelle 1/40).
   Orientation d'un meuble (rot) : 0 = dos au mur du haut (face vers le bas), 180 = dos en bas,
   90 = dos à droite (face vers la gauche), 270 = dos à gauche (face vers la droite).            */
const PLAN = {
  titre: "T2 · 40,15 m² + loggia 6,95 m²",
  pieces: [
    {id: "sejour",  nom: "Séjour - Cuisine", x: 0,   y: 0,   w: 417, h: 556},
    {id: "chambre", nom: "Chambre",          x: 437, y: 237, w: 283, h: 434},
    {id: "sde",     nom: "Salle d'eau",      x: 437, y: 0,   w: 283, h: 222},
    {id: "loggia",  nom: "Loggia",           x: 0,   y: 572, w: 417, h: 164},
  ],
  // équipements fixes (gris) ; slot = emplacement réservé à un appareil
  fixes: [
    {piece: "sejour", nom: "Cuisine (évier, plaques, LV)", x: 0, y: 0, w: 240, h: 62},
    {piece: "sejour", nom: "Placards / ballon", x: 357, y: 0, w: 60, h: 125},
    {piece: "sejour", nom: "Frigo", x: 0, y: 62, w: 64, h: 70, slot: "frigo", rot: 270},
    {piece: "sde", nom: "Placard", x: 446, y: 0, w: 48, h: 80},
    {piece: "sde", nom: "WC", x: 446, y: 92, w: 40, h: 62},
    {piece: "sde", nom: "Vasque", x: 553, y: 0, w: 80, h: 55},
    {piece: "sde", nom: "Douche", x: 636, y: 79, w: 84, h: 114},
    {piece: "sde", nom: "Lave-linge", x: 495, y: 0, w: 58, h: 60, slot: "lavelinge", rot: 0},
  ],
  // zones à laisser libres (ouverture des portes, passages)
  passages: [
    {piece: "sejour", x: 258, y: 0, w: 99, h: 100},    // porte d'entrée
    {piece: "sejour", x: 337, y: 100, w: 80, h: 262},  // couloir vers chambre et salle d'eau
    {piece: "sejour", x: 102, y: 476, w: 209, h: 80},  // devant la porte-fenêtre
    {piece: "chambre", x: 437, y: 262, w: 88, h: 90},  // porte de la chambre
    {piece: "chambre", x: 553, y: 611, w: 100, h: 60}, // devant la fenêtre
    {piece: "sde", x: 437, y: 140, w: 80, h: 82},      // porte de la salle d'eau
    {piece: "loggia", x: 102, y: 572, w: 209, h: 60},  // accès depuis le séjour
  ],
  // ouvertures (dessin 2D et 3D) : côté du rectangle de la pièce, de, à (absolus, en cm)
  ouvertures: [
    {piece: "sejour", cote: "haut", de: 260, a: 355, type: "porte", nom: "Entrée"},
    {piece: "sejour", cote: "bas", de: 102, a: 311, type: "pf", nom: "Porte-fenêtre"},
    {piece: "sejour", cote: "droite", de: 265, a: 348, type: "porte"},
    {piece: "chambre", cote: "gauche", de: 265, a: 348, type: "porte"},
    {piece: "chambre", cote: "bas", de: 553, a: 653, type: "fenetre", nom: "Fenêtre"},
    {piece: "sde", cote: "gauche", de: 140, a: 215, type: "porte"},
    {piece: "loggia", cote: "haut", de: 102, a: 311, type: "pf"},
    {piece: "loggia", cote: "bas", de: 0, a: 417, type: "gardecorps"},
  ],
};
const PIECE_PAR_CATEGORIE = {"Cuisine": "sejour", "Salon / séjour": "sejour", "Entrée": "sejour", "Chambre": "chambre",
  "Salle de bain": "sde", "Terrasse / balcon": "loggia", "Bureau": "chambre", "Ménage et divers": "sejour"};
const COULEURS = {lit: "#86b6ef", canape: "#eb9a70", tv: "#6e6e6e", tbasse: "#c8a27a", table: "#c8a27a", chaise: "#d9bd94",
  chevet: "#c8a27a", rangement: "#b9a58c", bureau: "#c8a27a", frigo: "#dfe6ec", lavelinge: "#dfe6ec", tapis: "#e8d9c4",
  ext: "#9ccfa8", plante: "#4f9d5b", defaut: "#b8b3a8"};

function typeMeuble(nom) {
  const n = norm(nom);
  if (/refrigerateur|frigo/.test(n)) return "frigo";
  if (/lave linge|machine a laver/.test(n)) return "lavelinge";
  if (/table basse/.test(n)) return "tbasse";
  if (/meuble tv|television|tele\b|tv\b/.test(n)) return "tv";
  if (/canape|sofa|banquette/.test(n)) return "canape";
  if (!/linge/.test(n) && (/^lit\b|\blit (double|simple|\d)|sommier|cadre de lit|matelas|clic clac/.test(n))) return "lit";
  if (/chevet/.test(n)) return "chevet";
  if (/exterieur|parasol|transat|jardin/.test(n)) return "ext";
  if (/plante|jardiniere/.test(n)) return "plante";
  if (/tapis/.test(n)) return "tapis";
  if (/bureau/.test(n) && !/chaise|lampe/.test(n)) return "bureau";
  if (/table/.test(n)) return "table";
  if (/chaise|fauteuil|tabouret/.test(n)) return "chaise";
  if (/armoire|penderie|commode|bibliotheque|etagere|buffet|colonne|rangement|chaussures|desserte/.test(n)) return "rangement";
  return "defaut";
}
const dimsOK = m => +m.L > 0 && +m.P > 0;
const pieceDe = m => m.pieceplan || PIECE_PAR_CATEGORIE[m.piece] || "sejour";

/* ---------- géométrie ---------- */
const empreinte = (L, P, rot) => (rot % 180 ? {w: P, h: L} : {w: L, h: P});
const chevauche = (a, b, marge = 0) => a.x < b.x + b.w - marge && b.x < a.x + a.w - marge && a.y < b.y + b.h - marge && b.y < a.y + a.h - marge;
const dedans = (r, p) => r.x >= p.x - 0.5 && r.y >= p.y - 0.5 && r.x + r.w <= p.x + p.w + 0.5 && r.y + r.h <= p.y + p.h + 0.5;
function devant(r, rot, d) { // rectangle de dégagement devant le meuble
  if (rot === 0) return {x: r.x, y: r.y + r.h, w: r.w, h: d};
  if (rot === 180) return {x: r.x, y: r.y - d, w: r.w, h: d};
  if (rot === 270) return {x: r.x + r.w, y: r.y, w: d, h: r.h};
  return {x: r.x - d, y: r.y, w: d, h: r.h};
}
function murDuDos(r, rot, p) { // le dos est-il collé à un mur de la pièce ? renvoie le côté
  if (rot === 0 && Math.abs(r.y - p.y) < 1) return "haut";
  if (rot === 180 && Math.abs(r.y + r.h - (p.y + p.h)) < 1) return "bas";
  if (rot === 270 && Math.abs(r.x - p.x) < 1) return "gauche";
  if (rot === 90 && Math.abs(r.x + r.w - (p.x + p.w)) < 1) return "droite";
  return null;
}
function sousFenetre(r, cote, p) {
  return PLAN.ouvertures.some(o => o.piece === p.id && o.cote === cote && o.type !== "porte" &&
    ((cote === "haut" || cote === "bas") ? (r.x < o.a && o.de < r.x + r.w) : (r.y < o.a && o.de < r.y + r.h)));
}

/* ---------- placement automatique ---------- */
// candidats contre les murs (pas de 5 cm) et au milieu (pas de 10 cm)
function candidats(m, p, libre) {
  const L = +m.L, P = +m.P, out = [];
  const pas = 5;
  for (const rot of [0, 90, 180, 270]) {
    const e = empreinte(L, P, rot);
    if (e.w > p.w || e.h > p.h) continue;
    const pos = [];
    if (rot === 0) for (let x = p.x; x <= p.x + p.w - e.w; x += pas) pos.push([x, p.y]);
    if (rot === 180) for (let x = p.x; x <= p.x + p.w - e.w; x += pas) pos.push([x, p.y + p.h - e.h]);
    if (rot === 270) for (let y = p.y; y <= p.y + p.h - e.h; y += pas) pos.push([p.x, y]);
    if (rot === 90) for (let y = p.y; y <= p.y + p.h - e.h; y += pas) pos.push([p.x + p.w - e.w, y]);
    if (libre) for (let x = p.x; x <= p.x + p.w - e.w; x += 10) for (let y = p.y; y <= p.y + p.h - e.h; y += 10) pos.push([x, y]);
    // dernières positions exactes (contre le mur opposé)
    if (rot === 0 || rot === 180) pos.push([p.x + p.w - e.w, rot === 0 ? p.y : p.y + p.h - e.h]);
    else pos.push([rot === 270 ? p.x : p.x + p.w - e.w, p.y + p.h - e.h]);
    for (const [x, y] of pos) out.push({x, y, w: e.w, h: e.h, rot});
  }
  return out;
}

function placerTout(meubles) {
  // meubles : liste {id, nom, piece, L, P, H, x, y, rot, manuel}
  const res = {}, occupes = {};
  for (const p of PLAN.pieces) occupes[p.id] = [];
  const obstacles = pid => [...PLAN.fixes.filter(f => f.piece === pid && !f.slot), ...PLAN.passages.filter(z => z.piece === pid)];
  const slots = pid => PLAN.fixes.filter(f => f.piece === pid && f.slot);
  // 1) meubles placés à la main : gardés tels quels
  for (const m of meubles) if (m.manuel && m.x != null) {
    const e = empreinte(+m.L, +m.P, m.rot || 0);
    const r = {x: +m.x, y: +m.y, w: e.w, h: e.h, rot: m.rot || 0, piece: m.pieceplan || pieceDe(m)};
    res[m.id] = r; (occupes[r.piece] || (occupes[r.piece] = [])).push({...r, id: m.id, type: typeMeuble(m.nom)});
  }
  // 2) ordre : les gros d'abord, et les meubles « liés » après leur référence
  const ordre = {frigo: 0, lavelinge: 0, lit: 1, canape: 2, tv: 3, tbasse: 4, chevet: 4, table: 5, ext: 5, rangement: 6, bureau: 7, defaut: 8, chaise: 9, plante: 10, tapis: 11};
  const auto = meubles.filter(m => !(m.manuel && m.x != null))
    .sort((a, b) => (ordre[typeMeuble(a.nom)] ?? 6) - (ordre[typeMeuble(b.nom)] ?? 6) || (+b.L * +b.P) - (+a.L * +a.P));
  for (const m of auto) {
    const t = typeMeuble(m.nom), pid = pieceDe(m), p = PLAN.pieces.find(q => q.id === pid);
    if (!p) continue;
    // emplacements réservés (frigo, lave-linge)
    const slot = PLAN.fixes.find(f => f.slot && f.slot === t);
    if (slot && !occupes[slot.piece].some(o => o.type === t)) {
      const e = empreinte(+m.L, +m.P, slot.rot);
      const r = {x: slot.x, y: slot.y, w: e.w, h: e.h, rot: slot.rot, piece: slot.piece, auto: true};
      res[m.id] = r; occupes[slot.piece].push({...r, id: m.id, type: t}); continue;
    }
    const obs = [...obstacles(pid), ...slots(pid)], occ = occupes[pid];
    const sol = t === "tapis" || t === "plante";
    const libre = ["table", "tbasse", "tapis", "ext", "chaise"].includes(t);
    const degag = {lit: 0, canape: 60, tv: 0, rangement: 70, bureau: 70, chevet: 0, table: 0, tbasse: 0, chaise: 0, frigo: 60, ext: 0, plante: 0, tapis: 0, defaut: 50}[t] ?? 50;
    const lit = occ.find(o => o.type === "lit"), canape = occ.find(o => o.type === "canape");
    // canapé : on garde de la place pour la télé en face (si une télé avec dimensions est prévue dans la pièce)
    const tvM = t === "canape" && auto.find(o => typeMeuble(o.nom) === "tv" && pieceDe(o) === pid);
    let tvCands = [];
    if (tvM) tvCands = candidats(tvM, p, false).filter(c => dedans(c, p) && murDuDos(c, c.rot, p) && !obs.some(o => chevauche(c, o)) && !occ.some(o => o.type !== "tapis" && chevauche(c, o)));
    let best = null, bestScore = -1e9;
    const flottant = t === "canape" && !!tvM; // canapé possible au milieu de la pièce, face à la télé
    for (const c of candidats(m, p, libre || flottant)) {
      if (!dedans(c, p)) continue;
      if (obs.some(o => chevauche(c, o))) continue;
      if (!sol && occ.some(o => o.type !== "tapis" && !(o.type === "vue" && t === "tbasse") && chevauche(c, o))) continue;
      if (sol && t === "tapis" && occ.some(o => o.type === "tapis" && chevauche(c, o))) continue;
      const mur = murDuDos(c, c.rot, p);
      if (!libre && !mur && !flottant) continue;
      if (mur && +m.H > 95 && sousFenetre(c, mur, p)) continue;
      if (degag) { const d = devant(c, c.rot, degag); if (obs.some(o => chevauche(d, o, 2)) || occ.some(o => o.type !== "tapis" && chevauche(d, o, 2))) continue; }
      let s = 0;
      const cx = c.x + c.w / 2, cy = c.y + c.h / 2, pcx = p.x + p.w / 2, pcy = p.y + p.h / 2;
      if (t === "lit") {
        // tête contre un mur, les deux grands côtés dégagés (≥ 55 cm) : on regarde les bandes latérales
        const lat = c.rot % 180 ? [{x: c.x, y: c.y - 55, w: c.w, h: 55}, {x: c.x, y: c.y + c.h, w: c.w, h: 55}] : [{x: c.x - 55, y: c.y, w: 55, h: c.h}, {x: c.x + c.w, y: c.y, w: 55, h: c.h}];
        const libres = lat.filter(b => dedans(b, p) && !obs.some(o => chevauche(b, o, 2)) && !occ.some(o => chevauche(b, o, 2))).length;
        s += libres * 100 - (sousFenetre(c, mur, p) ? 80 : 0) - Math.abs((c.rot % 180 ? cy - pcy : cx - pcx)) * 0.5;
      } else if (t === "canape") {
        // regarder vers le plus grand espace libre, éviter le dos à la fenêtre
        const d = devant(c, c.rot, 400), prof = Math.min(...[400].concat(obs.concat(occ).filter(o => chevauche(d, o)).map(o => c.rot === 0 ? o.y - (c.y + c.h) : c.rot === 180 ? c.y - (o.y + o.h) : c.rot === 270 ? o.x - (c.x + c.w) : c.x - (o.x + o.w))));
        const dansPiece = c.rot === 0 ? p.y + p.h - (c.y + c.h) : c.rot === 180 ? c.y - p.y : c.rot === 270 ? p.x + p.w - (c.x + c.w) : c.x - p.x;
        s += Math.min(prof, dansPiece) - (sousFenetre(c, mur, p) ? 60 : 0) - Math.abs(c.rot % 180 ? cy - pcy : cx - pcx) * 0.3;
        if (tvM) { // une télé doit pouvoir se placer en face, à au moins 150 cm
          const opp = {0: 180, 180: 0, 90: 270, 270: 90}[c.rot];
          const vu = tvCands.some(v => v.rot === opp && !chevauche(v, c) && !chevauche(v, devant(c, c.rot, 60)) &&
            (c.rot % 180 ? Math.abs((v.y + v.h / 2) - cy) < 40 : Math.abs((v.x + v.w / 2) - cx) < 40) &&
            (c.rot % 180 ? Math.abs((v.x + v.w / 2) - cx) : Math.abs((v.y + v.h / 2) - cy)) >= 150);
          s += vu ? 500 : 0;
          if (!mur) s -= 150; // contre un mur si possible
        }
      } else if (t === "tv") {
        if (canape) { // face au canapé, sur le mur opposé
          const oppose = {0: 180, 180: 0, 90: 270, 270: 90}[canape.rot] === c.rot;
          const ccx = canape.x + canape.w / 2, ccy = canape.y + canape.h / 2;
          s += (oppose ? 300 : 0) - Math.abs(c.rot % 180 ? cy - ccy : cx - ccx);
        } else s -= Math.abs(c.rot % 180 ? cy - pcy : cx - pcx);
      } else if (t === "tbasse") {
        if (canape) { const f = devant(canape, canape.rot, 45 + Math.min(c.w, c.h)); const fcx = f.x + f.w / 2, fcy = f.y + f.h / 2; s -= Math.hypot(cx - fcx, cy - fcy) * 2; }
        else s -= Math.hypot(cx - pcx, cy - pcy);
      } else if (t === "chevet") {
        if (lit) { s -= Math.hypot(cx - (lit.x + lit.w / 2), cy - (lit.y + lit.h / 2)) + (murDuDos(c, c.rot, p) === murDuDos(lit, lit.rot, p) ? 0 : 200); }
      } else if (t === "table") {
        // autour de la table, 60 cm pour les chaises ; près de la cuisine dans le séjour
        const tour = {x: c.x - 60, y: c.y - 60, w: c.w + 120, h: c.h + 120};
        const gene = obs.concat(occ.filter(o => o.type !== "tapis")).filter(o => chevauche(tour, o, 2)).length;
        s -= gene * 80 + (pid === "sejour" ? Math.hypot(cx - 120, cy - 120) * 0.6 : Math.hypot(cx - pcx, cy - pcy));
        if (!dedans({x: Math.max(tour.x, p.x), y: Math.max(tour.y, p.y), w: 1, h: 1}, p)) s -= 50;
      } else if (t === "chaise") {
        const tab = occ.find(o => o.type === "table" || o.type === "ext");
        s -= tab ? Math.hypot(cx - (tab.x + tab.w / 2), cy - (tab.y + tab.h / 2)) : Math.hypot(cx - pcx, cy - pcy);
      } else if (t === "tapis") {
        const ref = canape ? devant(canape, canape.rot, 120) : {x: pcx, y: pcy, w: 0, h: 0};
        s -= Math.hypot(cx - (ref.x + ref.w / 2), cy - (ref.y + ref.h / 2));
      } else if (t === "ext") {
        s -= Math.hypot(cx - pcx, cy - pcy) * (libre ? 1 : 0.3);
      } else if (m.piece === "Entrée") { // près de la porte d'entrée
        s -= Math.hypot(cx - 308, cy - 0);
      } else { // rangement, bureau, défaut : contre un mur, de préférence dans un coin
        const coin = Math.min(Math.abs(c.x - p.x), Math.abs(p.x + p.w - c.x - c.w)) + Math.min(Math.abs(c.y - p.y), Math.abs(p.y + p.h - c.y - c.h));
        s -= coin * 0.4 + (t === "bureau" && mur && sousFenetre(c, mur, p) ? -40 : 0);
      }
      if (s > bestScore) { bestScore = s; best = c; }
    }
    if (best) {
      res[m.id] = {...best, piece: pid, auto: true}; occ.push({...best, id: m.id, type: t});
      // télé face au canapé : on garde libre l'espace entre les deux (table basse et tapis seulement)
      if (t === "tv" && canape && {0: 180, 180: 0, 90: 270, 270: 90}[canape.rot] === best.rot) {
        const a = canape, b = best;
        const vue = a.rot % 180
          ? {x: Math.min(a.x + a.w, b.x + b.w), y: a.y, w: Math.max(a.x, b.x) - Math.min(a.x + a.w, b.x + b.w), h: a.h}
          : {x: a.x, y: Math.min(a.y + a.h, b.y + b.h), w: a.w, h: Math.max(a.y, b.y) - Math.min(a.y + a.h, b.y + b.h)};
        if (vue.w > 0 && vue.h > 0) occ.push({...vue, type: "vue"});
      }
    }
    else res[m.id] = null; // ne rentre pas
  }
  return res;
}

/* ---------- rendu 2D (SVG) ---------- */
let PLAN_SEL = null, PLAN_DRAG = null, PLAN_POS = {};
function meublesPlan() {
  let ms = mbList().filter(m => !m.retire && dimsOK(m)).map(m => ({...m, L: +m.L, P: +m.P, H: +m.H || 80}));
  const cadre = ms.some(m => typeMeuble(m.nom) === "lit" && !/matelas/.test(norm(m.nom)));
  if (cadre) ms = ms.filter(m => !/^matelas/.test(norm(m.nom)));
  return ms;
}
function renderPlan() {
  const svg = $("#planSvg"); if (!svg) return;
  const ms = meublesPlan();
  PLAN_POS = placerTout(ms);
  const ouv = o => { const p = PLAN.pieces.find(q => q.id === o.piece);
    if (o.cote === "haut") return [o.de, p.y, o.a, p.y]; if (o.cote === "bas") return [o.de, p.y + p.h, o.a, p.y + p.h];
    if (o.cote === "gauche") return [p.x, o.de, p.x, o.a]; return [p.x + p.w, o.de, p.x + p.w, o.a]; };
  let h = `<defs><pattern id="hach" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="var(--land-line)" stroke-width="2"/></pattern></defs>`;
  h += `<rect x="-30" y="-30" width="780" height="800" fill="var(--surface)"/>`;
  for (const p of PLAN.pieces) h += `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" fill="${p.id === "loggia" ? "var(--land-alt)" : "var(--bg)"}" stroke="var(--text)" stroke-width="7"/>`;
  for (const o of PLAN.ouvertures) { const [x1, y1, x2, y2] = ouv(o);
    if (o.type === "gardecorps") h += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--text-2)" stroke-width="7" stroke-dasharray="3 5"/>`;
    else h += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.type === "porte" ? "var(--bg)" : "#9ec5f4"}" stroke-width="9"/>`; }
  for (const z of PLAN.passages) h += `<rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" fill="url(#hach)" opacity=".35"/>`;
  for (const f of PLAN.fixes) h += `<rect x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}" fill="${f.slot ? "none" : "var(--surface-2)"}" stroke="var(--text-2)" stroke-width="1.5" ${f.slot ? 'stroke-dasharray="5 4"' : ""}/><text x="${f.x + f.w / 2}" y="${f.y + f.h / 2}" font-size="11" text-anchor="middle" dominant-baseline="middle" fill="var(--muted)">${esc(f.nom)}</text>`;
  for (const p of PLAN.pieces) h += `<text x="${p.x + p.w / 2}" y="${p.y + p.h - 12}" font-size="15" text-anchor="middle" fill="var(--muted)" font-weight="600">${esc(p.nom)}</text>`;
  const pasPlaces = [];
  const ordreRendu = ms.slice().sort((a, b) => (typeMeuble(a.nom) === "tapis" ? -1 : 0) - (typeMeuble(b.nom) === "tapis" ? -1 : 0));
  for (const m of ordreRendu) {
    const r = PLAN_POS[m.id]; if (!r) { pasPlaces.push(m); continue; }
    const t = typeMeuble(m.nom), sel = PLAN_SEL === m.id;
    const conflit = !r.auto && (PLAN.fixes.some(f => !f.slot && chevauche(r, f, 2)) || ms.some(o => o.id !== m.id && PLAN_POS[o.id] && typeMeuble(o.nom) !== "tapis" && t !== "tapis" && chevauche(r, PLAN_POS[o.id], 2)));
    const f = r.rot === 0 ? {x: r.x + 4, y: r.y + r.h - 6, w: r.w - 8, h: 4} : r.rot === 180 ? {x: r.x + 4, y: r.y + 2, w: r.w - 8, h: 4}
      : r.rot === 90 ? {x: r.x + 2, y: r.y + 4, w: 4, h: r.h - 8} : {x: r.x + r.w - 6, y: r.y + 4, w: 4, h: r.h - 8}; // repère de la face avant
    h += `<g class="pm" data-pm="${esc(m.id)}" style="cursor:move">
      <rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="4" fill="${COULEURS[t] || COULEURS.defaut}" fill-opacity="${t === "tapis" ? .45 : .85}" stroke="${conflit ? "#e34948" : sel ? "var(--accent)" : "var(--text-2)"}" stroke-width="${sel || conflit ? 3 : 1.2}" ${m.etat === "todo" ? 'stroke-dasharray="6 4"' : ""}/>
      ${t !== "tapis" ? `<rect x="${f.x}" y="${f.y}" width="${Math.max(0, f.w)}" height="${Math.max(0, f.h)}" fill="var(--text-2)" opacity=".35" pointer-events="none"/>` : ""}
      <text x="${r.x + r.w / 2}" y="${r.y + r.h / 2 - 5}" font-size="${Math.max(8, Math.min(12, r.w / 7))}" text-anchor="middle" fill="#1d1d1b" font-weight="600" pointer-events="none">${esc(m.nom.length > 22 ? m.nom.slice(0, 20) + "…" : m.nom)}</text>
      <text x="${r.x + r.w / 2}" y="${r.y + r.h / 2 + 9}" font-size="9" text-anchor="middle" fill="#3a3a36" pointer-events="none">${m.L}×${m.P}${m.H ? "×" + m.H : ""}</text></g>`;
  }
  // échelle
  h += `<g transform="translate(470,700)"><line x1="0" y1="0" x2="100" y2="0" stroke="var(--text)" stroke-width="3"/><line x1="0" y1="-6" x2="0" y2="6" stroke="var(--text)" stroke-width="2"/><line x1="100" y1="-6" x2="100" y2="6" stroke="var(--text)" stroke-width="2"/><text x="50" y="20" font-size="13" text-anchor="middle" fill="var(--text-2)">1 m</text></g>`;
  svg.innerHTML = h;
  const sm = ms.find(m => m.id === PLAN_SEL);
  $("#planSel").innerHTML = sm ? `<b>${esc(sm.nom)}</b> (${sm.L}×${sm.P}×${sm.H} cm) ${PLAN_POS[sm.id] && PLAN_POS[sm.id].auto ? "· placé automatiquement" : "· placé à la main"}
     <button class="btn sm" id="pmRot">↻ Tourner</button> <select id="pmPiece">${PLAN.pieces.map(p => `<option value="${p.id}" ${pieceDe(sm) === p.id ? "selected" : ""}>${esc(p.nom)}</option>`).join("")}</select>
     <button class="btn sm" id="pmAuto">Replacer automatiquement</button>` : `<span class="hint">Cliquez sur un meuble pour le tourner ou le changer de pièce ; faites-le glisser pour le déplacer.</span>`;
  $("#planWarn").innerHTML = pasPlaces.length ? `⚠️ Pas de place trouvée pour : ${pasPlaces.map(m => `<b>${esc(m.nom)}</b> (${m.L}×${m.P})`).join(", ")}. Libérez de la place, changez-le de pièce ou vérifiez ses dimensions.` : "";
  const sans = mbList().filter(m => !m.retire && !dimsOK(m) && m.etat !== "todo").length;
  $("#planInfo").textContent = `${ms.length} meuble(s) sur le plan` + (sans ? ` · ${sans} meuble(s) commandé(s) ou chez vous sans dimensions` : "");
  if (window.__plan3d) window.__plan3d.maj();
}
function svgPoint(svg, e) { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); }
function initPlan() {
  const svg = $("#planSvg"); if (!svg) return;
  svg.addEventListener("pointerdown", e => {
    const g = e.target.closest("[data-pm]"); if (!g) { if (PLAN_SEL) { PLAN_SEL = null; renderPlan(); } return; }
    const id = g.dataset.pm, r = PLAN_POS[id]; if (!r) return;
    PLAN_SEL = id; const p = svgPoint(svg, e);
    PLAN_DRAG = {id, dx: p.x - r.x, dy: p.y - r.y, moved: false, rot: r.rot, piece: r.piece};
    svg.setPointerCapture(e.pointerId); renderPlan();
  });
  svg.addEventListener("pointermove", e => {
    if (!PLAN_DRAG) return; const p = svgPoint(svg, e);
    const r = PLAN_POS[PLAN_DRAG.id]; if (!r) return;
    const nx = Math.round((p.x - PLAN_DRAG.dx) / 5) * 5, ny = Math.round((p.y - PLAN_DRAG.dy) / 5) * 5;
    if (Math.abs(nx - r.x) + Math.abs(ny - r.y) < 1) return;
    PLAN_DRAG.moved = true;
    const g = svg.querySelector(`[data-pm="${CSS.escape(PLAN_DRAG.id)}"]`); if (g) g.setAttribute("transform", `translate(${nx - r.x},${ny - r.y})`);
    PLAN_DRAG.nx = nx; PLAN_DRAG.ny = ny;
  });
  svg.addEventListener("pointerup", () => {
    const d = PLAN_DRAG; PLAN_DRAG = null; if (!d || !d.moved) return;
    const r = PLAN_POS[d.id]; const cx = d.nx + r.w / 2, cy = d.ny + r.h / 2;
    const p = PLAN.pieces.find(q => cx >= q.x && cx <= q.x + q.w && cy >= q.y && cy <= q.y + q.h);
    mbSave(d.id, {x: d.nx, y: d.ny, rot: r.rot, manuel: true, pieceplan: p ? p.id : r.piece}, true); renderPlan();
  });
  $("#planSel").addEventListener("click", e => {
    const m = PLAN_SEL && mbList().find(x => x.id === PLAN_SEL); if (!m) return; const r = PLAN_POS[m.id];
    if (e.target.id === "pmRot" && r) { const rot = (r.rot + 90) % 360, ne = empreinte(+m.L, +m.P, rot);
      mbSave(m.id, {x: Math.round(r.x + r.w / 2 - ne.w / 2), y: Math.round(r.y + r.h / 2 - ne.h / 2), rot, manuel: true, pieceplan: r.piece}, true); renderPlan(); }
    if (e.target.id === "pmAuto") { mbSave(m.id, {manuel: false, x: null, y: null}, true); renderPlan(); }
  });
  $("#planSel").addEventListener("change", e => { if (e.target.id === "pmPiece" && PLAN_SEL) { mbSave(PLAN_SEL, {pieceplan: e.target.value, manuel: false, x: null, y: null}, true); renderPlan(); } });
  $("#planReset").onclick = () => { const ms = meublesPlan().filter(m => m.manuel); ms.forEach(m => mbSave(m.id, {manuel: false, x: null, y: null}, true)); renderPlan(); toast("Composition recalculée automatiquement."); };
  $("#plan3dBtn").onclick = () => ouvrir3D();
}

/* ---------- vue 3D (three.js) ---------- */
async function ouvrir3D() {
  const box = $("#plan3d"); box.hidden = !box.hidden; $("#plan3dBtn").textContent = box.hidden ? "🧊 Vue 3D" : "Fermer la 3D";
  if (box.hidden || window.__plan3d) { if (window.__plan3d) window.__plan3d.maj(); return; }
  let THREE, OrbitControls;
  try { THREE = await import("three"); ({OrbitControls} = await import("three/addons/controls/OrbitControls.js")); }
  catch { box.innerHTML = '<div class="empty">La vue 3D n\'a pas pu se charger (connexion ?).</div>'; return; }
  const W = () => box.clientWidth, Hh = () => box.clientHeight;
  const renderer = new THREE.WebGLRenderer({antialias: true}); renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(W(), Hh());
  renderer.shadowMap.enabled = true; box.innerHTML = ""; box.appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue("--surface-2").trim() || "#eee");
  const cam = new THREE.PerspectiveCamera(45, W() / Hh(), 1, 5000); cam.position.set(360, 900, 1050);
  const ctl = new OrbitControls(cam, renderer.domElement); ctl.target.set(360, 0, 370); ctl.maxPolarAngle = Math.PI / 2.05; ctl.update();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8170, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-300, 900, 1200); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, {left: -600, right: 900, top: 900, bottom: -600, far: 3000}); scene.add(sun);
  const mat = c => new THREE.MeshStandardMaterial({color: c, roughness: .85});
  const boite = (g, w, h, d, x, y, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x + w / 2, y + h / 2, z + d / 2); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  // structure (sols, murs avec ouvertures)
  const struct = new THREE.Group(); scene.add(struct);
  const HMUR = 220, EP = 10;
  for (const p of PLAN.pieces) {
    const sol = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), mat(p.id === "sde" ? 0xd9dde0 : p.id === "loggia" ? 0xcfc6b8 : 0xd8c3a0));
    sol.rotation.x = -Math.PI / 2; sol.position.set(p.x + p.w / 2, 0, p.y + p.h / 2); sol.receiveShadow = true; struct.add(sol);
    for (const cote of ["haut", "bas", "gauche", "droite"]) {
      const horiz = cote === "haut" || cote === "bas", deb = horiz ? p.x : p.y, fin = horiz ? p.x + p.w : p.y + p.h;
      const fixe = horiz ? (cote === "haut" ? p.y : p.y + p.h) : (cote === "gauche" ? p.x : p.x + p.w);
      const ops = PLAN.ouvertures.filter(o => o.piece === p.id && o.cote === cote).sort((a, b) => a.de - b.de);
      const seg = (a, b, y0, y1) => { if (b - a < 1) return; if (horiz) boite(struct, b - a, y1 - y0, EP, a, y0, fixe - EP / 2, 0xf2efe8); else boite(struct, EP, y1 - y0, b - a, fixe - EP / 2, y0, a, 0xf2efe8); };
      let cur = deb;
      for (const o of ops) {
        seg(cur, o.de, 0, HMUR);
        if (o.type === "fenetre") { seg(o.de, o.a, 0, 95); seg(o.de, o.a, 215, HMUR); }
        else if (o.type === "gardecorps") { seg(o.de, o.a, 0, 100); }
        else seg(o.de, o.a, 215, HMUR);
        cur = o.a;
      }
      seg(cur, fin, 0, HMUR);
    }
  }
  for (const f of PLAN.fixes) if (!f.slot) boite(struct, f.w, f.nom.startsWith("Placard") ? 230 : f.nom === "Douche" ? 8 : 88, f.h, f.x, 0, f.y, f.nom.startsWith("Cuisine") ? 0xe9e6df : 0xffffff);
  const meublesG = new THREE.Group(); scene.add(meublesG);
  const couleur = t => new THREE.Color(COULEURS[t] || COULEURS.defaut).getHex();
  function construire(m, r) {
    const t = typeMeuble(m.nom), H = +m.H || 80, g = new THREE.Group(), c = couleur(t);
    // modèle dans le repère du meuble (L en x, P en z, dos en z=0), puis rotation
    const L = +m.L, P = +m.P;
    if (t === "lit") { boite(g, L, 35, P, 0, 0, 0, 0x8b7355); boite(g, L - 4, 22, P - 6, 2, 35, 4, 0xf5f3ee); boite(g, L, Math.max(H, 90), 6, 0, 0, 0, 0x8b7355); boite(g, L - 10, 10, P * 0.62, 5, 57, P * 0.36, c); }
    else if (t === "canape") { boite(g, L, 42, P, 0, 0, 0, c); boite(g, L, H, 18, 0, 0, 0, c); boite(g, 16, 60, P, 0, 0, 0, c); boite(g, 16, 60, P, L - 16, 0, 0, c); }
    else if (t === "table" || t === "tbasse" || t === "bureau" || (t === "ext" && /table/.test(norm(m.nom)))) { boite(g, L, 4, P, 0, H - 4, 0, c); for (const [a, b] of [[2, 2], [L - 6, 2], [2, P - 6], [L - 6, P - 6]]) boite(g, 4, H - 4, 4, a, 0, b, 0x6b5a45); }
    else if (t === "chaise") { boite(g, L, 4, P, 0, 45, 0, c); boite(g, L, H - 45, 4, 0, 45, 0, c); for (const [a, b] of [[1, 1], [L - 4, 1], [1, P - 4], [L - 4, P - 4]]) boite(g, 3, 45, 3, a, 0, b, 0x6b5a45); }
    else if (t === "tv") { boite(g, L, 45, P, 0, 0, 0, 0x8b7355); boite(g, Math.min(L - 10, 120), 70, 4, (L - Math.min(L - 10, 120)) / 2, 50, P / 2, 0x222222); }
    else if (t === "plante") { boite(g, L, 30, P, 0, 0, 0, 0x9a6b4a); const s = new THREE.Mesh(new THREE.SphereGeometry(Math.min(L, P) * .6, 12, 10), mat(c)); s.position.set(L / 2, 30 + Math.min(L, P) * .5, P / 2); s.castShadow = true; g.add(s); }
    else if (t === "tapis") boite(g, L, 1, P, 0, 0.5, 0, c);
    else boite(g, L, H, P, 0, 0, 0, c);
    // rotation : repère meuble -> plan (dos en haut = rot 0)
    const piv = new THREE.Group(); piv.add(g);
    const rad = {0: 0, 90: -Math.PI / 2, 180: Math.PI, 270: Math.PI / 2}[r.rot];
    g.position.set(-L / 2, 0, -P / 2); piv.rotation.y = rad; piv.position.set(r.x + r.w / 2, 0, r.y + r.h / 2);
    return piv;
  }
  function maj() {
    while (meublesG.children.length) meublesG.remove(meublesG.children[0]);
    for (const m of meublesPlan()) { const r = PLAN_POS[m.id]; if (r) meublesG.add(construire(m, r)); }
  }
  let anim = true; (function boucle() { if (!document.body.contains(renderer.domElement)) return; requestAnimationFrame(boucle); if (!box.hidden) renderer.render(scene, cam); })();
  addEventListener("resize", () => { renderer.setSize(W(), Hh()); cam.aspect = W() / Hh(); cam.updateProjectionMatrix(); });
  window.__plan3d = {maj}; maj();
}
