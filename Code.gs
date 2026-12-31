/**
 * Daara Serigne Mor Diop Leybar
 * Petit script qui garde les élèves, les enseignants et les récitations dans votre Google Drive.
 * Conçu et développé par Abdoukhadre Boye
 *
 * INSTALLATION (une seule fois) :
 *  1. Sur script.google.com : Nouveau projet. Effacez tout, puis collez ce fichier.
 *  2. Enregistrez (icône disquette).
 *  3. Déployer > Nouveau déploiement > type « Application Web »
 *       Exécuter en tant que : Moi   —   Qui a accès : Tout le monde
 *  4. Autorisez, puis copiez le lien qui finit par /exec.
 */
const CODE_DIRECTION = '';   // 12 lettres et chiffres, gardez-le pour vous (ne jamais l'écrire sur GitHub)
const CODE_ENSEIGNANTS = ''; // pour les enseignants
const NOM_DOSSIER = 'Daara Serigne Mor Diop Leybar – données (ne pas supprimer)';
const NOM_DAARA = 'Daara Serigne Mor Diop Leybar';

const P = PropertiesService.getScriptProperties();

function doGet() { return sortie({ ok: 'Daara en marche' }); }
function doPost(e) {
  try { return sortie(traiter(JSON.parse(e.postData.contents))); }
  catch (x) { console.error(x); return sortie({ err: 'Le serveur a eu un problème. Réessayez.' }); }
}
function sortie(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// ---------- codes d'accès ----------
function net(c) { return String(c || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
function codes() { return { direction: P.getProperty('DIR') || CODE_DIRECTION, enseignant: P.getProperty('ENS') || CODE_ENSEIGNANTS }; }
function roleDe(c) {
  const k = codes(), n = net(c);
  if (n.length < 8) return null;
  return n === net(k.direction) ? 'direction' : n === net(k.enseignant) ? 'enseignant' : null;
}
function nouveauCode() {
  const A = 'abcdefghjkmnpqrstuvwxyz23456789', h = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  let s = '';
  // chaque lettre vient d'un morceau d'UUID aléatoire (on évite les positions fixes 12 et 16)
  [0, 3, 6, 9, 17, 20, 23, 26, 32, 35, 38, 41].forEach(function (i) { s += A[parseInt(h.substr(i, 3), 16) % 31]; });
  return s.replace(/(.{4})(?=.)/g, '$1-');
}

// ---------- demandes de l'application ----------
function traiter(q) {
  const role = roleDe(q.code);
  if (!role) return { err: 'code' };
  if (q.a === 'codes') {
    if (role !== 'direction') return { err: 'Réservé à la direction.' };
    if (q.nouveau) P.setProperties({ DIR: nouveauCode(), ENS: nouveauCode() });
    return codes();
  }
  if (q.a !== 'sync') return { err: 'Demande inconnue.' };
  const ops = Array.isArray(q.ops) ? q.ops.slice(0, 500) : [];
  if (!ops.length && q.rev && q.rev === P.getProperty('REV')) return { role: role, rev: q.rev };
  const l = LockService.getScriptLock();
  l.waitLock(25000);
  try {
    const d = lire();
    if (ops.length) {
      ops.forEach(function (o) { appliquer(d, o, role); });
      ecrire(d);
    }
    return { role: role, rev: P.getProperty('REV'), d: d };
  } finally { l.releaseLock(); }
}

// ---------- modifications ----------
const T = function (v, n) { return String(v === undefined || v === null ? '' : v).trim().slice(0, n || 120); };
const ID = /^[a-z0-9]{2,40}$/;
const idOuVide = function (v) { return ID.test(String(v)) ? String(v) : ''; };
const NET = {
  eleves: function (o) { return { id: o.id, prenom: T(o.prenom), nom: T(o.nom), parent: T(o.parent), tel: T(o.tel, 40), adresse: T(o.adresse, 200), prof: idOuVide(o.prof), sens: o.sens === 'debut' ? 'debut' : 'fin' }; },
  personnel: function (o) { return { id: o.id, prenom: T(o.prenom), nom: T(o.nom), grade: T(o.grade), tel: T(o.tel, 40), adresse: T(o.adresse, 200) }; },
  suivis: function (o) {
    const s = Math.round(o.s), v = Math.round(o.v);
    if (!(s >= 1 && s <= 114 && v >= 1 && v <= 286) || !ID.test(String(o.e)) || !/^\d{4}-\d{2}-\d{2}$/.test(String(o.d))) return null;
    const r = { id: o.id, e: o.e, d: o.d, s: s, v: v, n: T(o.n, 20), p: idOuVide(o.p), o: T(o.o, 300) };
    if (o.dep) r.dep = 1;
    return r;
  }
};
function appliquer(d, op, role) {
  if (!op) return;
  const chef = role === 'direction';
  if (op.t === 'info') {
    if (!chef || !op.o) return;
    d.info = { nom: T(op.o.nom) || d.info.nom, rythme: op.o.rythme === 'mois' ? 'mois' : 'semaine', riwaya: op.o.riwaya === 'hafs' ? 'hafs' : 'warsh' };
    return;
  }
  if (!NET.hasOwnProperty(op.c) || (!chef && op.c !== 'suivis')) return; // un enseignant note seulement les récitations
  if (op.t === 'set') {
    if (!op.o || !ID.test(String(op.o.id))) return;
    const o = NET[op.c](op.o);
    if (!o || (op.c === 'suivis' && !d.eleves.some(function (e) { return e.id === o.e; }))) return;
    const i = d[op.c].findIndex(function (x) { return x.id === o.id; });
    if (i < 0) d[op.c].push(o); else d[op.c][i] = o;
  } else if (op.t === 'del') {
    d[op.c] = d[op.c].filter(function (x) { return x.id !== op.id; });
    if (op.c === 'eleves') d.suivis = d.suivis.filter(function (s) { return s.e !== op.id; });
    if (op.c === 'personnel') d.eleves.forEach(function (e) { if (e.prof === op.id) e.prof = ''; });
  }
}

// ---------- rangement dans Drive ----------
function dossier() {
  const id = P.getProperty('DOSSIER');
  if (id) return DriveApp.getFolderById(id);
  const f = DriveApp.createFolder(NOM_DOSSIER);
  P.setProperty('DOSSIER', f.getId());
  return f;
}
function lire() {
  const id = P.getProperty('FICHIER');
  // Si le fichier existe mais ne peut pas être lu, on s'arrête : on n'écrit jamais du vide par-dessus.
  if (id) return JSON.parse(DriveApp.getFileById(id).getBlob().getDataAsString('UTF-8'));
  return { info: { nom: NOM_DAARA, riwaya: 'warsh', rythme: 'semaine' }, eleves: [], personnel: [], suivis: [] };
}
function ecrire(d) {
  const t = JSON.stringify(d), id = P.getProperty('FICHIER');
  if (id) {
    const f = DriveApp.getFileById(id);
    sauvegarder(f);
    f.setContent(t);
  } else P.setProperty('FICHIER', dossier().createFile('donnees.json', t, 'text/plain').getId());
  P.setProperty('REV', Utilities.getUuid());
}
// Une copie par jour de la semaine : on peut revenir en arrière de 7 jours.
function sauvegarder(f) {
  const j = Utilities.formatDate(new Date(), 'Africa/Dakar', 'yyyy-MM-dd');
  if (P.getProperty('SAUVE') === j) return;
  try {
    const nom = 'sauvegarde-jour-' + (new Date().getDay() + 1) + '.json', d = dossier(), it = d.getFilesByName(nom), t = f.getBlob().getDataAsString('UTF-8');
    if (it.hasNext()) it.next().setContent(t); else d.createFile(nom, t, 'text/plain');
    P.setProperty('SAUVE', j);
  } catch (x) { console.error(x); }
}
