import chainsGuide from "@/assets/order-bumps/Chains-Broken-Still-Waters-14-Day-Prayer-Guide.pdf.asset.json";
import debtPrayer from "@/assets/order-bumps/01-Debt-Breaking-Financial-Relief-Prayer.mp3.asset.json";
import abundance from "@/assets/order-bumps/02-888Hz-Abundance-Open-Doors-Frequency.mp3.asset.json";
import stillWaters from "@/assets/order-bumps/03-Still-Waters-Anti-Anxiety-Psalms.mp3.asset.json";
import sleep from "@/assets/order-bumps/04-528Hz-Deep-Sleep-Night-Peace-Frequency.mp3.asset.json";
import emergency from "@/assets/order-bumps/05-3-Minute-Emergency-Calm-Provision-Reset.mp3.asset.json";
import heartsGuide from "@/assets/order-bumps/Restored-Hearts-21-Prayers-Family-Reconciliation.pdf.asset.json";
import childPrayer from "@/assets/order-bumps/01-Prayer-for-Wayward-Child-to-Return-Home.mp3.asset.json";
import marriage from "@/assets/order-bumps/02-Marriage-Peace-Softening-Hardened-Hearts.mp3.asset.json";
import healing from "@/assets/order-bumps/03-Healing-Family-Wounds-Letting-Go-of-Bitterness.mp3.asset.json";
import home from "@/assets/order-bumps/04-432Hz-Peaceful-Home-Harmony-Frequency.mp3.asset.json";

export interface OrderBumpFile {
  label: string;
  url: string;
  kind: "PDF" | "MP3";
}

/** Stable bump IDs select files; payment amounts and presentment currencies never select a package. */
const PACKAGES: Record<string, readonly OrderBumpFile[]> = {
  chains_broken: [
    { label: "14-Day Prayer Guide", url: chainsGuide.url, kind: "PDF" },
    { label: "01. Debt-Breaking & Financial Relief Prayer", url: debtPrayer.url, kind: "MP3" },
    { label: "02. 888Hz Abundance & Open Doors Frequency", url: abundance.url, kind: "MP3" },
    { label: "03. Still Waters — Anti-Anxiety Psalms", url: stillWaters.url, kind: "MP3" },
    { label: "04. 528Hz Deep Sleep & Night Peace Frequency", url: sleep.url, kind: "MP3" },
    { label: "05. 3-Minute Emergency Calm & Provision Reset", url: emergency.url, kind: "MP3" },
  ],
  restored_hearts: [
    { label: "21 Prayers for Family Reconciliation", url: heartsGuide.url, kind: "PDF" },
    { label: "01. Prayer for a Wayward Child to Return Home", url: childPrayer.url, kind: "MP3" },
    { label: "02. Marriage Peace — Softening Hardened Hearts", url: marriage.url, kind: "MP3" },
    { label: "03. Healing Family Wounds — Letting Go of Bitterness", url: healing.url, kind: "MP3" },
    { label: "04. 432Hz Peaceful Home & Harmony Frequency", url: home.url, kind: "MP3" },
  ],
};

export function orderBumpFiles(id: string): readonly OrderBumpFile[] {
  return PACKAGES[id] ?? [];
}