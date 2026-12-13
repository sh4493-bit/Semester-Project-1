export type AppNotification = {
  id: string;
  title: string;
  preview: string;
  body: string[];
  time: string; // ISO timestamp
  href?: string;
  cta?: string;
};

export type NotificationInput = {
  userCreatedAt: string;
  totalRated: number;
  likedCount: number;
  lastRatedAt: string | null;
  page: { isPublic: boolean; username: string; updatedAt: string } | null;
  topCaption: { id: string; content: string; upVotes: number } | null;
};

// Builds the user's inbox from their own activity. Ids change when the
// underlying activity changes, so a new rating shows up as a new unread message.
export function buildNotifications(input: NotificationInput): AppNotification[] {
  const items: AppNotification[] = [
    {
      id: "welcome",
      title: "Welcome to The LOL Report",
      preview: "Rate captions to discover your sense of humor.",
      body: [
        "Welcome! Here is how it works: rate captions as funny or not for me, and we build a picture of your taste.",
        "Your dashboard compares you with the crowd, Humor Wrapped breaks down your favorite styles, and your humor page lets you share it all with friends.",
      ],
      time: input.userCreatedAt,
      href: "/rate",
      cta: "Start rating",
    },
  ];

  if (input.totalRated > 0 && input.lastRatedAt) {
    const pct = Math.round((input.likedCount / input.totalRated) * 100);
    items.push({
      id: `ratings-${input.totalRated}`,
      title: `You've rated ${input.totalRated} caption${input.totalRated === 1 ? "" : "s"}`,
      preview: `You laughed at ${pct}% of them.`,
      body: [
        `You have rated ${input.totalRated} caption${input.totalRated === 1 ? "" : "s"} so far and found ${input.likedCount} of them funny. That is a ${pct}% laugh rate.`,
        "Check your dashboard to see how your taste compares with everyone else, or open Humor Wrapped for your style breakdown.",
      ],
      time: input.lastRatedAt,
      href: "/flavors",
      cta: "Open Humor Wrapped",
    });
  }

  if (!input.page) {
    items.push({
      id: "page-create",
      title: "Make your humor page",
      preview: "Pick a theme and show off your favorites.",
      body: [
        "You have not created your humor page yet. Choose a username, an emoji and a theme, then pick up to six favorites from the captions you rated funny.",
        "It stays private until you decide to publish it.",
      ],
      time: input.userCreatedAt,
      href: "/profile",
      cta: "Create my page",
    });
  } else if (input.page.isPublic) {
    items.push({
      id: `page-live-${input.page.username}-${input.page.updatedAt}`,
      title: "Your humor page is live",
      preview: `Anyone can visit /u/${input.page.username}.`,
      body: [
        `Your page is public at /u/${input.page.username}. Anyone with the link can see it, no account needed.`,
        "Share it with friends and see if they find the same things funny.",
      ],
      time: input.page.updatedAt,
      href: `/u/${input.page.username}`,
      cta: "View my page",
    });
  } else {
    items.push({
      id: `page-private-${input.page.updatedAt}`,
      title: "Your humor page is still private",
      preview: "Switch it to public when you are ready to share.",
      body: [
        "Your page is saved but private, so only you can see it.",
        "When you are ready, open the editor and turn on Make my page public.",
      ],
      time: input.page.updatedAt,
      href: "/profile",
      cta: "Open the editor",
    });
  }

  if (input.topCaption) {
    items.push({
      id: `crowd-${input.topCaption.id}`,
      title: "Crowd favorite right now",
      preview: `“${input.topCaption.content}”`,
      body: [
        `The most-loved caption at the moment is: “${input.topCaption.content}”`,
        `${input.topCaption.upVotes} ${input.topCaption.upVotes === 1 ? "person" : "people"} found it funny. Do you agree?`,
      ],
      time: input.userCreatedAt,
      href: "/rate",
      cta: "Rate it yourself",
    });
  }

  return items.sort((a, b) => b.time.localeCompare(a.time));
}
