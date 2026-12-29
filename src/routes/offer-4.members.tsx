import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMemberVip } from "@/lib/member-vip.functions";
import { BookOpen, Headphones, Home, MessageCircleHeart, ScrollText } from "lucide-react";
import { cn } from "@/lib/utils";
import { Toaster } from "@/components/ui/sonner";
import { HomeTab } from "@/components/members-4/HomeTab";
import { AudioTab } from "@/components/members-4/AudioTab";
import { PrayersTab } from "@/components/members-4/PrayersTab";
import { VersesTab } from "@/components/members-4/VersesTab";
import { CounselTab } from "@/components/members-4/CounselTab";
import { useLocalState } from "@/components/members-4/use-local-state";
import { MemberLogin } from "@/components/members-4/MemberLogin";
import { useMemberSession } from "@/components/members-4/use-member-session";
import { Offer4MembersTracking } from "@/components/members-4/Offer4MembersTracking";
import { EMPTY_PROSPERITY, type ProsperityState } from "@/lib/members-streak";

// Offer 4 members area. Offer 1 keeps /members untouched.
export const Route = createFileRoute("/offer-4/members")({
  head: () => ({
    meta: [
      { title: "Members Area — Seed of Faith | Time to Prosperity" },
      { name: "description", content: "Your Seed of Faith members area: daily verse, prayer streak, prayer audios and Bible verses." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Members Area — Seed of Faith" },
      { property: "og:description", content: "Daily verse, prayer audios and prayers for every area of life." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "theme-color", content: "#141a2e" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Nunito+Sans:wght@400;600;700&display=swap" },
    ],
  }),
  component: Offer4MembersPage,
});

const TABS = [
  { id: "home", label: "Today", Icon: Home },
  { id: "counsel", label: "Guide", Icon: MessageCircleHeart },
  { id: "audio", label: "Audios", Icon: Headphones },
  { id: "prayers", label: "Prayers", Icon: ScrollText },
  { id: "verses", label: "Verses", Icon: BookOpen },
] as const;
type TabId = (typeof TABS)[number]["id"];

function Offer4MembersPage() {
  const { state, login, logout } = useMemberSession();
  if (state.status === "loading") {
    return (
      <div className="members-theme dark min-h-screen bg-background">
        <Offer4MembersTracking />
      </div>
    );
  }
  if (state.status === "out") {
    return (
      <div className="members-theme dark min-h-screen bg-background text-foreground">
        <Offer4MembersTracking />
        <MemberLogin onLogin={login} />
        <Toaster />
      </div>
    );
  }
  return <Offer4MembersApp email={state.session.email} token={state.session.token} onLogout={logout} />;
}

interface Offer4MembersAppProps { email: string; token: string; onLogout: () => void }

function Offer4MembersApp({ email, token, onLogout }: Offer4MembersAppProps) {
  const [tab, setTab] = useState<TabId>("home");
  const [pros, , prosReady] = useLocalState<ProsperityState>("ttp4_prosperity", EMPTY_PROSPERITY);
  const checkVip = useServerFn(getMemberVip);
  const vip = useQuery({ queryKey: ["member-vip", token], queryFn: () => checkVip({ data: { token } }), staleTime: 0, retry: 1, refetchInterval: 30_000 });
  const vipActive = vip.data?.purchased === true;
  const vipClass = vipActive ? "vip-purchased" : vip.data?.purchased === false && !vip.isError ? "vip-treasure-btn" : "vip-checking";
  return (
    <div className="members-theme dark min-h-screen bg-background text-foreground">
      <Offer4MembersTracking />
      <header className="sticky top-0 z-10 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center justify-between gap-2 px-4 py-3">
          <p className="font-display text-xl font-bold text-primary">Seed of Faith</p>
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            <a
              href="/offer-4/vip-blessing"
              className={cn("inline-flex items-center gap-1 rounded-full bg-gold px-3 py-1 font-bold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", vipClass)}
            >
              <span className={cn(!vipActive && "vip-sparkle-a")} aria-hidden>{vipActive ? "✓" : "✨"}</span> VIP Blessing
            </a>
            <span className="max-w-[96px] truncate">{email}</span>
            <button type="button" onClick={onLogout} className="rounded border border-border px-2 py-1 hover:text-foreground">Sign out</button>
          </span>
        </div>
        {prosReady && (
          <button type="button" onClick={() => { setTab("home"); setTimeout(() => document.getElementById("missions")?.scrollIntoView({ behavior: "smooth" }), 50); }}
            className="mx-auto flex w-full max-w-md items-center gap-3 px-4 pb-3 text-left focus-visible:outline-none" aria-label={`Prosperity ${pros.value}%. Go to today's missions`}>
            <span className="text-xs font-bold uppercase tracking-wider text-primary">✨ Prosperity</span>
            <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-secondary">
              <span className="block h-full rounded-full bg-gold shadow-glow transition-all duration-700" style={{ width: `${pros.value}%` }} />
            </span>
            <span className="text-sm font-extrabold tabular-nums text-primary">{pros.value}%</span>
          </button>
        )}
      </header>
      <main className="mx-auto max-w-md px-4 pb-28 pt-5">
        <a
          href="/offer-4/vip-blessing"
          className={cn("mb-5 flex items-center justify-between gap-3 rounded-2xl border-2 border-yellow-200/80 bg-gold px-4 py-4 text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", vipClass)}
        >
          <div className="relative z-10 flex items-center gap-3.5">
            <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-950/20 text-2xl shadow-inner">
              <span className="vip-treasure-rays" aria-hidden />
              <span className="relative z-10" aria-hidden>{vipActive ? "✓" : "🎁"}</span>
              <span className="vip-sparkle-a absolute -top-1 -right-1 text-xs" aria-hidden>✦</span>
              <span className="vip-sparkle-b absolute -bottom-1 -left-1 text-[10px]" aria-hidden>✨</span>
              <span className="vip-sparkle-c absolute top-0 left-0 text-[10px]" aria-hidden>★</span>
            </span>
            <div>
              <p className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-widest opacity-90">
                <span className={cn(!vipActive && "vip-sparkle-b")} aria-hidden>{vipActive ? "✓" : "✨"}</span> {vipActive ? "Purchase confirmed" : "Sacred Treasure Unlocked"}
              </p>
              <p className="font-display text-2xl font-bold leading-tight">VIP Blessing</p>
              <p className="text-xs font-semibold opacity-85">{vipActive ? "Your VIP collection has been purchased." : "Tap now to reveal your private gift"}</p>
            </div>
          </div>
          <span className="relative z-10 shrink-0 rounded-full bg-amber-950/25 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider ring-1 ring-amber-950/20">
            {vipActive ? "Active ✓" : "Open →"}
          </span>
        </a>
        <div hidden={tab !== "home"}><HomeTab onOpenCounsel={() => setTab("counsel")} /></div>
        <div hidden={tab !== "counsel"}><CounselTab /></div>
        <div hidden={tab !== "audio"}><AudioTab /></div>
        <div hidden={tab !== "prayers"}><PrayersTab /></div>
        <div hidden={tab !== "verses"}><VersesTab /></div>
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur" aria-label="Members navigation">
        <div className="mx-auto grid max-w-md grid-cols-5">
          {TABS.map(({ id, label, Icon }) => (
            <button key={id} onClick={() => { setTab(id); window.scrollTo({ top: 0 }); }} aria-current={tab === id ? "page" : undefined}
              className={cn("flex flex-col items-center gap-1 py-3 text-xs font-semibold transition-colors", tab === id ? "text-primary" : "text-muted-foreground")}>
              <Icon className="h-5 w-5" aria-hidden />{label}
            </button>
          ))}
        </div>
      </nav>
      <Toaster />
    </div>
  );
}
