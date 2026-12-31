# Azura RP

Polizei-Dashboard, Strafenrechner und Regelwerk als PWA. Nur für das Roleplay.

## Dateien
| Datei | Inhalt |
|---|---|
| `index.html`, `style.css` | Gerüst und Design (Handy + PC-Overlay) |
| `app.js` | Oberfläche, Einstellungen, Speicherung (`localStorage`) |
| `engine.js` | Lokale Fall-Erkennung, Suche, Berechnung |
| `data.js` | Alle Regeln und Gesetze aus den Screenshots |
| `manifest.json`, `sw.js`, `icon-*.png` | Installation und Offline-Betrieb |

Kein Build nötig. Alle Dateien liegen nebeneinander im Hauptordner.

## 1. Auf GitHub Pages stellen
1. Auf github.com ein **öffentliches** Repository anlegen, z. B. `azura-rp`.
2. **Add file → Upload files**: alle Dateien hochladen, dann **Commit changes**.
3. **Settings → Pages → Source: Deploy from a branch → `main` / `(root)` → Save**.
4. Nach ein bis zwei Minuten läuft die App unter `https://DEINNAME.github.io/azura-rp/`.

Lokal testen: `python3 -m http.server` im Ordner (Doppelklick auf `index.html` reicht nicht).

## 2. Handy (Android, Chrome)
Seite öffnen → Menü **⋮** → **Zum Startbildschirm hinzufügen** → **Installieren**.
Nach dem ersten Laden funktioniert alles offline.

## 3. PC-Overlay
1. Seite in einem beliebigen Browser öffnen, auf **🖥️ Overlay** stellen, dann **Mini-Fenster öffnen**
   (in Edge/Chrome/Brave alternativ als App installieren).
2. [Microsoft PowerToys](https://learn.microsoft.com/windows/powertoys/) installieren, **Always On Top** aktivieren.
3. Mini-Fenster anklicken → `Win + Ctrl + T`.
4. Transparenz des angehefteten Fensters: `Ctrl + Shift + +` / `-` (PowerToys ab 0.98).

**Wenn es nicht über dem Spiel bleibt**
- PowerToys → Always On Top → **Do not activate when Game Mode is on** ausschalten.
- Roblox im Fenstermodus spielen (F11 beendet Vollbild). Exklusives Vollbild kann das Fenster verdecken.

Die App ist ein normales separates Fenster: keine Injection, kein Zugriff auf Roblox.

### Alternative: Electron-Wrapper (optional, globaler Hotkey F8)
`npm i -D electron`, Datei `main.js` anlegen, Start mit `npx electron main.js`:

```js
const { app, BrowserWindow, globalShortcut } = require('electron');
app.whenReady().then(() => {
  const win = new BrowserWindow({ width: 430, height: 820, autoHideMenuBar: true });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setOpacity(0.94);
  win.loadURL('https://DEINNAME.github.io/azura-rp/?view=pc#police');
  globalShortcut.register('F8', () => (win.isVisible() ? win.hide() : win.show()));
});
app.on('window-all-closed', () => app.quit());
```

## Tastenkürzel (Fenster muss aktiv sein)
`/` Suche · `Alt+K` Fall-Assistent · `Ctrl+Enter` übernehmen · `Alt+C` Bericht · `Alt+R` zurücksetzen · `Alt+O` Ansicht

## Gut zu wissen
- Daten bleiben pro Gerät und Browser. Zum Umziehen **JSON exportieren/importieren**.
- Änderungen an Gesetzen gelten nur auf deinem Gerät. Für alle: `data.js` im Repository ändern.
  Wer schon eigene Änderungen gespeichert hat, drückt danach **Reset auf Screenshot-Stand**.
- Die Fall-Erkennung arbeitet mit Stichwörtern, nicht mit einem Sprachmodell. Treffer immer prüfen.
- Die Admin-Kachel ist nur ein Platzhalter.
