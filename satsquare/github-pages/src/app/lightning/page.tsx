import Link from "next/link";

export default function Lightning() {
  return (
    <main className="square">
      <header className="sq-bar">
        <Link className="sq-mark" href="/">Sat Square</Link>
      </header>
      <section className="sq-lobby">
        <div>
          <p className="sq-kicker">Lightning</p>
          <h1>The wallet stays off this page.</h1>
          <p className="sq-lead">
            The pot on the square is a score. It does not create an invoice and it does not
            send sats. A seed or a private key never belongs in a quiz.
          </p>
          <div className="sq-actions">
            <Link className="sq-gold" href="/jouer">Play a round</Link>
            <Link className="sq-ghost" href="/">Back to the square</Link>
          </div>
        </div>
        <aside className="sq-ticket">
          <p className="sq-kicker">Game pot</p>
          <p className="sq-rank">0</p>
          <p className="sq-note">Points live in this browser. They are not a Lightning payment.</p>
        </aside>
      </section>
    </main>
  );
}
