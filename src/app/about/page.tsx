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
          Ambient sound is generative Web Audio synthesis (original), muted until
          you tap Sound. No copyrighted recordings are bundled.
        </p>
      </article>
    </main>
  );
}
