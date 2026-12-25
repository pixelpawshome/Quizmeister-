# Quizmeister-
Digitale Version des Quizmeister-Kartenspiels.

## Spielregeln für die technische Weiterentwicklung

- Quizmeister ist für den kleinen Familienkreis ausgelegt. Bei einem Verbindungsabbruch wartet die Runde auf die betroffene Person. Sie bleibt in der Runde und kann nach der Wiederverbindung mit demselben Spielstand weiterspielen. Es gibt keine automatische Entfernung und keine erzwungene Abgabe.
- Buchstabe und Kategorie dürfen im laufenden Spielschritt neu gezogen werden. Liegen bereits Antworten vor, ist vorher eine Bestätigung erforderlich. Ein erfolgreiches Neuziehen setzt die Abgaben dieses Schritts zurück. Abgaben zur vorherigen Aufgabenstellung werden verworfen. Antworten aus abgeschlossenen Schritten bleiben erhalten.
- Das Zeitlimit bleibt optional. Sobald ein Verbindungsabbruch für eine aktive Person erkannt wird, hält die Spielleitung die verbleibende Zeit für alle fest. Wenn alle aktiven Personen wieder verbunden sind, läuft der gemeinsame Countdown mit derselben Restzeit weiter.

## Einstellungen und Kombinationshistorie

- Die Spielleitung wählt im Warteraum und nach der Auswertung 3, 5, 7 oder 10 Begriffe und ein Zeitlimit pro Begriff. Möglich sind Aus, 15, 30, 45, 60, 90 oder 120 Sekunden. Vorgabe sind fünf Begriffe ohne Zeitlimit. Alle sehen dieselben Einstellungen.
- Jede Runde verwendet unterschiedliche Kategorien. Buchstaben werden möglichst abwechslungsreich gezogen. Ein Paar aus Kategorie und Buchstabe wird erst nach Abschluss des Spielschritts in die Partiehistorie eingetragen. Neuziehungen prüfen dieselbe Historie. Punkte zurücksetzen erhält sie. Ein neu erstellter Raum beginnt mit einer leeren Historie. Aus alten Speicherständen lassen sich nur die abgeschlossenen Schritte der dort gespeicherten Runde übernehmen.
- Reicht die Begriffsliste für eine Fünferrunde wegen weniger als fünf unterschiedlicher eigener Begriffe nicht aus, verwendet Quizmeister wie bisher die Standardliste und zeigt einen Hinweis. Reichen die zulässigen Kategorien oder Kombinationen auch damit nicht aus, bleibt der bisherige Spielstand erhalten. Die Spielleitung kann kürzer spielen oder die Begriffsliste ergänzen.

## Countdown und Verbindung

- Die Spielleitung entscheidet anhand einer gemeinsamen Frist über den Ablauf. Gastgeräte zeigen eine laufend abgeglichene Schätzung der Restzeit an. Netzwerkverzögerungen können die Anzeige kurzzeitig verschieben. Bleiben die Aktualisierungen der Spielleitung aus, hält der Gast seine Anzeige an. Die letzten zehn Sekunden werden hervorgehoben.
- Bei aktivem Zeitlimit gehen Eingabeentwürfe an die Spielleitung. Beim Ablauf zählt der letzte dort eingetroffene Entwurf, falls noch keine manuelle Abgabe vorliegt. Eine leere oder ausbleibende Eingabe zählt als unbeantwortet. Ein Entwurf, der das Gerät vor dem Ablauf nicht verlassen hat, ist der Spielleitung unbekannt. Entwürfe werden im lokalen Spielstand der Spielleitung gespeichert und sind kein Bestandteil der an Gäste verteilten Momentaufnahme.
- Aktive Gäste senden etwa alle zwei Sekunden ein Lebenszeichen. Nach acht Sekunden ohne Lebenszeichen pausiert die Spielleitung die Zeit. Einen eigenen MQTT-Verbindungsverlust berücksichtigt sie beim Verbindungsereignis. Ein Ausfall unmittelbar vor Ablauf kann vor Ende dieser Erkennungsfrist unbemerkt bleiben. Hintergrund-Tabs und Smartphone-Standby können Lebenszeichen verzögern und dadurch auch bei technisch noch bestehender Verbindung eine Pause auslösen. Wenn der Browser der Spielleitung eingefroren ist, kann er erst nach dem Aufwachen reagieren. Beim lokalen Fortsetzen gilt die zuletzt gespeicherte Restzeit. Alle Geräte sollten dieselbe App-Version laden.

## Raum und Einladungen

- Ein Einladungslink enthält die Adresse der App und nur den Raumcode als Parameter. Er füllt den Code vor und öffnet die Namenseingabe. Kopieren ist über die Zwischenablage oder das sichtbare Linkfeld möglich. Die native Teilen-Funktion hängt von Browser und Gerät ab. Ein Einladungslink setzt voraus, dass die App-Adresse für das andere Gerät erreichbar ist.
- Während der Runde zeigt der Wartestatus die empfangenen Abgaben, offene Antworten, erkannte Verbindungsabbrüche und bewusste Austritte. Ein pausierter Countdown zeigt den Grund an. Die Spielleitung sendet den Gästen die Antworten des laufenden Schritts erst nach dessen Abschluss.
- Ein bestätigter Austritt entfernt einen Gast im Warteraum aus der Liste. Scheidet eine aktive Person während der Runde aus, kann die Spielleitung auf ihre Rückkehr warten oder die Runde nach Bestätigung ohne Punktevergabe abbrechen. Bereits vergebene Punkte und die Historie abgeschlossener Kombinationen bleiben erhalten. Ein Austritt muss von der Spielleitung bestätigt werden. Bei fehlender Verbindung kann der Gast den Versuch nach Wiederverbindung wiederholen.
- Die Spielleitung kann den Raum nach Bestätigung für alle beenden. Die Nachricht zum Raumende ersetzt den beim Broker gespeicherten Spielstand und wird auch Gästen bei der Wiederverbindung zugestellt, solange der Broker sie vorhält. Der lokale Fortsetzungspunkt wird nach Bestätigung des Brokers entfernt. Bei einem bloßen Tab-Schließen oder einer unterbrochenen Verbindung bleibt der bisherige Raum fortsetzbar. Eine Übergabe der Spielleitung ist mit der Browser-Architektur nicht vorgesehen.
- Der Raumcode dient zur Zuordnung von Nachrichten. Er stellt keine Zugriffskontrolle für den öffentlichen Broker dar. Die Spielleitung benötigt zum zuverlässigen Beenden eine Broker-Verbindung. Ein zufällig erneut verwendeter Raumcode kann die gespeicherte Meldung zum Raumende ersetzen.
- Unter **Einstellungen** kann die Spielleitung die Punkte nach Bestätigung zurücksetzen. Die Kombinationshistorie bleibt erhalten. Die Begriffsverwaltung ist weiterhin im Warteraum und zwischen ausgewerteten Runden verfügbar.

## Automatisierte Tests

`node tests/multiplayer.cjs` prüft die Spielregeln mit einem simulierten MQTT-Broker im Speicher.

## Spielansicht und Auswertung

- Die Pfeile folgen der tatsächlichen Reihenfolge der aktiven Personen. Initialen und Namen kennzeichnen die Plätze, der eigene Platz ist hervorgehoben. Direkt am Eingabefeld steht, von wem der Zettel kam und an wen er weitergeht. Der Papierbereich animiert nur bei einem tatsächlichen Zettelwechsel. Die Systemeinstellung für reduzierte Bewegung gilt für Zettelwechsel und Gewinnerdarstellung.
- Die Fortschrittsleiste zeigt für jede Aufgabe ein Segment. Countdown und Wartestatus werden getrennt von der Eingabe aktualisiert. Der genaue Pausengrund steht im Wartestatus.
- Die Auswertung nennt gültige, ungültige und unbeantwortete Aufgaben zusätzlich zu den Symbolen. Die Spielleitung kann die Gültigkeit über native Schaltflächen mit Tab und Enter oder Leertaste ändern. Die Gesamtübersicht ist auch auf schmalen Geräten horizontal scrollbar und zeigt pro Zettel die Anzahl gültiger Antworten. Alle Gewinner erscheinen gleichwertig mit ihrer gültigen Gesamtzahl und dem tatsächlich erhaltenen Punkt.

## Manuelle Prüfung

Verwende eine lokale App-Kopie mit einem isolierten MQTT-Testbroker und zwei getrennten Browserprofilen oder Geräten.

1. Spiele eine Runde mit 3 und eine mit 10 Begriffen. Prüfe die Reihenfolge der Zettel, die Auswertung auf dem Smartphone und mehrere gültige Gewinner.
2. Starte mit 15 Sekunden. Tippe auf einem Gerät einen Entwurf ohne manuelle Abgabe und lasse das andere Feld leer. Prüfe den Übergang, die zwei Wertungen und die farbliche Hervorhebung der letzten zehn Sekunden. Wiederhole den Versuch mit vorheriger manueller Abgabe und einem Neuziehen.
3. Trenne während einer 30-Sekunden-Aufgabe das Gastgerät und warte auf die Pause. Verbinde es erneut. Wiederhole den Test mit Smartphone-Standby und danach mit einer neu geladenen Spielleitung über **Letzten Raum fortsetzen**.
4. Ziehe einen Begriff während des Spiels neu. Setze nach der Auswertung die Punkte zurück und spiele im selben Raum weiter. Prüfe, dass die abgeschlossenen Paare ausgeschlossen bleiben und eine verworfene Aufgabe weiterhin zulässig ist.
5. Kopiere die Einladung und öffne sie auf einem zweiten Gerät. Prüfe den vorausgefüllten Code, die Namenseingabe und auf einem unterstützten Smartphone die Teilen-Funktion.
6. Vergleiche einen Netzabbruch mit **Raum verlassen**. Prüfe Wartestatus, Pause und Rückkehr. Wiederhole den bewussten Austritt und brich die Runde ohne Punktevergabe ab. Beende danach den Raum, während ein Gast getrennt ist. Bei seiner Wiederverbindung soll die Meldung zum Raumende erscheinen.
7. Prüfe die Spielansicht zu zweit und mit fünf Personen bei 320, 390 und mindestens 1024 Pixel Breite. Verwende lange Namen und Kategorien. Tippe während des Countdowns, markiere einen Teil des Entwurfs und lasse eine andere Person abgeben. Prüfe anschließend Fokus, Textauswahl und Scrollposition.
8. Bewerte in einer Zehnerrunde per Tab und Enter oder Leertaste. Scrolle die Gesamtübersicht horizontal und ändere eine Bewertung. Prüfe die feste Begriffsspalte, die unveränderte Scrollposition und die aktualisierten Anzahlen auf beiden Geräten.
9. Prüfe mit aktivierter und deaktivierter Systemoption für reduzierte Bewegung einen Zettelwechsel, ein Neuziehen und eine Runde mit mehreren Gewinnern. Die Gewinneranimation soll beim Blättern in der Auswertung nicht erneut laufen. Wiederhole die Sichtprüfung mit dunklem Farbschema.
