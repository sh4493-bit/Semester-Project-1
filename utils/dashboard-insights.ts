// Pure calculations for the personal dashboard (no I/O, easy to test).

export type MyVote = { caption_id: string; vote_value: number; created_datetime_utc: string };
export type CrowdCount = { caption_id: string; up_votes: number; down_votes: number };
export type CaptionRow = {
  id: string;
  content: string | null;
  image_id: string | null;
  humor_flavor_id: string | null;
};
export type Flavor = { id: string; slug: string };

export function buildInsights({
  votes,
  counts,
  captions,
  flavors,
  now,
}: {
  votes: MyVote[];
  counts: CrowdCount[];
  captions: CaptionRow[];
  flavors: Flavor[];
  now: Date;
}) {
  const captionById = new Map(captions.map((caption) => [caption.id, caption]));
  const countById = new Map(counts.map((count) => [count.caption_id, count]));
  // Only ratings on captions that are still visible count toward the cards.
  const myVotes = votes.filter((vote) => captionById.has(vote.caption_id));
  const ratedIds = new Set(myVotes.map((vote) => vote.caption_id));

  // You vs. the crowd: compare each rating with everyone else's majority.
  let compared = 0;
  let agreed = 0;
  let boldest: { captionId: string; liked: boolean; agreePct: number } | null = null;
  for (const vote of myVotes) {
    const count = countById.get(vote.caption_id);
    const liked = vote.vote_value > 0;
    const othersUp = (count?.up_votes ?? 0) - (liked ? 1 : 0);
    const othersDown = (count?.down_votes ?? 0) - (liked ? 0 : 1);
    const total = othersUp + othersDown;
    if (total <= 0 || othersUp === othersDown) continue;

    compared += 1;
    if (liked === othersUp > othersDown) {
      agreed += 1;
      continue;
    }
    const agreePct = Math.round(((liked ? othersUp : othersDown) / total) * 100);
    if (!boldest || agreePct < boldest.agreePct) {
      boldest = { captionId: vote.caption_id, liked, agreePct };
    }
  }

  // Humor style: likes per flavor.
  const styles = flavors
    .map((flavor) => {
      const rated = myVotes.filter(
        (vote) => captionById.get(vote.caption_id)?.humor_flavor_id === flavor.id,
      );
      return {
        name: flavor.slug.replace(/[-_]+/g, " "),
        rated: rated.length,
        liked: rated.filter((vote) => vote.vote_value > 0).length,
      };
    })
    .filter((style) => style.rated > 0)
    .sort((a, b) => b.liked - a.liked || b.rated - a.rated || a.name.localeCompare(b.name));

  // Activity: ratings per day for the last 7 days (UTC).
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now.getTime() - (6 - index) * 24 * 60 * 60 * 1000);
    const key = date.toISOString().slice(0, 10);
    return {
      key,
      label: date.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }),
      count: myVotes.filter(
        (vote) => new Date(vote.created_datetime_utc).toISOString().slice(0, 10) === key,
      ).length,
    };
  });

  // Crowd favorites: most funny votes, then highest share of funny votes.
  const share = (count: CrowdCount) => count.up_votes / (count.up_votes + count.down_votes || 1);
  const favorites = counts
    .filter((count) => captionById.has(count.caption_id) && count.up_votes > 0)
    .sort(
      (a, b) =>
        b.up_votes - a.up_votes || share(b) - share(a) || a.caption_id.localeCompare(b.caption_id),
    )
    .slice(0, 3)
    .map((count) => ({
      captionId: count.caption_id,
      upVotes: count.up_votes,
      funnyPct: Math.round(share(count) * 100),
      rated: ratedIds.has(count.caption_id),
    }));

  return {
    totalRated: ratedIds.size,
    leftToRate: captions.length - ratedIds.size,
    compared,
    agreementPct: compared > 0 ? Math.round((agreed / compared) * 100) : null,
    boldest,
    styles,
    days,
    favorites,
  };
}
