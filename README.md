# EasyLimo – Limo-Imperium 3D

Browserspiel im Stil von Lemonade Tycoon (Three.js, nur statische Dateien, kein Backend).

- Spiel: `public/` (index.html, style.css, scene.js, audio.js, game.js, three.min.js)
- Betrieb: `docker compose up -d`, danach erreichbar unter `http://<NAS-IP>:7791`
- Der Container klont dieses Repo beim Start und holt alle 5 Minuten (`PULL_INTERVAL`) Updates von `main`.
- Privates Repo: Token in `.env` eintragen (siehe `.env.example`), nie committen.
- Speicherstand liegt im Browser (localStorage `limo3d_v1`, Ton `limo3d_audio`).
