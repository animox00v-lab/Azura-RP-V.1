// Azura RP – Datenbasis (Stand: Discord-Screenshots). Änderungen in der App liegen in localStorage.
// Zeilenformat Gesetze: [Paragraf, Titel, HE, €, Führerschein-Entzug(1), Suchwörter, Beschreibung]
const laws = (book, cat, rows) => rows.map(([par, title, he = 0, eur = 0, fs = 0, tags = '', desc = '']) => ({
  id: `${book.toLowerCase()}-${par.replace(/[^\w.]/g, '')}`,
  book, cat, par: par.replace(/#.*/, ''), title, he, eur, fs: !!fs,
  tags: tags ? tags.split(',') : [], desc
}));
// Zeilenformat Texte: [Paragraf, Titel, Beschreibung, Suchwörter]
const texts = (book, cat, rows) => laws(book, cat, rows.map(([par, title, desc, tags]) => [par, title, 0, 0, 0, tags, desc]));

const stgb = [
  ...laws('StGB', 'Allgemeines', [
    ['§1', 'Geltung', 0, 0, 0, '', 'Gilt für alle Spieler, auch für Polizei und andere Fraktionen.'],
    ['§2', 'Keine Strafe ohne Gesetz', 0, 0, 0, '', 'Bestraft wird nur, was zur Tatzeit verboten war.'],
    ['§3', 'Versuch und Beihilfe', 0, 0, 0, 'versuch,beihilfe', 'Strafbar, bis zur Hälfte der Strafe.'],
    ['§4', 'Notwehr', 0, 0, 0, 'selbstverteidigung', 'Angemessene Abwehr eines gegenwärtigen Angriffs ist straffrei.'],
    ['§5', 'Mehrere Straftaten', 0, 0, 0, 'deckel,maximum,kumulation', 'Strafen werden addiert, max. 30 HE und 50.000 €.']
  ]),
  ...laws('StGB', 'Leben und Körper', [
    ['§6', 'Mord', 30, 0, 0, 'töten,getötet,umgebracht'],
    ['§7', 'Totschlag', 20, 0, 0, 'töten,getötet,erschossen'],
    ['§8', 'Fahrlässige Tötung', 10, 5000, 0, 'töten,unfall'],
    ['§9', 'Körperverletzung', 5, 1500, 0, 'geschlagen,verletzt'],
    ['§10', 'Gefährliche Körperverletzung', 12, 4000, 0, 'waffe,messer,angeschossen', 'Mit Waffe, Fahrzeug oder durch mehrere.'],
    ['§11', 'Unterlassene Hilfeleistung', 0, 2000, 0, 'nicht geholfen']
  ]),
  ...laws('StGB', 'Freiheit und Ehre', [
    ['§12', 'Bedrohung', 5, 1000, 0, 'bedroht,waffe'],
    ['§13', 'Nötigung', 7, 2000, 0, 'gezwungen'],
    ['§14', 'Freiheitsberaubung', 10, 0, 0, 'entführt,eingesperrt'],
    ['§15', 'Geiselnahme', 25, 10000, 0, 'geisel'],
    ['§16', 'Beleidigung', 0, 750, 0, 'beleidigt'],
    ['§17', 'Verleumdung', 0, 1500, 0, 'rufmord'],
    ['§18', 'Hausfriedensbruch', 3, 1000, 0, 'einbruch,eingebrochen']
  ]),
  ...laws('StGB', 'Eigentum und Vermögen', [
    ['§19', 'Diebstahl', 5, 2000, 0, 'geklaut,gestohlen'],
    ['§20', 'Raub', 15, 5000, 0, 'überfall'],
    ['§21', 'Bankraub / Juwelierraub', 25, 15000, 0, 'bank,juwelier'],
    ['§22', 'Fahrzeugdiebstahl', 10, 4000, 0, 'auto geklaut'],
    ['§23', 'Sachbeschädigung', 0, 1500, 0, 'beschädigt', 'Zusätzlich Schadenersatz.'],
    ['§24', 'Betrug', 7, 3000, 0, 'scam'],
    ['§25', 'Erpressung', 12, 5000, 0, 'schutzgeld'],
    ['§26', 'Hehlerei', 6, 2500, 0, 'diebesgut']
  ]),
  ...laws('StGB', 'Staat und öffentliche Ordnung', [
    ['§27', 'Widerstand gegen Vollstreckungsbeamte', 8, 2000, 0, 'festnahme,gewehrt'],
    ['§28', 'Angriff auf Einsatzkräfte', 15, 5000, 0, 'polizist,sanitäter'],
    ['§29', 'Flucht vor der Polizei', 10, 3000, 0, 'verfolgung,abgehauen'],
    ['§30', 'Gefangenenbefreiung', 15, 4000, 0, 'befreit'],
    ['§31', 'Amtsanmaßung', 8, 3000, 0, 'falscher polizist'],
    ['§32', 'Notrufmissbrauch', 0, 2500, 0, 'fake notruf'],
    ['§33', 'Falschaussage / falsche Verdächtigung', 5, 2000, 0, 'gelogen'],
    ['§34', 'Bestechung und Bestechlichkeit', 10, 5000, 0, 'schmiergeld', 'Beamte verlieren den Dienst.'],
    ['§35', 'Behinderung von Einsätzen', 3, 1500, 0, 'behindert'],
    ['§36', 'Missachtung eines Platzverweises', 3, 1000, 0, 'platzverweis'],
    ['§37', 'Landfriedensbruch', 10, 3000, 0, 'randale'],
    ['§38', 'Brandstiftung', 15, 7500, 0, 'feuer,angezündet'],
    ['§39', 'Vermummung bei Versammlungen', 0, 1000, 0, 'maske,sturmhaube']
  ]),
  ...laws('StGB', 'Waffen und Drogen', [
    ['§40', 'Unerlaubter Waffenbesitz', 10, 5000, 0, 'waffe', 'Die Waffe wird eingezogen.'],
    ['§41', 'Offenes Führen einer Waffe', 0, 2500, 0, 'waffe sichtbar', 'Auch mit Erlaubnis verboten.'],
    ['§42', 'Waffenhandel', 20, 10000, 0, 'waffe verkauft'],
    ['§43', 'Drogenbesitz', 5, 1500, 0, 'drogen'],
    ['§44', 'Drogenhandel und Herstellung', 15, 7500, 0, 'dealer']
  ]),
  ...laws('StGB', 'Rechte und Verfahren', [
    ['§45', 'Festnahme', 0, 0, 0, 'festnahme,verhaftung', 'Die Polizei nennt den Grund.'],
    ['§46', 'Rechte', 0, 0, 0, 'festnahme,anwalt,schweigen', 'Recht zu schweigen und auf einen Anwalt.'],
    ['§47', 'Durchsuchung', 0, 0, 0, 'durchsuchen', 'Nur bei Verdacht, Festnahme oder Beschluss.'],
    ['§48', 'Beschlagnahme', 0, 0, 0, 'sicherstellen', 'Tatmittel und Beute dürfen sichergestellt werden.']
  ]),
  ...laws('StGB', 'RP-Grundregeln (ahndet das Serverteam)', [
    ['RP#1', 'RDM / VDM', 0, 0, 0, 'rdm,vdm', 'Kein Töten oder Überfahren ohne RP-Grund.'],
    ['RP#2', 'FailRP', 0, 0, 0, 'failrp', 'Handle realistisch.'],
    ['RP#3', 'PowerRP', 0, 0, 0, 'powerrp', 'Zwinge niemandem etwas ohne Reaktionsmöglichkeit auf.'],
    ['RP#4', 'Metagaming', 0, 0, 0, 'meta', 'Kein Wissen aus Discord oder Voice nutzen.'],
    ['RP#5', 'NLR', 0, 0, 0, 'new life rule', 'Nach dem Tod vergisst du die Situation und kehrst nicht zurück.'],
    ['RP#6', 'Combat-Log', 0, 0, 0, 'combat logging', 'Nicht während einer Situation das Spiel verlassen.'],
    ['RP#7', 'Fear-RP', 0, 0, 0, 'angst rp', 'Bei Lebensgefahr vorsichtig verhalten.'],
    ['RP#8', 'Respekt', 0, 0, 0, '', 'Team-Anweisungen befolgen, keine echten Beleidigungen.']
  ])
];

const stvo = [
  ...laws('StVO', 'Grundregeln', [
    ['§1', 'Rücksicht', 0, 0, 0, '', 'Niemanden gefährden oder unnötig behindern.'],
    ['§2', 'Fahren ohne Führerschein', 5, 2000, 0, 'führerschein', 'Fahren nur mit Führerschein.'],
    ['§3', 'Papiere nicht vorgezeigt', 0, 250, 0, 'ausweis,führerschein', 'Bei Kontrollen vorzeigen.'],
    ['§4', 'Rechtsfahrgebot', 0, 300, 0, 'linke spur'],
    ['§5', 'Gurt und Helm', 0, 150, 0, 'angeschnallt', 'Wenn darstellbar.'],
    ['§6', 'Höchstgeschwindigkeit', 0, 0, 0, 'blitzer,tempo', 'Schilder gehen vor. Spielstraße/Parkplatz 10, innerorts 50, Landstraße 100, Autobahn 130 km/h.']
  ]),
  ...laws('StVO', 'Geschwindigkeit', [
    ['§7#a', 'Zu schnell: bis 20 km/h', 0, 300, 0, 'blitzer,tempo,rasen,geschwindigkeit'],
    ['§7#b', 'Zu schnell: 21–40 km/h', 0, 800, 0, 'blitzer,tempo,rasen,geschwindigkeit'],
    ['§7#c', 'Zu schnell: 41–60 km/h', 0, 1800, 1, 'blitzer,tempo,rasen,geschwindigkeit'],
    ['§7#d', 'Zu schnell: über 60 km/h', 5, 3500, 1, 'blitzer,tempo,rasen,geschwindigkeit']
  ]),
  ...laws('StVO', 'Vorfahrt und Verhalten', [
    ['§8', 'Rote Ampel', 0, 800, 0, 'rotlicht'],
    ['§9', 'Stoppschild / Vorfahrt', 0, 500, 0, 'vorfahrt', 'Ohne Schild gilt rechts vor links.'],
    ['§10', 'Nicht geblinkt', 0, 150, 0, 'blinker'],
    ['§11', 'Falsches Überholen', 0, 600, 0, 'überholt', 'Nur links und bei freier Sicht.'],
    ['§12', 'Zu wenig Abstand', 0, 300, 0, 'drängeln'],
    ['§13', 'Wenden/Rückwärts auf der Autobahn', 0, 1500, 0, 'gewendet'],
    ['§14', 'Falschfahren', 5, 3000, 1, 'geisterfahrer'],
    ['§15', 'Vorrang am Zebrastreifen missachtet', 0, 500, 0, 'fußgänger']
  ]),
  ...laws('StVO', 'Halten und Parken', [
    ['§16', 'Falschparken', 0, 250, 0, 'abschleppen', 'Gehweg, Kreuzung, Sperrfläche. Abschleppen möglich.'],
    ['§17', 'Parken in Einsatzzufahrten', 0, 1000, 0, 'abschleppen', 'Zusätzlich Abschleppen.'],
    ['§18', 'Halten auf der Autobahn', 0, 500, 0, 'standstreifen', 'Nur Notfall mit Warnblinker.']
  ]),
  ...laws('StVO', 'Einsatzfahrzeuge', [
    ['§19', 'Sonderrechte', 0, 0, 0, 'blaulicht', 'Nur im Einsatz. Blaulicht und Martinshorn geben Wegerecht.'],
    ['§20', 'Nicht Platz gemacht', 0, 1000, 0, 'blaulicht'],
    ['§21', 'Keine Rettungsgasse', 0, 1500, 0, 'stau'],
    ['§22', 'Missbrauch von Sondersignalen', 0, 2000, 0, 'blaulicht,sirene'],
    ['§23', 'Anhaltezeichen missachtet', 0, 1500, 0, 'kontrolle', 'Bei Flucht zusätzlich §29 StGB.']
  ]),
  ...laws('StVO', 'Fahrzeug und Fahrtüchtigkeit', [
    ['§24', 'Alkohol/Drogen am Steuer', 8, 3000, 1, 'betrunken'],
    ['§25', 'Handy am Steuer', 0, 300, 0, 'telefon'],
    ['§26', 'Ohne Licht bei Dunkelheit', 0, 200, 0, 'licht'],
    ['§27', 'Stark beschädigtes Fahrzeug', 0, 500, 0, 'schrott'],
    ['§28', 'Illegale Rennen', 10, 5000, 1, 'straßenrennen'],
    ['§29', 'Gefährlicher Eingriff in den Verkehr', 15, 6000, 0, 'rammen,vdm,crash,sperre', 'Rammen, Sperren, Hindernisse.']
  ]),
  ...laws('StVO', 'Unfälle', [
    ['§30', 'Verhalten am Unfallort', 0, 0, 0, 'unfall,crash', 'Anhalten, absichern, helfen, Notruf wählen.'],
    ['§31', 'Fahrerflucht', 8, 3000, 1, 'unfallflucht']
  ])
];

const dv = [
  ...texts('DV', 'Allgemeines', [
    ['§1', 'Auftrag', 'Die Polizei schützt die Bürger, verhindert Straftaten und regelt den Verkehr.'],
    ['§2', 'Geltung', 'Für alle Polizeibeamten. StGB und StVO gelten auch für die Polizei.'],
    ['§3', 'Verhalten', 'Höflich, ruhig und neutral gegenüber allen.'],
    ['§4', 'Befehlskette', 'Anweisungen der Vorgesetzten sind zu befolgen. Rechtswidrige Befehle werden verweigert.'],
    ['§5', 'Verschwiegenheit', 'Interne Infos bleiben intern.']
  ]),
  ...texts('DV', 'Dienst und Ausrüstung', [
    ['§6', 'Dienstbeginn', 'Einstempeln und im Funk anmelden.'],
    ['§7', 'Uniform', 'Im Dienst wird die vorgeschriebene Uniform getragen.'],
    ['§8', 'Ausrüstung', 'Waffen und Dienstfahrzeuge nur im Dienst nutzen.'],
    ['§9', 'Streife', 'Möglichst zu zweit fahren.'],
    ['§10', 'Funk', 'Kurz und klar. Einsätze an- und abmelden.'],
    ['§11', 'Abmeldung', 'Längere Abwesenheit vorher eintragen.']
  ]),
  ...texts('DV', 'Kontrollen und Maßnahmen', [
    ['§12', 'Verkehrskontrolle', 'An sicherer Stelle anhalten, Grund nennen, Führerschein prüfen.'],
    ['§13', 'Personenkontrolle', 'Nur mit nachvollziehbarem Grund.'],
    ['§14', 'Durchsuchung', 'Nur bei Verdacht, Festnahme oder Beschluss.'],
    ['§15', 'Platzverweis', 'Klar aussprechen und begründen.']
  ]),
  ...texts('DV', 'Festnahme', [
    ['§16', 'Ablauf', 'Grund nennen, Rechte erklären, durchsuchen, zur Wache bringen.', 'festnahme'],
    ['§17', 'Rechte', 'Recht zu schweigen und auf einen Anwalt.', 'festnahme,belehren'],
    ['§18', 'Behandlung', 'Festgenommene werden fair behandelt und bei Verletzungen versorgt.', 'festnahme'],
    ['§19', 'Strafen', 'Nur nach StGB und StVO, keine erfundenen Strafen.']
  ]),
  ...texts('DV', 'Zwang und Waffen', [
    ['§20', 'Verhältnismäßigkeit', 'Immer das mildeste Mittel wählen.'],
    ['§21', 'Reihenfolge', 'Ansprache, Androhung, Zwang, Schusswaffe als letztes Mittel.', 'waffe,zwang'],
    ['§22', 'Schusswaffe', 'Nur bei Gefahr für Leib und Leben. Keine Schüsse, wenn Unbeteiligte gefährdet sind.', 'schießen,waffe']
  ]),
  ...texts('DV', 'Verfolgung und Einsätze', [
    ['§23', 'Verfolgungsfahrt', 'Im Funk melden. Abbrechen, wenn die Gefahr zu groß wird.'],
    ['§24', 'Schwere Lagen', 'Bei Geiselnahme oder bewaffneten Tätern absperren und das SEK anfordern.', 'geisel,sek'],
    ['§25', 'Ermittlungsfälle', 'Schwere Straftaten an die Kripo übergeben.', 'kripo'],
    ['§26', 'Bericht', 'Festnahmen und größere Einsätze dokumentieren.', 'festnahme']
  ]),
  ...texts('DV', 'Disziplin und RP-Regeln', [
    ['§27', 'Verstöße', '1. Verwarnung · 2. Suspendierung · 3. Entlassung.'],
    ['§28', 'Schwere Verstöße', 'Machtmissbrauch, Bestechlichkeit oder RDM führen zur sofortigen Entlassung.', 'rdm'],
    ['RP', 'RP-Regeln', 'Kein FailRP, kein PowerRP, kein Metagaming. Verdächtige brauchen die Chance zu reagieren.']
  ])
];

const reg = [
  ...texts('REG', '§1 Allgemeine Bestimmungen', [
    ['1.1', 'Offizielle Regelwerke', 'Die offiziellen Regelwerke von Roblox und Emergency Hamburg sind jederzeit einzuhalten.'],
    ['1.2', 'Faires Roleplay', 'Realistisches und faires Roleplay steht jederzeit im Vordergrund.'],
    ['1.3', 'Respekt', 'Jeder Spieler ist respektvoll zu behandeln.'],
    ['1.4', 'Serverteam', 'Den berechtigten Anweisungen des Serverteams ist Folge zu leisten.'],
    ['1.5', 'Cheats und Exploits', 'Die Verwendung von Cheats, Scripts und Exploits sowie das bewusste Ausnutzen von Spielfehlern und Regellücken sind verboten.'],
    ['1.6', 'Verbotene Inhalte', 'Extremistische, diskriminierende und sexualisierte RP-Inhalte sind untersagt.'],
    ['1.7', 'Strafumgehung', 'Das Umgehen von Strafen ist verboten.'],
    ['1.8', 'Unwissenheit', 'Unwissenheit schützt nicht vor Strafen.']
  ]),
  ...texts('REG', '§2 Roleplay-Grundlagen', [
    ['2.1', 'Fail-RP', 'Unrealistische Handlungen, die unter vergleichbaren Umständen im echten Leben nicht möglich oder nachvollziehbar wären, sind untersagt.', 'failrp'],
    ['2.2', 'RDM (Random Deathmatch)', 'Das Angreifen, Verletzen oder Töten anderer Spieler ohne ausreichenden RP-Hintergrund ist verboten.'],
    ['2.3', 'VDM (Vehicle Deathmatch)', 'Das absichtliche Nutzen eines Fahrzeuges als Waffe gegen Personen ist verboten.'],
    ['2.4', 'Angst-RP', 'Das eigene Leben ist als höchstes Gut anzusehen. In Gefahrensituationen ist angemessen und realistisch zu reagieren.', 'fear rp'],
    ['2.5', 'Power-RP', 'Anderen Spielern dürfen keine Handlungen oder Ergebnisse aufgezwungen werden, ohne ihnen eine realistische Reaktionsmöglichkeit zu geben. Ebenso sind eigene Handlungen verboten, welche die realistischen körperlichen Fähigkeiten des Charakters überschreiten, beispielsweise das alleinige Verschieben eines LKWs.', 'powerrp'],
    ['2.6', 'Meta-Gaming', 'Informationen, die außerhalb des Roleplays erlangt wurden, dürfen innerhalb des Roleplays nicht verwendet werden.', 'metagaming'],
    ['2.7', 'Combat-Logging', 'Das Verlassen des Servers, Zurücksetzen des Charakters oder Wechseln des Berufes zur Flucht aus einer laufenden RP-Situation ist verboten.'],
    ['2.8', 'NLR (New Life Rule)', 'Nach dem endgültigen Tod verliert der Charakter sämtliche Erinnerungen an die unmittelbar vorausgegangene RP-Situation. Eine Rückkehr in dieselbe Situation ist untersagt.'],
    ['2.9', 'Rache-RP', 'Das Angreifen oder Töten eines Spielers aus Rache für eine Situation, an die sich der Charakter aufgrund der NLR nicht mehr erinnern darf, ist verboten.'],
    ['2.10', 'Baiting', 'Das grundlose Provozieren von Spielern oder Einsatzkräften mit dem Ziel, eine Verfolgung oder Eskalation auszulösen, ist untersagt.'],
    ['2.11', 'Trolling', 'Das absichtliche Stören, Sabotieren oder Zerstören von RP-Situationen ist verboten.'],
    ['2.12', 'RP-Flucht', 'Das unrealistische Entziehen aus einer laufenden RP-Situation ist untersagt.'],
    ['2.13', 'Cop-Farming', 'Das wiederholte Begehen von Straftaten ausschließlich mit dem Ziel, polizeiliche Maßnahmen oder Verfolgungsjagden zu provozieren, ist verboten.'],
    ['2.14', 'Crash-RP', 'Verkehrsunfälle müssen entsprechend ihrer Schwere realistisch ausgespielt werden. Hierzu ist das Fahrzeug anzuhalten, zu verlassen und dreimal auf die eigene Motorhaube zu schlagen.', 'unfall,motorhaube'],
    ['2.15', 'Taschen-RP', 'Gegenstände und Waffen dürfen nicht aus dem Nichts hervorgeholt werden. Sie sind aus einer realistischen Aufbewahrungsmöglichkeit, beispielsweise einer mitgeführten Tasche, einem Rucksack, dem Handschuhfach oder dem Kofferraum eines Fahrzeuges, zu entnehmen. Die Größe des Gegenstandes ist dabei zu berücksichtigen.'],
    ['2.16', 'Terror-RP', 'Das Ausspielen terroristischer Handlungen und Anschläge ist aufgrund der Sensibilität dieser Thematik verboten.'],
    ['2.17', 'Suizid-RP', 'Das Ausspielen oder Andeuten eines Suizids oder Suizidversuchs innerhalb des Roleplays ist aufgrund der Sensibilität dieser Thematik verboten.']
  ]),
  ...texts('REG', '§3 Straßenverkehr', [
    ['3.1', 'Verkehrsregeln', 'Die geltenden Verkehrsregeln sind grundsätzlich einzuhalten. Verstöße benötigen einen nachvollziehbaren RP-Hintergrund.'],
    ['3.2', 'Unfälle ausspielen', 'Verkehrsunfälle sind entsprechend ihrer Schwere auszuspielen. Das unmittelbare Weiterfahren nach einem schweren Unfall ist untersagt.'],
    ['3.3', 'Rammen', 'Das grundlose oder unverhältnismäßige Rammen anderer Fahrzeuge ist verboten.'],
    ['3.4', 'Despawnen / Reparieren', 'Das Einparken, Reparieren oder Despawnen eines Fahrzeuges zur Erlangung eines Vorteils innerhalb einer laufenden RP-Situation ist verboten.'],
    ['3.5', 'Platz machen', 'Einsatzfahrzeugen mit entsprechenden Sondersignalen ist grundsätzlich Platz zu machen.'],
    ['3.6', 'Blockieren', 'Das absichtliche Blockieren von Straßen, Einfahrten oder Einsatzwegen ohne RP-Hintergrund ist verboten.']
  ]),
  ...texts('REG', '§4 Waffen und Schusswaffengebrauch', [
    ['4.1', 'RP-Hintergrund', 'Das Ziehen und Verwenden von Waffen benötigt einen ausreichenden RP-Hintergrund.'],
    ['4.2', 'Schusscall', 'Vor dem Schusswaffengebrauch ist grundsätzlich ein eindeutiger Schusscall mit angemessener Reaktionszeit erforderlich. Ausgenommen sind unmittelbar lebensbedrohliche Situationen.'],
    ['4.3', 'Gültigkeit Schusscall', 'Ein Schusscall verliert mit Beendigung der jeweiligen RP-Situation seine Gültigkeit.'],
    ['4.4', 'Langwaffen', 'Langwaffen sind vor ihrer Verwendung realistisch aus einem Fahrzeug oder einer geeigneten Aufbewahrung zu entnehmen.'],
    ['4.5', 'Grundloses Feuern', 'Das grundlose oder unnötige Abfeuern von Waffen ist untersagt.'],
    ['4.6', 'Verhältnismäßigkeit', 'Schusswaffen dürfen nicht unverhältnismäßig eingesetzt werden.'],
    ['4.7', 'Waffenbeschränkungen', 'Waffenbeschränkungen des Servers sowie fraktionsinterne Vorgaben sind einzuhalten.'],
    ['4.8', 'Schussandrohung', 'Eine Schussandrohung rechtfertigt nicht automatisch den Einsatz tödlicher Gewalt.']
  ]),
  ...texts('REG', '§5 Kriminalität', [
    ['5.1', 'RP-Hintergrund', 'Kriminelle Handlungen benötigen einen nachvollziehbaren RP-Hintergrund.'],
    ['5.2', 'Dauer-Kriminalität', 'Das dauerhafte oder wiederholte Begehen von Straftaten ohne ernsthaftes Roleplay ist untersagt.'],
    ['5.3', 'Wartezeit', 'Zwischen größeren kriminellen Aktionen ist eine angemessene Wartezeit einzuhalten.'],
    ['5.4', 'Polizeibesetzung', 'Überfälle und Geiselnahmen dürfen nur bei ausreichender polizeilicher Besetzung durchgeführt werden.'],
    ['5.5', 'Einmischen', 'Das Einmischen unbeteiligter Personen in laufende kriminelle RP-Situationen ohne nachvollziehbaren Hintergrund ist untersagt.'],
    ['5.6', 'Amok-RP', 'Amok-RP sowie das Nachspielen realer schwerwiegender Gewalttaten sind verboten.'],
    ['5.7', 'Großszenarien', 'Größere außergewöhnliche kriminelle Szenarien bedürfen der vorherigen Genehmigung des Serverteams.'],
    ['5.8', 'Gruppierungen', 'Organisierte kriminelle Gruppierungen benötigen eine vorherige Genehmigung der Manager-Ebene.']
  ]),
  ...texts('REG', '§6 Geiselnahmen', [
    ['6.1', 'Zweck', 'Überfälle und Geiselnahmen müssen einen nachvollziehbaren Zweck verfolgen.', 'geisel'],
    ['6.2', 'Umgang', 'Geiseln sind entsprechend den allgemeinen RP-Grundlagen zu behandeln.', 'geisel'],
    ['6.3', 'Scheingeiseln', 'Abgesprochene Scheingeiseln zur Erlangung eines Vorteils sind verboten.', 'geisel'],
    ['6.4', 'Forderungen', 'Forderungen müssen angemessen, realistisch und erfüllbar sein.', 'geisel'],
    ['6.5', 'Verhandlung', 'Beiden Parteien ist eine angemessene Möglichkeit zur Verhandlung zu geben.', 'geisel'],
    ['6.6', 'Gewalt an Geiseln', 'Das grundlose Verletzen oder Töten einer Geisel ist verboten.', 'geisel'],
    ['6.7', 'Vereinbarungen', 'Getroffene Vereinbarungen sind grundsätzlich einzuhalten.', 'geisel'],
    ['6.8', 'Verlängern', 'Das unnötige Verlängern einer Geiselnahme ist untersagt.', 'geisel'],
    ['6.9', 'Anzahl der Geiseln', 'Pro Geiselnehmer maximal eine Geisel, insgesamt höchstens vier gleichzeitig. 1 Geiselnehmer = max. 1, 2 = max. 2, 3 = max. 3, 4 oder mehr = max. 4 Geiseln.', 'geisel'],
    ['6.10', 'Geiselforderungen', 'Pro Geisel maximal eine Forderung: 5.000 € Lösegeld ODER 10 Sekunden freie Flucht, ab dem Zeitpunkt, an dem die Geiselnehmer im Fluchtfahrzeug sind (GPS-Tracker anbringen/werfen ist dabei untersagt). Forderungen dürfen auf Geiseln aufgeteilt werden. Beispiel bei vier Geiseln: 15.000 € für drei und 10 Sekunden Flucht für die vierte.', 'geisel,lösegeld'],
    ['6.11', 'Maximale Dauer', 'Maximal 15 Minuten. Beginn mit der Geiselnahme (bei mehreren: erste Geisel), Ende mit der Freilassung.', 'geisel'],
    ['6.12', 'Cooldown', 'Mindestens 30 Minuten zwischen zwei Geiselnahmen, ab Ende der vorherigen.', 'geisel']
  ]),
  ...texts('REG', '§7 Kommunikation', [
    ['7.1', 'IC (In Character)', 'IC bezeichnet sämtliche Handlungen und Informationen innerhalb des Roleplays.'],
    ['7.2', 'OOC (Out of Character)', 'OOC bezeichnet sämtliche Handlungen und Informationen außerhalb des Roleplays.'],
    ['7.3', 'Trennung', 'IC und OOC sind strikt voneinander zu trennen.'],
    ['7.4', 'Ingame-Chat', 'Der Ingame-Chat dient grundsätzlich der Kommunikation innerhalb des Roleplays. Notwendige OOC-Nachrichten sind entsprechend zu kennzeichnen.'],
    ['7.5', 'Externe Kommunikation', 'Die Nutzung externer Kommunikationsmittel zur Erlangung eines unfairen RP-Vorteils ist verboten.'],
    ['7.6', 'Funk und Notruf', 'Funk- und Notrufsysteme sind ausschließlich entsprechend ihrem vorgesehenen Zweck zu nutzen.'],
    ['7.7', 'Spam / Sprachchat', 'Spam, störende Geräusche und der Missbrauch des Sprachchats sind untersagt.'],
    ['7.8', 'Regelverstöße ansprechen', 'Das Ansprechen von Regelverstößen innerhalb einer laufenden RP-Situation ist grundsätzlich zu unterlassen.'],
    ['DN', 'Dienstnummer-Pflicht (Polizei)', 'Bei der Polizei gilt eine Dienstnummer-Pflicht. Der genaue Wortlaut war im Screenshot nicht sichtbar – bitte in den Einstellungen ergänzen.', 'dienstnummer']
  ]),
  ...texts('REG', '§8 Support und Strafen', [
    ['8.1', 'Situation zu Ende spielen', 'Bei einem Regelverstoß ist die RP-Situation grundsätzlich zu Ende zu spielen, sofern das Serverteam nichts anderes anordnet oder eine Fortsetzung unzumutbar ist.'],
    ['8.2', 'Keine Selbstjustiz', 'Eigenständige Bestrafungen oder Racheaktionen aufgrund eines Regelverstoßes sind verboten.'],
    ['8.3', 'Melden', 'Regelverstöße sind über die vorgesehenen Supportmöglichkeiten zu melden und nach Möglichkeit durch geeignete Beweismittel zu belegen.'],
    ['8.4', 'Supportgespräche', 'Supportgespräche gelten als OOC und dürfen nicht als Informationsquelle für das Roleplay genutzt werden.'],
    ['8.5', 'Support stören', 'Das Stören laufender Supportgespräche ist verboten.'],
    ['8.6', 'Falschaussagen', 'Bewusste Falschaussagen, manipulierte Beweismittel und Falschmeldungen sind untersagt.'],
    ['8.7', 'Beschwerden', 'Beschwerden gegen Teammitglieder oder ausgesprochene Strafen sind an die dafür zuständige Person innerhalb des Serverteams zu richten.'],
    ['8.8', 'Strafmaß', 'Strafen richten sich nach der Schwere, Häufigkeit und Absicht des jeweiligen Regelverstoßes.']
  ]),
  ...texts('REG', '§9 Schlussbestimmungen', [
    ['§9', 'Schlussbestimmungen', 'Die Leitungsebene behält sich das Recht vor, dieses Regelwerk jederzeit anzupassen oder zu erweitern. Auch nicht ausdrücklich aufgeführtes Fehlverhalten kann bestraft werden, sofern es nachweislich gegen die Grundsätze eines fairen und realistischen Roleplays verstößt.']
  ])
];

let n = 0;
const sk = (cat, items) => items.split(';').map(s => {
  const [title, desc = ''] = s.split('>');
  return { id: `sk-${++n}`, book: 'SK', cat, par: '•', title, he: 0, eur: 0, fs: false, tags: [], desc };
});
const strafkatalog = [
  ...sk('⚪ Mündliche Verwarnung', 'Leichtes Fail-RP;Leichtes Power-RP;Leichtes VDM;Kein Taschen-RP;Kein Crash-RP;Unabsichtlicher OOC-Talk;Leichtes Baiting;Leichte Verstöße gegen die Waffenregeln'),
  ...sk('🟠 Schriftliche Verwarnung', 'Wiederholung mündlich verwarnter Verstöße;Leichtes RDM;VDM;Power-RP;Kein Angst-RP;Missachtung der NLR;Rache-RP;Baiting;Cop-Farming;Safezone-Missbrauch;Missachtung des Schusscalls;Missachtung der Geiselnahmeregeln;Missachtung der Fraktionsregeln;Missbrauch des Notrufsystems;Missachtung von Teamanweisungen'),
  ...sk('🔵 Server-Kick', 'Unrealistische Skins;Unangemessene Namen;Kein Voicechat / Nichtnutzung des Voicechats;Störende Hintergrundgeräusche;Missbrauch von Soundboards;Wiederholtes Störverhalten'),
  ...sk('🔴 Temporärer Bann', 'Schweres Fail-RP>1–2 Tage;Schweres Power-RP>1–2 Tage;Schweres RDM>3–4 Tage;Schweres VDM>2–3 Tage;Meta-Gaming>1–2 Tage;Combat-Logging>1–2 Tage;Schweres Rache-RP>1–2 Tage;Trolling>2–3 Tage;Schwerer Safezone-Missbrauch>2–3 Tage;Schwere Verstöße gegen Geiselnahmeregeln>2–3 Tage;Cop-Crime-Teaming>2–3 Tage;Beleidigungen>1–2 Tage;Belästigung>2–3 Tage;Anlügen des Serverteams>2–3 Tage;Manipulation von Beweisen>5–7 Tage;Admin-Flucht>2–3 Tage;Bug-Abuse>3–5 Tage;Ausnutzen von Regellücken>1–2 Tage;Drei schriftliche Verwarnungen>1–2 Tage'),
  ...sk('⚫ Permanenter Bann', 'Cheating / Exploiting;Massen-RDM;Massen-VDM;Server-Raids;Bannumgehung;Diskriminierung / Rassismus;Extremistische Inhalte;NSFW-RP;Terror-RP;Suizid-RP;Schwerwiegende sexuelle Belästigung;Ernsthafte Androhung realer Gewalt;Doxxing;Verstöße gegen die Roblox-ToS;Wiederholte schwerwiegende Regelverstöße'),
  ...texts('SK', '⚠️ Wiederholte Regelverstöße', [
    ['•#w1', 'Richtwerte', 'Die angegebenen Strafzeiten dienen als Richtwerte bei erstmaligen Verstößen.'],
    ['•#w2', 'Höhere Strafen', 'Bei wiederholten Regelverstößen oder fehlender Einsicht dürfen höhere Strafen ausgesprochen werden, die über die angegebenen Strafzeiten hinausgehen. Bei anhaltendem Fehlverhalten kann auch ein permanenter Bann ausgesprochen werden.'],
    ['•#w3', 'Strafhistorie', 'Die bisherige Strafhistorie des Spielers ist zu berücksichtigen. Jede Erhöhung der Strafe muss nachvollziehbar und verhältnismäßig sein. Die Dauer richtet sich nach Schwere, Häufigkeit und Absicht des Regelverstoßes.']
  ])
];

export const ENTRIES = [...stgb, ...stvo, ...dv, ...reg, ...strafkatalog];

export const SAFEZONES = [
  { id: 'sz-pol', name: 'Polizeiwache', sub: 'Polizei', color: '#1f6feb' },
  { id: 'sz-kh', name: 'Krankenhaus', sub: 'Krankenwagen / Rettungsdienst', color: '#c8102e' },
  { id: 'sz-fw', name: 'Feuerwehrwache', sub: 'Feuerwehr', color: '#e63928' },
  { id: 'sz-tg', name: 'Tuninggarage', sub: 'Abschleppwagen / ADAC', color: '#f28c18' }
].map(z => ({ ...z, note: 'Schießen, Bedrohen o. Ä. kann zum temporären Serverausschluss führen.' }));

export const ROLES = [
  { name: '|| {POL} Polizei Anwärter', color: '#2471a3', active: true },
  { name: 'Polizei Team', color: '#2471a3', active: true },
  { name: '|| Präsidium - Team', color: '#99aab5', active: true },
  { name: '|| Zivilist', color: '#1abc9c', active: true }
];

export const QUICK_DV = ['dv-6', 'dv-10', 'dv-16', 'dv-17', 'dv-21', 'dv-22', 'dv-23', 'dv-26'];
