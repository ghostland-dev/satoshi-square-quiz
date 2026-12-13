# Sat Square — app

The Next.js code lives here: player join, host manager, admin dashboard, Lightning, API routes, socket server, and the solo practice round.

```bash
npm install
npm run all-dev
```

| Route | Role |
| --- | --- |
| `/` | Home: join, solo, Lightning, auth, manager, admin |
| `/home` | Player join |
| `/manager` | Host session manager |
| `/dashboard` | Admin dashboard |
| `/jouer` | Solo practice with sounds |
| `/lightning` | Lightning wallet |

Live rooms need `npm run socket` and PostgreSQL. Solo practice does not.
