---
name: figma-workflow
description: Use when creating or changing anything in a Figma file, proposing a design change or rework for an existing screen, building a screen or component from Figma, or keeping UI in code and Figma in sync. Covers components (atoms, composites, screen parts) and when something becomes one, themes via variable modes, grouped screens and proposal pages, Plugin API pitfalls for use_figma, pixel exact verification, and mapping Figma components to code. Project specifics (file key, node ids, mapping table) live in the project's own Figma skill.
---

# Figma Workflow

Dieser Skill sagt, wie wir in Figma bauen, unabhängig vom Projekt. Er ergänzt die Figma Skills des MCP Servers und ersetzt sie nicht. Was zu einem bestimmten File gehört (Key, Seiten, Node IDs, Zuordnung zum Code), steht im Projekt Skill, etwa `project-figma`. Gibt es keinen, siehe „Projekt Skill anlegen“. Für Lio ist es `lio-figma`.

## Reihenfolge der Skills

1. **Vor jedem `use_figma`** den Skill `figma-use` laden. Fehlt das Figma Plugin, liefert der MCP Server ihn als `skill://figma/figma-use/SKILL.md`.
2. Für Components `figma-generate-library`, für Screens `figma-generate-design`, für Figma nach Code `figma-design-to-code` (vor `get_design_context`), für Diagramme `figma-generate-diagram`.
3. Dann den Projekt Skill lesen und dessen Regeln anwenden. Sie gehen vor, wenn sie diesem Skill widersprechen.

Die Figma Skills erklären die API. Dieser Skill erklärt, was wir damit bauen und wie wir es prüfen.

## Aufbau eines File

Ein File, das mit Components arbeitet, hat diese Struktur. Weicht ein Projekt ab, steht das im Projekt Skill.

- **Eine Seite `Components`** mit drei Sections untereinander: `Atoms`, `Composites`, `Screen parts`. Hier stehen alle Main Components und nirgends sonst.
- **Eine Seite `Screens` als Karte nach Flow.** Eine Section je Produktbereich, darin die Flow-Schritte untereinander, in jedem Schritt eine Zeile je Seite oder Reiter und in jeder Zeile die Zustände nebeneinander. Aufbau und Themes siehe „Die Seite Screens“.
- **Screens zeigt nur den Ist-Stand der App.** Ein Vorschlag (Rework, Soll, Variante) liegt nie dort, auch nicht als zusätzlicher Zustand. Jedes Vorschlagsthema hat eine eigene Seite `<Bereich> · <Thema> · <Stand>`. Aufbau siehe „Vorschlagsseiten“, Namen siehe unten.
- **Seitenliste:** zuerst `Cover`, `Foundations`, `Components`, `Screens`, darunter ein Trenner (`figma.createPageDivider()`), darunter Vorschlagsseiten (`<Bereich> · <Thema> · <Stand>`), ihre erzeugten Seiten im anderen Theme (`<Bereich> · <Thema> · <Stand> · <Theme>`), Prototypen (`Prototyp · <Bereich> · <Thema>`) und bei Bedarf `Screens · <Theme>`.
- **Seitennamen folgen einem Muster:** `<Bereich> · <Thema> · <Stand>`, etwa `Packages · Projektteam · Entwurf`. Der Bereich ist der Produktbereich, wie die App ihn nennt, nicht das Wort „Vorschlag“ oder „Rework“. Das Thema nennt in ein bis drei Wörtern, was sich ändert, ohne den Bereich zu wiederholen. Der Stand sagt, wo der Vorschlag steht, etwa `Entwurf`, `Entschieden`, `In Umsetzung`, `Abnahme offen`; er ändert sich mit der Stand-Zeile der Notiz, und nach der Abnahme wird die Seite gelöscht. Das Haupt-Theme steht nie im Namen, es ist der Standard. Nur eine per Skript erzeugte Seite in einem anderen Theme hängt das Theme an (`· Dunkel`). Hülle und Seitentitel tragen genau den Seitennamen. Welche Bereiche und Stand-Wörter gelten, sagt der Projekt Skill.
- **Tokens als Variable Collection**, bei mehreren Themes mit einem Modus je Theme. Der Modus liegt auf dem **Frame** (`setExplicitVariableModeForCollection`), nie auf einer Main Component, sonst übernehmen Instanzen ihn auch im anderen Theme. Mit nur einem Theme reicht ein Modus, und die Collection ist trotzdem schon von Anfang an angelegt, damit ein zweites Theme später nur ein weiterer Modus ist.

### Die Seite Components

Jede Section hat einen Auto Layout Rahmen `Layout`. Darin stehen **Gruppen** `Group · <Name>` mit einer Überschrift und einer umbrechenden Zeile `Items`. Jede Zelle `Cell` zeigt die Component und darunter eine Zeile „Name · N×“ mit der **Zahl der Instanzen** im File. Dadurch sieht man auf einen Blick, was oft benutzt wird und was ungenutzt herumsteht.

**Namen sind Pfade** `Gruppe/Name` (`Actions/Button`, `Chrome/Top bar`). Das Assets Panel von Figma klappt sie als Ordner auf. Eine neue Component bekommt die Gruppe ihrer Section als Präfix und eine Zelle in der Gruppe. Passt keine Gruppe, entsteht eine neue, kein „Misc“.

Eine Component mit 0× ohne Grund ist ein Aufräumkandidat. Sie bleibt sichtbar mit „0×“ stehen, bis entschieden ist, ob sie in Screens eingebaut oder gelöscht wird.

### Die Seite Screens

Die Seite ist eine Karte des Produkts. Beide Achsen haben je eine Bedeutung:

- **Nach unten geht es durch die App:** Schritt für Schritt, und in einem Schritt Seite für Seite oder Reiter für Reiter.
- **Nach rechts steht dieselbe Seite in einem anderen Zustand:** links der Standard, daneben abweichende Zustände und geöffnete Overlays.

```
Screens (Hülle, vertikal)
└─ Section · <Bereich>                Überschrift <Bereich>, darunter Layout
   └─ Layout                          vertikal, großer Gap zwischen den Schritten
      ├─ Schritt · 1 · <Name>         vertikal: Überschrift, optionale Notiz, Zeilen
      │  ├─ Überschrift "1 · <Name>"
      │  ├─ Zeile · <Seite oder Reiter>   vertikal: Titel, darunter Zustände
      │  │  └─ Zustände               horizontal, links der Standard
      │  │     ├─ <Standard>          Haupt-Theme
      │  │     ├─ <Zustand B>
      │  │     └─ <Dialog aus B>
      │  └─ Zeile · <nächster Reiter>
      ├─ Schritt · 2 · <Name>
      └─ Schritt · Technik · kein App-Screen   Rauchtests, Bausteintests
```

- **Nur das Haupt-Theme, weitere Themes per Skript.** `Screens` zeigt jeden Zustand als einen Frame im Haupt-Theme und ist die einzige Quelle der Wahrheit. Welches Theme das Haupt-Theme ist, sagt der Projekt Skill. Alle Farben hängen an der Variable Collection mit einem Modus je Theme. Für eine Sichtprüfung in einem anderen Theme klont ein Skript die Frames auf eine eigene Seite `Screens · <Theme>` unter dem Trenner und setzt dort per `setExplicitVariableModeForCollection` den anderen Modus. Diese Seite wird bei Änderungen neu erzeugt, nie von Hand nachgebaut. Ein Paar `Pair · <Screen>` (zwei Themes nebeneinander, Klon mit anderem Modus) gibt es nur für den Theme-Vergleich einzelner Screens und für Style Tiles auf `Foundations`, weil Paare über ganze Flows die Seite verdoppeln. Vorschlagsseiten folgen derselben Regel, siehe „Vorschlagsseiten“.

- **Ein Schritt ist eine Seite der App oder ein Navigationsschritt.** Die Schritte heißen so, wie die App sie nennt, und stehen in der Reihenfolge, die die App zeigt (etwa Projekte, Setup, RFI, RFQ, Verhandlung, Zuschlag). Schritte nach einer erzählten Geschichte („Phase bauen“, „Phase läuft“) reißen dieselbe Seite auseinander. Seiten außerhalb des Hauptwegs, etwa das Portal einer anderen Rolle oder der Admin, kommen ohne Nummer nach dem letzten Schritt. Die Nummer steht in Name und Überschrift.
- **Reiter sind Zeilen.** Hat eine Seite Reiter oder Tabs, bekommt jeder Reiter eine eigene Zeile, in der Reihenfolge der App. Eine Seite ohne Reiter hat genau eine Zeile. Hat ein Reiter eine Unterseite mit eigenen Reitern (eine Detailseite mit Tabs), ist sie ein eigener Schritt darunter, wieder mit einer Zeile je Reiter.
- **Zustände nebeneinander, links der Standard.** Die erste Spalte jeder Zeile zeigt den Reiter so, wie man ihn normalerweise sieht. Herausgezoomt liest man in der linken Spalte jeden Reiter einmal im Normalfall, alles weiter rechts sind Abweichungen. Dann folgen die Zustände in der Reihenfolge der App (Entwurf vor läuft, Umschalter, Sortierung, Panel offen). Ein Dialog steht direkt rechts neben dem Zustand, aus dem man ihn öffnet. Nebeneinander, weil man Zustände derselben Seite vergleicht: Mit gleicher Oberkante springt der Unterschied ins Auge, untereinander müsste man scrollen und sich den ersten merken. Zwei Seiten mit demselben Aufbau (RFQ Runde 1 und Runde 2) teilen sich eine Zeile.
- **Nur Zustände, die etwas Neues zeigen.** Unterscheiden sich zwei Zustände nur darin, dass ein Block fehlt, reicht der weitergehende (etwa „beides geschlossen“ statt je eines Zustands pro geschlossenem Block).
- **Ein Raster.** Der Gap zwischen Schritten ist deutlich größer als der zwischen Zeilen, der größer als der zwischen Zuständen, und bei Paaren der größer als der Gap im Paar. Die Überschriften der Schritte und Sections sind groß genug, um herausgezoomt lesbar zu sein, die Zeilentitel kleiner. Die konkreten Werte stehen im Projekt Skill.
- **Neuer Screen:** Erst Schritt und Reiter bestimmen. Gibt es die Zeile, kommt der Frame als weiterer Zustand rechts in die Zeile. Ist es ein neuer Reiter, entsteht eine neue Zeile an seiner Stelle, ist es eine neue Seite, ein neuer Schritt, und die Nummern dahinter rücken nach.
- **Umsortieren:** Zustände, Paare, Überschriften und Notizen mit `appendChild` in die neue Zeile verschieben, nicht klonen, damit die Node IDs gleich bleiben. Ein Paar, dessen Themes untereinander stehen, wird auf `HORIZONTAL` gedreht. Hilfsrahmen, die danach leer sind, löschen und im Bericht nennen.

### Vorschlagsseiten

Ein Vorschlag ist alles, was die App noch nicht so zeigt: ein Rework, ein Soll-Zustand, Varianten A und B. Er bekommt eine eigene Seite, damit Screens immer den echten Stand zeigt und man Ist und Vorschlag direkt nebeneinander vergleicht.

```
<Bereich> · <Thema> · <Stand>      Seite unter dem Trenner, die Arbeitsseite
└─ <Bereich> · <Thema> · <Stand>   Hülle, vertikal, Modus des Haupt-Themes auf der Hülle
   ├─ Notiz                          Frage, Stand mit Datum, Link auf das Dokument der Entscheidung
   ├─ Zeile · <Screen>               vertikal, eine Zeile je Screen, der sich ändert
   │  ├─ Überschrift                 "<Screen> · links Ist vom <Datum>, rechts Vorschlag"
   │  └─ Vergleich                   horizontal
   │     ├─ Ist · <Screen> · <Datum> Klon des Frames aus Screens, Datum des Klons
   │     └─ Vorschlag                ein Frame im Haupt-Theme
   ├─ Zeile · <Screen> · Variante B  Varianten sind weitere Zeilen
   └─ Schritt · <N> · <Seite>        ein Ablauf über mehrere Seiten, siehe unten
      ├─ Überschrift
      └─ Zeile · <Reiter>            Titel, darunter Zustände horizontal, links der Standard
```

- **Ablauf und Reiter nach unten, Zustände nach rechts.** Zeigt ein Vorschlag einen Ablauf über mehrere Seiten, gilt dasselbe Raster wie auf Screens: Schritte untereinander mit einem Pfeil dazwischen, in jedem Schritt eine Zeile je Reiter, in jeder Zeile die Zustände nebeneinander mit dem Standard links, und jeder Zustand ist sein Titel und darunter ein Frame im Haupt-Theme (bei einem Ist-Stand dieser links daneben). Führt eine Seite in mehrere Unterseiten (Packages öffnet ein Competitive oder ein Incumbent package), folgen sie als eigene Schritte untereinander, jeder mit einer Überschrift, die den Weg nennt („Packages → Competitive package“). Es gibt keine Bahnen nebeneinander, denn rechts steht immer eine Variante derselben Seite. Ein Nebenausgang eines Schritts, etwa ein Fehlerzustand, ist ein Zustand in seiner Zeile. Was auf jeder Seite da ist, etwa ein Assistent, ist kein Schritt und steht als eigener Block am Ende.
- **Zweites Theme auf eigener, erzeugter Seite.** Die Vorschlagsseite ist die einzige Quelle. Für jedes weitere Theme legt ein Skript direkt darunter die Seite `<Bereich> · <Thema> · <Stand> · <Theme>` an, aber nur, wenn jemand dieses Theme sehen will: Es leert sie, klont die ganze Hülle und schaltet jeden Knoten, der den Modus des Haupt-Themes trägt, per `setExplicitVariableModeForCollection` auf das andere Theme. Das Skript liegt im Projekt neben den anderen Figma-Skripten, läuft am Ende jeder Runde nach der Layoutprüfung und vor dem Prototyp, und gibt zurück, wie viele Knoten noch das Haupt-Theme tragen (soll 0 sein). Auf der erzeugten Seite ändert niemand etwas von Hand, eine Korrektur für ein Theme gehört in ein Token oder einen Baustein, weil ein Override auf einem Frame beim nächsten Lauf in beiden Themes landet. Komponenten-Zähler überspringen erzeugte Seiten, sonst zählen sie jede Instanz doppelt. Wechselt das Haupt-Theme, wird die bisher erzeugte Seite zur Arbeitsseite und das Skript dreht die Richtung um (Quelle, Ziel und die beiden Modi tauschen); die alte Arbeitsseite pflegt dann niemand weiter, der nächste Lauf überschreibt sie.
- **Klickbarer Prototyp auf eigener Seite.** Will jemand einen Ablauf durchklicken, bekommt der Vorschlag eine Seite `Prototyp · <Bereich> · <Thema>` direkt unter der Vorschlagsseite. Auf die Vorschlagsseite kommt er nicht: Figma verlinkt nur Frames, die frei auf der Seite oder direkt in einer Section liegen, die Zustände im Raster stecken aber im Auto Layout. Kopien dort würden die ohnehin große Seite um die Hälfte wachsen lassen. Eine eigene Seite lädt Figma getrennt, deshalb startet der Prototyp schnell.
  - **Nur per Skript, nie von Hand.** Zwei `use_figma`-Läufe, die im Projekt neben den anderen Figma-Skripten liegen. Teil 1 leert die Seite und klont jeden Zustand im Haupt-Theme, eine Reihe je Reiter, mit einer Notiz oben links. Teil 2 setzt Klicks und Startpunkte und gibt eine Prüfung zurück: Klickziel fehlt, Ziel liegt nicht auf der Seite, Screen ohne eingehenden Klick und Screen ohne ausgehenden Klick. Alle vier Listen sind leer. Zwei Läufe sind nötig, weil `use_figma` nur einen Seitenwechsel je Aufruf erlaubt.
  - **Jede Runde neu erzeugen.** Nach der Layoutprüfung laufen beide Teile, damit der Prototyp nie hinter dem Raster zurückliegt. Das kostet etwa eine Minute und wenige tausend Tokens, weil nur der Skripttext hin und eine kurze Prüfliste zurück geht. Arbeit macht nur ein neuer Knopf oder Zustand: Dann kommt sein Klick in die Liste von Teil 2.
  - **Fester Link.** Der Start-Screen jedes Flows behält seine Node ID über alle Läufe (Teil 1 leert und befüllt ihn neu, statt ihn zu löschen), damit der Präsentationslink gültig bleibt. Die Notiz der Vorschlagsseite verlinkt den Prototyp.
  - **Gerät einmal von Hand setzen.** Die Plugin API kann das Gerät im Prototyp nicht setzen, das geht nur in Figma: auf der Prototyp-Seite nichts auswählen, rechts den Reiter Prototype öffnen und unter Device das Gerät wählen, dessen Breite der Screen-Breite entspricht (Screens mit 1440 px: `Desktop` 1440 × 1024, kein Gerätemodell). Dann zeigt Figma die Screens ohne Skalierung, und längere Screens scrollen. Auf einem breiteren Bildschirm in der Präsentation unter Options die Skalierung `Fit width` wählen. Die Einstellung hängt an der Seite, deshalb leert Teil 1 die Seite nur und löscht sie nie.
  - Der Prototyp muss nicht perfekt sein. Er dient zum Durchklicken, nicht als Vorlage. Was nicht klickbar ist, steht in der Notiz.
- **Keine leeren Spalten.** Eine Zeile zeigt nur die Frames, die es gibt. Fehlt ein Ist-Stand oder eine Variante, fällt die Spalte weg, statt als leerer Platzhalter Breite zu kosten.
- **Ist links** ist ein Klon (`clone()`) des aktuellen Frames aus Screens, umbenannt mit Datum. Das Original in Screens bleibt, wie es ist.
- **Vorschlag rechts** entsteht aus einem Klon des Ist-Frames im Haupt-Theme, an dem nur das geändert wird, was der Vorschlag ändert. Wird der Inhalt dadurch höher, bekommt der Frame `counterAxisSizingMode = 'AUTO'`, sonst schneidet die feste Höhe des Ist-Screens unten ab.
- **Neue Bausteine** für den Vorschlag liegen auf `Components` in einer eigenen Gruppe `Group · <Gruppe> Rework`, nicht in den normalen Gruppen.
- **Ende eines Vorschlags.** Wird er gebaut, wird der Screen in Screens aus der laufenden App neu abgeglichen, und die Vorschlagsseite wird gelöscht. Wird er verworfen, wird die Seite ebenfalls gelöscht. In beiden Fällen steht die Entscheidung im Dokument des Projekts, und die Rework-Bausteine wandern in ihre normale Gruppe oder werden mit 0× aufgeräumt.

### Layout: Rows mit Gap statt Positionieren

Jede Seite besteht aus **einer großen Auto Layout Hülle**, und alles darin ist in Zeilen und Spalten mit Gap angeordnet. Niemand setzt `x` und `y` von Hand. Ein neues Element wird in die passende Zeile oder Spalte eingefügt, und das Layout schiebt den Rest. So gibt es keine Überlappungen, keine Lücken zum Nachziehen und kein Umsortieren, wenn etwas dazukommt.

- **Die Hülle** heißt wie die Seite (`Foundations`, `Components`), ist vertikal, hat Padding und einen großen Gap. Ihre Kinder sind Abschnitte `Section · <Name>`, jeder mit Überschrift und Inhalt darunter.
- **Themes stehen nebeneinander in einer Zeile.** Auf `Foundations` hat der Abschnitt Farben eine Zeile mit einem Frame je Theme (`Hell`, `Dunkel`), jeder mit eigenem Modus. Ein neuer Abschnitt wie Schrift oder Abstände bekommt dieselbe Zeile mit denselben Frames. Ein drittes Theme ist ein dritter Frame in der Zeile.
- **Gleiche Struktur in allen Themes.** Die Frames eines Abschnitts entstehen aus einer Funktion oder einem Klon und unterscheiden sich nur im Modus. Dann liegt dasselbe an derselben Stelle, ohne dass jemand es prüft.
- **Wiederholte Dinge laufen in umbrechenden Zeilen** (`layoutWrap = 'WRAP'`, Gap für Zeilen und Spalten), nie in einem Raster aus festen Koordinaten.
- **Feste Breite nur an der Hülle oder an Frames, die eine Bildschirmgröße abbilden.** Alles andere ist `HUG` oder `FILL`.
- **Vor jedem Bericht per Skript prüfen** (ein `use_figma`-Lauf über die ganze Seite, Ergebnis als Liste von Node IDs, leer heißt bestanden):
  - Kein Container der Seitenstruktur hat `layoutMode = 'NONE'`, außer Frames, die eine Bildschirmgröße abbilden, und deren Inhalt. Ein Container ohne Auto Layout wird umgestellt, nicht von Hand ausgerichtet.
  - Container der Seitenstruktur (Hülle, Schritt, Zeile, Zustände, Paar) wachsen mit (`layoutSizingHorizontal` und `layoutSizingVertical` = `HUG`, nur die Hülle darf eine feste Breite haben) und schneiden nicht ab (`clipsContent = false`).
  - Kein Kind ragt über seinen Container hinaus: Für jeden Container liegen die `absoluteBoundingBox` aller sichtbaren Kinder innerhalb seiner eigenen. Ein abgeschnittener Zustand oder eine abgeschnittene Überschrift fällt sonst erst auf, wenn jemand herauszoomt.
  - Jede Zeile hat so viele Zustände, wie der Auftrag nennt. Steht in einer Zeile nur ein Zustand, obwohl mehrere da sein sollten, ist meist ein Container zu schmal oder ein Zustand woanders gelandet.
  Das Skript liegt im Projekt neben den anderen Figma-Skripten und läuft nach jedem Umbau, nicht nur beim ersten.
- Nur das, was wirklich frei stehen muss, hat eine Position, etwa Screens in einem Prototyp mit Verbindungen. Auch deren Zeile liegt in einer Section mit Gap.
- Standardfüllungen von Auto Layout Frames entfernen (`fills = []`), sonst scheint Weiß durch dunkle Frames.

### Visuelle Hierarchie in bestehenden Oberflächen

- Vor dem Umbau am Ist-Zustand Überschriften, Textkanten, Einzüge und Abstände ablesen. Beim Vorschlag diese Ordnung als Ausgangspunkt übernehmen. Ein neuer Inhalt bekommt den Platz und den Stil seiner Ebene.
- Gleichrangige Abschnitte haben dieselbe Kante und denselben Überschriftenstil. Ihre Titel sind auch ohne Icon oder Farbe als Überschriften erkennbar. Abschnittsinhalte beginnen an der Textkante des Abschnittstitels. Aufgeklappte Details beginnen an der Textkante ihrer Zeile. Hat die Zeile ein Icon, liegt es links von dieser Kante. Bündige Listen mit eigener Einrückung folgen der vorhandenen Listenkomponente.
- Zusammengehörige Zeilen stehen näher beieinander. Ein Abschnittswechsel bekommt mehr Abstand oder die Trennlinie aus dem Ist. Bei Platzdruck zuerst Wiederholungen kürzen und optionale Details zugeklappt lassen. Die Zugehörigkeit muss beim Überfliegen sichtbar bleiben.
- Ist und Vorschlag bei gleicher Breite und gleichem Zoom ansehen. Mit einer langen Beschriftung sowie ein- und ausgeklappt prüfen, ob man die Überschriften zuerst findet und Hinweis, Aktion und Detail der richtigen Zeile zuordnen kann.

## Wann etwas eine Component wird

Maßgeblich ist die **Häufigkeit**, gezählt über alle Screens **und** über andere Components. Ein Logo steckt in jeder Top bar und ist deshalb ein Atom, obwohl es auf keinem Screen mehrfach steht.

- **Ab drei Vorkommen immer** eine Component.
- **Bei zwei**, wenn beide gleich bleiben sollen.
- **Bei einem Vorkommen** nur, wenn es im Code eine eigene Komponente gibt oder es Marke ist (Logo).
- **Ein Screen in mehreren Themes** (falls es sie gibt) **zählt nicht als mehrere Vorkommen**, gehört aber in dieselbe Component. Eine Änderung wirkt dann auf alle Themes.
- **Gleicher Layer Name heißt nicht gleiche Component.** Ein Name kann 50 Mal im File stehen und 18 verschiedene Stile tragen. Erst entscheiden, welche Stile zusammengehören, dann die Component bauen.

Die Reihenfolge ist **Atoms, Composites, Screen parts, Screens**.

| Stufe | Was es ist | Beispiel |
|---|---|---|
| Atom | ein einzelnes Bedienelement oder eine Zeile | Button, Badge, Zeilen |
| Composite | besteht aus Atoms | Top bar, Seitenpanel |
| Screen part | großes Panel eines Screens, in allen Themes gleich | Modul Bibliothek, Haupttabelle |
| Screen | nur Instanzen plus freier Inhalt wie eine Szene | |

## Component anlegen

- **Zuerst die Gruppe wählen**, den Namen als `Gruppe/Name` vergeben und eine Zelle mit Beschriftung „Name · N×“ anlegen.
- **Aus einem vorhandenen Frame klonen** und mit `figma.createComponentFromNode` umwandeln. Das behält Variablen, Schrift und Look.
- **Texte als TEXT Property**, Name wie im Code (`Label`, `Title`). Standardtexte sind neutral („Label“), weil alle Varianten einer Component denselben Standardtext teilen. Text Knoten mit Property stehen auf `textAutoResize = WIDTH_AND_HEIGHT`.
- **Zustände als Variants** im Format `Property=Value` (`Type=primary, State=disabled`). Mehr als etwa 30 Kombinationen werden geteilt.
- **Optionale Teile als BOOLEAN**, **austauschbare als INSTANCE_SWAP**, **freier Inhalt als Slot** (`component.createSlot()`).
- **Alles an Variablen binden: Farben, Abstände und Radien.** Keine Hex Werte, keine festen Pixel bei `padding*`, `itemSpacing`, `counterAxisSpacing` und `cornerRadius`, wo es Variablen gibt. Zwischenwerte wie 11, 14 oder 22 px entstehen beim schnellen Nachziehen und sind der häufigste Grund für „die Abstände passen nicht“. Abweichungen pro Kunde oder Kontext sind Overrides auf der Instanz.
- **Gleiches Padding an allen vier Seiten** bei Containern wie Karte, Drawer, Modal und Seite. Ungleich nur, wo es inhaltlich Sinn ergibt: einzeilige Inputs, Buttons, Pills, Toolbars, Tabellenzeilen.
- **Karten in einer Reihe sind gleich hoch** (`layoutSizingVertical = 'FILL'`). Ein Icon neben mehrzeiligem Text steht auf der Titelzeile.
- **Trennlinien als Border mit fester Richtung, nicht als 1 px Rechteck** in einem Auto Layout mit Gap, weil dort der Gap doppelt steht und Doppellinien entstehen (das prüft `scripts/token-audit.js`). Jede Grenze trägt genau eine Linie: zwischen Geschwistern `border-top` ab dem zweiten Element (`divide-y`), an festen Kopfzonen (PageHeader, Panel-Kopf, Tabellenkopf, Tab-Leiste) `border-bottom`, an Fußzeilen `border-top`. Eine aufgeklappte Zeile und ihr Detailblock sind eine Einheit ohne Linie dazwischen, und die letzte Zeile einer umrahmten Karte hat keinen unteren Rand, weil die Karte ihn schon zieht. Auswahlringe mit `strokeAlign = 'INSIDE'`, damit der Elternrahmen sie nicht abschneidet.
- Keine Karte in der Karte, sofern der Projekt Skill nichts anderes sagt.
- Danach die Zähler der Zellen neu zählen (Instanzen im File ohne die, die in anderen Instanzen stecken).

## Neue Screens anlegen

Das gilt nur für Screens, die die App heute so zeigt. Eine Designänderung ist ein Vorschlag und gehört auf eine Vorschlagsseite.

1. Den neuen Screen als Zustand in die Zeile seines Reiters einfügen, im passenden Flow-Schritt (siehe „Die Seite Screens“), im Haupt-Theme anlegen und aus variablengebundenen Instanzen zusammenbauen.
2. Andere Themes entstehen wie unter „Die Seite Screens“ beschrieben aus dem Modus, nie als Nachbau von Hand.
3. Name `Bereich · Zustand`, in allen Themes gleich. Größe nach dem Projekt, sonst 1440 × 1024, außer der Inhalt braucht mehr.
4. **Hat sich die App geändert**, wird der Frame in Screens an Ort und Stelle neu abgeglichen. Ein reiner Umbau auf Components ohne Designänderung darf in place passieren, wenn er pixelgenau geprüft ist.
5. **Werte sind Beispiele.** In Figma geht es um Design: Aufbau, Hierarchie, Zustände und Texte. Zahlen, Namen und Daten müssen plausibel und innerhalb eines Screens stimmig sein, etwa ein Score, der zu seinem Status passt. Sie müssen nicht aus echten Daten gerechnet oder später nachgezogen werden. Ob die Rechnung stimmt, prüfen Playground, Tests und die App.

## Arbeitsweise mit `use_figma`

Vor dem ersten eigenen `use_figma`-Skript `references/plugin-api-pitfalls.md` lesen. Dort stehen die Fallen der Plugin API, die `figma-use` nicht nennt, etwa was `clone()`, `resize()` und `combineAsVariants` nebenbei tun.

Bei einer Feedbackrunde mit vielen Punkten schaust du dir die betroffenen Seiten und den Code zuerst selbst an. Danach bekommt jedes Problem einen eigenen Subagenten mit gemeinsamer Brief-Datei, in der Wortwahl, Kennzahlen und Status-Vokabular vorab festgelegt sind und jeder Agent eigene Zeilen oder Abschnitte bekommt, damit parallele Agenten gleich benennen und sich nicht überschreiben. Die Ergebnisse prüfst du per Screenshot, Querschnittliches wie Zähler, `0×`-Bausteine, Übersicht und Skill räumst du selbst auf. Kennzahlen, die in allen Zeilen stehen, prüfst du am Ende erneut, weil andere Agenten Zeilen klonen.

## Pixelgenaue Prüfung

Bei jedem Umbau ohne Designänderung: vorher und nachher je Section ein Screenshot in voller Auflösung (`get_screenshot` mit `maxDimension` 7000), dann

```
python3 -I <skill>/scripts/pixel-diff.py vorher.png nachher.png --tolerance 2
```

aus einem anderen Verzeichnis als dem der Bilder. Exit 0 heißt gleich, 1 heißt Unterschied (`box` zeigt die Stelle), 2 ist ein Fehler. Das Skript nutzt `sips` und läuft deshalb nur auf macOS.

Die Struktur lässt sich vorher prüfen: Knoten mit gleichem Namen und gleicher tiefer Signatur (Größen, Layout, Füllungen mit Variablen IDs, Text) sind sicher dieselbe Component.

## Figma und Code

Namen und Properties einer Figma Component entsprechen dem Namen und den Props der Komponente im Code (`Type` in Figma, `type` im Code). Die Tabelle der Zuordnung pflegt der Projekt Skill.

- **Neue Figma Component ohne Code Pendant** kommt als „Lücke“ in den Projekt Skill. Der nächste Code Task baut sie mit denselben Property Namen.
- **Screen parts** haben meist keine eigene Code Komponente. Ihre Zuordnung gehört zu Code Connect.
- **Code Connect:** vorher mit `whoami` prüfen, ob der Plan es erlaubt. Dann mit `figma-code-connect` arbeiten.
- **Figma nach Code:** `get_design_context` liefert eine Referenz, keinen fertigen Code. Vorhandene Komponenten und Tokens des Projekts wiederverwenden.
- **Neue UI:** Erst in Figma entwerfen, dann bauen, sofern das Projekt es so festlegt.
- **Figma ist für UI, nicht für alles.** Bau und Abnahme in Figma gelten für echte UI Änderungen: Aufbau, Komponenten, Zustände, Design Änderungen. Illustrationen, Szenen, Figuren, Animationen und Bewegung entstehen im Code und werden in der App geprüft. Verlangt ein Plan dafür eine Figma Abnahme, sag, dass es keine UI Änderung ist, und prüf in der App.
- **Gebaute UI gegen Figma prüfen:** Jeden Zustand mit dem passenden Frame vergleichen (zu, aufgeklappt, leer, mobil), nicht nur den Ausgangszustand. Grüne Tests und Screenshots des geschlossenen Zustands belegen das nicht. Nicht angesehene Zustände nennst du im Bericht.

## Projekt Skill anlegen

Hat ein Projekt ein Figma File, aber keinen Projekt Skill, entsteht einer (`project-figma`). Er enthält nur, was dieses File betrifft:

- File Key, Seiten und die IDs der Sections
- Abweichungen vom Aufbau oben und eigene Gruppen
- die Tabelle Figma Component zu Code Komponente, dazu die Lücken
- Skripte und Regeln für Sonderfälle des Projekts (Grundrisse, Szenen)
- Offenes, mit Datum

Er verweist am Anfang auf `figma-workflow` und wiederholt dessen Regeln nicht.

## Bevor du „fertig“ sagst

1. Jedes wiederkehrende Element ist eine Instanz, keine Kopie.
2. `Screens` und die Vorschlagsseiten folgen „Die Seite Screens“ und „Vorschlagsseiten“, und jede Seite in einem anderen Theme ist frisch erzeugt.
3. Texte sind Properties mit Text Style, Farben, Abstände und Radien Variablen. Prüf das mit `scripts/token-audit.js` über `use_figma` für `Components` und die bearbeitete Seite (`TARGET_PAGE`, `MODE = 'audit'`). Das Skript liest die Spacing- und Radius-Variablen der Datei selbst aus und zählt lose Abstände, Radien und Text Styles, doppelte Abstände durch Trennrechtecke, zu enge Kartenlisten, ungleiches Container-Padding und abgeschnittene Ringe. Bei Funden mit `MODE = 'fix'` an die nächste Variable binden, danach erneut prüfen und das Ergebnis am Screenshot ansehen.
4. Keine Streuner auf den Seiten, keine temporären Frames.
5. Die Zähler der Components stimmen.
6. Ein Umbau ohne Designänderung ist pixelgleich geprüft.
7. Bei einem klickbaren Prototyp ist jede Verknüpfung durchgeklickt. Wenn du es nicht getan hast, schreibst du das hin und nennst den Prototyp nicht komplett.
8. Beschriftungen und Skalen stehen in der richtigen Richtung (grob zu fein, klein zu groß), und leere Zellen oder Striche in Zeilen sind gewollt. Meldet der Nutzer einen Fehler erneut, prüfst du zuerst genau den Node, den er meint, und nicht deinen letzten Stand.
