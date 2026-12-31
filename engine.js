// Lokale Intent-Engine (ohne API): Tokenisierung, Synonymgruppen, Negation, Fuzzy-Matching.
export const norm = s => String(s ?? '').toLowerCase()
  .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
const toks = s => s.split(/[^a-z0-9§]+/).filter(Boolean);

// Damerau-Levenshtein (kurze Wörter, daher ohne Optimierung)
function dist(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}

// Echte Wörter, die nie "weich" auf ein anderes Wort passen dürfen
const NOFUZZY = new Set('ueberfallen ueberfall ueberfahren ueberfaehrt ueberfahrt ueberholen ueberholt gerannt weggerannt gefahren befahren gefallen betroffen geschossen erschlossen verletzen'.split(' '));
function tm(tok, pat) {
  const s = pat[0] === '*', e = pat.endsWith('*'), c = pat.replace(/\*/g, '');
  if (s && e) return tok.includes(c);
  if (s) return tok.endsWith(c);
  if (e ? tok.startsWith(c) : tok === c) return true;
  if (c.length < 7 || tok[0] !== c[0] || NOFUZZY.has(tok)) return false;
  return dist(e ? tok.slice(0, c.length) : tok, c) <= (c.length >= 11 ? 2 : 1);
}

const NEG = new Set('nicht nie niemals niemand niemanden kein keine keinen keinem keiner'.split(' '));
function negated(t, used) {
  return used.some(i => [i - 1, i - 2].some(j => NEG.has(t[j]) && !used.includes(j)) ||
    (t[i - 1] === 'zu' && t.slice(Math.max(0, i - 4), i - 1).includes('ohne')));
}
// Muster: "a|b+c" = (a ODER b) UND c im selben Teilsatz; "~x" = x irgendwo im Text; "!x" = x darf nicht vorkommen
function match(pattern, t, all) {
  const used = [], words = [];
  for (let g of pattern.split('+')) {
    const flag = g[0] === '~' || g[0] === '!' ? g[0] : '';
    if (flag) g = g.slice(1);
    const alts = g.split('|'), list = flag === '~' ? all : t;
    const i = list.findIndex((w, k) => (flag || !used.includes(k)) && alts.some(a => tm(w, a)));
    if (flag === '!') { if (i >= 0) return null; continue; }
    if (i < 0) return null;
    words.push(list[i]);
    if (!flag) used.push(i);
  }
  return negated(t, used) ? null : words;
}

const VEH = 'auto|autos|wagen|fahrzeug*|karre|motorrad*|roller|lkw|laster|transporter|pkw|bus|*auto';
const WPN = 'waffe*|pistole*|gewehr*|schusswaffe*|sturmgewehr*|messer|knarre';
const INJ = 'geschlagen|schlaegt|verpruegelt|geboxt|getreten|angegriffen|verletzt|angeschossen|niedergestochen|angestochen|gestochen|zusammengeschlagen|koerperverletzung|attackiert|geschubst';
const KILL = 'umgebracht|umbringt|umbringen|getoetet|toetet|toeten|toetung|ermordet*|ermorden|mord|erschossen|erschiesst|erschiessen|erstochen|ersticht|gekillt|killt|killed|totgefahren|totgerast|totgeschlagen|erschlagen|totschlag|gestorben|stirbt|tot';
const CRASH = '*reingecrasht*|crash|crasht|crashed|gecrasht|*reingecrasht|ramm|ramme|rammen|rammt|rammte|gerammt|*gerammt|reingefahren|reingekracht|reingerast|reingerammt|*gekracht|kracht|ueberfahren|ueberfaehrt|umgefahren|umgenietet|angefahren|totgefahren|totgerast|vdm';
const POL = 'polizist*|beamt*|cop|cops|officer|sanitaeter*|feuerwehrmann*|einsatzkraft*|einsatzkraeft*';
const POLANY = 'polizei*|polizist*|cop|cops|beamt*|streife*|bullen|sek';
const FLEE = 'gefluechtet|fluechtet|fluechtete|geflohen|flieht|floh|abgehauen|abhauen|weggerannt|weggefahren|davongefahren|weitergefahren|entkommen|flucht|fluechten|fliehen';

const RULES = {
  'stvo-2': ['ohne|kein|keinen+fuehrerschein|lappen|fahrerlaubnis+!vorzeigen|gezeigt|dabei'],
  'stvo-3': ['ohne|keine|keinen+papiere|ausweis|fahrzeugschein', 'papiere|ausweis|fuehrerschein|fahrzeugschein+nicht+vorzeigen|gezeigt|zeigen|dabei'],
  'stvo-4': ['rechtsfahrgebot', 'linke|linken|linker+spur|seite|fahrbahn+!ueberholt'],
  'stvo-5': ['ohne|kein|keinen+gurt*|helm*', 'nicht+angeschnallt'],
  'stvo-8': ['rot*+ampel', 'rotlicht*', 'bei+rot'],
  'stvo-9': ['vorfahrt*', 'stoppschild*|stopschild*'],
  'stvo-10': ['nicht|ohne+geblinkt|blinken|blinker', 'blinker+vergessen'],
  'stvo-11': ['ueberholt|ueberholen+rechts|kurve|falsch|gefaehrlich|verbot*|ueberholverbot', 'ueberholverbot+ueberholt'],
  'stvo-12': ['abstand|draengelt|gedraengelt|draengeln'],
  'stvo-13': ['autobahn+gewendet|wenden|rueckwaerts'],
  'stvo-14': ['geisterfahr*|falschfahr*', 'falsche|falschen+richtung|fahrbahn|seite+gefahren|faehrt|fuhr', 'einbahnstrasse+falsch*|gegen', 'entgegen+fahrtrichtung', 'gegenverkehr+gefahren|faehrt'],
  'stvo-15': ['zebrastreifen*'],
  'stvo-16': ['falschgeparkt|falschpark*', 'falsch+geparkt|parkt', 'geparkt|parkt|steht+gehweg|kreuzung|sperrflaeche|buergersteig'],
  'stvo-17': ['geparkt|parkt|zugeparkt|steht+einsatzzufahrt|feuerwehrzufahrt|einfahrt*|zufahrt|rettungsweg'],
  'stvo-18': ['autobahn+geparkt|parkt|haelt|gehalten|angehalten|steht+!polizei|kontrolle'],
  'stvo-20': ['nicht|kein|keinen+platz'],
  'stvo-21': ['nicht|kein|keine|ohne+rettungsgasse', 'rettungsgasse+blockiert|befahren'],
  'stvo-22': ['blaulicht|martinshorn|sirene|sondersignal*+missbraucht|missbrauch|unbefugt|grundlos', 'ohne+einsatz+blaulicht|sirene|martinshorn'],
  'stvo-23': ['anhaltezeichen|haltezeichen|anhaltesignal+!unfall', 'nicht+angehalten|anhalten|anzuhalten+!unfall|gecrasht|gerammt|angefahren'],
  'stvo-24': ['betrunken|besoffen|alkoholisiert|promille|bekifft|alkohol+~gefahren|faehrt|fuhr|steuer|fahrer|auto|wagen|unterwegs|innerorts|autobahn|landstrasse|ampel|kmh|geblitzt|gerast', 'drogen*+steuer|einfluss', 'drogen*+gefahren|faehrt|fuhr+!dabei|gefunden|kofferraum'],
  'stvo-25': ['handy|telefon*+steuer|gefahren|faehrt|fahren|fahrt'],
  'stvo-26': ['ohne|kein+licht|scheinwerfer'],
  'stvo-27': ['beschaedigten|beschaedigtem|beschaedigtes|kaputten|kaputtem|schrottauto|schrottkarre+gefahren|faehrt|fuhr|unterwegs|rumgefahren'],
  'stvo-28': ['rennen|strassenrennen|wettrennen|autorennen'],
  'stvo-29': [CRASH + '+!ausversehen|versehentlich|unabsichtlich|versehen', 'strassensperre|hindernis*+errichtet|gebaut|aufgestellt|gelegt', 'strasse+blockiert|blockade+!polizei'],
  'stvo-31': ['fahrerflucht|unfallflucht'],
  'stgb-11': ['nicht|ohne|keine+geholfen|helfen|hilfe', 'unterlassene|unterlassener+hilfe*'],
  'stgb-12': ['bedroht*|bedrohung|gedroht|droht', WPN + '+gerichtet|gezielt|zielt|gehalten'],
  'stgb-13': ['genoetigt|noetigung|noetigt|gezwungen|zwingt'],
  'stgb-14': ['eingesperrt|freiheitsberaubung|gefesselt|entfuehrt|verschleppt'],
  'stgb-15': ['geisel*'],
  'stgb-16': ['*beleidig*|beschimpft*'],
  'stgb-17': ['verleumd*|rufmord'],
  'stgb-18': ['hausfriedensbruch|eingebrochen|einbruch|eingedrungen', 'unbefugt|unerlaubt+betreten|grundstueck|gelaende|haus'],
  'stgb-19': ['gestohlen|geklaut|klaut|klauen|stehlen|stiehlt|diebstahl|entwendet|ladendiebstahl|beklaut'],
  'stgb-20': ['raub|raubueberfall|ausgeraubt|beraubt|ueberfallen|ueberfall|raubt|abgezogen'],
  'stgb-21': ['bankraub|juwelierraub|bankueberfall', 'bank|juwelier*|tresor+ausgeraubt|ueberfallen|ueberfall|raub|raubt|ausgeraeumt'],
  'stgb-22': ['autodiebstahl|fahrzeugdiebstahl|carjacking', 'gestohlen|geklaut|klaut|klauen|stiehlt|stehlen|entwendet+' + VEH + '+!aus'],
  'stgb-23': ['sachbeschaedigung|beschaedigt|zerstoert|demoliert|zerkratzt|kaputtgemacht|eingeschlagen|kaputtgefahren', 'kaputt+gemacht|gefahren|geschlagen'],
  'stgb-24': ['betrug|betrogen|abgezockt|gescammt|scam*'],
  'stgb-25': ['erpress*|schutzgeld|loesegeld'],
  'stgb-26': ['hehlerei|diebesgut|hehler*'],
  'stgb-27': ['widerstand|widersetzt*|gewehrt|losgerissen', 'wehrt|weigert*+festnahme|handschellen|polizei*|polizist*'],
  'stgb-30': ['gefangenenbefreiung', 'befreit|befreien+gefangene*|festgenommene*|haeftling*|verdaechtige*|knast|zelle|gefaengnis'],
  'stgb-31': ['amtsanmassung', 'ausgegeben+polizist*|polizei|beamter|cop'],
  'stgb-32': ['notrufmissbrauch', 'notruf*+missbraucht|missbrauch|falsch*|fake*|spam*|scherz*|grundlos'],
  'stgb-33': ['falschaussage|falschbeschuldigung', 'falsch|faelschlich+verdaechtigt|beschuldigt|ausgesagt', 'gelogen+polizei|polizist*|aussage'],
  'stgb-34': ['bestech*|bestochen|schmiergeld'],
  'stgb-35': ['behindert|behinderung|blockiert|gestoert+einsatz*|rettung*|sanitaeter*|feuerwehr*|polizeieinsatz'],
  'stgb-36': ['platzverweis*+ignoriert|missachtet|nicht|verstossen|trotz|zurueck*|geblieben|wiedergekommen'],
  'stgb-37': ['landfriedensbruch|randaliert|randale|krawall*|ausschreitung*'],
  'stgb-38': ['brandstiftung|angezuendet|anzuendet|abgefackelt|molotow*', 'feuer|brand+gelegt'],
  'stgb-39': ['vermummt|vermummung|sturmhaube*|maskiert'],
  'stgb-40': ['waffenbesitz', WPN + '+illegal*|unerlaubt*|gefunden|besitzt|dabei', 'ohne+waffenschein|waffenerlaubnis|waffenbesitzkarte'],
  'stgb-41': [WPN + '+offen|sichtbar|rumgelaufen|herumgelaufen|rumlaeuft|rumrennt|rumgerannt'],
  'stgb-42': ['waffenhandel', 'waffe*+verkauft|handel|gehandelt|dealt'],
  'stgb-43': ['drogenbesitz|drogen|weed|gras|koks|kokain|cannabis|heroin|meth+!steuer|einfluss|gefahren|faehrt', 'drogen|weed|koks+dabei|gefunden|kofferraum|besitzt'],
  'stgb-44': ['drogenhandel|gedealt|dealt|dealer|drogenlabor', 'drogen|weed|koks|gras+verkauft|handel*|hergestellt|angebaut|gekocht']
};

export const GROUPS = [['stgb-6', 'stgb-7', 'stgb-8'], ['stgb-9', 'stgb-10'], ['stvo-7a', 'stvo-7b', 'stvo-7c', 'stvo-7d']];
// [Gewinner, Verlierer, nur im selben Teilsatz?]
const SUPPRESS = [['stgb-21', 'stgb-20', 0], ['stgb-21', 'stgb-19', 1], ['stgb-20', 'stgb-19', 1], ['stgb-22', 'stgb-19', 1],
  ['stgb-22', 'stgb-20', 1], ['stgb-15', 'stgb-14', 0], ['stgb-15', 'stgb-25', 0], ['stgb-44', 'stgb-43', 0],
  ['stvo-17', 'stvo-16', 1], ['stvo-18', 'stvo-16', 1], ['stgb-42', 'stgb-40', 1]];

function speed(text) {
  const t = text.replace(/km\s*\/\s*h|km h\b/g, 'kmh');
  const word = /zu schnell|geblitzt|blitzer|gerast|raste|\brast\b|\brasen\b/.exec(t);
  if (word && /\b(nicht|kein)\s+(\w+\s+)?$/.test(t.slice(0, word.index))) return null;
  let m = t.match(/(\d{1,3})\s*(?:kmh\s*)?zu schnell/);
  if (m) return { over: +m[1] };
  const zone = t.match(/(\d{2,3})\s*er[\s-]*(?:zone|schild|bereich)/) || t.match(/(?:erlaubt\w*|tempolimit|limit)\D{0,6}(\d{2,3})/);
  const rest = zone ? t.replace(zone[0], ' ') : t;
  m = rest.match(/(\d{2,3})\s*kmh/) || rest.match(/(?:\bmit|\btempo)\s+(\d{2,3})\b(?!\s*(?:€|euro|he\b|meter|sek|min))/) ||
    ((word || zone || /innerorts|landstrasse|autobahn|spielstrasse/.test(t)) && rest.match(/\b(\d{2,3})\b(?!\s*(?:€|euro|he\b|meter|sek|min|uhr))/));
  if (!m) return word ? { over: null } : null;
  let limit = zone ? +zone[1] : /spielstrasse|parkplatz/.test(t) ? 10 : /autobahn/.test(t) ? 130
    : /landstrasse|ausserorts/.test(t) ? 100 : /innerorts|stadt|ortschaft|im ort\b/.test(t) ? 50 : null;
  if (!limit && !word && !/gefahren|faehrt|fuhr|unterwegs|durch/.test(t)) return null;
  const assumed = !limit;
  limit ||= 50;
  return +m[1] > limit ? { over: +m[1] - limit, v: +m[1], limit, assumed } : null;
}

export function analyze(input, entries, defaults = entries) {
  const byId = new Map(entries.map(e => [e.id, e]));
  let text = norm(input).replace(/crash[\s-]*rp/g, 'crashrp')
    .replace(/((?:ampel|stoppschild|stopschild|\brot|schild|linie)(?:\s+\w+){0,2}\s+)(?:ueberfahren|ueberfaehrt)/g, '$1missachtet')
    .replace(/aus\s+versehen/g, 'ausversehen');
  const clauses = text.split(/[,;!?\n]+|\.(?!\d)|\b(?:dann|danach|anschliessend|ausserdem)\b/).map(toks).filter(c => c.length);
  const all = clauses.flat(), found = new Map(), hints = new Map();
  const half = c => c.some(w => /^(versucht\w*|versuch|beihilfe)$/.test(w));
  const add = (id, ci, words, extra = {}) => {
    if (!byId.has(id)) return;
    const h = found.get(id) || { id, words: new Set(), clauses: new Set(), half: id !== 'stgb-29' && ci >= 0 && half(clauses[ci]), ...extra };
    words.forEach(w => h.words.add(w)); h.clauses.add(ci); found.set(id, h);
  };
  const first = pattern => {
    for (let i = 0; i < clauses.length; i++) { const w = match(pattern, clauses[i], all); if (w) return { i, w }; }
    return null;
  };
  const hint = id => byId.has(id) && !found.has(id) && hints.set(id, id);

  for (const [id, patterns] of Object.entries(RULES))
    clauses.forEach((c, i) => patterns.forEach(p => { const w = match(p, c, all); if (w) add(id, i, w); }));

  // Eigene Einträge und neu ergänzte Suchwörter
  const defTags = new Map(defaults.map(e => [e.id, e.tags]));
  for (const e of entries) {
    if (!(e.he || e.eur)) continue;
    const own = defTags.has(e.id) ? e.tags.filter(t => !defTags.get(e.id).includes(t)) : [...e.tags, e.title];
    for (const tag of own) {
      const p = toks(norm(tag)).join('+');
      if (p) clauses.forEach((c, i) => { const w = match(p, c, all); if (w) add(e.id, i, w); });
    }
  }

  const crash = first(CRASH), accident = crash || first('unfall|unfallort');

  // Verletzung und Angriff auf Einsatzkräfte
  clauses.forEach((c, i) => {
    const w = match(INJ, c, all);
    const atk = match(POL + '+' + INJ + '|geschossen|beschossen|' + KILL + '|umgefahren|angefahren|ueberfahren', c, all) ||
      match('polizei+angegriffen|beschossen|attackiert', c, all);
    if (atk) return add('stgb-28', i, atk);
    if (!w) return;
    const danger = match(WPN + '|' + VEH + '|angeschossen|niedergestochen|angestochen|gestochen|mehrere|zusammen', c, all) || crash;
    add(danger ? 'stgb-10' : 'stgb-9', i, w, { alts: [danger ? 'stgb-9' : 'stgb-10'] });
  });

  // Tötung: genau eine Kategorie
  const kill = first(KILL);
  if (kill) {
    const has = p => first(p);
    const [id, why] = has('fahrlaessig*') || has('ausversehen|versehentlich|unabsichtlich|versehen') ? ['stgb-8', 'ohne Absicht']
      : has('totschlag|totgeschlagen') ? ['stgb-7', 'Totschlag genannt']
      : has('mord|ermordet*|ermorden|geplant|kaltbluetig|absicht*|vorsaetzlich|extra') ? ['stgb-6', 'Vorsatz erkannt']
      : accident || has('totgefahren|totgerast') ? ['stgb-8', 'Annahme: Unfall ohne Vorsatz']
      : ['stgb-7', 'Annahme: Vorsatz unklar'];
    add(id, kill.i, kill.w, { note: why, alts: GROUPS[0].filter(x => x !== id) });
    for (const x of GROUPS[1]) {
      const h = found.get(x);
      if (h && !first('andere*|zweite*|weitere*')) found.delete(x);
    }
  }

  // Flucht: Polizei (§29 StGB) vs. Unfallort (§31 StVO)
  const flee = first(FLEE + '+!freie') || first('verfolgungsjagd*|verfolgungsfahrt');
  if (flee && !found.has('stvo-31')) {
    const police = match(POLANY + '|verfolgungsjagd*|verfolgungsfahrt', clauses[flee.i], all);
    if (police) { add('stgb-29', flee.i, flee.w); if (accident) hint('stvo-31'); }
    else if (accident) add('stvo-31', flee.i, flee.w, { alts: ['stgb-29'] });
    else add('stgb-29', flee.i, flee.w, { note: 'Annahme: Flucht vor der Polizei', alts: ['stvo-31'] });
  } else if (flee && first(POLANY)) add('stgb-29', flee.i, flee.w);
  const stop = first('nicht+angehalten|anhalten');
  if (stop && accident && !found.has('stgb-29')) add('stvo-31', stop.i, stop.w);

  // Geschwindigkeit
  const s = speed(text);
  if (s) {
    const id = s.over === null || s.over <= 20 ? 'stvo-7a' : s.over <= 40 ? 'stvo-7b' : s.over <= 60 ? 'stvo-7c' : 'stvo-7d';
    const note = s.over === null ? 'Tempo unbekannt – Stufe prüfen'
      : s.v ? `${s.v} statt ${s.limit} km/h = ${s.over} drüber${s.assumed ? ' (innerorts angenommen)' : ''}` : `${s.over} km/h drüber`;
    add(id, -1, ['Tempo'], { note, alts: GROUPS[2].filter(x => x !== id) });
  }

  for (const [win, lose, same] of SUPPRESS) {
    const w = found.get(win), l = found.get(lose);
    if (w && l && (!same || [...l.clauses].every(c => w.clauses.has(c)))) found.delete(lose);
  }

  const victim = first('jemand*|person*|mann|frau|spieler*|fussgaenger*|leute|passant*|zivilist*|' + POL);
  if (crash && (victim || kill)) hint('reg-2.3');
  if (first('rdm') || ((kill || first(INJ)) && first('grundlos|random'))) hint('reg-2.2');
  if (accident) { hint('stvo-30'); hint('reg-2.14'); }
  if (first('combatlog*|ausgeloggt|geleavt|geleaved') || first('combat+log*') || first('server+verlassen')) hint('reg-2.7');
  if (first('notwehr|selbstverteidigung')) hint('stgb-4');
  if (first('geisel*')) ['reg-6.9', 'reg-6.10', 'reg-6.11', 'dv-24'].forEach(hint);
  if (first('failrp|fail')) hint('reg-2.1');
  if (first('powerrp|power')) hint('reg-2.5');
  if (first('metagaming|meta')) hint('reg-2.6');

  const order = id => entries.findIndex(e => e.id === id);
  return {
    hits: [...found.values()].sort((a, b) => order(a.id) - order(b.id))
      .map(h => ({ ...h, words: [...h.words], clauses: undefined, alts: (h.alts || []).filter(a => byId.has(a)) })),
    hints: [...hints.keys()].filter(id => !found.has(id)),
    safezone: !!first('safezone*|savezone*')
  };
}

export function total(items, byId, cap = true) {
  let he = 0, eur = 0, fs = false;
  for (const { id, half } of items) {
    const e = byId.get(id);
    if (!e) continue;
    he += half ? Math.floor(e.he / 2) : e.he;
    eur += half ? Math.floor(e.eur / 2) : e.eur;
    fs ||= e.fs;
  }
  return { rawHe: he, rawEur: eur, fs, he: cap ? Math.min(he, 30) : he, eur: cap ? Math.min(eur, 50000) : eur,
    limit: he >= 30 || eur >= 50000 };
}

export function search(query, entries, max = 14) {
  const q = toks(norm(query));
  if (!q.length) return [];
  const res = [];
  for (const e of entries) {
    const fields = [[toks(norm(e.title)), 10], [toks(norm(e.tags.join(' '))), 8], [toks(norm(e.par + ' ' + e.cat)), 5], [toks(norm(e.desc)), 2]];
    let score = 0;
    const ok = q.every(w => {
      let best = 0;
      for (const [list, weight] of fields) for (const x of list) {
        const v = x === w ? weight + 2 : w.length >= 3 && x.includes(w) ? weight : w.length >= 5 && tm(x, w + '*') ? weight - 1 : 0;
        best = Math.max(best, v);
      }
      score += best;
      return best > 0;
    });
    if (ok) res.push([score + (e.he || e.eur ? 1 : 0), e]);
  }
  return res.sort((a, b) => b[0] - a[0]).slice(0, max).map(r => r[1]);
}

export function parseDN(v) {
  const m = String(v).match(/^\s*\[?\s*(\d{1,3})\s*[|\-/ ]\s*(\d{1,3})\s*\]?\s*$/);
  return m ? `[${+m[1]}|${+m[2]}]` : null;
}
