import Link from "next/link";

export default function LiveRoom() {
  return (
    <main className="square">
      <header className="sq-bar">
        <Link className="sq-mark" href="/">Sat Square</Link>
      </header>
      <section className="sq-lobby">
        <div>
          <p className="sq-kicker">Live room</p>
          <h1>Play together when the server is on.</h1>
          <p className="sq-lead">
            GitHub Pages hosts the solo round. A shared room needs the socket and the database
            from the full app. Ask the host for a code there. Never paste a seed into a room.
          </p>
          <div className="sq-actions">
            <Link className="sq-gold" href="/jouer">Play a round</Link>
            <Link className="sq-ghost" href="/">Back to the square</Link>
          </div>
        </div>
        <aside className="sq-ticket">
          <p className="sq-kicker">Room code</p>
          <p className="sq-rank">····</p>
          <p className="sq-note">The code only opens a room while the socket server is running.</p>
        </aside>
      </section>
    </main>
  );
}
