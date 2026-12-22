# Architecture

```mermaid
flowchart LR
  subgraph full [Full app]
    A[Next.js pages] -- Socket.IO --> B[socket/index.ts]
    B --> C[(PostgreSQL)]
    B --> D[LNbits]
  end
  subgraph demo [Static demo]
    E[Tabs of the same browser] -- BroadcastChannel --> F[LocalGameSocket in the host tab]
    I[Other computers and phones] -- WebRTC --> F
    F --> G[Demo wallet or LNbits]
  end
  B --> H[GameEngine]
  F --> H
```

## Main folders

All paths are in `satsquare/`.

| Path | Content |
| --- | --- |
| `src/game/engine.ts` | Rooms, rounds, scores, practice players and prizes |
| `src/game/localSocket.ts` | Runs the engine in the host's tab for the static demo |
| `src/game/remote.ts` | WebRTC links between the host and players on other machines |
| `src/game/relay.ts` | Encrypted fallback through public MQTT servers |
| `src/game/quizzes.ts` | Quizzes of the demo. The first one is also seeded |
| `src/components/game` | Screens of the host and the players |
| `src/components/admin` | Layout, tables and forms shared by the administration pages |
| `src/lib/wallet` | LNbits client, demo wallet and the store used by the interface |
| `src/lib/audio.ts` | Recorded sounds, generated effects, lobby music and mute |
| `src/app/api` | Accounts, administration and linked wallets |
| `socket` | Game server: connects the engine to Socket.IO, Prisma and LNbits |
| `scripts` | Static build and local LNbits setup |

## Colors

Every color is a variable at the top of `src/app/globals.css`. Tailwind reads the same variables, so changing one value updates the game, the wallet and the administration.

## A round

The engine sends a `game:status` event for each step, and the interface shows the matching screen.

| Status | Host | Player |
| --- | --- | --- |
| `SHOW_START` | Title, then a countdown | Same |
| `SHOW_PREPARED` | Question number | Same |
| `SHOW_QUESTION` | Question, before the answers | Same |
| `SELECT_ANSWER` | Timer and number of answers | Timer and answers |
| `SHOW_RESPONSES` | Right answer and distribution | |
| `SHOW_RESULT` | | Points, streak and rank |
| `SHOW_LEADERBOARD` | First five | Keeps the last result |
| `FINISH` | Podium | Rank and prize |

The right answer is only sent once the round is over, so it cannot be read in the network tab of a player.

A right answer is worth 1000 points at once and 500 at the last second. A streak adds 100 points per answer, up to 500.

## The static demo

`npm run build:pages` copies the pages that work without a server, sets `NEXT_PUBLIC_STATIC_DEMO=1` and exports them. In this mode the interface uses `LocalGameSocket`, which has the same methods as a Socket.IO client. The tab of the host runs the engine and talks to the player tabs of the same browser through a `BroadcastChannel`.

Players on other machines use WebRTC. When a room opens, the host registers the address `sat-square-quiz-<code>` on the public PeerJS server. If the code is already used by another room, the engine picks a new one. A player who enters the code first looks for a host in the same browser, then connects to that address. The PeerJS server only introduces the two browsers.

With this introduction, the player sends a random topic and an AES-GCM key. If the direct connection is not open after three seconds, both sides subscribe to that topic on two public MQTT servers and continue there. Each message is numbered and sent through both servers: the first copy counts and the second is ignored. The MQTT servers never see the key. The PeerJS server does, as it also handles the introduction of the direct connection, so it has to be trusted in both cases.

The host accepts only player events from a remote connection and names each client itself, so a player can neither control the room nor speak for someone else. Players ping the host every two seconds and leave the room after several rounds without an answer.

If the PeerJS server cannot be reached, the room still opens for the tabs of the same browser and the lobby says so.

The published site is the content of `.pages/out`, on the `gh-pages` branch.
