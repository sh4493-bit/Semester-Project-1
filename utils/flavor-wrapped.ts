// Pure calculations for the "Humor Wrapped" page (no I/O, easy to test).

export type WrappedVote = { caption_id: string; vote_value: number };
export type WrappedCount = { caption_id: string; up_votes: number; down_votes: number };
export type WrappedCaption = { id: string; humor_flavor_id: string | null };
export type WrappedFlavor = { id: string; slug: string };

export type FlavorStat = {
  id: string;
  slug: string;
  name: string;
  rated: number;
  liked: number;
  likePct: number; // how often YOU laughed at this style
  sharePct: number; // share of all your laughs that came from this style
  crowdPct: number | null; // how often everyone else laughed at this style
  diff: number | null; // likePct - crowdPct, in points
};

const TITLES: Record<string, string> = {
  "dry-wit": "The Deadpan",
  absurdist: "The Absurdist",
  wholesome: "The Softie",
  sarcasm: "The Sarcast",
  "dad-jokes": "The Dad Joke Enjoyer",
};

export const prettyFlavor = (slug: string) => slug.replace(/[-_]+/g, " ");
export const flavorTitle = (slug: string) =>
  TITLES[slug] ?? `The ${prettyFlavor(slug).replace(/\b\w/g, (letter) => letter.toUpperCase())}`;

export function buildWrapped({
  votes,
  counts,
  captions,
  flavors,
}: {
  votes: WrappedVote[];
  counts: WrappedCount[];
  captions: WrappedCaption[];
  flavors: WrappedFlavor[];
}) {
  const flavorOfCaption = new Map(captions.map((caption) => [caption.id, caption.humor_flavor_id]));
  const countOf = new Map(counts.map((count) => [count.caption_id, count]));
  const myVoteOf = new Map(votes.map((vote) => [vote.caption_id, vote.vote_value]));
  const myVotes = votes.filter((vote) => flavorOfCaption.get(vote.caption_id));

  // Everyone else's votes per style (your own vote is removed from the crowd).
  const crowd = new Map<string, { up: number; total: number }>();
  for (const [captionId, flavorId] of flavorOfCaption) {
    const count = countOf.get(captionId);
    if (!flavorId || !count) continue;
    const mine = myVoteOf.get(captionId);
    const up = count.up_votes - (mine !== undefined && mine > 0 ? 1 : 0);
    const down = count.down_votes - (mine !== undefined && mine <= 0 ? 1 : 0);
    const entry = crowd.get(flavorId) ?? { up: 0, total: 0 };
    entry.up += Math.max(up, 0);
    entry.total += Math.max(up, 0) + Math.max(down, 0);
    crowd.set(flavorId, entry);
  }

  const totalRated = myVotes.length;
  const totalLiked = myVotes.filter((vote) => vote.vote_value > 0).length;

  const stats: FlavorStat[] = flavors
    .map((flavor) => {
      const mine = myVotes.filter((vote) => flavorOfCaption.get(vote.caption_id) === flavor.id);
      const liked = mine.filter((vote) => vote.vote_value > 0).length;
      const likePct = mine.length ? Math.round((liked / mine.length) * 100) : 0;
      const everyone = crowd.get(flavor.id);
      const crowdPct = everyone && everyone.total > 0 ? Math.round((everyone.up / everyone.total) * 100) : null;
      return {
        id: flavor.id,
        slug: flavor.slug,
        name: prettyFlavor(flavor.slug),
        rated: mine.length,
        liked,
        likePct,
        sharePct: totalLiked ? Math.round((liked / totalLiked) * 100) : 0,
        crowdPct,
        diff: mine.length && crowdPct !== null ? likePct - crowdPct : null,
      };
    })
    .filter((stat) => stat.rated > 0)
    .sort((a, b) => b.liked - a.liked || b.likePct - a.likePct || a.name.localeCompare(b.name));

  // Where you differ from everyone else (needs a couple of ratings to mean anything).
  const comparable = stats.filter((stat) => stat.diff !== null && stat.rated >= 2);
  const lovesMore = [...comparable].sort((a, b) => (b.diff ?? 0) - (a.diff ?? 0))[0];
  const toughest = [...comparable].sort((a, b) => (a.diff ?? 0) - (b.diff ?? 0))[0];

  // The crowd's overall favorite style.
  let crowdTop: { name: string; pct: number } | null = null;
  for (const flavor of flavors) {
    const entry = crowd.get(flavor.id);
    if (!entry || entry.total < 3) continue;
    const pct = Math.round((entry.up / entry.total) * 100);
    if (!crowdTop || pct > crowdTop.pct) crowdTop = { name: prettyFlavor(flavor.slug), pct };
  }

  return {
    totalRated,
    totalLiked,
    laughPct: totalRated ? Math.round((totalLiked / totalRated) * 100) : 0,
    stats,
    top: stats[0] ?? null,
    lovesMore: lovesMore && (lovesMore.diff ?? 0) > 0 ? lovesMore : null,
    toughest: toughest && (toughest.diff ?? 0) < 0 && toughest.id !== lovesMore?.id ? toughest : null,
    crowdTop,
  };
}
