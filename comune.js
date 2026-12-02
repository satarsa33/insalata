/* Insalatiera - codice comune a telefono e cucina.
   Scritto in ES5 perché lo usa anche l'iPad mini con iOS 9. */

// ================== DA MODIFICARE ==================
// Incolla qui l'indirizzo del tuo Realtime Database Firebase
var DB_URL = 'https://insalata-a-cena-default-rtdb.firebaseio.com/';
// ===================================================

var PERSONE = [
  { id: 'mamma', nome: 'Mamma', colore: '#d9558f' },
  { id: 'papa',  nome: 'Papà',  colore: '#3b78d0' },
  { id: 'alice', nome: 'Alice', colore: '#e8930c' },
  { id: 'lara',  nome: 'Lara',  colore: '#8656cf' }
];

// Il "giorno" dell'insalatiera cambia alle 4 di notte, così chi decide tardi non finisce nel giorno dopo
var ORA_CAMBIO_GIORNO = 4;

// Posizioni delle foglie dentro la ciotola (percentuali) e loro rotazione
var POSTI = [
  { x: 13, y: 15, r: -28 },
  { x: 31, y: 9,  r: 10 },
  { x: 49, y: 12, r: -8 },
  { x: 65, y: 17, r: 26 }
];

function due(n) { return (n < 10 ? '0' : '') + n; }

function dataDelGiorno() {
  return new Date(new Date().getTime() - ORA_CAMBIO_GIORNO * 3600000);
}

function giornoCorrente() {
  var d = dataDelGiorno();
  return d.getFullYear() + '-' + due(d.getMonth() + 1) + '-' + due(d.getDate());
}

function dataEstesa() {
  var giorni = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
  var mesi = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio',
              'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  var d = dataDelGiorno();
  return giorni[d.getDay()] + ' ' + d.getDate() + ' ' + mesi[d.getMonth()];
}

function urlGiorno() {
  return DB_URL.replace(/\/+$/, '') + '/insalata/' + giornoCorrente();
}

function persona(id) {
  for (var i = 0; i < PERSONE.length; i++) { if (PERSONE[i].id === id) { return PERSONE[i]; } }
  return null;
}

function votoDi(stato, id) {
  var v = stato && stato[id];
  return v && v.voto ? v.voto : null;
}

// --- Gestione degli eventi in streaming di Firebase (put / patch) ---
function impostaPercorso(obj, percorso, dato) {
  var parti = percorso.split('/'), pulite = [], i;
  for (i = 0; i < parti.length; i++) { if (parti[i]) { pulite.push(parti[i]); } }
  if (!pulite.length) { return (dato && typeof dato === 'object') ? dato : {}; }
  var cur = obj;
  for (i = 0; i < pulite.length - 1; i++) {
    if (!cur[pulite[i]] || typeof cur[pulite[i]] !== 'object') { cur[pulite[i]] = {}; }
    cur = cur[pulite[i]];
  }
  var ultima = pulite[pulite.length - 1];
  if (dato === null) { delete cur[ultima]; } else { cur[ultima] = dato; }
  return obj;
}

function applicaEvento(stato, tipo, testo) {
  var msg;
  try { msg = JSON.parse(testo); } catch (e) { return stato; }
  if (!msg || typeof msg.path !== 'string') { return stato; }
  if (tipo === 'put') { return impostaPercorso(stato, msg.path, msg.data); }
  if (tipo === 'patch' && msg.data) {
    for (var k in msg.data) {
      if (msg.data.hasOwnProperty(k)) {
        stato = impostaPercorso(stato, msg.path.replace(/\/$/, '') + '/' + k, msg.data[k]);
      }
    }
  }
  return stato;
}

// --- Il verdetto della serata ---
function elencoNomi(arr) {
  if (arr.length === 1) { return arr[0]; }
  return arr.slice(0, -1).join(', ') + ' e ' + arr[arr.length - 1];
}

function verdetto(stato) {
  var si = [], mancano = [], i, v;
  for (i = 0; i < PERSONE.length; i++) {
    v = votoDi(stato, PERSONE[i].id);
    if (v === 'si') { si.push(PERSONE[i].nome); }
    if (!v) { mancano.push(PERSONE[i].nome); }
  }
  if (mancano.length === PERSONE.length) {
    return { testo: "L'insalatiera aspetta le prime foglie…", completo: false };
  }
  if (mancano.length) {
    return { testo: 'Mancano ancora: ' + elencoNomi(mancano), completo: false };
  }
  if (si.length === 0) { return { testo: "Stasera l'insalata resta in frigo.", completo: true }; }
  if (si.length === 1) { return { testo: 'Insalata per una persona sola: coraggio ' + si[0] + '!', completo: true }; }
  if (si.length === PERSONE.length) { return { testo: 'Insalatona per tutti!', completo: true }; }
  return { testo: 'Insalata per ' + si.length + ': ' + elencoNomi(si) + '.', completo: true };
}

// --- Disegni ---
function svgFoglia() {
  return '<svg viewBox="0 0 100 80" width="100%" height="100%">' +
    '<path d="M8 62 C2 40 14 18 34 10 C44 2 58 4 66 9 C76 6 90 14 92 26 C99 36 94 50 86 56 ' +
    'C82 66 70 74 56 72 C46 78 30 77 22 70 C14 72 9 68 8 62 Z" fill="#6dbb45" stroke="#3f8a25" stroke-width="3"/>' +
    '<path d="M12 64 C34 52 58 36 86 22" fill="none" stroke="#3f8a25" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M36 50 L32 34 M52 40 L50 24 M66 32 L70 18 M44 46 L58 54 M60 36 L74 44" ' +
    'fill="none" stroke="#4e9a30" stroke-width="2" stroke-linecap="round"/></svg>';
}

function svgCiotolaDietro() {
  return '<svg viewBox="0 0 400 260" width="100%" height="100%">' +
    '<ellipse cx="200" cy="70" rx="190" ry="50" fill="#8fbfd3" stroke="#6f9fb4" stroke-width="5"/>' +
    '<ellipse cx="200" cy="74" rx="168" ry="40" fill="#a9d1e1"/></svg>';
}

function svgCiotolaDavanti() {
  return '<svg viewBox="0 0 400 260" width="100%" height="100%">' +
    '<path d="M10 70 A190 50 0 0 0 390 70 C385 170 300 250 200 250 C100 250 15 170 10 70 Z" ' +
    'fill="#c9e4f0" stroke="#6f9fb4" stroke-width="5" stroke-linejoin="round"/>' +
    '<path d="M60 150 C90 200 140 222 190 226" fill="none" stroke="#ffffff" stroke-opacity="0.6" ' +
    'stroke-width="10" stroke-linecap="round"/></svg>';
}

// Crea una foglia con il cartellino del nome, da mettere nella ciotola
function creaFoglia(p, indice, conCaduta) {
  var posto = POSTI[indice % POSTI.length];
  var esterno = document.createElement('div');
  esterno.className = 'posto-foglia';
  esterno.style.left = posto.x + '%';
  esterno.style.top = posto.y + '%';
  var interno = document.createElement('div');
  interno.className = 'foglia-in-ciotola' + (conCaduta ? ' cade' : '');
  interno.innerHTML =
    '<div class="cartellino" style="background:' + p.colore + '">' + p.nome + '</div>' +
    '<div class="foglia-ruotata" style="-webkit-transform:rotate(' + posto.r + 'deg);transform:rotate(' + posto.r + 'deg)">' +
    svgFoglia() + '</div>';
  esterno.appendChild(interno);
  return esterno;
}
