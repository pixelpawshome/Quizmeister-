# Quizmeister
Digitale Version des Quizmeister-Kartenspiels.

## Spielregeln für die technische Weiterentwicklung

- Quizmeister ist für den kleinen Familienkreis ausgelegt. Bei einem Verbindungsabbruch wartet die Runde auf die betroffene Person. Sie bleibt in der Runde und kann nach der Wiederverbindung mit demselben Spielstand weiterspielen. Es gibt keine automatische Entfernung und keine erzwungene Abgabe.
- Buchstabe und Kategorie dürfen im laufenden Spielschritt neu gezogen werden. Liegen bereits Antworten vor, ist vorher eine Bestätigung erforderlich. Ein erfolgreiches Neuziehen setzt die Abgaben dieses Schritts zurück. Abgaben zur vorherigen Aufgabenstellung werden verworfen. Antworten aus abgeschlossenen Schritten bleiben erhalten.
- Das Zeitlimit bleibt optional. Sobald ein Verbindungsabbruch für eine aktive Person erkannt wird, hält die Spielleitung die verbleibende Zeit für alle fest. Wenn alle aktiven Personen wieder verbunden sind, läuft der gemeinsame Countdown mit derselben Restzeit weiter.

## Einstellungen und Kombinationshistorie

- Die Spielleitung wählt im Warteraum 3, 5, 7 oder 10 Begriffe und ein Zeitlimit pro Begriff. Möglich sind Aus, 15, 30, 45, 60, 90 oder 120 Sekunden. Vorgabe sind fünf Begriffe ohne Zeitlimit. Alle sehen dieselben Einstellungen.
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
- Unter **Einstellungen** kann die Spielleitung die Punkte nach Bestätigung zurücksetzen. Die Kombinationshistorie bleibt erhalten. Die Begriffsverwaltung ist im Warteraum verfügbar.

## Spielansicht und Auswertung

- Die Pfeile folgen der tatsächlichen Reihenfolge der aktiven Personen. Initialen und Namen kennzeichnen die Plätze, der eigene Platz ist hervorgehoben. Direkt am Eingabefeld steht, von wem der Zettel kam und an wen er weitergeht. Der Papierbereich animiert nur bei einem tatsächlichen Zettelwechsel. Die Systemeinstellung für reduzierte Bewegung gilt für Zettelwechsel und Gewinnerdarstellung.
- Die Fortschrittsleiste zeigt für jede Aufgabe ein Segment. Countdown und Wartestatus werden getrennt von der Eingabe aktualisiert. Der genaue Pausengrund steht im Wartestatus.
- Die Auswertung nennt gültige, ungültige und unbeantwortete Aufgaben zusätzlich zu den Symbolen. Die Spielleitung kann die Gültigkeit über native Schaltflächen mit Tab und Enter oder Leertaste ändern. Die Gesamtübersicht ist auch auf schmalen Geräten horizontal scrollbar und zeigt pro Zettel die Anzahl gültiger Antworten. Alle Gewinner erscheinen gleichwertig mit ihrer gültigen Gesamtzahl und dem tatsächlich erhaltenen Punkt.
- Nach der Punktevergabe wechseln alle Geräte zur Ergebnisansicht mit dem Rundenergebnis und der schreibgeschützten Gesamtübersicht. Die Spielleitung kann dort eine neue Runde starten.
- **Wie funktioniert's?** öffnet die Spielanleitung auf der Startseite und im Warteraum. Die Anleitung erklärt auch, dass der am Ende erhaltene Zettel für die Punkte zählt und mehrere Personen gewinnen können.

## Lokaler Mehrspielertest

Voraussetzung ist ein laufendes Docker mit Compose und Linux-Containern. Starte die Umgebung im Projektverzeichnis.

```sh
docker compose up --build -d
```

Am Host öffnest du `http://localhost:8080/`. Andere Geräte im selben Netzwerk öffnen `http://<IPv4-des-Hosts>:8080/`, zum Beispiel `http://192.168.1.23:8080/`. Unter Windows zeigt `ipconfig` die IPv4-Adresse des aktiven WLAN- oder Ethernet-Adapters. Wenn du eine Einladung teilen möchtest, öffne die App auch am Host über diese LAN-Adresse. Ein Link mit `localhost` zeigt auf das jeweilige Gerät, das ihn öffnet. Ist die Seite auf anderen Geräten nicht erreichbar, prüfe, ob sie den Host im lokalen Netzwerk erreichen können und ob dessen Firewall eingehende Verbindungen auf TCP-Port 8080 im privaten Netzwerk zulässt.

Das Startkommando baut eine Testkopie der Seite und lädt beim ersten Mal die Container-Images und MQTT.js. Im Spiel werden App, MQTT.js und WebSocket unter derselben LAN-Adresse bereitgestellt. Der Broker läuft in einem eigenen Container. Die Testkopie benutzt weder den öffentlichen Produktionsbroker noch das CDN. Die Compose-Dienste benötigen kein kostenpflichtiges Hosting. Der Testbroker hält keine Spielstände über einen Container-Neustart hinweg vor. Im LAN-HTTP-Modus kann der Browser die native Zwischenablage und das Teilen ausblenden. Der Einladungslink bleibt im sichtbaren Feld manuell kopierbar.

Optional setzt `QUIZMEISTER_TEST_PORT` einen anderen Port. `QUIZMEISTER_TEST_BIND=127.0.0.1` beschränkt den Test auf den Host. Für den Smartphone-Test bleibt die Voreinstellung auf allen Schnittstellen aktiv. Verwende die Umgebung in einem privaten Testnetz. Beende sie mit `docker compose down`.

## Automatisierte Tests und Stand der Arbeitspakete

`node tests/multiplayer.cjs` prüft den Spielablauf mit einem simulierten MQTT-Broker im Speicher. Der LAN-Test prüft zusätzlich die echten Browser-WebSockets gegen den isolierten Mosquitto-Container.

- Alle 25 aktuellen Szenarien bestanden in 25 Durchläufen mit Node.js. Die Suite deckt unter anderem zwei bis fünf aktive Personen, alle vier Rundenlängen, Zeitablauf, Wiederverbindung, Rundenabbruch und Kombinationshistorie ab.
- Zwei getrennte Chrome-Profile absolvierten auf `127.0.0.1:18080` zwei Runden mit je drei Begriffen über den isolierten Broker. Geprüft wurden Einladung, Zeitablauf mit Entwurf und leerem Feld, Pause und Rückkehr nach einer Unterbrechung, Neuziehen, ein einzelner Sieger, mehrere Gewinner, Rundenabbruch und Raumende. Ein verkleinerter mobiler Viewport wurde im dunklen Farbschema und mit reduzierter Bewegung geprüft. Die Abnahme mit echten Smartphones und Bildschirmtastaturen bleibt offen.

| Paket | Ergebnis |
| --- | --- |
| 1 · Stabilisierung | Eindeutige Runden- und Aufgabenstände, Schutz vor verspäteten oder doppelten Aktionen, sicheres Neuziehen und dokumentierte Familienregeln. Commit `edc6e3b`. |
| 2 · Spieloptionen | Vier Rundenlängen, gemeinsamer pausierbarer Countdown, automatische Abgaben und Kombinationshistorie. Commit `dc3bc00`. |
| 3 · Raumverwaltung | Einladungen, Wartestatus, bewusster Austritt, Rundenabbruch und bestätigtes Raumende. Commit `4dc2ea2`. |
| 4 · Spielansicht | Zettelroute, Fortschritt, zugängliche Auswertung und Gewinnerdarstellung. Commit `42b9cbe`. |
| 5 · Abnahme | Spielanleitung, einheitliche Bedienelemente, LAN-Stack und Abnahmecheckliste. |

## Manuelle Abnahme vor der Veröffentlichung

- [ ] Auf einem echten Smartphone und einem Desktop im LAN beitreten. Einladung per Link und manuell per Code ausprobieren. Anleitung auf Startseite und im Warteraum lesen.
- [ ] Eine kurze Runde zu zweit und eine Zehnerrunde mit fünf Personen spielen. Zettelrotation und Fortschritt prüfen. Alle, mehrere oder keine vollständig gültigen Zettel auswerten. Vergleich der Punkte auf beiden Geräten.
- [ ] Mit 15 Sekunden einen Entwurf stehen lassen, ein Feld leer lassen und einen Begriff neu ziehen. Prüfen, dass der Timer neu startet und nur der aktuelle Schritt zurückgesetzt wird.
- [ ] Während einer Aufgabe WLAN trennen oder ein Gerät in Standby schicken. Pause, Restzeit und Wiederverbindung prüfen. Bewusstes Verlassen, Rundenabbruch, Raumende und **Letzten Raum fortsetzen** separat prüfen.
- [ ] Die Punkte zurücksetzen und verifizieren, dass abgeschlossene Kombinationen ausgeschlossen bleiben. Eine verworfene Kombination darf weiterhin gezogen werden.
- [ ] Bei eingeblendeter Bildschirmtastatur tippen. Helles und dunkles Farbschema sowie reduzierte Bewegung prüfen. Bewertungsflächen per Tab, Enter und Leertaste bedienen. In der Zehnerrunde nur die Gesamtübersicht horizontal scrollen.
- [ ] Vor dem Merge die GitHub-Pages-Einstellungen im Repository prüfen und den gewünschten Veröffentlichungsweg festlegen.

Die lokale GitHub-Actions-Datei `.github/workflows/main.yml` besteht nur aus einem Zeilenumbruch. Ein branchbasiertes GitHub-Pages-Deployment und dessen Einstellungen lassen sich aus dem Checkout allein nicht bestätigen. Der lokale Test-Stack ist von einem möglichen GitHub-Pages-Deployment getrennt.
