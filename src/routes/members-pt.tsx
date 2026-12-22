import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { BookOpen, Headphones, Home, MessageCircleHeart, ScrollText } from "lucide-react";
import { cn } from "@/lib/utils";
import { Toaster } from "@/components/ui/sonner";
import { HomeTab } from "@/components/members-pt/HomeTab";
import { AudioTab } from "@/components/members-pt/AudioTab";
import { PrayersTab } from "@/components/members-pt/PrayersTab";
import { VersesTab } from "@/components/members-pt/VersesTab";
import { CounselTab } from "@/components/members-pt/CounselTab";
import { useLocalState } from "@/components/members-pt/use-local-state";
import { MemberLogin } from "@/components/members-pt/MemberLogin";
import { useMemberSessionPt } from "@/components/members-pt/use-member-session";
import { EMPTY_PROSPERITY, type ProsperityState } from "@/lib/members-streak";

export const Route = createFileRoute("/members-pt")({
  head: () => ({
    meta: [
      { title: "Área de Membros — Semente de Fé | Time to Prosperity" },
      { name: "description", content: "A tua área de membros Semente de Fé: versículo do dia, sequência de oração, áudios de oração e versículos bíblicos." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Área de Membros — Semente de Fé" },
      { property: "og:description", content: "Versículo diário, áudios de oração e orações para todas as áreas da vida." },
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
  component: MembersPtPage,
});

const TABS = [
  { id: "home", label: "Hoje", Icon: Home },
  { id: "counsel", label: "Guia", Icon: MessageCircleHeart },
  { id: "audio", label: "Áudios", Icon: Headphones },
  { id: "prayers", label: "Orações", Icon: ScrollText },
  { id: "verses", label: "Versículos", Icon: BookOpen },
] as const;
type TabId = (typeof TABS)[number]["id"];

function MembersPtPage() {
  const { state, login, logout } = useMemberSessionPt();
  if (state.status === "loading") return <div className="members-theme dark min-h-screen bg-background" />;
  if (state.status === "out") {
    return (
      <div className="members-theme dark min-h-screen bg-background text-foreground">
        <MemberLogin onLogin={login} />
        <Toaster />
      </div>
    );
  }
  return <MembersPtApp email={state.session.email} onLogout={logout} />;
}

interface MembersPtAppProps {
  email: string;
  onLogout: () => void;
}

function MembersPtApp({ email, onLogout }: MembersPtAppProps) {
  const [tab, setTab] = useState<TabId>("home");
  const [pros, , prosReady] = useLocalState<ProsperityState>("ttp_pt_prosperity", EMPTY_PROSPERITY);

  return (
    <div className="members-theme dark min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center justify-between gap-2 px-4 py-3">
          <p className="font-display text-xl font-bold text-primary">Semente de Fé</p>
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="max-w-[96px] truncate">{email}</span>
            <button type="button" onClick={onLogout} className="rounded border border-border px-2 py-1 hover:text-foreground">
              Sair
            </button>
          </span>
        </div>
        {prosReady && (
          <button
            type="button"
            onClick={() => {
              setTab("home");
              setTimeout(() => document.getElementById("missions")?.scrollIntoView({ behavior: "smooth" }), 50);
            }}
            className="mx-auto flex w-full max-w-md items-center gap-3 px-4 pb-3 text-left focus-visible:outline-none"
            aria-label={`Prosperidade ${pros.value}%. Ir para as missões de hoje`}
          >
            <span className="text-xs font-bold uppercase tracking-wider text-primary">✨ Prosperidade</span>
            <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-secondary">
              <span className="block h-full rounded-full bg-gold shadow-glow transition-all duration-700" style={{ width: `${pros.value}%` }} />
            </span>
            <span className="text-sm font-extrabold tabular-nums text-primary">{pros.value}%</span>
          </button>
        )}
      </header>
      <main className="mx-auto max-w-md px-4 pb-28 pt-5">
        <div hidden={tab !== "home"}>
          <HomeTab onOpenCounsel={() => setTab("counsel")} />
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
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur" aria-label="Navegação de membros">
        <div className="mx-auto grid max-w-md grid-cols-5">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => {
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
