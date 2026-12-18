# Fallen der Plugin API in `use_figma`

Ergänzt `figma-use` um Verhalten, das beim Bauen Zeit kostet, wenn man es nicht kennt.

## Aufrufe

- Ein fehlgeschlagener `use_figma` Aufruf wird komplett zurückgerollt. Fehler beheben und neu starten, nichts aufräumen.
- Ein `use_figma` nach dem anderen, pro Aufruf höchstens ein Seitenwechsel. Jede erzeugte Node ID zurückgeben.
- Aufrufe haben eine Größengrenze, deshalb Skripte und mitgegebene Daten kompakt halten.

## Knoten verschieben, klonen, ersetzen

- `clone()` auf einem verschachtelten Knoten legt die Kopie auf die Seite. Danach immer `appendChild` ins Ziel, und am Ende prüfen, dass die Seite keine Streuner hat.
- Knoten lassen sich per `appendChild` zwischen Seiten verschieben, die ID bleibt.
- `combineAsVariants` verlangt, dass Varianten und Ziel auf derselben Seite liegen. Auf der aktuellen Seite kombinieren, das Set danach mit `appendChild` auf die andere Seite verschieben.
- Beim Ersetzen eines Knotens in einem Auto Layout die Layout Eigenschaften mitnehmen: `layoutPositioning` (Hintergründe sind `ABSOLUTE`), `layoutSizing*`, `layoutGrow`, `layoutAlign`. Texte vor dem Entfernen des alten Knotens lesen.
- `resize()` setzt die Größenmodi auf FIXED zurück. Erst `resize`, dann `layoutSizing*`. Ein Main aus einem verschachtelten Klon kann FILL tragen und gehört auf HUG.
- Vektorgrafik aus Code gelingt über `figma.createNodeFromSvg(svg)`. Das Ergebnis ist flach und braucht danach `appendChild` an die richtige Stelle.

## Instanzen und Components

- Knoten in einer Instanz lassen sich nicht löschen. Ausblenden (`visible = false`) oder ein BOOLEAN nutzen. Sie lassen sich auch nicht drehen (`relativeTransform` und `rotation` sind keine Overrides). Dafür eine abgekoppelte Kopie neben die Instanz setzen und das Original ausblenden.
- Text einer Instanz mit `setProperties`. Vorher die Schrift laden, der Style mit Leerzeichen (`Semi Bold`).
- Icon Farbe in Components: Eine Farbe, die als Override auf den Linien eines Icons liegt, geht beim Instance Swap verloren, sobald das neue Icon andere Linien hat. Besser bindet jedes Icon seinen Strich an eine Variable einer eigenen Collection mit einem Modus je Farbe, und die Component setzt den Modus auf sich selbst (`setExplicitVariableModeForCollection`). Das ist die Entsprechung zu `currentColor`.
- Standardwerte teilen alle Varianten: BOOLEAN und TEXT Properties haben einen Standardwert für das ganze Set. Eine Variante, die abweichen soll (Icon immer sichtbar bei Größe `icon`), verknüpft die Property nicht und setzt den Zustand fest.
