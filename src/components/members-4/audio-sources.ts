import prosperity from "@/assets/members/prayer-prosperity.mp3.asset.json";
import family from "@/assets/members/prayer-family.mp3.asset.json";
import unity from "@/assets/members/prayer-unity.mp3.asset.json";
import morning from "@/assets/members/prayer-morning.mp3.asset.json";
import night from "@/assets/members/prayer-night.mp3.asset.json";
import blessing from "@/assets/members/prayer-blessing.mp3.asset.json";

/** Prayer audio URLs keyed by AUDIO_PRAYERS id. */
export const AUDIO_SRC: Record<string, string> = { prosperity: prosperity.url, family: family.url, unity: unity.url, morning: morning.url, night: night.url, blessing: blessing.url };
