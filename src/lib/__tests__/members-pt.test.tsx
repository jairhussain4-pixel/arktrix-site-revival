import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  AUDIO_PRAYERS_PT,
  MISSION_POOL_PT,
  PRAYER_CATEGORIES_PT,
  VERSE_TAGS_PT,
  VERSES_PT,
  missionsOfDayPt,
  verseOfDayPt,
} from "../members-content-pt";
import { AUDIO_SRC } from "@/components/members-pt/audio-sources";
import { MEMBER_PT_SYNC_KEYS, MEMBER_SESSION_KEY, MEMBER_SYNC_KEYS } from "../member-sync-keys";

const { generateResponseMock, verifyMemberMock } = vi.hoisted(() => ({
  generateResponseMock: vi.fn(),
  verifyMemberMock: vi.fn(),
}));

vi.mock("@lovable.dev/ai-gateway", () => ({
  generateResponse: generateResponseMock,
}));

vi.mock("@/lib/member-session.server", () => ({
  verifyMember: verifyMemberMock,
}));

vi.mock("@tanstack/react-start", async () => {
  const actual = await vi.importActual<typeof import("@tanstack/react-start")>("@tanstack/react-start");
  return {
    ...actual,
    useServerFn: () => async () => ({ purchased: false }),
  };
});

vi.mock("@tanstack/react-router", async () => {
  const actual = await vi.importActual<typeof import("@tanstack/react-router")>("@tanstack/react-router");
  return {
    ...actual,
    createFileRoute: () => (opts: { component?: unknown; head?: unknown; server?: unknown }) => ({
      ...opts,
      options: opts,
    }),
  };
});

describe("Portuguese members content and audio isolation", () => {
  it("contains 44 verses across 6 pt-PT tags, 6 prayer categories, 15 missions, and 6 PT audio paths", () => {
    expect(VERSE_TAGS_PT.map((t) => t.label)).toEqual([
      "Provisão",
      "Ansiedade e Paz",
      "Família",
      "Orientação",
      "Gratidão",
      "Força",
    ]);
    expect(VERSES_PT).toHaveLength(44);
    expect(PRAYER_CATEGORIES_PT.map((c) => c.label)).toEqual([
      "Finanças",
      "Família",
      "Unidade e Perdão",
      "Bênção e Favor",
      "Proteção",
      "Paz e Saúde",
    ]);
    expect(MISSION_POOL_PT).toHaveLength(15);
    expect(missionsOfDayPt("2026-12-22")).toHaveLength(3);
    expect(verseOfDayPt("2026-12-22").text.length).toBeGreaterThan(10);

    expect(AUDIO_PRAYERS_PT.map((a) => a.title)).toEqual([
      "Oração pela Prosperidade",
      "Oração pela Minha Família",
      "Oração pela Unidade",
      "Consagração da Manhã",
      "Oração da Noite de Paz",
      "Oração de Bênção",
    ]);
    expect(AUDIO_SRC).toEqual({
      prosperity: "/audios/members-pt/01-oracao-prosperidade-PT-PT.mp3",
      family: "/audios/members-pt/02-oracao-familia-PT-PT.mp3",
      unity: "/audios/members-pt/03-oracao-unidade-PT-PT.mp3",
      morning: "/audios/members-pt/04-consagracao-manha-PT-PT.mp3",
      night: "/audios/members-pt/05-oracao-noite-paz-PT-PT.mp3",
      blessing: "/audios/members-pt/06-oracao-bencao-PT-PT.mp3",
    });
  });

  it("isolates all Portuguese localStorage progress keys with ttp_pt_ prefix", () => {
    expect(MEMBER_PT_SYNC_KEYS).toEqual([
      "ttp_pt_streak",
      "ttp_pt_prosperity",
      "ttp_pt_counsel_history",
      "ttp_pt_fav_verses",
    ]);
    for (const k of MEMBER_PT_SYNC_KEYS) {
      expect(MEMBER_SYNC_KEYS as readonly string[]).not.toContain(k);
    }
  });
});

describe("/members-pt UI and /api/public/members-counsel pt-PT prompt", () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("renders European Portuguese UI and isolates ttp_pt_* localStorage keys from English ttp_*", async () => {
    localStorage.setItem("ttp_prosperity", JSON.stringify({ value: 88, day: "2026-12-22", submitted: [], updatedAt: null }));
    localStorage.setItem(MEMBER_SESSION_KEY, JSON.stringify({ email: "maria@example.pt", token: "tok_pt" }));
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));

    const { Route } = await import("@/routes/members-pt");
    const Comp = (Route as unknown as { component: () => ReactNode }).component;
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <QueryClientProvider client={qc}>
        <Comp />
      </QueryClientProvider>,
    );

    expect(await screen.findByText("Semente de Fé")).toBeInTheDocument();
    expect(screen.getAllByText("Bênção VIP").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("✨ Prosperidade")).toBeInTheDocument();
    expect(screen.getAllByText("70%")).toHaveLength(2);
    expect(screen.getByText("Tesouro Sagrado Desbloqueado")).toBeInTheDocument();
    expect(screen.getByText("Toca agora para revelar o teu presente privado")).toBeInTheDocument();
    expect(screen.getByText("Abrir →")).toBeInTheDocument();
    expect(screen.getByText("Hoje")).toBeInTheDocument();
    expect(screen.getByText("Guia")).toBeInTheDocument();
    expect(screen.getByText("Áudios")).toBeInTheDocument();
    expect(screen.getByText("Orações")).toBeInTheDocument();
    expect(screen.getByText("Versículos")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("ttp_prosperity") ?? "{}").value).toBe(88);
  });

  it("instructs AI counsel to answer in pt-PT only when locale is pt-PT", async () => {
    verifyMemberMock.mockResolvedValue("maria@example.pt");
    generateResponseMock.mockResolvedValue({
      output: [{ type: "message", content: [{ type: "output_text", text: "A paz esteja contigo.\nAUDIO: night" }] }],
    });

    const { Route } = await import("@/routes/api/public/members-counsel");
    const handler = (Route as unknown as { server: { handlers: { POST: (args: { request: Request }) => Promise<Response> } } })
      .server.handlers.POST;

    const ptRes = await handler({
      request: new Request("https://timetoprosperity.com/api/public/members-counsel", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: "tok_pt", locale: "pt-PT", messages: [{ role: "user", content: "Olá" }] }),
      }),
    });
    expect(ptRes.status).toBe(200);
    expect(generateResponseMock.mock.calls[0]?.[0]?.instructions).toContain("português europeu");

    await handler({
      request: new Request("https://timetoprosperity.com/api/public/members-counsel", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: "tok_en", messages: [{ role: "user", content: "Hello" }] }),
      }),
    });
    expect(generateResponseMock.mock.calls[1]?.[0]?.instructions).toContain("gentle Christian faith guide");
  });
});
