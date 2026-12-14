"use client";
import { askGuide } from "./Guide";

/** Highlighted research keywords; clicking one asks the guide about it. */
export default function Keywords({ words }: { words: string[] }) {
  return (
    <ul className="keywords" aria-label="Research interests">
      {words.map((w) => (
        <li key={w}>
          <button type="button" className="marker" onClick={() => askGuide(`What has she done on ${w}?`)} title={`Ask the guide about ${w}`}>
            {w}
          </button>
        </li>
      ))}
    </ul>
  );
}
