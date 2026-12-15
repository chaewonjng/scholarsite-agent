// The owner marks emphasis in Notion with **double asterisks**; the site shows it bold + underlined.
// Nothing else is interpreted, so the owner's words are rendered exactly as written.
export function Rich({ text }: { text: string }) {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return <>{parts.map((p, i) => (i % 2 ? <strong key={i} className="em">{p}</strong> : <span key={i}>{p}</span>))}</>;
}

export const plain = (text = "") => text.replace(/\*\*(.+?)\*\*/g, "$1");

/** First sentence of a summary, used as the short caption under a card. */
export function caption(summary = "", max = 150) {
  const sentences = plain(summary).split(/(?<=\.)\s+(?=[A-Z0-9(])/);
  let out = sentences[0] ?? "";
  // very short first sentences (e.g. "Courses: …", "GPA …") get the next sentence too
  if ((out.length < 60 || /^Courses:/.test(out)) && sentences[1]) out = `${out} ${sentences[1]}`;
  return out.length > max ? out.slice(0, max - 1).trimEnd() + "…" : out;
}
