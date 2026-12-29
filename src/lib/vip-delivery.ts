export interface DeliverableItem {
  label: string;
  path: string;
  kind: "PDF" | "MP3";
  meta: string;
}

export interface DeliverableGroup {
  badge: string;
  title: string;
  items: DeliverableItem[];
}

export interface VipPackageSpec {
  tierCents: number;
  title: string;
  subject: string;
  intro: string;
  coverPath: string;
  groups: DeliverableGroup[];
}

const S40_MAIN: DeliverableItem[] = [
  { label: "Start Here — Listening Guide", path: "/downloads/sanctuary-40/00-Start-Here-Listening-Guide.pdf", kind: "PDF", meta: "4 pages" },
];

const S40_AUDIOS: DeliverableItem[] = [
  { label: "01. Welcome & Consecration", path: "/downloads/sanctuary-40/01-Welcome-and-Consecration.mp3", kind: "MP3", meta: "2:57" },
  { label: "02. Week 1 — Peace & Surrender", path: "/downloads/sanctuary-40/02-Week-1-Peace-and-Surrender.mp3", kind: "MP3", meta: "2:20" },
  { label: "03. Week 2 — Provision & Open Doors", path: "/downloads/sanctuary-40/03-Week-2-Provision-and-Open-Doors.mp3", kind: "MP3", meta: "2:12" },
  { label: "04. Week 3 — Family Protection", path: "/downloads/sanctuary-40/04-Week-3-Family-Protection.mp3", kind: "MP3", meta: "2:20" },
  { label: "05. Week 4 — Gratitude & Abundance", path: "/downloads/sanctuary-40/05-Week-4-Gratitude-and-Abundance.mp3", kind: "MP3", meta: "2:19" },
  { label: "06. Days 29–40 — The Breakthrough", path: "/downloads/sanctuary-40/06-Days-29-to-40-The-Breakthrough.mp3", kind: "MP3", meta: "2:18" },
  { label: "07. Morning Anchor", path: "/downloads/sanctuary-40/07-Morning-Anchor.mp3", kind: "MP3", meta: "1:56" },
  { label: "08. Evening Anchor", path: "/downloads/sanctuary-40/08-Evening-Anchor.mp3", kind: "MP3", meta: "1:46" },
  { label: "09. Breath Prayer for Anxious Moments", path: "/downloads/sanctuary-40/09-Breath-Prayer-for-Anxious-Moments.mp3", kind: "MP3", meta: "2:01" },
  { label: "10. Day 40 — Sealing Prayer & Commissioning", path: "/downloads/sanctuary-40/10-Day-40-Sealing-Prayer-and-Commissioning.mp3", kind: "MP3", meta: "2:00" },
];

const S40_BONUSES: DeliverableItem[] = [
  { label: "Bonus #1: The 40-Day Sacred Companion Journal & Prayer Guide", path: "/downloads/sanctuary-40/Bonus-1-The-40-Day-Sacred-Companion-Journal-and-Prayer-Guide.pdf", kind: "PDF", meta: "48 pages" },
  { label: "Bonus #2: 7 Emergency Peace & Provision Scripture Cards", path: "/downloads/sanctuary-40/Bonus-2-7-Emergency-Peace-and-Provision-Scripture-Cards.pdf", kind: "PDF", meta: "3 pages · printable" },
  { label: "Bonus #3: The Midnight Watch — Sleep and Peace Blessing", path: "/downloads/sanctuary-40/Bonus-3-The-Midnight-Watch-Sleep-and-Peace-Blessing.mp3", kind: "MP3", meta: "4:39" },
];

const ROYAL_MAIN: DeliverableItem[] = [
  { label: "Start Here — Royal Covenant Vault Guide", path: "/downloads/royal-covenant/00-Start-Here-Royal-Covenant-Vault-Guide.pdf", kind: "PDF", meta: "2 pages" },
  { label: "The 365-Day Royal Covenant Devotional & Prayer Book", path: "/downloads/royal-covenant/The-365-Day-Royal-Covenant-Devotional-and-Prayer-Book.pdf", kind: "PDF", meta: "203 pages" },
];

const ROYAL_BONUSES: DeliverableItem[] = [
  { label: "Bonus #1: The Family & Home Decrees Workbook", path: "/downloads/royal-covenant/Bonus-1-The-Family-and-Home-Decrees-Workbook.pdf", kind: "PDF", meta: "15 pages" },
  { label: "Bonus #3: Royal Family Covenant Blessing Certificate", path: "/downloads/royal-covenant/Bonus-3-Royal-Family-Covenant-Blessing-Certificate.pdf", kind: "PDF", meta: "2 pages · printable" },
  { label: "Bonus #4: The 7-Day Financial & Peace Reset Guide", path: "/downloads/royal-covenant/Bonus-4-The-7-Day-Financial-and-Peace-Reset-Guide.pdf", kind: "PDF", meta: "17 pages" },
];

const ROYAL_AUDIOS: DeliverableItem[] = [
  { label: "Bonus #2 (Audio 1/4): The Morning Armor Prayer", path: "/downloads/royal-covenant/Bonus-2-01-The-Morning-Armor-Prayer.mp3", kind: "MP3", meta: "1:43" },
  { label: "Bonus #2 (Audio 2/4): Sunrise Blessing over Your Home", path: "/downloads/royal-covenant/Bonus-2-02-Sunrise-Blessing-over-Your-Home.mp3", kind: "MP3", meta: "1:30" },
  { label: "Bonus #2 (Audio 3/4): Evening Gratitude Reflection", path: "/downloads/royal-covenant/Bonus-2-03-Evening-Gratitude-Reflection.mp3", kind: "MP3", meta: "1:25" },
  { label: "Bonus #2 (Audio 4/4): Night Covering — Psalm 91", path: "/downloads/royal-covenant/Bonus-2-04-Night-Covering-Psalm-91.mp3", kind: "MP3", meta: "1:39" },
];

const INNER_MAIN: DeliverableItem[] = [
  { label: "Start Here — Inner Circle VIP Guide", path: "/downloads/inner-circle/00-Start-Here-Inner-Circle-Guide.pdf", kind: "PDF", meta: "2 pages" },
  { label: "The 12 Monthly Prophetic Blessing & Prayer Letters", path: "/downloads/inner-circle/The-12-Monthly-Prophetic-Blessing-and-Prayer-Letters.pdf", kind: "PDF", meta: "14 pages" },
];

const INNER_AUDIOS: DeliverableItem[] = [
  { label: "01. January Blessing — A Door Set Open Before You", path: "/downloads/inner-circle/Bonus-1-01-January-Blessing-A-Door-Set-Open-Before-You.mp3", kind: "MP3", meta: "1:32" },
  { label: "02. February Blessing — Loved Before You Were Known", path: "/downloads/inner-circle/Bonus-1-02-February-Blessing-Loved-Before-You-Were-Known.mp3", kind: "MP3", meta: "1:29" },
  { label: "03. March Blessing — Faith for the Mountain", path: "/downloads/inner-circle/Bonus-1-03-March-Blessing-Faith-for-the-Mountain.mp3", kind: "MP3", meta: "1:40" },
  { label: "04. April Blessing — Beauty for Ashes", path: "/downloads/inner-circle/Bonus-1-04-April-Blessing-Beauty-for-Ashes.mp3", kind: "MP3", meta: "1:40" },
  { label: "05. May Blessing — The Lord Who Provides", path: "/downloads/inner-circle/Bonus-1-05-May-Blessing-The-Lord-Who-Provides.mp3", kind: "MP3", meta: "1:31" },
  { label: "06. June Blessing — Peace in the Storm", path: "/downloads/inner-circle/Bonus-1-06-June-Blessing-Peace-in-the-Storm.mp3", kind: "MP3", meta: "1:34" },
  { label: "07. July Blessing — Be Strong and of Good Courage", path: "/downloads/inner-circle/Bonus-1-07-July-Blessing-Be-Strong-and-of-Good-Courage.mp3", kind: "MP3", meta: "1:26" },
  { label: "08. August Blessing — The God Who Heals", path: "/downloads/inner-circle/Bonus-1-08-August-Blessing-The-God-Who-Heals.mp3", kind: "MP3", meta: "1:24" },
  { label: "09. September Blessing — This Is the Way", path: "/downloads/inner-circle/Bonus-1-09-September-Blessing-This-Is-the-Way.mp3", kind: "MP3", meta: "1:25" },
  { label: "10. October Blessing — Under His Wings", path: "/downloads/inner-circle/Bonus-1-10-October-Blessing-Under-His-Wings.mp3", kind: "MP3", meta: "1:32" },
  { label: "11. November Blessing — A Thankful Heart", path: "/downloads/inner-circle/Bonus-1-11-November-Blessing-A-Thankful-Heart.mp3", kind: "MP3", meta: "1:25" },
  { label: "12. December Blessing — Emmanuel, God With Us", path: "/downloads/inner-circle/Bonus-1-12-December-Blessing-Emmanuel-God-With-Us.mp3", kind: "MP3", meta: "1:30" },
];

const INNER_BONUSES: DeliverableItem[] = [
  { label: "Bonus #2: The Legacy Family Prayer Heirloom Book", path: "/downloads/inner-circle/Bonus-2-The-Legacy-Family-Prayer-Heirloom-Book.pdf", kind: "PDF", meta: "20 pages" },
  { label: "Bonus #3: VIP Inner Circle Welcome & Priority Prayer Request Pass", path: "/downloads/inner-circle/Bonus-3-VIP-Inner-Circle-Welcome-and-Priority-Prayer-Request-Pass.pdf", kind: "PDF", meta: "3 pages" },
  { label: "Bonus #4: Scripture Wall Art Collection (6 Posters, 8×10 in)", path: "/downloads/inner-circle/Bonus-4-Scripture-Wall-Art-Collection-6-Posters.pdf", kind: "PDF", meta: "6 posters" },
  { label: "Bonus #5: Lifetime VIP Access Pass", path: "/downloads/inner-circle/Bonus-5-Lifetime-VIP-Access-Pass.pdf", kind: "PDF", meta: "certificate" },
];

export const VIP_PACKAGES: Record<number, VipPackageSpec> = {
  114700: {
    tierCents: 114700,
    title: "The 40-Day Breakthrough Audio Sanctuary",
    subject: "Your 40-Day Breakthrough Audio Sanctuary is ready 🙏",
    intro: "Your 40-Day Breakthrough Audio Sanctuary collection is unlocked below — start with your Listening Guide, then enjoy your 10 audio prayers and 3 free bonuses.",
    coverPath: "/downloads/sanctuary-40/00-Start-Here-Listening-Guide.pdf",
    groups: [
      { badge: "MAIN PROGRAM", title: "Start Here & Program Guide", items: S40_MAIN },
      { badge: "AUDIO LIBRARY · 10 PRAYERS", title: "The 40-Day Breakthrough Audio Sanctuary", items: S40_AUDIOS },
      { badge: "3 FREE BONUSES", title: "Included Free Bonuses (Journal, Scripture Cards & Midnight Watch)", items: S40_BONUSES },
    ],
  },
  119700: {
    tierCents: 119700,
    title: "The 365-Day Royal Covenant & Family Vault",
    subject: "Your 365-Day Royal Covenant & Family Vault is ready 👑",
    intro: "Your complete Royal Covenant & Family Vault — plus the full 40-Day Breakthrough Audio Sanctuary — is organized below by Main Book, Free Bonuses, and Audio Libraries.",
    coverPath: "/downloads/royal-covenant/00-Start-Here-Royal-Covenant-Vault-Guide.pdf",
    groups: [
      { badge: "MAIN PROGRAM", title: "Royal Covenant Vault Guide & 365-Day Devotional Book", items: ROYAL_MAIN },
      { badge: "FREE BONUSES (#1, #3, #4)", title: "Decrees Workbook, Blessing Certificate & Financial Reset Guide", items: ROYAL_BONUSES },
      { badge: "FREE BONUS #2 · AUDIO LIBRARY", title: "Morning & Evening Sacred Audio Library (4 MP3s)", items: ROYAL_AUDIOS },
      { badge: "ALSO INCLUDED ($147 VALUE)", title: "40-Day Breakthrough Guide & 3 Bonuses", items: [...S40_MAIN, ...S40_BONUSES] },
      { badge: "INCLUDED AUDIO LIBRARY", title: "40-Day Breakthrough Audio Sanctuary (10 MP3 Prayers)", items: S40_AUDIOS },
    ],
  },
  129700: {
    tierCents: 129700,
    title: "The Inner Circle — 1-Year VIP Blessing",
    subject: "Welcome to The Inner Circle — Your 1-Year VIP Vault is ready ✨",
    intro: "Beloved, welcome to The Inner Circle. Your complete VIP collection — including all 12 Monthly Letters, 12 Monthly Audio Blessings, 5 VIP Bonuses, the Royal Covenant Vault, and the 40-Day Audio Sanctuary — is organized below.",
    coverPath: "/downloads/inner-circle/00-Start-Here-Inner-Circle-Guide.pdf",
    groups: [
      { badge: "MAIN PROGRAM · VIP", title: "Inner Circle Guide & 12 Monthly Prophetic Letters", items: INNER_MAIN },
      { badge: "FREE VIP BONUS #1 · AUDIO LIBRARY", title: "The 12-Month Sacred Audio Blessings (January–December)", items: INNER_AUDIOS },
      { badge: "FREE VIP BONUSES (#2–#5)", title: "Heirloom Book, Priority Prayer Pass, 6 Posters & Lifetime VIP Pass", items: INNER_BONUSES },
      { badge: "INCLUDED ($197 VAULT)", title: "365-Day Royal Covenant Devotional, Decrees, Certificate & Reset Guide", items: [...ROYAL_MAIN, ...ROYAL_BONUSES] },
      { badge: "INCLUDED AUDIO LIBRARY ($197)", title: "Morning & Evening Sacred Audio Library (4 MP3s)", items: ROYAL_AUDIOS },
      { badge: "INCLUDED ($147 SANCTUARY)", title: "40-Day Listening Guide, Journal, Scripture Cards & Midnight Watch", items: [...S40_MAIN, ...S40_BONUSES] },
      { badge: "INCLUDED AUDIO LIBRARY ($147)", title: "40-Day Breakthrough Audio Sanctuary (10 MP3 Prayers)", items: S40_AUDIOS },
    ],
  },
};

export const VIP_EBOOKS: Record<number, { title: string; file: string; vip: true }> = {
  114700: { title: VIP_PACKAGES[114700]!.title, file: VIP_PACKAGES[114700]!.coverPath, vip: true },
  119700: { title: VIP_PACKAGES[119700]!.title, file: VIP_PACKAGES[119700]!.coverPath, vip: true },
  129700: { title: VIP_PACKAGES[129700]!.title, file: VIP_PACKAGES[129700]!.coverPath, vip: true },
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function renderGroup(group: DeliverableGroup, siteUrl: string): string {
  const rows = group.items
    .map((item) => {
      const href = esc(siteUrl + item.path);
      const pillBg = item.kind === "MP3" ? "#f3e8ff" : "#fef3c7";
      const pillFg = item.kind === "MP3" ? "#5b21b6" : "#92400e";
      return `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #f0e6d2">
          <table width="100%" cellpadding="0" cellspacing="0"><tr>
            <td style="font-size:14px;line-height:1.4;color:#2b1f12">
              <span style="display:inline-block;padding:2px 7px;border-radius:4px;font-size:10px;font-weight:700;letter-spacing:.05em;background:${pillBg};color:${pillFg};margin-right:6px">${item.kind}</span>
              <strong>${esc(item.label)}</strong>
              <span style="color:#786958;font-size:12px"> (${esc(item.meta)})</span>
            </td>
            <td align="right" style="white-space:nowrap;padding-left:10px">
              <a href="${href}" style="display:inline-block;background:#1f2a44;color:#ffffff;font-size:12px;font-weight:700;text-decoration:none;padding:7px 12px;border-radius:6px">Download</a>
            </td>
          </tr></table>
        </td>
      </tr>`;
    })
    .join("");

  return `<div style="margin:22px 0;border:1px solid #e5d8bc;border-radius:10px;padding:16px 18px;background:#fffdf9">
    <div style="font-size:11px;font-weight:700;letter-spacing:.09em;color:#a16207;text-transform:uppercase">${esc(group.badge)}</div>
    <h2 style="margin:4px 0 10px;font-size:17px;color:#1f2a44">${esc(group.title)}</h2>
    <table width="100%" cellpadding="0" cellspacing="0">${rows}</table>
  </div>`;
}

/** Builds an organized VIP Blessing delivery email for $147, $197, or $297 purchases. */
export function vipEmailForTier(
  tierCents: number,
  name: string | null,
  siteUrl: string,
  membersPath = "/members",
): { subject: string; html: string } | null {
  const pkg = VIP_PACKAGES[tierCents];
  if (!pkg) return null;
  const greeting = name ? `Dear ${esc(name)},` : "Beloved friend,";
  const sections = pkg.groups.map((g) => renderGroup(g, siteUrl)).join("");
  const html = `<!doctype html><html><body style="margin:0;padding:0;background:#f7f3eb;font-family:Georgia,serif;color:#1f2a44">
    <div style="max-width:640px;margin:0 auto;padding:28px 18px">
      <div style="background:#ffffff;border-radius:14px;border:1px solid #e5d8bc;padding:28px 24px">
        <div style="font-size:11px;font-weight:700;letter-spacing:.12em;color:#b45309;text-transform:uppercase">Time to Prosperity · VIP Blessing</div>
        <h1 style="margin:8px 0 14px;font-size:24px;line-height:1.25;color:#1f2a44">${esc(pkg.title)}</h1>
        <p style="font-size:15px;line-height:1.6;margin:0 0 12px">${greeting}</p>
        <p style="font-size:15px;line-height:1.6;margin:0 0 18px">${esc(pkg.intro)}</p>
        <div style="margin:16px 0 22px;padding:12px 14px;border-radius:8px;background:#fef9ec;border:1px solid #f0d799;font-size:13px;line-height:1.5;color:#5c4310">
          <strong>How to save your files:</strong> Tap any <em>Download</em> button below. PDFs open in any reader or browser; MP3 audios play in any music app (on iPhone, tap Share &rarr; <em>Save to Files</em>).
        </div>
        ${sections}
        <p style="margin:22px 0 6px;font-size:14px;line-height:1.6">You can also return anytime to your <a href="${esc(siteUrl)}${membersPath}" style="color:#b45309;font-weight:700">Members Area</a>.</p>
        <p style="font-size:13px;color:#666;line-height:1.5">Need any help? Reply to this email or write to <a href="mailto:support@timetoprosperity.com" style="color:#1f2a44">support@timetoprosperity.com</a>.</p>
        <p style="margin:18px 0 0;font-size:14px">With love and prayer,<br><strong>Time to Prosperity</strong></p>
      </div>
    </div>
  </body></html>`;
  return { subject: pkg.subject, html };
}
