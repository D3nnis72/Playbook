---
name: excel-workflow
description: Use when reading, inspecting, validating, editing, or generating .xlsx or .xlsm Excel workbooks, exporting CSV or Excel files that another system or Excel will import, streaming large spreadsheet extracts, automating Microsoft Excel with xlwings on macOS, or rebuilding review workbooks with formulas, hyperlinks, and manual input columns.
---

# Excel Workflow

Dieser Skill regelt projektübergreifend, wie Arbeitsmappen (`.xlsx`, `.xlsm`) gelesen, geprüft, geändert und neu erzeugt werden. Wenn ein Projekt einen eigenen Excel- oder Dokumentations-Skill besitzt, definiert dieser nur die fachlichen Felder, Dateipfade, Schlüsselfelder und expliziten Ausnahmefreigaben des Projekts und verweist für Technik und Sicherheitsregeln hierher.

## 1. Den passenden Weg wählen

Nicht jede Aufgabe mit `openpyxl` oder `pandas` erschlagen. Vor dem ersten Zugriff anhand von Dateigröße, Formeln und offenem Desktop-Excel entscheiden:

```dot
digraph excel_choice {
    rankdir=TB;
    node [shape=box];
    "Aufgabe mit .xlsx / .xlsm" -> "Nur lesen oder auch schreiben?";
    "Nur lesen oder auch schreiben?" -> "Große Datei (>5 MB / tausende Zeilen)\noder gezielter Spaltenauszug?" [label="Nur lesen"];
    "Große Datei (>5 MB / tausende Zeilen)\noder gezielter Spaltenauszug?" -> "ZIP-Streaming\n(scripts/xlsx_stream.py)" [label="ja"];
    "Große Datei (>5 MB / tausende Zeilen)\noder gezielter Spaltenauszug?" -> "openpyxl\n(Zwei-Pass bei Formeln)" [label="nein, Struktur/Formeln"];
    "Nur lesen oder auch schreiben?" -> "Kompletter Neubau einer\ngestalteten Liefermappe?" [label="Schreiben / Erzeugen"];
    "Kompletter Neubau einer\ngestalteten Liefermappe?" -> "@oai/artifact-tool (Codex)\noder openpyxl + Recalc" [label="ja"];
    "Kompletter Neubau einer\ngestalteten Liefermappe?" -> "Muss Excel live rechnen, native Kopien/Bilder\nexportieren oder hat der Nutzer die Datei offen?" [label="Bestehende Datei ändern"];
    "Muss Excel live rechnen, native Kopien/Bilder\nexportieren oder hat der Nutzer die Datei offen?" -> "xlwings + natives Excel\n(references/xlwings-macos.md)" [label="ja"];
    "Muss Excel live rechnen, native Kopien/Bilder\nexportieren oder hat der Nutzer die Datei offen?" -> "openpyxl (data_only=False)\nauf gesicherter Kopie" [label="nein, reine Zellwerte"];
}
```

| Fall | Werkzeug | Warum und wie |
| --- | --- | --- |
| **Große Dateien lesen oder ausgewählte Spalten extrahieren** | [scripts/xlsx_stream.py](scripts/xlsx_stream.py) | Liest `xl/workbook.xml`, `xl/sharedStrings.xml` und das Zielblatt in 4-MB-Chunks direkt aus dem ZIP-Archiv (`sheets`, `headers`, `stream`, `inputs`). Verbraucht kaum RAM, ist um Größenordnungen schneller als `openpyxl` und prüft vorher/nachher `(st_size, st_mtime_ns)` auf Unverändertheit der Quelle. `pandas.read_excel` und `openpyxl` im `read_only`-Modus parsen dagegen jede Zelle bis zur Zielspalte als Python-Objekt, und Zusatz-Engines wie `calamine` fehlen oft. |
| **Struktur, Formeln, Validierungen und Werte ohne laufendes Excel prüfen** | `openpyxl` (`data_only=False` und `data_only=True`) oder OOXML-Prüfung | Zwei Ladevorgänge nutzen: `data_only=False` für Formeln, `data_only=True` für gecachte Werte. Eine mit `data_only=True` geöffnete Mappe nie speichern, weil das alle Formeln löscht. Siehe [builders-and-ooxml.md](references/builders-and-ooxml.md). |
| **Neue Liefer- oder Review-Arbeitsmappe mit Tabellen, Formeln und Vorschau erzeugen** | `@oai/artifact-tool` (in der Codex-Laufzeit) oder `openpyxl` mit anschließendem Recalc | `@oai/artifact-tool` berechnet Formeln über `wb.recalculate()` und rendert PNGs über `wb.render()`. Nach `openpyxl` immer neu berechnen, weil es beim Speichern alle gecachten Formelwerte löscht und jede Vorschau oder ein Lesen mit `data_only=True` sonst überall `None` zeigt. Relative Hyperlinks danach per OOXML ergänzen und `${target}.inspect.ndjson` löschen. Siehe [builders-and-ooxml.md](references/builders-and-ooxml.md). |
| **Bestehende Mappe mit Live-Formeln, Dashboard, nativen Zeilenkopien oder bei geöffnetem Excel ändern** | `xlwings` und Microsoft Excel | Auf macOS über Launch Services (`open -g` bzw. ausgeblendet `open -g -j`) öffnen, nur betroffene Blätter berechnen und Zwischenablage bei `copy()` / `copy_picture()` schützen. Siehe [xlwings-macos.md](references/xlwings-macos.md). |

## 2. Regeln vor, während und nach dem Schreiben

### Regel 1: Offene Dateien, Sperren und `Saved`-Zustand vorab prüfen
* Vor jedem Schreib- oder Rebuild-Auftrag prüfen, ob eine Sperrdatei `~$<Dateiname>.xlsx` existiert und ob Microsoft Excel läuft.
* Läuft Excel, über `Path(book.fullname).resolve() == target.resolve()` prüfen, ob die Zieldatei in genau dieser einen Instanz offen ist. Mehrere Excel-Instanzen, eine mehrfach geöffnete Datei, Schreibschutz (`read_only`) oder eine `~$`-Sperrdatei ohne zugeordnetes offenes Workbook in dieser Instanz stoppen den Lauf sofort. Eine `~$`-Sperrdatei nie löschen, weil sie zu einer anderen Sitzung gehören kann.
* Ist die Zieldatei in Excel offen und hat ungespeicherte Änderungen (`saved == False`), sofort anhalten und den Zustand erhalten. Kein `book.save()`, weil es die ungespeicherten Änderungen des Nutzers ungeprüft mitspeichert oder seinen Stand überschreibt. Erst `book.api.saved.get()` und die Live-Werte gegen das Backup prüfen und bei bereits offener Datei auf einer Kopie proben. Den `Saved`-Schalter nie manuell umlegen, weil das ungespeicherte Arbeit des Nutzers verdeckt. Ausnahme ist nur eine im Projekt-Skill ausdrücklich dokumentierte Schließfreigabe für feste Projektdateien.
* Andere offene Arbeitsmappen des Nutzers bleiben unangetastet offen. Globale Excel-Einstellungen wie `app.calculation` nicht für eine Probe umstellen, solange Nutzermappen offen sind, und nur die Zielblätter über `book.app.api.calculate(sheet.used_range.api)` berechnen, weil `app.calculate()` alle offenen Nutzermappen neu berechnet und sie als ungespeichert markiert.

### Regel 2: Original nie ohne Sicherung überschreiben und bei Risiko erst proben
* Vor jeder Änderung am Original eine unveränderte Sicherungskopie anlegen und per SHA-256 bestätigen (`sha256(backup) == sha256(source)`).
* Ist die Zieldatei bereits in Excel geöffnet oder ändert der Auftrag Struktur, Spalten, Zeilenbestand oder Formatierungsregeln, wird die Änderung zuerst auf einer Wegwerfkopie (`DISPOSABLE-...xlsx`) erprobt und geprüft.
* Bei einem Neubau wird die Datei zuerst in einem Staging-Verzeichnis erzeugt und geprüft. Erst wenn alle Prüfungen bestanden sind und sich weder der SHA-256-Hash der Eingabedaten noch der Hash der Zieldatei seit Laufbeginn verändert hat, wird die fertige Datei auf den Zielpfad kopiert.
* Schlägt ein Schritt fehl, bleiben Original, Sicherung, Probe und Fehlerbericht für die Diagnose erhalten. Keinen ungeprüften Rollback durchführen und keinen Erfolg melden.

### Regel 3: Formeln, Struktur und manuelle Reviewspalten erhalten
* Zum schnellen Prüfen von Blättern, Kopfzeilen, großen Spaltenauszügen und bestehenden manuellen Eingaben (Dropdowns, Status, Notizen) direkt `scripts/xlsx_stream.py` auf der `.xlsx`-Datei nutzen (oder `iter_selected_rows` / `read_keyed_inputs` in Python importieren):
  ```bash
  # Blätter und Kopfzeile prüfen
  python3 -I <pfad-zum-skill>/scripts/xlsx_stream.py sheets workbook.xlsx
  python3 -I <pfad-zum-skill>/scripts/xlsx_stream.py headers workbook.xlsx --sheet "Raw data" --header-row 3

  # Ausgewählte Spalten einer großen Datei als NDJSON streamen
  python3 -I <pfad-zum-skill>/scripts/xlsx_stream.py stream workbook.xlsx --sheet "Raw data" --header-row 3 --cols '{"C":"code","I":"description","P":"spend"}'

  # Manuelle Reviewspalten vor einem Rebuild anhand eines stabilen Schlüssels sichern
  python3 -I <pfad-zum-skill>/scripts/xlsx_stream.py inputs workbook.xlsx --sheet "Sheet1" --key "Supplier Number" --fields "Review Status,Approval,Notes" --header-row 7
  ```
* Vor einem Rebuild einer Review-Arbeitsmappe die bestehenden manuellen Eingabespalten aus der Zieldatei auslesen. Vorbereitete JSON- oder CSV-Stände reichen als alleinige Quelle nicht, wenn das Workbook seitdem manuell bearbeitet worden sein kann.
* Bestehende Formeln, ausgeblendete Hilfsspalten, Datenvalidierungen (`dataValidation`), bedingte Formatierungen, Tabellenbereiche (`tableParts`) und Hyperlinks erhalten. Keine Formelzellen durch berechnete Festwerte überschreiben.

### Regel 4: Nach dem Schreiben Zeilenzahl, Summen und Live-Reaktion abgleichen
* **Zeilenzahl und Schlüssel:** Prüfen, dass die Anzahl der Datensätze und die Menge der eindeutigen Schlüssel mit der Quelle übereinstimmen und alle nicht geänderten Felder pro Schlüssel unverändert geblieben sind.
* **Summen und Kennzahlen:** Berechnete Summenzellen in Tabellen und auf Overview- oder Dashboard-Blättern gegen die unabhängig aus den Quelldaten berechnete Summe abgleichen.
* **Formel-Fehler:** Gesamte Mappe nach der Neuberechnung auf `#REF!`, `#DIV/0!`, `#VALUE!`, `#NAME?`, `#N/A`, `#NUM!`, `#NULL!`, `#SPILL!` und `#CALC!` prüfen.
* **Live-Formel-Probe bei neuen oder umgebauten Formeln:** Eine Eingabezelle (etwa einen Betrag oder ein Review-Dropdown) probeweise ändern, neu berechnen, prüfen, dass sich abhängige Summen und `COUNTIF`/`SUMIFS`-Zähler um genau den erwarteten Wert bewegen, den Originalwert wiederherstellen, erneut berechnen und die exakte Wiederherstellung bestätigen.

### Regel 5: Ergebnis per Vorschau oder erneutem Lesen prüfen und ehrlich berichten
* Nach dem Speichern das Ergebnis durch erneutes Einlesen der gespeicherten Datei und, wo eine Render- oder Excel-Umgebung verfügbar ist, über PNG-Vorschauen der betroffenen Bereiche (`wb.render()` oder `Range.copy_picture()`) prüfen.
* In den Vorschauen auf abgeschnittenen Text, Zeilenhöhen, Spaltenbreiten, Zahlen- und Datumsformate, Statusfarben und versehentliche Durchstreichungen (aus Excels manuellem Berechnungsmodus) achten.
* **Bildexport ist nicht gleich Bildprüfung:** Ein erfolgreicher Export heißt nur, dass eine Datei geschrieben wurde. Im Bericht klar trennen, ob Bilder nur erzeugt oder tatsächlich gelesen und auf Textabschnitt, Farben und Zahlenformate geprüft wurden.
* **Exporte gegen ihren Verbraucher prüfen:** Eine CSV- oder Excel-Datei, die ein anderes System importiert oder jemand in Excel öffnet, vor der Übergabe gegen dieses Ziel prüfen: Größen- und Zeilenlimit des Uploads, die erwarteten Spalten und ihr Mapping (beim Nutzer oder in der Importvorlage nachsehen, nicht raten), Trennzeichen und Encoding. Excel fasst höchstens 32.767 Zeichen pro Zelle und 1.048.576 Zeilen pro Blatt; längere Inhalte werden beim Öffnen abgeschnitten oder verschieben die Zeilen. Die längste Zelle und die Zeilenzahl deshalb messen und im Bericht nennen.
* **Nur bestandene Prüfungen melden:** Konnte eine Prüfung mangels laufendem Excel oder fehlender Vorschau nicht durchgeführt werden, diese Grenze im Abschlussbericht ausdrücklich offen benennen.

## 3. Zusammenspiel mit Projekt-Skills

Ein Projekt-Skill (etwa `project-excel` oder der Excel-Abschnitt in einem Projekt-DocDriven-Skill) wiederholt diese Grundregeln nicht, sondern verweist am Anfang auf `excel-workflow` und regelt nur:
1. Feste Dateipfade, virtuelle Umgebungen und vorhandene Projekt-CLIs (wie `tracker_edit.py` oder Build-Skripte).
2. Tabellenstruktur, Pflichtfelder, Datums- und Statuskonventionen sowie die stabilen Schlüssel für manuelle Reviewspalten.
3. Ausdrücklich vom Nutzer erteilte Ausnahmefreigaben für bestimmte Projektdateien (zum Beispiel das Schließen fester Tracker ohne Rückfrage).
