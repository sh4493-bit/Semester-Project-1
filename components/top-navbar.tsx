import type { SupabaseClient } from "@supabase/supabase-js";

import { TopNavbarClient } from "@/components/top-navbar-client";
import { buildNotifications, type AppNotification } from "@/utils/notifications";
import { createClient } from "@/utils/supabase/server";

async function loadNotifications(
  supabase: SupabaseClient,
  userId: string,
  userCreatedAt: string,
): Promise<AppNotification[]> {
  try {
    const [votes, page, top] = await Promise.all([
      supabase
        .from("caption_votes")
        .select("vote_value, created_datetime_utc")
        .eq("profile_id", userId)
        .order("created_datetime_utc", { ascending: false })
        .limit(1000),
      supabase
        .from("user_public_profiles")
        .select("is_public, username, updated_at")
        .eq("profile_id", userId)
        .maybeSingle(),
      supabase
        .from("caption_vote_counts")
        .select("caption_id, up_votes")
        .order("up_votes", { ascending: false })
        .limit(1),
    ]);

    const voteRows = (votes.data ?? []) as { vote_value: number; created_datetime_utc: string }[];
    const topRow = (top.data?.[0] ?? null) as { caption_id: string; up_votes: number } | null;
    let topCaption = null;
    if (topRow && topRow.up_votes > 0) {
      const { data: caption } = await supabase
        .from("captions")
        .select("id, content")
        .eq("id", topRow.caption_id)
        .eq("is_public", true)
        .maybeSingle();
      if (caption?.content) {
        topCaption = { id: caption.id as string, content: caption.content as string, upVotes: topRow.up_votes };
      }
    }

    return buildNotifications({
      userCreatedAt,
      totalRated: voteRows.length,
      likedCount: voteRows.filter((vote) => vote.vote_value > 0).length,
      lastRatedAt: voteRows[0]?.created_datetime_utc ?? null,
      page: page.data
        ? {
            isPublic: Boolean(page.data.is_public),
            username: page.data.username as string,
            updatedAt: page.data.updated_at as string,
          }
        : null,
      topCaption,
    });
  } catch (error) {
    console.error("TopNavbar: Failed to build notifications", error);
    return [];
  }
}

export async function TopNavbar() {
  let user = null;
  let notifications: AppNotification[] = [];
  try {
    const supabase = await createClient();
    const {
      data: { user: fetchedUser },
    } = await supabase.auth.getUser();
    user = fetchedUser;
    if (user) {
      notifications = await loadNotifications(
        supabase as unknown as SupabaseClient,
        user.id,
        user.created_at ?? new Date().toISOString(),
      );
    }
  } catch (error) {
    console.error("TopNavbar: Failed to fetch user session from Supabase", error);
  }

  const siteTitle = process.env.NEXT_PUBLIC_SITE_TITLE?.trim() || "The LOL Report";

  return <TopNavbarClient user={user} siteTitle={siteTitle} notifications={notifications} />;
}
