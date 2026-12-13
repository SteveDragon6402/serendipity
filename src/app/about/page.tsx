import Link from "next/link";

export default function AboutPage() {
  return (
    <main className="page">
      <header className="topbar">
        <Link href="/" className="brand">
          Serendipity
        </Link>
      </header>
      <article className="about">
        <h1>About</h1>
        <p>
          Serendipity is a local-only indie book recommendation site by Aryan
          (UK). Type any book — mainstream or indie — and receive three
          indie-published companions scored across genre and a web of vibes.
        </p>

        <h2>Indie publishers</h2>
        <ul>
          <li>
            <strong>Fitzcarraldo Editions</strong> — London literary fiction &amp;
            essays; International Booker house style.
          </li>
          <li>
            <strong>And Other Stories</strong> — Sheffield cooperative;
            adventurous international fiction.
          </li>
          <li>
            <strong>Galley Beggar Press</strong> — Norwich; daring formal
            fiction.
          </li>
          <li>
            <strong>Peirene Press</strong> — European novellas, film-length reads.
          </li>
          <li>
            <strong>Tilted Axis Press</strong> — Asian &amp; translated radical
            writing.
          </li>
          <li>
            <strong>Influx Press</strong> — place, weirdness, political edge.
          </li>
          <li>
            <strong>Salt Publishing</strong> — Cromer; fiction, poetry, short
            stories since 1999.
          </li>
          <li>
            <strong>Daunt Books Publishing</strong> — reissues &amp; sharp
            originals from the bookshops.
          </li>
          <li>
            <strong>Charco Press</strong> — Edinburgh; Latin American literature
            in English.
          </li>
          <li>
            <strong>Prototype Publishing</strong> — London experimental hybrids.
          </li>
          <li>
            <strong>Dead Ink Books</strong> — Liverpool grit and literary nerve.
          </li>
          <li>
            <strong>Two Dollar Radio</strong> — Columbus, Ohio; exceptional US
            cult indie.
          </li>
        </ul>

        <h2>Data sources</h2>
        <p>
          See the README for licences. Seed data uses original paraphrased
          bibliographic descriptions; enrichment may call Open Library and Google
          Books. Covers are hotlinked from Open Library where available.
        </p>

        <h2>Music</h2>
        <p>
          Ambient loops are open-source <strong>CC0</strong> tracks from
          OpenGameArt, mapped to each theme mood. Sound stays{" "}
          <strong>off until you tap Sound</strong>. Full source list and mood
          mapping live in the repo at <code>docs/MUSIC_LICENCES.md</code>.
        </p>
        <ul className="music-credits">
          <li>
            Persistence — James Gargette (cinameng) ·{" "}
            <a href="https://opengameart.org/content/persistence">source</a>
          </li>
          <li>
            Aquaria — cynicmusic ·{" "}
            <a href="https://opengameart.org/content/aquaria">source</a>
          </li>
          <li>
            Forest Ambience — TinyWorlds ·{" "}
            <a href="https://opengameart.org/content/forest-ambience">source</a>
          </li>
          <li>
            Desert Loop — iamoneabe ·{" "}
            <a href="https://opengameart.org/content/desert-loop-lo-fi-remaster">
              source
            </a>
          </li>
          <li>
            AMB Rain Loop 1 — XeonFolf ·{" "}
            <a href="https://opengameart.org/content/amb-rain-loop-1">source</a>
          </li>
          <li>
            Scifi City Ambient Loop — TinyWorlds ·{" "}
            <a href="https://opengameart.org/content/scifi-city-ambient-loop">
              source
            </a>
          </li>
          <li>
            Calm Loop — wipics ·{" "}
            <a href="https://opengameart.org/content/calm-loop">source</a>
          </li>
          <li>
            Ethereal Loop — wipics ·{" "}
            <a href="https://opengameart.org/content/ethereal-loop">source</a>
          </li>
          <li>
            Overshadow — James Gargette (cinameng) ·{" "}
            <a href="https://opengameart.org/content/overshadow">source</a>
          </li>
          <li>
            Peaceful Theme — Pebonius ·{" "}
            <a href="https://opengameart.org/content/peaceful-theme">source</a>
          </li>
        </ul>
      </article>
    </main>
  );
}
