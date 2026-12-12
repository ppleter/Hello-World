# Hello-World

Kleine website om notities te bewaren.

## Starten

```bash
npm start
```

Open daarna http://localhost:3000 in je browser.

## Hoe het werkt

- `server.js` is een Node.js-backend zonder externe dependencies. Notities worden opgeslagen in `data/notes.json`.
- De frontend staat in `public/` en praat met de backend via een REST API:
  - `GET /api/notes` – alle notities ophalen
  - `POST /api/notes` – notitie aanmaken
  - `PUT /api/notes/:id` – notitie bijwerken
  - `DELETE /api/notes/:id` – notitie verwijderen
