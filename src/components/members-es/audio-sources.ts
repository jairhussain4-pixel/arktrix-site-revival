import type { CounselAudioId } from "@/lib/members-counsel-es";

export const AUDIO_SRC: Record<CounselAudioId, string> = {
  prosperity: "/es/audios/members/prayer-prosperity.mp3",
  family: "/es/audios/members/prayer-family.mp3",
  unity: "/es/audios/members/prayer-unity.mp3",
  morning: "/es/audios/members/prayer-morning.mp3",
  night: "/es/audios/members/prayer-night.mp3",
  blessing: "/es/audios/members/prayer-blessing.mp3",
};

export function audioSrcFor(id: string): string {
  if (id === "prosperity") return AUDIO_SRC.prosperity;
  if (id === "family") return AUDIO_SRC.family;
  if (id === "unity") return AUDIO_SRC.unity;
  if (id === "morning") return AUDIO_SRC.morning;
  if (id === "night") return AUDIO_SRC.night;
  if (id === "blessing") return AUDIO_SRC.blessing;
  return "";
}
