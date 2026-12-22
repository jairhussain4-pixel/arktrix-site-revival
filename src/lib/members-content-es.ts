/** Static content for the Spanish members area (/es/members). Pure data, browser-safe. */

export interface Verse {
  ref: string;
  text: string;
  tag: VerseTag;
}
export type VerseTag = "provision" | "anxiety" | "family" | "guidance" | "gratitude" | "strength";

export const VERSE_TAGS: { id: VerseTag; label: string }[] = [
  { id: "provision", label: "Provisión" },
  { id: "anxiety", label: "Ansiedad y paz" },
  { id: "family", label: "Familia" },
  { id: "guidance", label: "Dirección" },
  { id: "gratitude", label: "Gratitud" },
  { id: "strength", label: "Fortaleza" },
];

export const VERSES: Verse[] = [
  { ref: "Filipenses 4:19", tag: "provision", text: "Mi Dios, pues, suplirá todo lo que os falta conforme a sus riquezas en gloria en Cristo Jesús." },
  { ref: "Deuteronomio 8:18", tag: "provision", text: "Sino acuérdate de Jehová tu Dios, porque él te da el poder para hacer las riquezas." },
  { ref: "Malaquías 3:10", tag: "provision", text: "Traed todos los diezmos al alfolí y haya alimento en mi casa; y probadme ahora en esto, dice Jehová de los ejércitos, si no os abriré las ventanas de los cielos, y derramaré sobre vosotros bendición hasta que sobreabunde." },
  { ref: "Proverbios 3:9-10", tag: "provision", text: "Honra a Jehová con tus bienes, y con las primicias de todos tus frutos; y serán llenos tus graneros con abundancia." },
  { ref: "2 Corintios 9:8", tag: "provision", text: "Y poderoso es Dios para hacer que abunde en vosotros toda gracia, a fin de que, teniendo siempre en todas las cosas todo lo suficiente, abundéis para toda buena obra." },
  { ref: "Salmo 23:1", tag: "provision", text: "Jehová es mi pastor; nada me faltará." },
  { ref: "Mateo 6:33", tag: "provision", text: "Mas buscad primeramente el reino de Dios y su justicia, y todas estas cosas os serán añadidas." },
  { ref: "Proverbios 10:22", tag: "provision", text: "La bendición de Jehová es la que enriquece, y no añade tristeza con ella." },
  { ref: "Lucas 6:38", tag: "provision", text: "Dad, y se os dará; medida buena, apretada, remecida y rebosando darán en vuestro regazo." },
  { ref: "Filipenses 4:6-7", tag: "anxiety", text: "Por nada estéis afanosos, sino sean conocidas vuestras peticiones delante de Dios en toda oración y ruego, con acción de gracias. Y la paz de Dios, que sobrepasa todo entendimiento, guardará vuestros corazones y vuestros pensamientos en Cristo Jesús." },
  { ref: "1 Pedro 5:7", tag: "anxiety", text: "Echando toda vuestra ansiedad sobre él, porque él tiene cuidado de vosotros." },
  { ref: "Mateo 11:28", tag: "anxiety", text: "Venid a mí todos los que estáis trabajados y cargados, y yo os haré descansar." },
  { ref: "Juan 14:27", tag: "anxiety", text: "La paz os dejo, mi paz os doy; yo no os la doy como el mundo la da. No se turbe vuestro corazón, ni tenga miedo." },
  { ref: "Isaías 26:3", tag: "anxiety", text: "Tú guardarás en completa paz a aquel cuyo pensamiento en ti persevera; porque en ti ha confiado." },
  { ref: "Salmo 46:10", tag: "anxiety", text: "Estad quietos, y conoced que yo soy Dios." },
  { ref: "Salmo 4:8", tag: "anxiety", text: "En paz me acostaré, y asimismo dormiré; porque solo tú, Jehová, me haces vivir confiado." },
  { ref: "Josué 24:15", tag: "family", text: "Pero yo y mi casa serviremos a Jehová." },
  { ref: "Salmo 127:1", tag: "family", text: "Si Jehová no edificare la casa, en vano trabajan los que la edifican." },
  { ref: "Colosenses 3:14", tag: "family", text: "Y sobre todas estas cosas vestíos de amor, que es el vínculo perfecto." },
  { ref: "Efesios 4:32", tag: "family", text: "Antes sed benignos unos con otros, misericordiosos, perdonándoos unos a otros, como Dios también os perdonó a vosotros en Cristo." },
  { ref: "Proverbios 22:6", tag: "family", text: "Instruye al niño en su camino, y aun cuando fuere viejo no se apartará de él." },
  { ref: "Salmo 133:1", tag: "family", text: "¡Mirad cuán bueno y cuán delicioso es habitar los hermanos juntos en armonía!" },
  { ref: "Hechos 16:31", tag: "family", text: "Cree en el Señor Jesucristo, y serás salvo, tú y tu casa." },
  { ref: "Proverbios 3:5-6", tag: "guidance", text: "Fíate de Jehová de todo tu corazón, y no te apoyes en tu propia prudencia. Reconócelo en todos tus caminos, y él enderezará tus veredas." },
  { ref: "Salmo 32:8", tag: "guidance", text: "Te haré entender, y te enseñaré el camino en que debes andar; sobre ti fijaré mis ojos." },
  { ref: "Santiago 1:5", tag: "guidance", text: "Y si alguno de vosotros tiene falta de sabiduría, pídala a Dios, el cual da a todos abundantemente y sin reproche, y le será dada." },
  { ref: "Jeremías 29:11", tag: "guidance", text: "Porque yo sé los pensamientos que tengo acerca de vosotros, dice Jehová, pensamientos de paz, y no de mal, para daros el fin que esperáis." },
  { ref: "Salmo 119:105", tag: "guidance", text: "Lámpara es a mis pies tu palabra, y lumbrera a mi camino." },
  { ref: "Isaías 30:21", tag: "guidance", text: "Entonces tus oídos oirán a tus espaldas palabra que diga: Este es el camino, andad por él." },
  { ref: "1 Tesalonicenses 5:18", tag: "gratitude", text: "Dad gracias en todo, porque esta es la voluntad de Dios para con vosotros en Cristo Jesús." },
  { ref: "Salmo 118:24", tag: "gratitude", text: "Este es el día que hizo Jehová; nos gozaremos y alegraremos en él." },
  { ref: "Salmo 100:4", tag: "gratitude", text: "Entrad por sus puertas con acción de gracias, por sus atrios con alabanza; alabadle, bendecid su nombre." },
  { ref: "Santiago 1:17", tag: "gratitude", text: "Toda buena dádiva y todo don perfecto desciende de lo alto, del Padre de las luces." },
  { ref: "Lamentaciones 3:22-23", tag: "gratitude", text: "Por la misericordia de Jehová no hemos sido consumidos, porque nunca decayeron sus misericordias. Nuevas son cada mañana; grande es tu fidelidad." },
  { ref: "Salmo 103:2", tag: "gratitude", text: "Bendice, alma mía, a Jehová, y no olvides ninguno de sus beneficios." },
  { ref: "Isaías 41:10", tag: "strength", text: "No temas, porque yo estoy contigo; no desmayes, porque yo soy tu Dios que te esfuerzo; siempre te ayudaré, siempre te sustentaré con la diestra de mi justicia." },
  { ref: "Filipenses 4:13", tag: "strength", text: "Todo lo puedo en Cristo que me fortalece." },
  { ref: "Josué 1:9", tag: "strength", text: "Mira que te mando que te esfuerces y seas valiente; no temas ni desmayes, porque Jehová tu Dios estará contigo en dondequiera que vayas." },
  { ref: "Isaías 40:31", tag: "strength", text: "Pero los que esperan a Jehová tendrán nuevas fuerzas; levantarán alas como las águilas; correrán, y no se cansarán; caminarán, y no se fatigarán." },
  { ref: "Romanos 8:28", tag: "strength", text: "Y sabemos que a los que aman a Dios, todas las cosas les ayudan a bien, esto es, a los que conforme a su propósito son llamados." },
  { ref: "Salmo 91:11", tag: "strength", text: "Pues a sus ángeles mandará acerca de ti, que te guarden en todos tus caminos." },
  { ref: "Isaías 54:17", tag: "strength", text: "Ninguna arma forjada contra ti prosperará." },
  { ref: "Números 6:24-26", tag: "gratitude", text: "Jehová te bendiga, y te guarde; Jehová haga resplandecer su rostro sobre ti, y tenga de ti misericordia; Jehová alce sobre ti su rostro, y ponga en ti paz." },
  { ref: "Romanos 15:13", tag: "strength", text: "Y el Dios de esperanza os llene de todo gozo y paz en el creer, para que abundéis en esperanza por el poder del Espíritu Santo." },
];

/** Same verse for everyone on a given calendar day; changes every day. */
export function verseOfDay(dayKey: string): Verse {
  let h = 0;
  for (const c of dayKey) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const verse = VERSES[h % VERSES.length];
  if (!verse) {
    throw new Error("No hay versículos disponibles.");
  }
  return verse;
}

export interface Mission {
  id: string;
  label: string;
  hint: string;
}

/** Pool of missions; 3 new ones are picked every calendar day. */
export const MISSION_POOL: Mission[] = [
  { id: "pray", label: "Oración de la mañana", hint: "Escucha o lee una oración" },
  { id: "verse", label: "Medita el versículo de hoy", hint: "Léelo despacio, dos veces" },
  { id: "thanks", label: "Da gracias por 3 cosas", hint: "Díselas en voz alta a Dios" },
  { id: "declare", label: "Declara prosperidad", hint: "Di: «La escasez no es mi porción» 3 veces" },
  { id: "family", label: "Bendice a tu familia", hint: "Ora un minuto por cada familiar" },
  { id: "forgive", label: "Suelta el perdón", hint: "Perdona a alguien en tu corazón hoy" },
  { id: "give", label: "Acto de generosidad", hint: "Ayuda o bendice a alguien, aunque sea en algo pequeño" },
  { id: "audio", label: "Escucha un audio de oración", hint: "Abre la pestaña Audios y ora junto con él" },
  { id: "night", label: "Oración nocturna de paz", hint: "Entrégale tus preocupaciones a Dios antes de dormir" },
  { id: "psalm", label: "Lee el Salmo 23", hint: "Léelo en voz alta, despacio" },
  { id: "silence", label: "5 minutos en silencio con Dios", hint: "Quédate quieto y escucha" },
  { id: "write", label: "Escribe una petición de oración", hint: "Anótala y ora sobre ella" },
  { id: "share", label: "Comparte un versículo", hint: "Envía el versículo de hoy a alguien que amas" },
  { id: "fast", label: "Ayuno pequeño", hint: "Renuncia hoy a un gusto y ofrécelo a Dios" },
  { id: "work", label: "Dedica tu trabajo", hint: "Ora por tu trabajo antes de empezar" },
];

function hash(key: string): number {
  let h = 2166136261;
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h;
}

/** Same 3 missions for everyone on a given day; a new set every day. */
export function missionsOfDay(dayKey: string, count = 3): Mission[] {
  return MISSION_POOL.map((mission) => ({ mission, key: hash(`${dayKey}:${mission.id}`) }))
    .sort((a, b) => a.key - b.key)
    .slice(0, count)
    .map((item) => item.mission);
}

export const MILESTONES = [3, 7, 14, 21, 30, 60, 100];

export const MEMBER_ES_SESSION_KEY = "ttp_es_member_session";
export const MEMBER_ES_STREAK_KEY = "ttp_es_streak";
export const MEMBER_ES_PROSPERITY_KEY = "ttp_es_prosperity";
export const MEMBER_ES_COUNSEL_KEY = "ttp_es_counsel_history";
export const MEMBER_ES_FAVORITES_KEY = "ttp_es_fav_verses";