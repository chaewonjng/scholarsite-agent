import raw from "../../content/content.json";

export type Links = Record<string, string>;
export type Pub = {
  sourceId: string; title: string; authors?: string; venue?: string; year?: number;
  status?: string; role?: string; summary?: string; abstract?: string; thumbnail?: string; tags?: string[]; links?: Links;
};
export type Project = {
  sourceId: string; title: string; period?: string; role?: string; summary?: string;
  tech?: string[]; tags?: string[]; links?: Links;
};
export type TimelineItem = {
  sourceId: string; title: string; category?: string; organization?: string; position?: string;
  start?: string; end?: string; supervisor?: string; summary?: string; tags?: string[];
};
export type Honor = { sourceId: string; title: string; type?: string; issuer?: string; year?: string; summary?: string; thumbnail?: string; tags?: string[]; links?: Links };
export type News = { sourceId: string; date?: string; title: string; summary?: string; tags?: string[]; links?: Links };
export type Profile = {
  sourceId?: string; name?: string; affiliation?: string; email?: string; intro?: string; bio?: string;
  interests?: string[]; skills?: string; photo?: string; cv?: string; links?: Links;
};
export type Content = {
  syncedAt: string | null; profile: Profile; publications: Pub[]; ongoing: Pub[]; projects: Project[];
  timeline: TimelineItem[]; honors: Honor[]; news: News[];
};

export const content = raw as unknown as Content;

export type ListName = "publications" | "ongoing" | "projects" | "timeline" | "honors" | "news";

/** Which tab (page) an item lives on. Anchors use the Notion sourceId. */
export function hrefFor(list: ListName, id: string): string {
  const page =
    list === "publications" || list === "ongoing" || list === "projects" ? "/research"
    : list === "timeline" ? "/experience"
    : list === "honors" ? "/honors"
    : "/news";
  return `${page}#${anchor(id)}`;
}
export const anchor = (id: string) => `item-${id.replace(/-/g, "").slice(-12)}`;

export type FlatItem = { id: string; list: ListName; title: string; text: string; href: string; item: Record<string, unknown> };

/** Every public item as one searchable record (used by the guide agent). */
export function allItems(c: Content = content): FlatItem[] {
  const lists: ListName[] = ["ongoing", "publications", "projects", "timeline", "honors", "news"];
  return lists.flatMap((list) =>
    (c[list] as { sourceId: string; title: string }[]).map((it) => ({
      id: it.sourceId,
      list,
      title: it.title,
      text: Object.values(it).flat().filter((v) => typeof v === "string" || typeof v === "number").join(" "),
      href: hrefFor(list, it.sourceId),
      item: it as Record<string, unknown>,
    })),
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function fmtMonth(d?: string) {
  if (!d) return "";
  const [y, m] = d.split("-");
  return `${MONTHS[Number(m) - 1]} ${y}`;
}
export function fmtRange(start?: string, end?: string) {
  return `${fmtMonth(start)} – ${end ? fmtMonth(end) : "Present"}`;
}
