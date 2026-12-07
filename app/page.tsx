import { PendingVoteSync } from "@/components/pending-vote-sync";
import { LandingPage } from "@/components/landing-page";
import { PersonalDashboard } from "@/components/personal-dashboard";
import { TopNavbar } from "@/components/top-navbar";
import { createClient } from "@/utils/supabase/server";
import Link from "next/link";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return <LandingPage />;
  }

  // Admin reports are simply hidden if the study views are unavailable.
  const { data: studies, error: studiesError } = await supabase
    .from("studies")
    .select("id")
    .order("id", { ascending: false })
    .limit(1);
  if (studiesError) console.warn(`Unable to load studies: ${studiesError.message}`);

  const latestStudyId = studies?.[0]?.id ?? null;
  const additionalReports = [
    {
      title: "Study detail",
      description: "Review study vote details",
      href: latestStudyId ? `/study/${latestStudyId}/study-detail` : null,
    },
    {
      title: "Study engagement risk",
      description: "Find low-engagement raters",
      href: latestStudyId ? `/study/${latestStudyId}/engagement-risk` : null,
    },
    {
      title: "Study-to-study comparison",
      description: "Compare two studies",
      href: "/reports/study-comparison",
    },
    {
      title: "Weekly humor study summary",
      description: "Track weekly study trends",
      href: "/reports/weekly-study-summary",
    },
    {
      title: "Study voting span by user",
      description: "Review voting duration",
      href: latestStudyId ? `/study/${latestStudyId}/vote-timing` : null,
    },
    {
      title: "Study upvote percentage by user",
      description: "Compare individual upvote rates",
      href: latestStudyId ? `/study/${latestStudyId}/user-upvote-rate` : null,
    },
    {
      title: "Selected user report",
      description: "Analyze selected raters together",
      href: latestStudyId ? `/study/${latestStudyId}/selected-user-report` : null,
    },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <TopNavbar />
      <main className="page-shell flex-1 px-4 py-8 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="app-kicker text-xs font-semibold uppercase tracking-[0.24em]">
                The LOL Report
              </p>
              <h1 className="mt-2 text-3xl font-semibold">Your humor dashboard</h1>
              <p className="app-muted mt-1 text-sm">
                Signed in as <span className="font-semibold text-foreground">{user.email}</span>
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/profile"
                className="app-button inline-flex min-h-11 items-center rounded-full px-5 py-2 text-sm font-semibold transition"
              >
                My humor page
              </Link>
              <Link
                href="/rate"
                className="app-button app-button-primary inline-flex min-h-11 items-center rounded-full px-5 py-2 text-sm font-semibold transition"
              >
                Rate captions
              </Link>
            </div>
          </header>
          <PendingVoteSync />

          <PersonalDashboard userId={user.id} />

          {latestStudyId ? (
            <details className="app-panel mt-6 rounded-2xl p-4">
              <summary className="cursor-pointer text-sm font-semibold">Admin reports</summary>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 md:grid-cols-3">
                {additionalReports.map((report) =>
                  report.href ? (
                    <Link
                      key={report.title}
                      href={report.href}
                      className="app-button rounded-lg px-3 py-2 text-sm transition"
                    >
                      <span className="block font-medium">{report.title}</span>
                      <span className="app-muted mt-0.5 block text-xs">{report.description}</span>
                    </Link>
                  ) : null,
                )}
              </div>
            </details>
          ) : null}
        </div>
      </main>
    </div>
  );
}
