import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BookOpen, Headphones, Home, MessageCircleHeart, ScrollText } from "lucide-react";
import { cn } from "@/lib/utils";
import { Toaster } from "@/components/ui/sonner";
import { HomeTab } from "@/components/members-es/HomeTab";
import { AudioTab } from "@/components/members-es/AudioTab";
import { PrayersTab } from "@/components/members-es/PrayersTab";
import { VersesTab } from "@/components/members-es/VersesTab";
import { CounselTab } from "@/components/members-es/CounselTab";
import { useLocalState } from "@/components/members-es/use-local-state";
import { MemberLogin } from "@/components/members-es/MemberLogin";
import { useMemberSession } from "@/components/members-es/use-member-session";
import { pauseMembersAudio } from "@/components/members-es/pause-members-audio";
import { MEMBER_ES_PROSPERITY_KEY } from "@/lib/members-content-es";
import { EMPTY_PROSPERITY, isProsperityState, type ProsperityState } from "@/lib/members-streak-es";

export const Route = createFileRoute("/es/members")({
  head: () => ({
    meta: [
      { title: "Área de Miembros — Semilla de Fe | Tiempo de Prosperar" },
      {
        name: "description",
        content: "Tu área de miembros de Semilla de Fe: versículo diario, racha de oración, audios de oración y versículos bíblicos.",
      },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Área de Miembros — Semilla de Fe" },
      { property: "og:description", content: "Versículo diario, audios de oración y oraciones para cada área de la vida." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "theme-color", content: "#141a2e" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Nunito+Sans:wght@400;600;700&display=swap",
      },
    ],
  }),
  component: MembersEsPage,
});

const TABS = [
  { id: "home", label: "Hoy", Icon: Home },
  { id: "counsel", label: "Guía", Icon: MessageCircleHeart },
  { id: "audio", label: "Audios", Icon: Headphones },
  { id: "prayers", label: "Oraciones", Icon: ScrollText },
  { id: "verses", label: "Versículos", Icon: BookOpen },
] as const;
type TabId = (typeof TABS)[number]["id"];

function useEsMembersTracking() {
  useEffect(() => {
    const utmifyUrl = "https://cdn.utmify.com.br/scripts/utms/latest.js";
    if (!document.querySelector(`script[src="${utmifyUrl}"]`)) {
      const s = document.createElement("script");
      s.src = utmifyUrl;
      s.async = true;
      s.defer = true;
      s.setAttribute("data-utmify-prevent-xcod-sck", "");
      s.setAttribute("data-utmify-prevent-subids", "");
      document.head.appendChild(s);
    }

    const host = window.location.hostname;
    const isProd = host === "timetoprosperity.com" || host === "www.timetoprosperity.com";
    if (!isProd || (window as unknown as { __metaAutomation?: boolean }).__metaAutomation) return;
    type FbqFn = ((...args: unknown[]) => void) & {
      callMethod?: (...args: unknown[]) => void;
      queue?: unknown[];
      push?: unknown;
      loaded?: boolean;
      version?: string;
    };
    const w = window as unknown as {
      fbq?: FbqFn;
      _fbq?: unknown;
      __esMembersPixelInit?: boolean;
    };
    if (w.__esMembersPixelInit) return;
    w.__esMembersPixelInit = true;
    if (!w.fbq) {
      const n: FbqFn = function (...args: unknown[]) {
        if (n.callMethod) n.callMethod(...args);
        else n.queue?.push(args);
      };
      n.push = n;
      n.loaded = true;
      n.version = "2.0";
      n.queue = [];
      w.fbq = n;
      if (!w._fbq) w._fbq = n;
      const t = document.createElement("script");
      t.async = true;
      t.src = "https://connect.facebook.net/en_US/fbevents.js";
      document.head.appendChild(t);
    }
    w.fbq("init", "1212348984451105", {}, { agent: "lovable" });
    w.fbq("track", "PageView");
  }, []);
}

function MembersEsPage() {
  useEsMembersTracking();
  const { state, login, logout } = useMemberSession();
  if (state.status === "loading") return <div className="members-theme dark min-h-screen bg-background" />;
  if (state.status === "out") {
    return (
      <div className="members-theme dark min-h-screen bg-background text-foreground">
        <MemberLogin onLogin={login} />
        <Toaster />
      </div>
    );
  }
  return <MembersEsApp email={state.session.email} onLogout={logout} />;
}

interface MembersEsAppProps {
  email: string;
  onLogout: () => void;
}

function MembersEsApp({ email, onLogout }: MembersEsAppProps) {
  const [tab, setTab] = useState<TabId>("home");
  const [pros, , prosReady] = useLocalState<ProsperityState>(MEMBER_ES_PROSPERITY_KEY, EMPTY_PROSPERITY, isProsperityState);
  const vipActive = false;
  const vipClass = "vip-treasure-btn";
  return (
    <div className="members-theme dark min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center justify-between gap-2 px-4 py-3">
          <p className="shrink-0 whitespace-nowrap font-display text-xl font-bold text-primary">Semilla de Fe</p>
          <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
            <a
              href="/vip-blessing"
              className={cn(
                "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-gold px-3 py-1 font-bold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                vipClass,
              )}
            >
              <span className={cn(!vipActive && "vip-sparkle-a")} aria-hidden>
                {vipActive ? "✓" : "✨"}
              </span>{" "}
              Bendición VIP
            </a>
            <span className="max-w-[88px] truncate">{email}</span>
            <button
              type="button"
              onClick={onLogout}
              className="shrink-0 whitespace-nowrap rounded border border-border px-2 py-1 hover:text-foreground"
            >
              Salir
            </button>
          </span>
        </div>
        {prosReady && (
          <button
            type="button"
            onClick={() => {
              pauseMembersAudio();
              setTab("home");
              setTimeout(() => document.getElementById("missions")?.scrollIntoView({ behavior: "smooth" }), 50);
            }}
            className="mx-auto flex w-full max-w-md items-center gap-3 px-4 pb-3 text-left focus-visible:outline-none"
            aria-label={`Prosperidad ${pros.value}%. Ir a las misiones de hoy`}
          >
            <span className="text-xs font-bold uppercase tracking-wider text-primary">✨ Prosperidad</span>
            <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-secondary">
              <span className="block h-full rounded-full bg-gold shadow-glow transition-all duration-700" style={{ width: `${pros.value}%` }} />
            </span>
            <span className="text-sm font-extrabold tabular-nums text-primary">{pros.value}%</span>
          </button>
        )}
      </header>
      <main className="mx-auto max-w-md px-4 pb-28 pt-5">
        <a
          href="/vip-blessing"
          className={cn(
            "mb-5 flex items-center justify-between gap-3 rounded-2xl border-2 border-yellow-200/80 bg-gold px-4 py-4 text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            vipClass,
          )}
        >
          <div className="relative z-10 flex items-center gap-3.5">
            <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-950/20 text-2xl shadow-inner">
              <span className="vip-treasure-rays" aria-hidden />
              <span className="relative z-10" aria-hidden>
                {vipActive ? "✓" : "🎁"}
              </span>
              <span className="vip-sparkle-a absolute -top-1 -right-1 text-xs" aria-hidden>
                ✦
              </span>
              <span className="vip-sparkle-b absolute -bottom-1 -left-1 text-[10px]" aria-hidden>
                ✨
              </span>
              <span className="vip-sparkle-c absolute top-0 left-0 text-[10px]" aria-hidden>
                ★
              </span>
            </span>
            <div>
              <p className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-widest opacity-90">
                <span className={cn(!vipActive && "vip-sparkle-b")} aria-hidden>
                  {vipActive ? "✓" : "✨"}
                </span>{" "}
                {vipActive ? "Compra confirmada" : "Tesoro Sagrado Desbloqueado"}
              </p>
              <p className="font-display text-2xl font-bold leading-tight">Bendición VIP</p>
              <p className="text-xs font-semibold opacity-85">
                {vipActive ? "Tu colección VIP ha sido comprada." : "Toca ahora para revelar tu regalo privado"}
              </p>
            </div>
          </div>
          <span className="relative z-10 shrink-0 rounded-full bg-amber-950/25 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider ring-1 ring-amber-950/20">
            {vipActive ? "Activo ✓" : "Abrir →"}
          </span>
        </a>
        <div hidden={tab !== "home"}>
          <HomeTab
            onOpenCounsel={() => {
              pauseMembersAudio();
              setTab("counsel");
            }}
          />
        </div>
        <div hidden={tab !== "counsel"}>
          <CounselTab />
        </div>
        <div hidden={tab !== "audio"}>
          <AudioTab />
        </div>
        <div hidden={tab !== "prayers"}>
          <PrayersTab />
        </div>
        <div hidden={tab !== "verses"}>
          <VersesTab />
        </div>
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur" aria-label="Navegación de miembros">
        <div className="mx-auto grid max-w-md grid-cols-5">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => {
                pauseMembersAudio();
                setTab(id);
                window.scrollTo({ top: 0 });
              }}
              aria-current={tab === id ? "page" : undefined}
              className={cn(
                "flex flex-col items-center gap-1 py-3 text-xs font-semibold transition-colors",
                tab === id ? "text-primary" : "text-muted-foreground",
              )}
            >
              <Icon className="h-5 w-5" aria-hidden />
              {label}
            </button>
          ))}
        </div>
      </nav>
      <Toaster />
    </div>
  );
}
