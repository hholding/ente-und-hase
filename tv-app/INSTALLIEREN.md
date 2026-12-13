# TV-App installieren

Die App ist eine Hülle: Sie zeigt https://ente-und-hase.vercel.app/?tv=1 im Vollbild, mit eigener
Kachel auf dem Startbildschirm. Die Tasten der Fernbedienung kommen im Spiel als Pfeiltasten und
Enter an. Neue Spielversionen brauchen keine Neuinstallation.

## Auf welchem Stick läuft das?

Nur auf Sticks mit Fire OS (Android). Unser älterer Stick (Modell S3L46N, Fire OS 7) geht.
Der neuere Stick mit dem Grafikchip Mali-G310 läuft mit Vega OS und nimmt keine Android-Apps an.
Dort bleibt das Spiel im Silk-Browser (Lesezeichen setzen), gesteuert mit den Handys.

## Einmalig am Stick

1. Einstellungen > Mein Fire TV > Info > siebenmal auf den Gerätenamen drücken.
2. Zurück, dann Entwickleroptionen > ADB-Debugging einschalten.
3. IP-Adresse notieren: Einstellungen > Mein Fire TV > Info > Netzwerk.

## Am Laptop (gleiches WLAN wie der Stick)

    winget install Google.PlatformTools
    adb connect <IP-des-Sticks>:5555

Am Fernseher die Abfrage "USB-Debugging zulassen" bestätigen. Danach:

    adb install -r ente-und-hase-tv.apk

Die App steht unter "Meine Apps" und lässt sich mit der Menütaste nach vorne legen.

## Neue Version der Hülle

Nur nötig, wenn sich etwas in tv-app/ ändert. Die APK wird bei jedem Bau neu signiert, deshalb
vorher die alte entfernen:

    adb uninstall site.enteundhase.tv
    adb install ente-und-hase-tv.apk

Die APK baut GitHub selbst: Reiter "Actions" > "TV-App bauen" > letzter Lauf > Artefakt
"ente-und-hase-tv".
