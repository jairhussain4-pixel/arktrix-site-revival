import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage, type RGB } from "pdf-lib";

/**
 * Pure-JS Divine Manifestation Script PDF generator for The Sacred Test / Time to Flourish.
 * Matches pacote/01-script/generate_script.py and Divine-Manifestation-Script-TEMPLATE.pdf
 * without requiring Python, Chrome, or local filesystem access at runtime.
 */

const BRAND_TOP = "Time to Flourish";
const BRAND_SUB = "The Sacred Test";

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const MM = 72 / 25.4;

const COLOR_COVER_BG = rgb(246 / 255, 230 / 255, 189 / 255); // #f6e6bd
const COLOR_GOLD_BORDER = rgb(184 / 255, 137 / 255, 43 / 255); // #b8892b
const COLOR_GOLD_LIGHT = rgb(201 / 255, 161 / 255, 74 / 255); // #c9a14a
const COLOR_GOLD_HEADING = rgb(122 / 255, 86 / 255, 18 / 255); // #7a5612
const COLOR_GOLD_NAME = rgb(154 / 255, 109 / 255, 24 / 255); // #9a6d18
const COLOR_TEXT = rgb(74 / 255, 53 / 255, 16 / 255); // #4a3510
const COLOR_SUB = rgb(90 / 255, 67 / 255, 24 / 255); // #5a4318
const COLOR_FOOT = rgb(160 / 255, 122 / 255, 44 / 255); // #a07a2c
const COLOR_BOX_BG = rgb(251 / 255, 243 / 255, 223 / 255); // #fbf3df
const COLOR_BADGE_BG = rgb(241 / 255, 217 / 255, 154 / 255); // #f1d99a

export const SACRED_PARTS: ReadonlyArray<{ num: string; title: string; lines: readonly string[] }> = [
  {
    num: "1",
    title: "Opening Invocation",
    lines: [
      "Father in heaven, on this new day I come before You.",
      "I, {N}, thank You for the breath of this morning, for the light coming through the window, for the life You still entrust to me today.",
      "I do not come with hands full of merits. I come with an open heart, just as I am.",
      "Lord Jesus, You who know my name and my story, stay beside me while I pray.",
      "Holy Spirit, breathe upon these words. Let every line I speak today go deeper than my thoughts, into the place where my faith lives.",
      "I set aside every distraction. For these seven minutes, there is only You and me, {N}, standing before the Father.",
      "Here I am, Lord. Speak, for Your servant hears. In the name of Jesus, I begin.",
    ],
  },
  {
    num: "2",
    title: "Who I Am in God",
    lines: [
      "I, {N}, declare before heaven and earth who I am in God.",
      "I am not a mistake and I am not an accident. God thought of me before I was born.",
      "I am a child of the Most High, chosen, loved and called by name. You, Lord, have called me by my name, {N}, and I am Yours.",
      "I am fearfully and wonderfully made. What others said about me does not define me. What lack has whispered to me does not define me. Only Your Word defines who I am.",
      "I am the righteousness of God in Christ. I am forgiven. I am set free. I am an heir of the promises.",
      "I am not forgotten. I am not abandoned. The same God who guided Abraham, who lifted Joseph out of the prison, and who restored Job, walks with me, {N}, today.",
      "I receive my identity from You, Father. I walk today as who You say I am.",
    ],
  },
  {
    num: "3",
    title: "Breaking the Blocks",
    lines: [
      "In the name of Jesus, I, {N}, renounce every block that has held me back.",
      "I renounce fear: fear of failing, fear of lack, fear of tomorrow. God has not given me the spirit of fear, but of power, and of love, and of a sound mind.",
      "I renounce scarcity. I renounce the belief that there will never be enough, that I am always one step behind, that blessing is for others and not for me.",
      "I lay down every weight I have carried: the worry, the shame, the tiredness, the nights without sleep. I place them at the foot of the cross.",
      "Every chain of doubt is broken now. Every wall that stood between me and my harvest falls down in the name of Jesus.",
      "I forgive those who hurt me, and I release every word that was spoken against me. Nothing that was meant to stop me will stop what God has started in me, {N}.",
      "The cycle of scarcity ends today. The cycle of prosperity, abundance and faith begins today. It is written, and I believe it.",
    ],
  },
  {
    num: "4",
    title: "Opening the Doors \u2014 Abundance",
    lines: [
      "Father, You are the Lord who opens doors that no one can shut. I, {N}, stand before the door You have prepared for me.",
      "Open the doors of provision over my life. Let every honest work of my hands be blessed, and let every debt that weighs on me find its way to freedom.",
      "Open the doors of opportunity. Send the right people, the right ideas and the right moments, and give me the courage to recognize them and to act.",
      "Open the doors of wisdom, so that I may manage well what You place in my hands, and multiply it for good.",
      "I declare that lack has no authority over my house. My God shall supply all my need according to His riches in glory by Christ Jesus.",
      "Where there was a closed door, I see an open door. Where there was an empty hand, I see provision. Where there was waiting, I see Your timing, Lord, which is perfect.",
      "I, {N}, receive the abundance that comes from You, with gratitude and with a generous heart.",
    ],
  },
  {
    num: "5",
    title: "Blessing of the Home and Family",
    lines: [
      "Lord, I bring before You my home and the people I love.",
      "Bless my home, Father. Let peace dwell within these walls. Let every room be filled with Your presence, and let every argument lose its power before Your love.",
      "Bless my family. Protect those I love when they go out and when they come in. Guard their health, their minds and their hearts.",
      "Where there is distance, bring reconciliation. Where there is hurt, bring healing. Where there is silence, bring words of kindness.",
      "Provide for my household. Let there be bread on the table, rest in the night and hope for the days ahead.",
      "I, {N}, declare: as for me and my house, we will serve the Lord. My home is a place of prayer, of gratitude and of blessing.",
      "May the Lord bless my home and keep it. May the Lord make His face shine upon my family and give us peace. In Jesus' name, Amen.",
    ],
  },
  {
    num: "6",
    title: "The Seed and the Harvest",
    lines: [
      "Father, I remember the seed I planted in faith.",
      "Your Word says that whatever a man sows, that shall he also reap. I, {N}, sowed my seed with faith, and I trust You for the harvest.",
      "I thank You, Lord, before I see. I thank You for the harvest that is growing, even when my eyes cannot see it yet.",
      "Like the seed that falls into the ground, my faith is not lost. It is being multiplied: thirty, sixty, a hundredfold.",
      "Teach me to be faithful in the small things, generous with what I receive, and patient while You work.",
      "I will not grow weary in well doing, for in due season I shall reap, if I faint not.",
      "Thank You, Father, for the seed. Thank You for the harvest. Thank You for every morning You give me to keep believing.",
    ],
  },
  {
    num: "7",
    title: "Final Seal",
    lines: [
      "Father, I seal these words in the name of Jesus.",
      "I, {N}, say my yes to the life You have prepared for me.",
      "This is the life I choose.",
      "This is the life I choose.",
      "This is the life I choose.",
      "I receive it with faith. I walk in it with gratitude. I keep it with prayer.",
      "The Lord bless me and keep me. The Lord make His face shine upon me and be gracious unto me. The Lord lift up His countenance upon me and give me peace.",
      "In the name of the Father, the Son and the Holy Spirit. Amen.",
    ],
  },
];

export const SACRED_RITUAL: ReadonlyArray<{ mark: string; heading: string; body: string }> = [
  { mark: "star", heading: "Before anything else", body: "Every morning, before the news and before the phone, find a quiet place. Sit or stand comfortably and take three slow breaths." },
  { mark: "1", heading: "Minute 1 \u2014 Opening Invocation", body: "Read Part 1 out loud. Come before the Father just as you are." },
  { mark: "2", heading: "Minute 2 \u2014 Who I Am in God", body: "Read Part 2 out loud. Say your name slowly each time it appears." },
  { mark: "3", heading: "Minute 3 \u2014 Breaking the Blocks", body: "Read Part 3 out loud. As you renounce each block, picture yourself laying it down." },
  { mark: "4", heading: "Minute 4 \u2014 Opening the Doors", body: "Read Part 4 out loud, with faith, for the provision you have been asking for." },
  { mark: "5", heading: "Minute 5 \u2014 Blessing of the Home and Family", body: "Read Part 5 out loud. Bring to mind the people you love." },
  { mark: "6", heading: "Minute 6 \u2014 The Seed and the Harvest", body: "Read Part 6 out loud and give thanks for your harvest before you see it." },
  { mark: "7", heading: "Minute 7 \u2014 Final Seal", body: "Read Part 7 out loud. Say \u201cThis is the life I choose\u201d three times, slowly." },
  { mark: "star", heading: "Seven days in a row", body: "Repeat this ritual every morning for 7 days in a row. Seven is the number of fullness: the week of creation. Then keep going with the Faith & Abundance Blueprint and your prayer guide." },
];

export function cleanSacredName(raw: unknown): string {
  if (typeof raw !== "string") return "";
  let n = raw.replace(/[<>&"`{}]/g, "");
  n = n.replace(/\s+/g, " ").trim();
  n = n ? n.split(" ")[0] ?? "" : "";
  n = n.slice(0, 30);
  if (!/[^\W\d_]/u.test(n)) return "";
  return n.slice(0, 1).toUpperCase() + n.slice(1);
}

export function possessiveName(name: string): string {
  return name + (/s$/i.test(name) ? "'" : "'s");
}

function safeWinAnsi(font: PDFFont, text: string): string {
  try {
    font.encodeText(text);
    return text;
  } catch {
    const folded = text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
    let out = "";
    for (const ch of folded) {
      try {
        font.encodeText(ch);
        out += ch;
      } catch {
        // Drop characters outside WinAnsi so rendering never crashes.
      }
    }
    return out;
  }
}

interface TextRun {
  text: string;
  font: PDFFont;
  color: RGB;
}

function drawSpacedCentered(page: PDFPage, text: string, y: number, font: PDFFont, size: number, color: RGB, letterSpacing: number) {
  const safe = safeWinAnsi(font, text);
  if (!safe) return;
  const chars = [...safe];
  const widths = chars.map((c) => font.widthOfTextAtSize(c, size));
  const totalWidth = widths.reduce((a, b) => a + b, 0) + Math.max(0, chars.length - 1) * letterSpacing;
  let x = (A4_WIDTH - totalWidth) / 2;
  for (let i = 0; i < chars.length; i++) {
    page.drawText(chars[i]!, { x, y, size, font, color });
    x += widths[i]! + letterSpacing;
  }
}

function drawFourPointStar(page: PDFPage, cx: number, cy: number, r: number, color: RGB) {
  const inner = r * 0.28;
  const path = `M 0 ${-r} L ${inner} ${-inner} L ${r} 0 L ${inner} ${inner} L 0 ${r} L ${-inner} ${inner} L ${-r} 0 L ${-inner} ${-inner} Z`;
  page.drawSvgPath(path, { x: cx, y: cy, color });
}

function drawCross(page: PDFPage, cx: number, cy: number, size: number, color: RGB) {
  const t = Math.max(1.1, size * 0.12);
  page.drawRectangle({ x: cx - t / 2, y: cy - size * 0.72, width: t, height: size * 1.44, color });
  page.drawRectangle({ x: cx - size * 0.42, y: cy + size * 0.12, width: size * 0.84, height: t, color });
}

function wrapRuns(runs: readonly TextRun[], size: number, maxWidth: number): TextRun[][] {
  const words: { text: string; font: PDFFont; color: RGB }[] = [];
  for (const run of runs) {
    const safe = safeWinAnsi(run.font, run.text);
    const parts = safe.split(/(\s+)/).filter(Boolean);
    for (const part of parts) {
      words.push({ text: part, font: run.font, color: run.color });
    }
  }
  const lines: TextRun[][] = [];
  let current: TextRun[] = [];
  let width = 0;
  for (const tok of words) {
    const isSpace = /^\s+$/.test(tok.text);
    if (isSpace && current.length === 0) continue;
    const tokWidth = tok.font.widthOfTextAtSize(tok.text, size);
    if (!isSpace && current.length > 0 && width + tokWidth > maxWidth) {
      while (current.length > 0 && /^\s+$/.test(current[current.length - 1]!.text)) current.pop();
      lines.push(current);
      current = [];
      width = 0;
    }
    current.push(tok);
    width += tokWidth;
  }
  while (current.length > 0 && /^\s+$/.test(current[current.length - 1]!.text)) current.pop();
  if (current.length > 0) lines.push(current);
  return lines;
}

function drawWrappedRuns(
  page: PDFPage,
  runs: readonly TextRun[],
  options: { x?: number; y: number; size: number; lineHeight: number; maxWidth: number; align: "left" | "center" },
): number {
  const wrapped = wrapRuns(runs, options.size, options.maxWidth);
  let y = options.y;
  for (const line of wrapped) {
    const lineWidth = line.reduce((sum, r) => sum + r.font.widthOfTextAtSize(r.text, options.size), 0);
    let x = options.align === "center" ? (A4_WIDTH - lineWidth) / 2 : (options.x ?? 24 * MM);
    for (const seg of line) {
      page.drawText(seg.text, { x, y, size: options.size, font: seg.font, color: seg.color });
      x += seg.font.widthOfTextAtSize(seg.text, options.size);
    }
    y -= options.lineHeight;
  }
  return y;
}

function drawFooter(page: PDFPage, font: PDFFont, pageNumber: number) {
  const txt = `${BRAND_TOP} \u00b7 ${pageNumber}`;
  const size = 9.5;
  const w = font.widthOfTextAtSize(txt, size);
  page.drawText(txt, { x: (A4_WIDTH - w) / 2, y: 10 * MM, size, font, color: COLOR_FOOT });
}

function fillPartRuns(line: string, name: string, regular: PDFFont, bold: PDFFont): TextRun[] {
  if (name) {
    const pieces = line.split("{N}");
    const runs: TextRun[] = [];
    pieces.forEach((piece, idx) => {
      if (piece) runs.push({ text: piece, font: regular, color: COLOR_TEXT });
      if (idx < pieces.length - 1) runs.push({ text: name, font: bold, color: COLOR_GOLD_NAME });
    });
    return runs;
  }
  let t = line;
  if (t.startsWith("I, {N},")) t = t.replace("I, {N}, ", "I ");
  t = t.replaceAll(", {N},", "").replaceAll(" my name, {N},", " my name").replaceAll(" in me, {N}.", " in me.").replaceAll("{N}", "friend");
  return [{ text: t, font: regular, color: COLOR_TEXT }];
}

/** Generates a 10-page A4 PDF matching Divine-Manifestation-Script-TEMPLATE.pdf in pure JS. */
export async function generateSacredScriptPdf(rawName: string): Promise<Uint8Array> {
  const name = cleanSacredName(rawName);
  const doc = await PDFDocument.create();
  const times = await doc.embedFont(StandardFonts.TimesRoman);
  const timesBold = await doc.embedFont(StandardFonts.TimesRomanBold);
  const timesItalic = await doc.embedFont(StandardFonts.TimesRomanItalic);

  const docTitle = name ? `${possessiveName(name)} Divine Manifestation Script` : "Your Divine Manifestation Script";
  doc.setTitle(safeWinAnsi(times, docTitle));
  doc.setAuthor(`${BRAND_TOP} \u2014 ${BRAND_SUB}`);

  // Page 1: Cover
  const cover = doc.addPage([A4_WIDTH, A4_HEIGHT]);
  cover.drawRectangle({ x: 0, y: 0, width: A4_WIDTH, height: A4_HEIGHT, color: COLOR_COVER_BG });
  cover.drawRectangle({ x: 9 * MM, y: 9 * MM, width: A4_WIDTH - 18 * MM, height: A4_HEIGHT - 18 * MM, borderColor: COLOR_GOLD_BORDER, borderWidth: 1.2 });
  cover.drawRectangle({ x: 11 * MM, y: 11 * MM, width: A4_WIDTH - 22 * MM, height: A4_HEIGHT - 22 * MM, borderColor: COLOR_GOLD_LIGHT, borderWidth: 0.5 });

  drawSpacedCentered(cover, BRAND_TOP.toUpperCase(), A4_HEIGHT - 40 * MM, times, 12, COLOR_GOLD_BORDER, 5.4);
  drawFourPointStar(cover, A4_WIDTH / 2 - 24, A4_HEIGHT - 54 * MM, 5.5, COLOR_GOLD_BORDER);
  drawCross(cover, A4_WIDTH / 2, A4_HEIGHT - 54 * MM, 8, COLOR_GOLD_BORDER);
  drawFourPointStar(cover, A4_WIDTH / 2 + 24, A4_HEIGHT - 54 * MM, 5.5, COLOR_GOLD_BORDER);

  const coverHeadlineLines = name
    ? [`${possessiveName(name).toUpperCase()} DIVINE`, "MANIFESTATION", "SCRIPT"]
    : ["YOUR DIVINE", "MANIFESTATION", "SCRIPT"];
  let cy = A4_HEIGHT - 86 * MM;
  for (const line of coverHeadlineLines) {
    cy = drawWrappedRuns(cover, [{ text: line, font: timesBold, color: COLOR_GOLD_HEADING }], {
      y: cy, size: 36, lineHeight: 42, maxWidth: A4_WIDTH - 48 * MM, align: "center",
    });
  }

  const subName = name ? `PREPARED IN THE NAME OF ${name.toUpperCase()}` : "PREPARED FOR YOU";
  drawSpacedCentered(cover, subName, cy - 8 * MM, times, 17, COLOR_GOLD_NAME, 1.3);

  const subDescY = cy - 26 * MM;
  const subDescEndY = drawWrappedRuns(
    cover,
    [{ text: "7 sacred parts + the 7-Minute Ritual", font: timesItalic, color: COLOR_SUB }],
    { y: subDescY, size: 15, lineHeight: 21, maxWidth: A4_WIDTH - 48 * MM, align: "center" },
  );
  drawWrappedRuns(
    cover,
    [{ text: "To be read out loud, every morning, for 7 days in a row", font: timesItalic, color: COLOR_SUB }],
    { y: subDescEndY, size: 15, lineHeight: 21, maxWidth: A4_WIDTH - 48 * MM, align: "center" },
  );

  drawFourPointStar(cover, A4_WIDTH / 2, subDescEndY - 18 * MM, 5.5, COLOR_GOLD_BORDER);
  drawSpacedCentered(cover, BRAND_SUB.toUpperCase(), 26 * MM, times, 12, COLOR_GOLD_BORDER, 4.8);

  // Page 2: Welcome + Table of Contents
  const welcome = doc.addPage([A4_WIDTH, A4_HEIGHT]);
  const marginX = 24 * MM;
  const contentWidth = A4_WIDTH - 2 * marginX;
  drawSpacedCentered(welcome, BRAND_TOP.toUpperCase(), A4_HEIGHT - 28 * MM, times, 11, COLOR_GOLD_BORDER, 4.4);
  drawWrappedRuns(welcome, [{ text: "WELCOME", font: timesBold, color: COLOR_GOLD_HEADING }], {
    y: A4_HEIGHT - 41 * MM, size: 24, lineHeight: 28, maxWidth: contentWidth, align: "center",
  });
  drawFourPointStar(welcome, A4_WIDTH / 2, A4_HEIGHT - 50 * MM, 4.2, COLOR_GOLD_BORDER);

  const whoPrefix = name ? `${safeWinAnsi(times, name)}, this` : "This";
  let wy = A4_HEIGHT - 64 * MM;
  wy = drawWrappedRuns(welcome, [
    { text: `${whoPrefix} Divine Manifestation Script was prepared to be spoken `, font: times, color: COLOR_TEXT },
    { text: "out loud, in your own name", font: timesBold, color: COLOR_TEXT },
    { text: ". It is not a generic prayer and it is not an affirmation you write yourself. It is a sacred script that speaks ", font: times, color: COLOR_TEXT },
    { text: "from the answer", font: timesBold, color: COLOR_TEXT },
    { text: " instead of from the lack.", font: times, color: COLOR_TEXT },
  ], { x: marginX, y: wy, size: 13.5, lineHeight: 20, maxWidth: contentWidth, align: "left" });

  wy -= 6;
  wy = drawWrappedRuns(welcome, [
    { text: "Read it every morning, before the news and before the phone. ", font: times, color: COLOR_TEXT },
    { text: "Seven minutes. Seven days in a row.", font: timesBold, color: COLOR_TEXT },
    { text: " Seven is the number of fullness: the week of creation.", font: times, color: COLOR_TEXT },
  ], { x: marginX, y: wy, size: 13.5, lineHeight: 20, maxWidth: contentWidth, align: "left" });

  const boxTop = wy - 14;
  const boxHeight = 262;
  const boxBottom = boxTop - boxHeight;
  welcome.drawRectangle({
    x: marginX, y: boxBottom, width: contentWidth, height: boxHeight,
    color: COLOR_BOX_BG, borderColor: COLOR_GOLD_LIGHT, borderWidth: 0.8,
  });
  welcome.drawText("Your Script has 7 sacred parts:", { x: marginX + 18, y: boxTop - 26, size: 13.5, font: timesBold, color: COLOR_TEXT });
  let ty = boxTop - 56;
  for (const part of SACRED_PARTS) {
    welcome.drawText(`${part.num}. `, { x: marginX + 28, y: ty, size: 14.5, font: timesBold, color: COLOR_TEXT });
    const numW = timesBold.widthOfTextAtSize(`${part.num}. `, 14.5);
    welcome.drawText(part.title, { x: marginX + 28 + numW, y: ty, size: 14.5, font: times, color: COLOR_TEXT });
    welcome.drawLine({
      start: { x: marginX + 28, y: ty - 8 }, end: { x: marginX + contentWidth - 28, y: ty - 8 },
      thickness: 0.5, color: COLOR_GOLD_LIGHT, dashArray: [2, 2],
    });
    ty -= 29;
  }

  drawWrappedRuns(welcome, [{ text: "\u201cThis is the life I choose.\u201d", font: timesItalic, color: COLOR_TEXT }], {
    y: boxBottom - 32, size: 14, lineHeight: 20, maxWidth: contentWidth, align: "center",
  });
  drawFooter(welcome, times, 2);

  // Pages 3-9: 7 Sacred Parts
  SACRED_PARTS.forEach((part, idx) => {
    const page = doc.addPage([A4_WIDTH, A4_HEIGHT]);
    const pageNumber = idx + 3;
    drawSpacedCentered(page, `PART ${part.num} OF 7`, A4_HEIGHT - 56 * MM, times, 12, COLOR_GOLD_BORDER, 4.4);
    const titleEndY = drawWrappedRuns(page, [{ text: part.title.toUpperCase(), font: timesBold, color: COLOR_GOLD_HEADING }], {
      y: A4_HEIGHT - 69 * MM, size: 23, lineHeight: 28, maxWidth: contentWidth, align: "center",
    });
    drawFourPointStar(page, A4_WIDTH / 2, titleEndY + 8, 4.2, COLOR_GOLD_BORDER);

    let py = titleEndY - 14;
    const partMaxWidth = contentWidth - 16 * MM;
    for (const line of part.lines) {
      const runs = fillPartRuns(line, name, times, timesBold);
      py = drawWrappedRuns(page, runs, { y: py, size: 16, lineHeight: 24, maxWidth: partMaxWidth, align: "center" });
      py -= 13;
    }
    drawFooter(page, times, pageNumber);
  });

  // Page 10: The 7-Minute Ritual
  const ritualPage = doc.addPage([A4_WIDTH, A4_HEIGHT]);
  drawSpacedCentered(ritualPage, BRAND_TOP.toUpperCase(), A4_HEIGHT - 28 * MM, times, 11, COLOR_GOLD_BORDER, 4.4);
  drawWrappedRuns(ritualPage, [{ text: "THE 7-MINUTE RITUAL", font: timesBold, color: COLOR_GOLD_HEADING }], {
    y: A4_HEIGHT - 41 * MM, size: 24, lineHeight: 28, maxWidth: contentWidth, align: "center",
  });
  drawFourPointStar(ritualPage, A4_WIDTH / 2, A4_HEIGHT - 50 * MM, 4.2, COLOR_GOLD_BORDER);

  let ry = A4_HEIGHT - 63 * MM;
  const badgeRadius = 9.5;
  const badgeCenterX = marginX + 12;
  const textStartX = marginX + 32;
  const ritualTextWidth = contentWidth - 36;
  for (const item of SACRED_RITUAL) {
    const badgeY = ry + 11.5;
    ritualPage.drawCircle({ x: badgeCenterX, y: badgeY, size: badgeRadius, color: COLOR_BADGE_BG });
    if (item.mark === "star") {
      drawFourPointStar(ritualPage, badgeCenterX, badgeY, 4.2, COLOR_GOLD_HEADING);
    } else {
      const mw = timesBold.widthOfTextAtSize(item.mark, 10.5);
      ritualPage.drawText(item.mark, { x: badgeCenterX - mw / 2, y: badgeY - 3.5, size: 10.5, font: timesBold, color: COLOR_GOLD_HEADING });
    }
    ry = drawWrappedRuns(ritualPage, [
      { text: item.heading, font: timesBold, color: COLOR_GOLD_HEADING },
      { text: ` \u2014 ${item.body}`, font: times, color: COLOR_TEXT },
    ], { x: textStartX, y: ry + 8, size: 12.2, lineHeight: 16.5, maxWidth: ritualTextWidth, align: "left" });
    ry -= 6;
  }

  const rBoxTop = ry - 8;
  const rBoxHeight = 36;
  const rBoxBottom = rBoxTop - rBoxHeight;
  ritualPage.drawRectangle({
    x: marginX, y: rBoxBottom, width: contentWidth, height: rBoxHeight,
    color: COLOR_BOX_BG, borderColor: COLOR_GOLD_LIGHT, borderWidth: 0.8,
  });
  drawWrappedRuns(
    ritualPage,
    [{ text: "Every morning \u00b7 7 minutes \u00b7 7 days in a row \u00b7 Read out loud, in your name", font: timesBold, color: COLOR_TEXT }],
    { y: rBoxBottom + 14, size: 11.5, lineHeight: 15, maxWidth: contentWidth - 20, align: "center" },
  );

  const verseY = drawWrappedRuns(ritualPage, [{ text: "\u201cThe LORD bless thee, and keep thee.\u201d", font: timesItalic, color: COLOR_TEXT }], {
    y: rBoxBottom - 26, size: 13.5, lineHeight: 18, maxWidth: contentWidth, align: "center",
  });
  drawWrappedRuns(ritualPage, [{ text: "Numbers 6:24", font: timesItalic, color: COLOR_TEXT }], {
    y: verseY, size: 13.5, lineHeight: 18, maxWidth: contentWidth, align: "center",
  });
  drawFooter(ritualPage, times, 10);

  return doc.save();
}
