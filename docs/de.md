# MeshCore

MeshCore-LoRa-Mesh: Knoten, Nachrichten, Akku und Signalqualität

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **MeshCore** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Sie benötigen ein MeshCore-**Companion-Funkgerät** mit WLAN-Firmware, das in Ihrem lokalen Netzwerk erreichbar ist. Öffnen Sie den Tab **Konfiguration** und tragen Sie ein:

- **Adresse des Funkgeräts**: IP-Adresse oder Hostname;
- **TCP-Port**: Standard 5000;
- **Aktualisierungsintervall**: wie oft Akku und Knoten gelesen werden (mindestens 60 s).

Mit **Verbindung testen** prüfen Sie die Verbindung. Alles bleibt in Ihrem lokalen Netzwerk, nichts läuft über die Cloud.

## Verwendung

Nach der Verbindung erscheint im Tab Erkennung ein Gerät **MeshCore**. Es liefert Akkustand und Spannung, die Anzahl bekannter Knoten, das Signal-Rausch-Verhältnis (SNR) der letzten Nachricht und deren Text. Fügen Sie es Ihren Dashboards und Szenen hinzu.

## Szenen und Dashboards

**Auslöser**: _Nachricht empfangen_ (Filter nach Funkgerät oder Absender; Variablen `sender`, `text`, `snr`), _Akku des Funkgeräts schwach_ (unter 20 %, Variable `level`) und _Neuer Knoten entdeckt_ (Variablen `node`, `node_type`).

**Aktionen**: _Mesh-Nachricht senden_ (an einen Knoten per Name; Ausgaben `sent`, `recipient`) und _Funkgerät aktualisieren_ (Ausgaben `refreshed`, `nodes`).

**Widget**: _MeshCore-Status_ zeigt Akku, bekannte Knoten, Verbindungsstatus, die letzte Nachricht und eine Schaltfläche zum Aktualisieren.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-meshcore/issues).
