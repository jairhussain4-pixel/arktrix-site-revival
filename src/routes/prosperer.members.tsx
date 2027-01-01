import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMemberVip } from "@/lib/member-vip.functions";
import { BookOpen, Headphones, Home, MessageCircleHeart, ScrollText } from "lucide-react";
import { cn } from "@/lib/utils";
import { Toaster } from "@/components/ui/sonner";
import { HomeTab } from "@/components/members-prosperer/HomeTab";
import { AudioTab } from "@/components/members-prosperer/AudioTab";
import { PrayersTab } from "@/components/members-prosperer/PrayersTab";
import { VersesTab } from "@/components/members-prosperer/VersesTab";
import { CounselTab } from "@/components/members-prosperer/CounselTab";
import { useLocalState } from "@/components/members-prosperer/use-local-state";
import { MemberLogin } from "@/components/members-prosperer/MemberLogin";
import { useMemberSession } from "@/components/members-prosperer/use-member-session";
import { ProspererMembersTracking } from "@/components/members-prosperer/Offer4MembersTracking";
import { EMPTY_PROSPERITY, type ProsperityState } from "@/lib/members-streak";

// Isolated French members area. Offer 1 keeps /members untouched.
export const Route = createFileRoute("/prosperer/members")({
  head: () => ({
    meta: [
      { title: "Espace membres — Graine de Foi | Time to Prosperity" },
      { name: "description", content: "Votre espace membres : verset du jour, série de prière, audios et versets bibliques." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Espace membres — Graine de Foi" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "theme-color", content: "#141a2e" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Nunito+Sans:wght@400;600;700&display=swap" },
    ],
  }),
  component: ProspererMembersPage,
});

const TABS = [
  { id: "home", label: "Aujourd'hui", Icon: Home },
  { id: "counsel", label: "Guide", Icon: MessageCircleHeart },
  { id: "audio", label: "Audios", Icon: Headphones },
  { id: "prayers", label: "Prières", Icon: ScrollText },
  { id: "verses", label: "Versets", Icon: BookOpen },
] as const;
type TabId = (typeof TABS)[number]["id"];

function ProspererMembersPage() {
  const { state, login, logout } = useMemberSession();
  if (state.status === "loading") {
    return (
      <div className="members-theme dark min-h-screen bg-background">
        <ProspererMembersTracking />
      </div>
    );
  }
  if (state.status === "out") {
    return (
      <div className="members-theme dark min-h-screen bg-background text-foreground">
        <ProspererMembersTracking />
        <MemberLogin onLogin={login} />
        <Toaster />
      </div>
    );
  }
  return <ProspererMembersApp email={state.session.email} token={state.session.token} onLogout={logout} />;
}

function ProspererMembersApp({ email, token, onLogout }: { email: string; token: string; onLogout: () => void }) {
  const [tab, setTab] = useState<TabId>("home");
  const [pros, , prosReady] = useLocalState<ProsperityState>("ttpfr_prosperity", EMPTY_PROSPERITY);
  const checkVip = useServerFn(getMemberVip);
  const vip = useQuery({ queryKey: ["member-vip", token], queryFn: () => checkVip({ data: { token } }), staleTime: 0, retry: 1, refetchInterval: 30_000 });
  const vipActive = vip.data?.purchased === true;
  const vipClass = vipActive ? "vip-purchased" : vip.data?.purchased === false && !vip.isError ? "vip-treasure-btn" : "vip-checking";
  return (
    <div className="members-theme dark min-h-screen bg-background text-foreground">
      <ProspererMembersTracking />
      <header className="sticky top-0 z-10 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center justify-between gap-2 px-4 py-3">
          <p className="font-display text-xl font-bold text-primary">Graine de Foi</p>
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            <a
              href="/prosperer/vip-blessing"
              className={cn("inline-flex items-center gap-1 rounded-full bg-gold px-3 py-1 font-bold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", vipClass)}
            >
              <span className={cn(!vipActive && "vip-sparkle-a")} aria-hidden>{vipActive ? "✓" : "✨"}</span> Bénédiction VIP
            </a>
            <span className="max-w-[96px] truncate">{email}</span>
            <button type="button" onClick={onLogout} className="rounded border border-border px-2 py-1 hover:text-foreground">Déconnexion</button>
          </span>
        </div>
        {prosReady && (
          <button type="button" onClick={() => { setTab("home"); setTimeout(() => document.getElementById("missions")?.scrollIntoView({ behavior: "smooth" }), 50); }}
            className="mx-auto flex w-full max-w-md items-center gap-3 px-4 pb-3 text-left focus-visible:outline-none" aria-label={`Prospérité ${pros.value} %. Aller aux missions du jour`}>
            <span className="text-xs font-bold uppercase tracking-wider text-primary">✨ Prospérité</span>
            <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-secondary">
              <span className="block h-full rounded-full bg-gold shadow-glow transition-all duration-700" style={{ width: `${pros.value}%` }} />
            </span>
            <span className="text-sm font-extrabold tabular-nums text-primary">{pros.value}%</span>
          </button>
        )}
      </header>
      <main className="mx-auto max-w-md px-4 pb-28 pt-5">
        <a
          href="/prosperer/vip-blessing"
          className={cn("mb-5 flex items-center justify-between gap-3 rounded-2xl border-2 border-yellow-200/80 bg-gold px-4 py-4 text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", vipClass)}
        >
          <div className="relative z-10 flex items-center gap-3.5">
            <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-950/20 text-2xl shadow-inner">
              <span className="vip-treasure-rays" aria-hidden />
              <span className="relative z-10" aria-hidden>{vipActive ? "✓" : "🎁"}</span>
            </span>
            <div>
              <p className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-widest opacity-90">
                <span className={cn(!vipActive && "vip-sparkle-b")} aria-hidden>{vipActive ? "✓" : "✨"}</span> {vipActive ? "Achat confirmé" : "Trésor sacré débloqué"}
              </p>
              <p className="font-display text-2xl font-bold leading-tight">Bénédiction VIP</p>
              <p className="text-xs font-semibold opacity-85">{vipActive ? "Votre collection VIP a été achetée." : "Touchez pour découvrir votre cadeau privé"}</p>
            </div>
          </div>
          <span className="relative z-10 shrink-0 rounded-full bg-amber-950/25 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider ring-1 ring-amber-950/20">
            {vipActive ? "Actif ✓" : "Ouvrir →"}
          </span>
        </a>
        <div hidden={tab !== "home"}><HomeTab onOpenCounsel={() => setTab("counsel")} /></div>
        <div hidden={tab !== "counsel"}><CounselTab /></div>
        <div hidden={tab !== "audio"}><AudioTab /></div>
        <div hidden={tab !== "prayers"}><PrayersTab /></div>
        <div hidden={tab !== "verses"}><VersesTab /></div>
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur" aria-label="Navigation de l'espace membres">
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
