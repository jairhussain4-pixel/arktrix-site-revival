import prosperity from "@/assets/es-delivery/01-oracion-prosperidad-ES.mp3.asset.json";
import family from "@/assets/es-delivery/02-oracion-familia-ES.mp3.asset.json";
import unity from "@/assets/es-delivery/03-oracion-unidad-ES.mp3.asset.json";
import morning from "@/assets/es-delivery/04-consagracion-manana-ES.mp3.asset.json";
import night from "@/assets/es-delivery/05-oracion-noche-paz-ES.mp3.asset.json";
import blessing from "@/assets/es-delivery/06-oracion-bendicion-ES.mp3.asset.json";
import type { CounselAudioId } from "@/lib/members-counsel-es";

export const AUDIO_SRC: Record<CounselAudioId, string> = {
  prosperity: prosperity.url,
  family: family.url,
  unity: unity.url,
  morning: morning.url,
  night: night.url,
  blessing: blessing.url,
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
