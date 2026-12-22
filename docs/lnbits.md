# LNbits setup

LNbits is a wallet server for the Lightning Network. Sat Square uses it to create invoices, read balances and pay prizes.

Every LNbits wallet has two keys:

| Key | Can do | Used for |
| --- | --- | --- |
| Invoice key | Read the balance and receive | Players |
| Admin key | Everything, including spending | The prize wallet, and payments you confirm yourself |

Never share an admin key, and never commit one.

## Test with fake sats

The repository includes an LNbits server that uses the `FakeWallet` funding source. Its sats only move between the wallets of that server and never reach the Lightning Network.

```bash
cd satsquare
npm run lnbits
```

The command starts the container on `http://localhost:5055`, creates a prize wallet with 100,000 test sats and a player wallet, then prints their keys.

### In the full app

Add the two printed lines to `.env` and restart the game server:

```
LNBITS_URL=http://localhost:5055
LNBITS_PRIZE_ADMIN_KEY=...
```

Players open **Lightning wallet**, enter the address and an invoice key, then claim their prize at the end of a game.

### With the online demo

1. Open the [wallet page](https://ghostland-dev.github.io/satoshi-square-quiz/lightning/).
2. Enter `http://localhost:5055` and the invoice key of the player wallet.
3. Open **Pay prizes from a second wallet** and enter the admin key of the prize wallet.
4. Choose **Remember the keys in this browser**, because the host and the player use separate tabs.

Rooms and solo rounds in this browser are now paid by your local LNbits. Chrome asks for permission before a public site can reach a server on your computer. Choose **Allow**, then select **Connect** again if the first try timed out.

To stop the server, run `docker compose -f docker-compose.lnbits.yml down`. Add `-v` to delete its wallets too.

## Use your own server

Any LNbits server reachable over https works, and prizes are then paid from the funds of that server. Before you host a public game:

- Create a separate wallet for the prizes and only put in what you are ready to give away.
- Set `MAX_PRIZE_SATS`, the highest pot for one game.
- Change the password of the seeded quiz. `host-demo` is public, and anyone who knows a host password can open a game and win its prize.

## How a prize is paid

1. At the end of the game, the engine offers a prize to each winner.
2. The player's wallet creates an invoice of exactly that amount.
3. The game server reads the amount written in the invoice and refuses any other one.
4. It pays the invoice from the prize wallet, once.

If LNbits refuses the payment, the player can try again. If the answer never arrives, the prize is locked, because the payment may have gone through. The host can then check the prize wallet.

## Where the keys are kept

| Key | Location |
| --- | --- |
| Keys typed on the wallet page | This browser, until the tab closes, or until you disconnect if you chose to remember them |
| Invoice key linked to a profile | Database, for the signed-in user |
| Admin key typed to pay from a profile | Sent for that payment, never saved |
| Prize wallet admin key | Environment of the game server |
