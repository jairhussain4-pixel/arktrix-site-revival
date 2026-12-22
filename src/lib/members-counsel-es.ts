import { AUDIO_PRAYERS } from "@/lib/members-prayers-es";
import { VERSES, type Verse, type VerseTag } from "@/lib/members-content-es";

export type CounselAudioId = "prosperity" | "family" | "unity" | "morning" | "night" | "blessing";

export interface CounselReply {
  reply: string;
  audio: CounselAudioId;
}

interface CounselTheme {
  id: string;
  keywords: string[];
  tag: VerseTag;
  audio: CounselAudioId;
  empathy: string;
  prayer: string;
}

const THEMES: CounselTheme[] = [
  {
    id: "anxiety",
    keywords: ["ansios", "agobi", "preocup", "miedo", "nervios", "estres", "estrés", "angust", "mente no", "no puedo dormir", "insomnio", "abrum"],
    tag: "anxiety",
    audio: "night",
    empathy: "Siento el peso que cargas. Dios no te pide que lo sostengas solo: Él se acerca a tu corazón cansado y te ofrece descanso.",
    prayer: "Señor, aquieta mi mente y guarda mi corazón. Entrego cada pensamiento que no me deja en paz. Dame Tu paz, que sobrepasa todo entendimiento. Amén.",
  },
  {
    id: "finance",
    keywords: ["dinero", "deuda", "cuenta", "factura", "finanz", "econom", "pago", "escasez", "pobre", "trabajo", "empleo", "ingreso", "prosper"],
    tag: "provision",
    audio: "prosperity",
    empathy: "La presión del dinero cansa el alma. Dios ve tus cuentas, tus deudas y tu esfuerzo, y Él sigue siendo tu proveedor.",
    prayer: "Padre, Tú eres Jehová Jireh. Abre puertas de provisión, dame sabiduría para decidir y enséñame a caminar sin miedo. La escasez no es mi porción. Amén.",
  },
  {
    id: "hurt",
    keywords: ["hiri", "dolor", "traicion", "traición", "rechaz", "ofend", "llor", "triste", "corazon pesado", "corazón pesado", "me duele", "herid"],
    tag: "strength",
    audio: "blessing",
    empathy: "Lamento que alguien haya herido tu corazón. Dios recoge tus lágrimas y puede sanar lo que hoy se siente roto.",
    prayer: "Señor, sana las heridas de mi corazón. Consuélame, dame fuerzas y enséñame a descansar en Tu amor. Amén.",
  },
  {
    id: "family",
    keywords: ["familia", "hijo", "hija", "esposo", "esposa", "matrimonio", "casa", "hogar", "conflicto", "pelea", "discusion", "discusión"],
    tag: "family",
    audio: "family",
    empathy: "Cuando hay tensión en casa, el corazón se cansa. Dios quiere cubrir tu hogar con paz, paciencia y amor.",
    prayer: "Padre, cubre mi hogar con Tu presencia. Quita la contienda, danos palabras de gracia y haz de nuestra casa un lugar seguro. Amén.",
  },
  {
    id: "lost",
    keywords: ["perdid", "direccion", "dirección", "no se que", "no sé qué", "confund", "camino", "decision", "decisión", "futuro", "proposito", "propósito"],
    tag: "guidance",
    audio: "morning",
    empathy: "Sentirse perdido no significa que Dios te haya dejado. Él sigue guiando tus pasos, incluso cuando el camino no está claro.",
    prayer: "Señor, enséñame el camino. Dame sabiduría, endereza mis veredas y ayúdame a confiar en Ti más que en mi propia prudencia. Amén.",
  },
  {
    id: "grateful",
    keywords: ["agradec", "gracias", "bendec", "feliz", "gozo", "alegre", "contento"],
    tag: "gratitude",
    audio: "blessing",
    empathy: "Qué hermoso es detenerse a dar gracias. La gratitud abre el corazón para ver la fidelidad de Dios en lo cotidiano.",
    prayer: "Padre, gracias por Tu bondad. No quiero olvidar ninguno de Tus beneficios. Recibo este día con un corazón agradecido. Amén.",
  },
  {
    id: "forgive",
    keywords: ["perdon", "perdón", "rencor", "amargura", "unidad", "reconcili"],
    tag: "family",
    audio: "unity",
    empathy: "Soltar una ofensa no es fácil, pero Dios puede darte un corazón libre. El perdón es un regalo que también te sana a ti.",
    prayer: "Señor, ayúdame a perdonar como Tú me perdonaste. Quita la amargura y une lo que se rompió, en el nombre de Jesús. Amén.",
  },
  {
    id: "fear",
    keywords: ["proteccion", "protección", "ataque", "envidia", "peligro", "insegur"],
    tag: "strength",
    audio: "blessing",
    empathy: "Dios es tu refugio. Ninguna amenaza tiene la última palabra cuando Él guarda tu vida.",
    prayer: "Padre, cúbreme con Tu protección. Manda a Tus ángeles y dame valor para caminar sin miedo. Amén.",
  },
];

const DEFAULT_THEME: CounselTheme = {
  id: "hope",
  keywords: [],
  tag: "guidance",
  audio: "morning",
  empathy: "Gracias por abrir tu corazón. Dios te escucha, te conoce y camina contigo en este momento.",
  prayer: "Señor, aquí estoy. Háblame, guíame y llena mi corazón de esperanza. Confío en Ti. Amén.",
};

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}

function verseFor(tag: VerseTag, seed: string): Verse {
  const pool = VERSES.filter((verse) => verse.tag === tag);
  const source = pool.length > 0 ? pool : VERSES;
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const verse = source[hash % source.length];
  if (!verse) {
    throw new Error("No hay versículos disponibles.");
  }
  return verse;
}

function matchTheme(text: string): CounselTheme {
  const normalized = normalize(text);
  let best: CounselTheme | undefined;
  let bestScore = 0;
  for (const theme of THEMES) {
    const score = theme.keywords.reduce((total, keyword) => {
      return normalized.includes(normalize(keyword)) ? total + 1 : total;
    }, 0);
    if (score > bestScore) {
      best = theme;
      bestScore = score;
    }
  }
  return best ?? DEFAULT_THEME;
}

export function counselForFeeling(text: string): CounselReply {
  const theme = matchTheme(text);
  const verse = verseFor(theme.tag, text);
  const audio = AUDIO_PRAYERS.find((item) => item.id === theme.audio);
  const audioTitle = audio?.title ?? "Oración de Bendición";
  const reply = [
    theme.empathy,
    "",
    `Versículo: “${verse.text}”`,
    verse.ref,
    "",
    `Oración: ${theme.prayer}`,
    "",
    `Te recomiendo escuchar: ${audioTitle}.`,
  ].join("\n");
  return { reply, audio: theme.audio };
}

export function isCounselAudioId(value: unknown): value is CounselAudioId {
  return (
    value === "prosperity" ||
    value === "family" ||
    value === "unity" ||
    value === "morning" ||
    value === "night" ||
    value === "blessing"
  );
}
