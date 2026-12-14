import Guide from "@/components/Guide";
import { content } from "@/lib/content";

const SUGGESTIONS = [
  "Has she worked on LLM interpretability?",
  "What has she published?",
  "Does she have teaching experience?",
  "Any research in finance?",
];

/** Highlight the name inside the owner's intro sentence, without changing any of the owner's words. */
function Lead({ text }: { text: string }) {
  const m = text.match(/^(.*?I['’]m\s+)([^,]+)(,.*)$/);
  if (!m) return <p className="lead">{text}</p>;
  return <p className="lead">{m[1]}<span className="hl">{m[2]}</span>{m[3]}</p>;
}

export default function About() {
  const p = content.profile;
  return (
    <div className="about">
      <section>
        <h1 className="sr-only">{p.name ?? "Chaewon Jeong"}</h1>
        {p.intro && <Lead text={p.intro} />}
        {p.bio && <p className="bio">{p.bio}</p>}
        {!!p.interests?.length && (
          <ul className="tags" aria-label="Research interests">
            {p.interests.map((i) => <li key={i}>{i}</li>)}
          </ul>
        )}
      </section>
      <Guide suggestions={SUGGESTIONS} />
    </div>
  );
}
