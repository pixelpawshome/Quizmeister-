# Quizmeister-
Digital Version of Quizmeister Card Game 

## Spielregeln für die technische Weiterentwicklung

- Quizmeister ist für den kleinen Familienkreis ausgelegt. Bei einem Verbindungsabbruch wartet die Runde auf die betroffene Person. Sie bleibt in der Runde und kann nach der Wiederverbindung mit demselben Spielstand weiterspielen. Es gibt keine automatische Entfernung und keine erzwungene Abgabe.
- Buchstabe und Kategorie dürfen im laufenden Spielschritt neu gezogen werden. Liegen bereits Antworten vor, ist vorher eine Bestätigung erforderlich. Ein erfolgreiches Neuziehen setzt die Abgaben dieses Schritts zurück. Abgaben zur vorherigen Aufgabenstellung werden verworfen. Antworten aus abgeschlossenen Schritten bleiben erhalten.
- Das geplante Zeitlimit bleibt optional. Sobald ein Verbindungsabbruch für eine aktive Person erkannt wird, hält die Spielleitung die verbleibende Zeit für alle fest. Wenn alle aktiven Personen wieder verbunden sind, läuft der gemeinsame Countdown mit derselben Restzeit weiter. Die Erkennung von Verbindungsabbrüchen und der Countdown sind Teil eines späteren Arbeitspakets.

## Automatisierte Tests

`node tests/multiplayer.cjs` prüft die Spielregeln mit einem simulierten MQTT-Broker im Speicher.
