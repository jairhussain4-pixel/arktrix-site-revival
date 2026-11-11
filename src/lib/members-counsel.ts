/** Shared, browser-safe helpers for the members AI faith guide. */
export const COUNSEL_AUDIO_IDS = ["prosperity", "family", "unity", "morning", "night", "blessing"] as const;
export type CounselAudioId = (typeof COUNSEL_AUDIO_IDS)[number];

/** Extracts a trailing "AUDIO: <id>" line from the model reply. */
export function parseCounselReply(raw: string): { text: string; audio: CounselAudioId | null } {
  const m = raw.match(/\n?\s*AUDIO:\s*([a-z]+)\s*$/i);
  const id = m?.[1]?.toLowerCase() as CounselAudioId | undefined;
  const audio = id && (COUNSEL_AUDIO_IDS as readonly string[]).includes(id) ? id : null;
  const text = (m ? raw.slice(0, m.index) : raw).replace(/\*\*?|__|^#+\s*/gm, "").trim();
  return { text, audio };
}
