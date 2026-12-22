# EasyLimo – Limo-Imperium 3D

Browserspiel im Stil von Lemonade Tycoon (Three.js) mit Konten und Spielständen auf dem Server.

- `public/` – das Spiel (index.html, style.css, scene.js, levels.js, stand.js, gfx.js, audio.js, account.js, game.js, three.min.js)
- `server/server.js` – kleiner Node-Server ohne Abhängigkeiten: liefert das Spiel aus und verwaltet Konten (Benutzername + Passwort, scrypt-Hash) und Spielstände
- `docker-compose.yml` – Betrieb auf dem NAS, Port 7791

## Betrieb
`docker compose up -d`, danach `http://<NAS-IP>:7791`.
Der Container klont dieses Repo beim Start und holt alle 5 Minuten Updates von `main` (`PULL_INTERVAL`).
Ändert sich `server/`, startet der Server automatisch neu. Konten und Spielstände liegen im Volume `easylimo-accounts` und bleiben bei Updates erhalten.

Privates Repo: `GITHUB_TOKEN` (fine-grained, nur Contents: Read) auf dem NAS in der Compose eintragen, nie ins Repo committen.

## Konten
- Ohne Konto speichert das Spiel nur im Browser (localStorage `limo3d_v1`).
- Mit Konto liegt der Spielstand auf dem Server und ist auf jedem Gerät verfügbar. Ein vorhandener Browser-Spielstand wird beim ersten Anmelden ins neue Konto übernommen.
- `ALLOW_REGISTER=false` sperrt neue Konten, `MAX_USERS` begrenzt ihre Anzahl.
- Läuft das Spiel ohne diesen Server (nur statisch), wird der Konto-Bereich automatisch ausgeblendet.
