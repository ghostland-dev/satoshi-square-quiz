# Sat Square

[![CI](https://github.com/ghostland-dev/satoshi-square-quiz/actions/workflows/ci.yml/badge.svg?branch=new-features)](https://github.com/ghostland-dev/satoshi-square-quiz/actions/workflows/ci.yml)

A live bitcoin quiz where the winners are paid in sats. A host opens a room, players join with a code, and the podium is paid to Lightning wallets through [LNbits](https://lnbits.com).

**[Try the live demo](https://ghostland-dev.github.io/satoshi-square-quiz/)**. It runs in the browser, needs no account and pays in demo sats, which are play money.

![Lobby of a live game, with the room code, the prize and the players](docs/screenshots/lobby.png)

## Features

- **Live games.** Room codes, up to 100 players, a timer, points for speed and streaks, a leaderboard and an animated podium.
- **Solo rounds.** Eight questions, combos, ranks and badges. Every point earns one sat.
- **Lightning prizes.** The host sets a pot, shared 50, 30 and 20 percent between the first three. Each winner claims their part once.
- **Wallet.** Balance, invoices with a QR code, payments and history. It starts in demo mode and connects to any LNbits server.
- **Sound.** Lobby music, countdown, answer, streak, drum roll and coin sounds, with a mute button that remembers your choice.
- **Practice players.** Fill a room with bots to try a game alone. Bots never receive a prize.
- **Administration.** Accounts, roles, quizzes, events, sponsors, associations and rankings, in the full app.

| Question | Answer | Podium |
| --- | --- | --- |
| ![Question with four colored answers](docs/screenshots/question.png) | ![Number of players who chose each answer](docs/screenshots/answer.png) | ![Podium with the prize of the winner](docs/screenshots/podium.png) |

![Ranking page of the administration](docs/screenshots/admin.png)

## Try it in two minutes

1. Open the [demo](https://ghostland-dev.github.io/satoshi-square-quiz/) and choose **Host a game**, then **Open the room**.
2. Add a few practice players, then choose **Open a player tab** and enter a name.
3. Go back to the host tab and start the game. Keep both windows side by side.
4. Finish in the first three and claim your prize. The sats appear in the **Lightning wallet**.

The demo has no server, so a room only connects tabs of the same browser. Playing from several devices needs the full app.

## Two kinds of sats

| | Demo wallet | LNbits wallet |
| --- | --- | --- |
| Setup | None | Address and invoice key of your wallet |
| Where the balance lives | Your browser | Your LNbits server |
| Invoices | Start with `lnfake`, only work here | Standard Lightning invoices |
| Value | None | Depends on your server |

![Wallet page with the balance, the payments and the LNbits form](docs/screenshots/wallet.png)

LNbits can also run with fake sats on your computer, which is the best way to test the whole payment flow. See [LNbits setup](docs/lnbits.md).

## Run the full app

You need Node.js 20 or later, PostgreSQL and, for LNbits, Docker.

```bash
git clone -b new-features https://github.com/ghostland-dev/satoshi-square-quiz.git
cd satoshi-square-quiz/satsquare
npm install
cp .env.exemple .env
```

Set `DATABASE_URL` and `NEXTAUTH_SECRET` in `.env`, then create the tables and the demo data:

```bash
npx prisma db push
npm run seed
npm run all-dev
```

The app opens on `http://localhost:3000`. The seeded quiz is **Bitcoin basics**, with the host password `host-demo`. The local admin account is `admin@satsquare.test` with the password `SatSquareDemo1!`. A production server refuses this account unless `ALLOW_DEMO_LOGIN=1` is set.

| Command | Role |
| --- | --- |
| `npm run all-dev` | Next.js and the game server together |
| `npm run lnbits` | Local LNbits with a funded prize wallet, in test sats |
| `npm test` | Unit tests |
| `npm run typecheck` | TypeScript check |
| `npm run build:pages` | Static demo, written to `.pages/out` |

## How it is built

- [Next.js 14](https://nextjs.org), React and Tailwind CSS for the interface
- Socket.IO for the live rooms, PostgreSQL with Prisma for the data, NextAuth for accounts
- LNbits for the wallets
- Web Audio for the sounds

The game engine does not depend on sockets, the database or LNbits. The game server and the static demo run the same code, each with its own connections. [Architecture](docs/architecture.md) explains how the parts fit together.

## Limits

- The demo stores its sats in your browser. Clearing the site data removes them.
- Solo scores are computed in the browser, so solo rewards never use the prize wallet of the server.
- A room lives in the memory of the game server and closes if the server restarts.

## Credits

The live game started from [Rahoot](https://github.com/Ralex91/Rahoot) by Ralex91, now named Razzia, under the MIT license. The recorded sounds come from it. The notice is in [docs/third-party.md](docs/third-party.md).

## Author

**Ismail Mouyahada**

- GitHub: [@ghostland-dev](https://github.com/ghostland-dev)
- Site: [ismail-mouyahada.com](https://www.ismail-mouyahada.com)
