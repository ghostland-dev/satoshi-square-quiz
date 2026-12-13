# Sat Square

A progressive quiz around bitcoin and Lightning. The solo round plays immediately in the browser. The live room, the account, and the Lightning wallet stay in the Next.js app.

Points fill a pot on screen. That pot is not a payment: no satoshi leaves on its own.

The solo round is published at [ghostland-dev.github.io/satoshi-square-quiz](https://ghostland-dev.github.io/satoshi-square-quiz/). The live room and the wallet stay on the full Next.js app, because GitHub Pages cannot run the socket or the database.

## Preview

The square, after a round.

![The square](docs/screenshots/place.png)

One question, four shapes, twelve seconds.

![Question](docs/screenshots/question.png)

The right answer stays marked, with the reason.

![Answer](docs/screenshots/reponse.png)

The round closes on the score, the combo, the badges, and the game pot.

![Result](docs/screenshots/resultat.png)

## Two ways to play

- **Solo round** (`/jouer`). Eight questions, a timer, a combo. The score and the badges stay in this browser.
- **Live room** (`/home`). A room code, a display name, and the shared game on the socket that was already there.

The Lightning wallet stays at `/lightning`. Never paste a seed into it.

## Gamification

| Action | Effect |
| --- | --- |
| Right answer | Points based on the time left |
| Combo | Each right answer in a row multiplies the next |
| Round finished | Points are added to the rank and the game pot |

Ranks run from Curious to Oracle. Badges: First round, Combo of three, Clean sheet, Back again, Pot opened.

## Stack

The app lives in `satsquare/`.

| | |
| --- | --- |
| Interface | Next.js 14, React, TypeScript |
| Style | Tailwind CSS |
| Realtime | Socket.IO |
| Data | Prisma, PostgreSQL |
| Account | NextAuth |
| App | Progressive web app |

## Run

```bash
git clone https://github.com/ghostland-dev/satoshi-square-quiz.git
cd satoshi-square-quiz/satsquare
npm install
```

Create a `.env.local` with your database, a NextAuth secret, the site URL, and the socket URL. Do not commit that file.

```bash
npx prisma migrate dev
npm run dev
```

The square opens at `http://localhost:3000`. The solo round does not need the database. The live room also needs `npm run socket`.

| Command | Role |
| --- | --- |
| `npm run dev` | Next.js |
| `npm run socket` | Live room |
| `npm run all-dev` | Both together |

## Limits

The solo-round pot is a local score. It does not create a Lightning invoice and it does not send anything to a charity. The live room depends on the socket server and the database.

## Author

**Ismail Mouyahada**

- GitHub: [@ghostland-dev](https://github.com/ghostland-dev)
- Site: [ismail-mouyahada.com](https://www.ismail-mouyahada.com)
