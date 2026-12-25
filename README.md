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

## Automatisierte Tests

`node tests/multiplayer.cjs` prüft die Spielregeln mit einem simulierten MQTT-Broker im Speicher.

## Manuelle Prüfung

Verwende eine lokale App-Kopie mit einem isolierten MQTT-Testbroker und zwei getrennten Browserprofilen oder Geräten.

1. Spiele eine Runde mit 3 und eine mit 10 Begriffen. Prüfe die Reihenfolge der Zettel, die Auswertung auf dem Smartphone und mehrere gültige Gewinner.
2. Starte mit 15 Sekunden. Tippe auf einem Gerät einen Entwurf ohne manuelle Abgabe und lasse das andere Feld leer. Prüfe den Übergang, die zwei Wertungen und die farbliche Hervorhebung der letzten zehn Sekunden. Wiederhole den Versuch mit vorheriger manueller Abgabe und einem Neuziehen.
3. Trenne während einer 30-Sekunden-Aufgabe das Gastgerät und warte auf die Pause. Verbinde es erneut. Wiederhole den Test mit Smartphone-Standby und danach mit einer neu geladenen Spielleitung über **Letzten Raum fortsetzen**.
4. Ziehe einen Begriff während des Spiels neu. Setze nach der Auswertung die Punkte zurück und spiele im selben Raum weiter. Prüfe, dass die abgeschlossenen Paare ausgeschlossen bleiben und eine verworfene Aufgabe weiterhin zulässig ist.
