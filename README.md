# Raumklima Card

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg?style=flat-square)](https://github.com/hacs/integration)
[![Version](https://img.shields.io/badge/Version-2.0.0-167747.svg?style=flat-square)](https://github.com/Allgaeuer-Bua/raumklima-card/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](LICENSE)

Eine schlanke, komplett lokale Home-Assistant-Lovelace-Karte zur übersichtlichen Darstellung von **Raumtemperatur & Luftfeuchtigkeit** mit **visuellem UI-Editor**, **Raumbild-Zuordnung** und **interaktivem 24h–168h Verlaufsdiagramm** – ohne externe Abhängigkeiten.

![Raumklima Card Vorschau](preview.png)

## Features

- **Kompletter visueller UI-Editor:** Räume anlegen, umsortieren, löschen und Sensoren bequem per Home-Assistant-Auswahlfeld (`ha-selector`) zuordnen – ganz ohne YAML.
- **Individuelle Raumbilder & Header-Bild:** Jedem Raum (und dem Karten-Header) kann ein eigenes Bild über `/local/...`, eine URL oder direkt über den **„Bild wählen“**-Button zugeordnet werden.
- **3 Bild-Darstellungsmodi:**
  - `avatar` – abgerundetes Vorschaubild links neben dem Raumnamen
  - `card` – breites 16:11-Vorschaubild
  - `banner` – dezenter Zeilen-Hintergrund mit weichem Verlauf (Light- & Dark-Mode tauglich)
- **Automatischer Icon-Fallback:** Ohne Bild (oder bei Ladefehler) wird automatisch das gewählte MDI-Icon angezeigt.
- **Farbcodierung & Schwellenwerte:** Temperatur und Luftfeuchte werden farblich bewertet; die Schwellenwerte lassen sich direkt im Editor anpassen.
- **Wärmster Raum auf einen Blick:** Hebt automatisch den aktuell wärmsten Raum inkl. Raumbild hervor und öffnet per Klick den More-Info-Dialog.
- **Interaktive Verlaufsdiagramme:** Native SVG-Diagramme für Temperatur & Luftfeuchte (1–168 Stunden) mit Hover-/Klick-Tooltip und Raumauswahl.
- **Luftfeuchte optional:** Räume mit reinem Temperatursensor werden sauber unterstützt.
- **Responsive & Light/Dark-Mode:** Passt sich automatisch an das Home-Assistant-Theme und die Kartenbreite an (auf breiten Bildschirmen automatisch 2-spaltig).

---

## Installation

### Option 1: Über HACS (empfohlen)

Direkt mit einem Klick in Home Assistant / HACS öffnen:

[![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=Allgaeuer-Bua&repository=raumklima-card&category=plugin)

**Oder manuell in HACS hinzufügen:**

1. In Home Assistant **HACS** öffnen.
2. Oben rechts auf das **Dreipunkt-Menü** → **Benutzerdefinierte Repositories** klicken.
3. Repository-URL einfügen:
   ```text
   https://github.com/Allgaeuer-Bua/raumklima-card
   ```
4. Kategorie **Dashboard** (bzw. *Lovelace*) auswählen und **Hinzufügen** klicken.
5. Nach **Raumklima Card** suchen, herunterladen und den Browser-Cache leeren (`Strg + F5`).

### Option 2: Manuelle Installation

1. Die Datei `raumklima-card.js` in deinen Ordner `/config/www/` kopieren.
2. Unter **Einstellungen → Dashboards → Ressourcen** eine neue Ressource anlegen:
   - **URL:** `/local/raumklima-card.js`
   - **Ressourcentyp:** `JavaScript-Modul`
3. Browser neu laden (`Strg + F5`).

---

## Konfiguration

### Über die Benutzeroberfläche (empfohlen)

1. Dashboard bearbeiten → **Karte hinzufügen** → **Raumklima Card** wählen.
2. Räume hinzufügen, Temperatur- und optional Luftfeuchte-Sensoren aus der Liste auswählen.
3. Optional Raumbilder per `/local/raumklima/wohnzimmer.jpg` verknüpfen oder direkt über **„Bild wählen“** einbinden und die gewünschte Bild-Darstellung wählen.

### Beispiel-YAML (optional)

```yaml
type: custom:raumklima-card
title: Raumklima
header_image: /local/raumklima/haus.jpg
image_style: avatar # avatar | card | banner
show_history: true
history_hours: 24
history_refresh: 60
default_room: Wohnzimmer
temperature_thresholds: [18, 20, 23, 25]
humidity_thresholds: [40, 60, 70]
rooms:
  - name: Wohnzimmer
    temperature: sensor.wohnzimmer_temperatur
    humidity: sensor.wohnzimmer_feuchte
    icon: mdi:sofa-outline
    image: /local/raumklima/wohnzimmer.jpg
  - name: Schlafzimmer
    temperature: sensor.schlafzimmer_temperatur
    humidity: sensor.schlafzimmer_feuchte
    icon: mdi:bed-outline
    image: /local/raumklima/schlafzimmer.jpg
  - name: Badezimmer
    temperature: sensor.bad_temperatur
    humidity: sensor.bad_feuchte
    icon: mdi:shower
    image: /local/raumklima/bad.jpg
```

---

## Konfigurationsoptionen

| Option | Typ | Standard | Beschreibung |
| --- | --- | --- | --- |
| `title` | string | `Raumklima` | Titel im Karten-Header |
| `header_image` | string | `""` | Optionales Bild im Header (ersetzt das Haus-Icon) |
| `image_style` | string | `avatar` | Darstellungsart der Raumbilder: `avatar`, `card` oder `banner` |
| `show_history` | boolean | `true` | Verlaufsdiagramme ein- oder ausblenden |
| `history_hours` | number | `24` | Zeitraum der Verlaufsdiagramme in Stunden (`1`–`168`) |
| `history_refresh` | number | `60` | Aktualisierungsintervall des Verlaufs in Sekunden (mind. `30`) |
| `default_room` | string | Erster Raum | Vorausgewählter Raum für das Verlaufsdiagramm |
| `temperature_thresholds` | number[] | `[18, 20, 23, 25]` | 4 aufsteigende Schwellenwerte (°C) für die Farbskala |
| `humidity_thresholds` | number[] | `[40, 60, 70]` | 3 aufsteigende Schwellenwerte (%) für die Farbskala |
| `rooms` | array | `[]` | Liste der Räume (`name`, `temperature`, `humidity`, `icon`, `image`) |

---

## Lizenz

Dieses Projekt steht unter der [MIT-Lizenz](LICENSE).
