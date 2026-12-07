import Image from "next/image";
import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";

import {
  buildInsights,
  type CaptionRow,
  type CrowdCount,
  type Flavor,
  type MyVote,
} from "@/utils/dashboard-insights";
import { createClient } from "@/utils/supabase/server";

function CardHeading({ kicker, title }: { kicker: string; title: string }) {
  return (
    <>
      <p className="app-kicker text-xs font-semibold uppercase tracking-[0.2em]">{kicker}</p>
      <h2 className="mt-1 text-xl font-semibold">{title}</h2>
    </>
  );
}

function EmptyCard({ message }: { message: string }) {
  return (
    <p className="app-muted mt-4 text-sm">
      {message}{" "}
      <Link href="/rate" className="font-semibold underline">
        Rate captions
      </Link>
    </p>
  );
}

// Image first, caption text immediately underneath, nothing in between.
function Meme({ content, imageUrl }: { content: string; imageUrl: string | null }) {
  return (
    <>
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt=""
          width={800}
          height={600}
          unoptimized
          className="h-auto w-full rounded-xl object-contain"
        />
      ) : null}
      <p className="mt-2 text-sm">{content}</p>
    </>
  );
}

export async function PersonalDashboard({ userId }: { userId: string }) {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const results = await Promise.all([
    supabase
      .from("caption_votes")
      .select("caption_id, vote_value, created_datetime_utc")
      .eq("profile_id", userId),
    supabase.from("caption_vote_counts").select("caption_id, up_votes, down_votes"),
    supabase
      .from("captions")
      .select("id, content, image_id, humor_flavor_id")
      .eq("is_public", true)
      .not("content", "is", null),
    supabase.from("humor_flavors").select("id, slug"),
  ]);

  const failed = results.find((result) => result.error);
  if (failed?.error) {
    console.warn(`Unable to load dashboard: ${failed.error.message}`);
    return (
      <p className="app-panel mt-6 rounded-2xl p-6 text-sm">
        Your stats couldn&apos;t load right now. Try refreshing the page.
      </p>
    );
  }

  const [votes, counts, captionRows, flavors] = results.map((result) => result.data ?? []);
  const captions = captionRows as CaptionRow[];
  const insights = buildInsights({
    votes: votes as MyVote[],
    counts: counts as CrowdCount[],
    captions,
    flavors: flavors as Flavor[],
    now: new Date(),
  });

  const captionById = new Map(captions.map((caption) => [caption.id, caption]));
  const shownIds = [
    ...insights.favorites.map((favorite) => favorite.captionId),
    ...(insights.boldest ? [insights.boldest.captionId] : []),
  ];
  const imageIds = shownIds.flatMap((id) => captionById.get(id)?.image_id ?? []);
  const { data: images } = imageIds.length
    ? await supabase.from("images").select("id, url").in("id", imageIds)
    : { data: [] };
  const urlById = new Map(
    (images ?? []).map((image: { id: string; url: string | null }) => [image.id, image.url]),
  );
  const meme = (captionId: string) => {
    const caption = captionById.get(captionId);
    return {
      content: caption?.content ?? "",
      imageUrl: urlById.get(caption?.image_id ?? "") ?? null,
    };
  };

  const maxLiked = Math.max(1, ...insights.styles.map((style) => style.liked));
  const maxDay = Math.max(1, ...insights.days.map((day) => day.count));

  return (
    <div className="mt-6 grid gap-4 md:grid-cols-2">
      <section className="app-panel rounded-2xl p-6">
        <CardHeading kicker="You vs. the crowd" title="Is your taste normal?" />
        {insights.agreementPct === null ? (
          <EmptyCard message="Rate a few items to compare your taste." />
        ) : (
          <>
            <p className="mt-4 text-5xl font-semibold">{insights.agreementPct}%</p>
            <p className="app-muted mt-1 text-sm">
              of the time you agree with the majority ({insights.compared} compared)
            </p>
            {insights.boldest ? (
              <div className="mt-4 max-w-xs">
                <p className="mb-2 text-sm font-semibold">
                  Your boldest take: you said {insights.boldest.liked ? "funny" : "not for me"}, and
                  only {insights.boldest.agreePct}% of others agreed
                </p>
                <Meme {...meme(insights.boldest.captionId)} />
              </div>
            ) : (
              <p className="mt-4 text-sm">You haven&apos;t gone against the crowd yet.</p>
            )}
          </>
        )}
      </section>

      <section className="app-panel rounded-2xl p-6">
        <CardHeading kicker="Your humor style" title="What makes you laugh?" />
        {insights.styles.length === 0 ? (
          <EmptyCard message="Rate a few items to reveal your style." />
        ) : (
          <ul className="mt-4 space-y-3">
            {insights.styles.map((style) => (
              <li key={style.name}>
                <div className="flex justify-between gap-3 text-sm">
                  <span className="font-medium capitalize">{style.name}</span>
                  <span className="app-muted">
                    {style.liked} of {style.rated} funny
                  </span>
                </div>
                <div className="mt-1 h-2.5 rounded-full bg-slate-400/20">
                  <div
                    className="h-2.5 rounded-full bg-indigo-500"
                    style={{ width: `${(style.liked / maxLiked) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="app-panel rounded-2xl p-6">
        <CardHeading kicker="Your activity" title="What have you rated?" />
        <p className="mt-4 text-sm">
          <span className="text-3xl font-semibold">{insights.totalRated}</span> rated ·{" "}
          {insights.leftToRate} left
        </p>
        <ol className="mt-4 grid grid-cols-7 gap-2" aria-label="Ratings in the last 7 days">
          {insights.days.map((day) => (
            <li key={day.key} className="text-center text-xs">
              <span className="block">{day.count}</span>
              <span className="mt-1 flex h-20 items-end rounded bg-slate-400/10">
                <span
                  className="block w-full rounded bg-emerald-500"
                  style={{ height: `${(day.count / maxDay) * 100}%` }}
                />
              </span>
              <span className="app-muted mt-1 block">{day.label}</span>
            </li>
          ))}
        </ol>
        {insights.leftToRate > 0 ? (
          <Link
            href="/rate"
            className="app-button app-button-primary mt-4 inline-flex rounded-full px-5 py-2 text-sm font-semibold"
          >
            Keep rating
          </Link>
        ) : (
          <p className="app-muted mt-4 text-sm">You&apos;re all caught up.</p>
        )}
      </section>

      <section className="app-panel rounded-2xl p-6">
        <CardHeading kicker="Crowd favorites" title="What's everyone loving?" />
        {insights.favorites.length === 0 ? (
          <p className="app-muted mt-4 text-sm">No favorites yet.</p>
        ) : (
          <ol className="mt-4 space-y-5">
            {insights.favorites.map((favorite) => (
              <li key={favorite.captionId} className="max-w-xs">
                <Meme {...meme(favorite.captionId)} />
                <p className="app-muted mt-1 text-xs">
                  {favorite.funnyPct}% found this funny ·{" "}
                  {favorite.rated ? "You rated it" : "You haven't rated it"}
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
