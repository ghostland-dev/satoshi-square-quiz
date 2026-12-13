# Sat Square

A progressive quiz around bitcoin and Lightning. Players join live rooms, hosts manage sessions, and admins run quizzes, events, associations, and rewards. A solo practice round also runs in the browser without the database.

The full stack is published for development from this repository. A static preview of the home screen and the solo round is at [ghostland-dev.github.io/satoshi-square-quiz](https://ghostland-dev.github.io/satoshi-square-quiz/). Live rooms, admin, Lightning, and auth need Next.js, the socket server, and PostgreSQL.

## Preview

The square, after a round.

![The square](docs/screenshots/place.png)

One question, four shapes, twelve seconds.

![Question](docs/screenshots/question.png)

The right answer stays marked, with the reason.

![Answer](docs/screenshots/reponse.png)

The round closes on the score, the combo, the badges, and the game pot.

![Result](docs/screenshots/resultat.png)

## What is included

- **Home.** Join a room, solo practice, Lightning wallet, sign in, sign up, session manager, and admin dashboard.
- **Player flow.** Room code, display name, live answers, sounds, waiting list, podium.
- **Host / manager.** Start rooms, advance questions, copy invite codes.
- **Admin.** Users, roles, quizzes, ranking, sponsors, associations, rewards, events, profile.
- **Solo practice** (`/jouer`). Eight questions, timer, combo, and the same answer sounds as the live game. Score stays local.

## Colors

| Surface | Palette |
| --- | --- |
| Home, join, admin, manager | Blue gradient (`#60A2FF` → `#301BAF`) with gold action buttons (`#F8D99B`) |
| Solo practice | Warm black (`#12100e`) with gold accents (`#ffb703`) and Kahoot-style answer tiles |

## Demo credentials

| Role | Value |
| --- | --- |
| Admin email | `admin@satsquare.test` |
| Admin password | `SatSquareDemo1!` |
| Host / manager password | `host-demo` |

On the sign-in screen, use **Use demo account**. On the session manager, use **Use demo host password** and pick the demo quiz (`Bitcoin basics (demo)` after seeding). The first demo sign-in also creates the admin user if the database is empty.

## Run the full app

```bash
git clone https://github.com/ghostland-dev/satoshi-square-quiz.git
cd satoshi-square-quiz/satsquare
npm install
```

Create a `.env.local` with your database, a NextAuth secret, the site URL, and the socket URL. Do not commit that file.

```bash
npx prisma migrate dev
npx prisma db seed
npm run all-dev
```

| Command | Role |
| --- | --- |
| `npm run dev` | Next.js app |
| `npm run socket` | Live room server |
| `npm run all-dev` | Both together |

The home page opens at `http://localhost:3000`. Solo practice does not need the database. Live rooms need the socket. Admin needs auth and PostgreSQL.

## Limits

The solo-round pot is a local score. It does not create a Lightning invoice. GitHub Pages can host the home preview and solo practice only. The socket, Prisma APIs, and NextAuth stay on a Node host.

## Author

**Ismail Mouyahada**

- GitHub: [@ghostland-dev](https://github.com/ghostland-dev)
- Site: [ismail-mouyahada.com](https://www.ismail-mouyahada.com)
