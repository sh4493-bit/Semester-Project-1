import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";

import { TopNavbar } from "@/components/top-navbar";
import {
  buildWrapped,
  flavorTitle,
  type WrappedCaption,
  type WrappedCount,
  type WrappedFlavor,
  type WrappedVote,
} from "@/utils/flavor-wrapped";
import { createClient } from "@/utils/supabase/server";

const slide = "rounded-3xl p-6 text-white shadow-lg sm:p-10";

export default async function HumorWrappedPage() {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const results = await Promise.all([
    supabase.from("caption_votes").select("caption_id, vote_value").eq("profile_id", user?.id ?? ""),
    supabase.from("caption_vote_counts").select("caption_id, up_votes, down_votes"),
    supabase.from("captions").select("id, humor_flavor_id").not("humor_flavor_id", "is", null),
    supabase.from("humor_flavors").select("id, slug"),
  ]);
  const failed = results.find((result) => result.error);
  if (failed?.error) {
    throw new Error(`Unable to load Humor Wrapped: ${failed.error.message}`);
  }

  const [votes, counts, captions, flavors] = results.map((result) => result.data ?? []);
  const wrapped = buildWrapped({
    votes: votes as WrappedVote[],
    counts: counts as WrappedCount[],
    captions: captions as WrappedCaption[],
    flavors: flavors as WrappedFlavor[],
  });
  const { top } = wrapped;

  return (
    <>
      <TopNavbar />
      <main className="page-shell min-h-screen px-4 py-8 sm:px-6">
        <div className="mx-auto max-w-3xl space-y-5">
          {!top ? (
            <section className={`${slide} bg-gradient-to-br from-indigo-600 via-fuchsia-600 to-orange-500 text-center`}>
              <p className="text-xs font-bold uppercase tracking-[0.24em] opacity-80">Humor Wrapped</p>
              <h1 className="mt-4 text-4xl font-extrabold sm:text-5xl">Your wrapped is waiting</h1>
              <p className="mx-auto mt-3 max-w-md text-base opacity-90">
                Rate a few captions as funny or not for me, and we&apos;ll show what kind of humor
                you&apos;re really into.
              </p>
              <Link
                href="/rate"
                className="mt-6 inline-flex rounded-full bg-white px-6 py-3 text-sm font-bold text-indigo-700"
              >
                Start rating
              </Link>
            </section>
          ) : (
            <>
              <section className={`${slide} bg-gradient-to-br from-indigo-600 via-fuchsia-600 to-orange-500`}>
                <p className="text-xs font-bold uppercase tracking-[0.24em] opacity-80">
                  Your humor, wrapped
                </p>
                <p className="mt-6 text-lg font-semibold opacity-90">Your humor personality is</p>
                <h1 className="mt-1 text-5xl font-extrabold leading-tight sm:text-7xl">
                  {flavorTitle(top.slug)}
                </h1>
                <p className="mt-6 text-xl font-semibold sm:text-2xl">
                  <span className="capitalize">{top.name}</span> made up{" "}
                  <span className="text-5xl font-extrabold sm:text-6xl">{top.sharePct}%</span> of your
                  laughs.
                </p>
                <p className="mt-2 text-sm opacity-90">
                  You found {top.liked} of {top.rated} {top.name} captions funny.
                </p>
              </section>

              <section className={`${slide} bg-gradient-to-br from-emerald-600 to-cyan-600`}>
                <p className="text-xs font-bold uppercase tracking-[0.24em] opacity-80">
                  Your laugh breakdown
                </p>
                <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">Where your laughs came from</h2>
                <ol className="mt-6 space-y-5">
                  {wrapped.stats.map((stat, index) => (
                    <li key={stat.id}>
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="text-xl font-bold capitalize sm:text-2xl">
                          <span className="mr-2 opacity-70">{index + 1}</span>
                          {stat.name}
                        </p>
                        <p className="text-3xl font-extrabold sm:text-4xl">{stat.sharePct}%</p>
                      </div>
                      <div className="mt-2 h-3 rounded-full bg-white/25">
                        <div
                          className="h-3 rounded-full bg-white"
                          style={{ width: `${Math.max(stat.sharePct, 2)}%` }}
                        />
                      </div>
                      <p className="mt-1 text-sm opacity-90">
                        You laughed at {stat.liked} of {stat.rated} ({stat.likePct}%)
                      </p>
                    </li>
                  ))}
                </ol>
              </section>

              <section className={`${slide} bg-gradient-to-br from-rose-600 to-purple-700`}>
                <p className="text-xs font-bold uppercase tracking-[0.24em] opacity-80">
                  You vs. the crowd
                </p>
                <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">How you compare</h2>
                <div className="mt-6 space-y-6">
                  {wrapped.lovesMore ? (
                    <div>
                      <p className="text-lg font-semibold">
                        You&apos;re way more into{" "}
                        <span className="capitalize underline decoration-white/50">{wrapped.lovesMore.name}</span>{" "}
                        than most people.
                      </p>
                      <p className="mt-2 text-5xl font-extrabold">+{wrapped.lovesMore.diff} pts</p>
                      <p className="mt-1 text-sm opacity-90">
                        You laughed {wrapped.lovesMore.likePct}% of the time. Everyone else:{" "}
                        {wrapped.lovesMore.crowdPct}%.
                      </p>
                    </div>
                  ) : null}
                  {wrapped.toughest ? (
                    <div>
                      <p className="text-lg font-semibold">
                        You&apos;re a tougher crowd on{" "}
                        <span className="capitalize underline decoration-white/50">{wrapped.toughest.name}</span>.
                      </p>
                      <p className="mt-2 text-5xl font-extrabold">{wrapped.toughest.diff} pts</p>
                      <p className="mt-1 text-sm opacity-90">
                        You laughed {wrapped.toughest.likePct}% of the time. Everyone else:{" "}
                        {wrapped.toughest.crowdPct}%.
                      </p>
                    </div>
                  ) : null}
                  {!wrapped.lovesMore && !wrapped.toughest ? (
                    <p className="text-lg font-semibold">
                      Rate at least two captions in a style to see how you compare with everyone.
                    </p>
                  ) : null}
                  {wrapped.crowdTop ? (
                    <p className="rounded-2xl bg-white/15 p-4 text-sm">
                      Everyone&apos;s favorite style right now:{" "}
                      <span className="font-bold capitalize">{wrapped.crowdTop.name}</span> (
                      {wrapped.crowdTop.pct}% laugh rate).
                    </p>
                  ) : null}
                </div>
              </section>

              <section className={`${slide} bg-gradient-to-br from-amber-500 to-orange-600`}>
                <p className="text-xs font-bold uppercase tracking-[0.24em] opacity-80">Your totals</p>
                <dl className="mt-5 grid grid-cols-3 gap-3 text-center">
                  {[
                    ["Captions rated", String(wrapped.totalRated)],
                    ["Laugh rate", `${wrapped.laughPct}%`],
                    ["Styles tried", String(wrapped.stats.length)],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-2xl bg-white/15 p-4">
                      <dd className="text-3xl font-extrabold sm:text-5xl">{value}</dd>
                      <dt className="mt-1 text-xs font-semibold uppercase tracking-wider opacity-90">
                        {label}
                      </dt>
                    </div>
                  ))}
                </dl>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link href="/rate" className="rounded-full bg-white px-5 py-3 text-sm font-bold text-orange-700">
                    Keep rating
                  </Link>
                  <Link
                    href="/profile"
                    className="rounded-full border border-white/70 px-5 py-3 text-sm font-bold text-white"
                  >
                    Share on my humor page
                  </Link>
                </div>
              </section>
            </>
          )}
        </div>
      </main>
    </>
  );
}
