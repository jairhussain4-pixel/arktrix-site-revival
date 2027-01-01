/** Contenu de l'espace membres français (/prosperer/members). Données pures, utilisables dans le navigateur. */

export interface Verse { ref: string; text: string; tag: VerseTag }
export type VerseTag = "provision" | "anxiety" | "family" | "guidance" | "gratitude" | "strength";

export const VERSE_TAGS: { id: VerseTag; label: string }[] = [
  { id: "provision", label: "Abondance" },
  { id: "anxiety", label: "Anxiété et paix" },
  { id: "family", label: "Famille" },
  { id: "guidance", label: "Direction" },
  { id: "gratitude", label: "Gratitude" },
  { id: "strength", label: "Force" },
];

export const VERSES: Verse[] = [
  { ref: "Philippiens 4:19", tag: "provision", text: "Et mon Dieu pourvoira à tous vos besoins selon sa richesse, avec gloire, en Jésus-Christ." },
  { ref: "Deutéronome 8:18", tag: "provision", text: "Souviens-toi de l'Éternel, ton Dieu, car c'est lui qui te donnera de la force pour acquérir ces richesses." },
  { ref: "Malachie 3:10", tag: "provision", text: "Apportez à la maison du trésor toutes les dîmes, et qu'il y ait de la nourriture dans ma maison ; mettez-moi de la sorte à l'épreuve, dit l'Éternel des armées, et vous verrez si je n'ouvre pas pour vous les écluses des cieux, si je ne répands pas sur vous la bénédiction en abondance." },
  { ref: "Proverbes 3:9-10", tag: "provision", text: "Honore l'Éternel avec tes biens et avec les prémices de tout ton revenu : alors tes greniers seront remplis d'abondance." },
  { ref: "2 Corinthiens 9:8", tag: "provision", text: "Et Dieu peut vous combler de toutes sortes de grâces, afin que, possédant toujours en toutes choses de quoi satisfaire à tous vos besoins, vous ayez encore en abondance pour toute bonne œuvre." },
  { ref: "Psaume 23:1", tag: "provision", text: "L'Éternel est mon berger : je ne manquerai de rien." },
  { ref: "Matthieu 6:33", tag: "provision", text: "Cherchez premièrement le royaume et la justice de Dieu ; et toutes ces choses vous seront données par-dessus." },
  { ref: "Proverbes 10:22", tag: "provision", text: "C'est la bénédiction de l'Éternel qui enrichit, et il ne la fait suivre d'aucun chagrin." },
  { ref: "Luc 6:38", tag: "provision", text: "Donnez, et il vous sera donné : on versera dans votre sein une bonne mesure, serrée, secouée et qui déborde." },
  { ref: "Philippiens 4:6-7", tag: "anxiety", text: "Ne vous inquiétez de rien ; mais en toute chose faites connaître vos besoins à Dieu par des prières et des supplications, avec des actions de grâces. Et la paix de Dieu, qui surpasse toute intelligence, gardera vos cœurs et vos pensées en Jésus-Christ." },
  { ref: "1 Pierre 5:7", tag: "anxiety", text: "Déchargez-vous sur lui de tous vos soucis, car lui-même prend soin de vous." },
  { ref: "Matthieu 11:28", tag: "anxiety", text: "Venez à moi, vous tous qui êtes fatigués et chargés, et je vous donnerai du repos." },
  { ref: "Jean 14:27", tag: "anxiety", text: "Je vous laisse la paix, je vous donne ma paix. Que votre cœur ne se trouble point, et ne s'alarme point." },
  { ref: "Ésaïe 26:3", tag: "anxiety", text: "À celui qui est ferme dans ses sentiments, tu assures la paix, la paix, parce qu'il se confie en toi." },
  { ref: "Psaume 46:10", tag: "anxiety", text: "Arrêtez, et sachez que je suis Dieu." },
  { ref: "Psaume 4:8", tag: "anxiety", text: "Je me couche et je m'endors en paix, car toi seul, ô Éternel, tu me donnes la sécurité dans ma demeure." },
  { ref: "Josué 24:15", tag: "family", text: "Moi et ma maison, nous servirons l'Éternel." },
  { ref: "Psaume 127:1", tag: "family", text: "Si l'Éternel ne bâtit la maison, ceux qui la bâtissent travaillent en vain." },
  { ref: "Colossiens 3:14", tag: "family", text: "Mais par-dessus toutes ces choses, revêtez-vous de l'amour, qui est le lien de la perfection." },
  { ref: "Éphésiens 4:32", tag: "family", text: "Soyez bons les uns envers les autres, compatissants, vous pardonnant réciproquement, comme Dieu vous a pardonné en Christ." },
  { ref: "Proverbes 22:6", tag: "family", text: "Instruis l'enfant selon la voie qu'il doit suivre ; et quand il sera vieux, il ne s'en détournera pas." },
  { ref: "Psaume 133:1", tag: "family", text: "Voici, oh ! qu'il est agréable, qu'il est doux pour des frères de demeurer ensemble !" },
  { ref: "Actes 16:31", tag: "family", text: "Crois au Seigneur Jésus, et tu seras sauvé, toi et ta famille." },
  { ref: "Proverbes 3:5-6", tag: "guidance", text: "Confie-toi en l'Éternel de tout ton cœur, et ne t'appuie pas sur ta sagesse ; reconnais-le dans toutes tes voies, et il aplanira tes sentiers." },
  { ref: "Psaume 32:8", tag: "guidance", text: "Je t'instruirai et te montrerai la voie que tu dois suivre ; je te conseillerai, j'aurai le regard sur toi." },
  { ref: "Jacques 1:5", tag: "guidance", text: "Si quelqu'un d'entre vous manque de sagesse, qu'il la demande à Dieu, qui donne à tous simplement et sans reproche, et elle lui sera donnée." },
  { ref: "Jérémie 29:11", tag: "guidance", text: "Car je connais les projets que j'ai formés sur vous, dit l'Éternel, projets de paix et non de malheur, afin de vous donner un avenir et de l'espérance." },
  { ref: "Psaume 119:105", tag: "guidance", text: "Ta parole est une lampe à mes pieds, et une lumière sur mon sentier." },
  { ref: "Ésaïe 30:21", tag: "guidance", text: "Tes oreilles entendront derrière toi la voix qui dira : Voici le chemin, marchez-y !" },
  { ref: "1 Thessaloniciens 5:18", tag: "gratitude", text: "Rendez grâces en toutes choses, car c'est à votre égard la volonté de Dieu en Jésus-Christ." },
  { ref: "Psaume 118:24", tag: "gratitude", text: "C'est ici la journée que l'Éternel a faite : qu'elle soit pour nous un sujet d'allégresse et de joie !" },
  { ref: "Psaume 100:4", tag: "gratitude", text: "Entrez dans ses portes avec des louanges, dans ses parvis avec des cantiques ! Célébrez-le, bénissez son nom !" },
  { ref: "Jacques 1:17", tag: "gratitude", text: "Toute grâce excellente et tout don parfait descendent d'en haut, du Père des lumières." },
  { ref: "Lamentations 3:22-23", tag: "gratitude", text: "Les bontés de l'Éternel ne sont pas épuisées, ses compassions ne sont pas à leur terme ; elles se renouvellent chaque matin. Grande est ta fidélité !" },
  { ref: "Psaume 103:2", tag: "gratitude", text: "Mon âme, bénis l'Éternel, et n'oublie aucun de ses bienfaits !" },
  { ref: "Ésaïe 41:10", tag: "strength", text: "Ne crains rien, car je suis avec toi ; ne promène pas des regards inquiets, car je suis ton Dieu ; je te fortifie, je viens à ton secours." },
  { ref: "Philippiens 4:13", tag: "strength", text: "Je puis tout par celui qui me fortifie." },
  { ref: "Josué 1:9", tag: "strength", text: "Fortifie-toi et prends courage, ne t'effraie point et ne t'épouvante point, car l'Éternel, ton Dieu, est avec toi dans tout ce que tu entreprendras." },
  { ref: "Ésaïe 40:31", tag: "strength", text: "Mais ceux qui se confient en l'Éternel renouvellent leur force. Ils prennent le vol comme les aigles ; ils courent, et ne se lassent point ; ils marchent, et ne se fatiguent point." },
  { ref: "Romains 8:28", tag: "strength", text: "Nous savons, du reste, que toutes choses concourent au bien de ceux qui aiment Dieu, de ceux qui sont appelés selon son dessein." },
  { ref: "Psaume 91:11", tag: "strength", text: "Car il ordonnera à ses anges de te garder dans toutes tes voies." },
  { ref: "Ésaïe 54:17", tag: "strength", text: "Toute arme forgée contre toi sera sans effet." },
  { ref: "Nombres 6:24-26", tag: "gratitude", text: "Que l'Éternel te bénisse, et qu'il te garde ! Que l'Éternel fasse luire sa face sur toi, et qu'il t'accorde sa grâce ! Que l'Éternel tourne sa face vers toi, et qu'il te donne la paix !" },
  { ref: "Romains 15:13", tag: "strength", text: "Que le Dieu de l'espérance vous remplisse de toute joie et de toute paix dans la foi, pour que vous abondiez en espérance, par la puissance du Saint-Esprit !" },
];

export function verseOfDay(dayKey: string): Verse {
  let h = 0;
  for (const c of dayKey) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return VERSES[h % VERSES.length]!;
}

export interface Prayer { title: string; text: string }
export interface PrayerCategory { id: string; icon: string; label: string; intro: string; prayers: Prayer[] }

export const PRAYER_CATEGORIES: PrayerCategory[] = [
  { id: "finance", icon: "💰", label: "Finances", intro: "Priez ceci face aux dettes, aux factures ou aux décisions d'argent.", prayers: [
    { title: "Prière pour ouvrir les portes financières", text: "Père céleste, tu es le maître de tout l'argent et de tout l'or. Je place aujourd'hui mes finances devant toi. Ouvre les portes que nul ne peut fermer, et ferme celles qui m'éloignent de ta bénédiction. Donne-moi la sagesse dans chaque décision, la créativité dans mon travail et la faveur auprès des personnes que je rencontre. Je déclare que le manque n'est pas ma part. Je reçois ta provision avec un cœur reconnaissant, au nom de Jésus. Amen." },
    { title: "Prière pour être libéré des dettes", text: "Seigneur, tu vois chaque dette et chaque poids que je porte. Je refuse de vivre dans la peur. Apprends-moi à gérer ce que tu m'as donné, montre-moi de nouvelles sources de revenu et ouvre un chemin là où il semble n'y en avoir aucun. Comme tu as multiplié l'huile de la veuve, multiplie ce qui est dans mes mains jusqu'à ce que chaque dette soit payée et que je puisse bénir les autres. Au nom de Jésus. Amen." },
    { title: "Prière sur mon travail", text: "Père, je te consacre mon travail et mes mains. Bénis l'ouvrage de mes mains, comme tu l'as promis. Que je sois diligent, honnête et excellent, et que mon travail glorifie ton nom. Donne-moi la faveur de mes employeurs et de mes clients, et que chaque tâche d'aujourd'hui porte un bon fruit. Amen." },
  ]},
  { id: "family", icon: "👨‍👩‍👧", label: "Famille", intro: "Priez ceci sur votre maison, votre mariage et vos enfants.", prayers: [
    { title: "Prière de protection sur ma maison", text: "Seigneur, je couvre ma maison et chaque personne qui s'y trouve de ta protection. Que tes anges campent autour de nous. Ôte tout esprit de discorde, de peur et de division. Que notre foyer soit un lieu de paix, d'amour et de rire. Moi et ma maison, nous servirons l'Éternel. Amen." },
    { title: "Prière pour mes enfants", text: "Père, je remets mes enfants entre tes mains. Guide leurs pas, garde leurs cœurs et protège leurs pensées. Entoure-les de bons amis et de maîtres sages. Qu'ils grandissent en sagesse, en stature et en grâce devant toi et devant les hommes. Qu'ils te connaissent personnellement tous les jours de leur vie. Amen." },
    { title: "Prière pour mon mariage", text: "Seigneur, bénis mon mariage. Renouvelle l'amour, la patience et la bonté entre nous. Apprends-nous à pardonner vite, à écouter avec soin et à parler avec grâce. Fais de nous un seul être dans le but et dans la foi. Ce que tu as uni, que personne ne le sépare. Amen." },
  ]},
  { id: "unity", icon: "🤝", label: "Unité et pardon", intro: "Priez ceci pour guérir les relations brisées et lâcher l'amertume.", prayers: [
    { title: "Prière pour la réconciliation", text: "Père, tu es le Dieu qui restaure. Je place devant toi les relations brisées. Adoucis les cœurs, y compris le mien. Donne-moi l'humilité de faire le premier pas et les mots qui guérissent. Là où il y avait la division, qu'il y ait l'unité, au nom de Jésus. Amen." },
    { title: "Prière pour accorder le pardon", text: "Seigneur, je choisis aujourd'hui de pardonner à ceux qui m'ont blessé. Je les remets entre tes mains, et je me libère du poids de l'amertume. Guéris les blessures de mon cœur et remplis les places vides de ta paix. Merci de m'avoir pardonné le premier. Amen." },
  ]},
  { id: "blessing", icon: "✨", label: "Bénédiction et faveur", intro: "Priez ceci pour commencer une nouvelle saison et demander la faveur de Dieu.", prayers: [
    { title: "Prière pour la faveur divine", text: "Père, que ta faveur m'entoure comme un bouclier. Va devant moi dans chaque réunion, chaque entretien et chaque conversation. Que s'ouvrent les portes qui étaient fermées, et que je trouve grâce aux yeux de ceux qui peuvent m'aider. Je reçois aujourd'hui des bénédictions inattendues, au nom de Jésus. Amen." },
    { title: "Prière pour une nouvelle saison", text: "Seigneur, tu fais toutes choses nouvelles. Je laisse derrière moi les déceptions du passé et j'entre dans la saison que tu as préparée. Donne-moi des yeux pour voir la chose nouvelle que tu accomplis, et le courage d'y marcher. Amen." },
    { title: "Prière de gratitude", text: "Père, merci pour le souffle dans mes poumons, pour ma famille, pour chaque repas et chaque provision. Merci pour les bénédictions que je vois et pour celles que je ne vois pas encore. Mon cœur déborde de gratitude. Amen." },
  ]},
  { id: "protection", icon: "🛡️", label: "Protection", intro: "Priez ceci contre la peur, l'envie et toute attaque.", prayers: [
    { title: "Prière du Psaume 91", text: "Celui qui demeure sous l'abri du Très-Haut repose à l'ombre du Tout-Puissant. Tu es mon refuge et ma forteresse, mon Dieu en qui je me confie. Tu me délivres de tout piège. Aucun malheur ne m'atteindra, car tu ordonnes à tes anges de me garder dans toutes mes voies. Amen." },
    { title: "Prière pour briser l'envie et les liens", text: "Au nom de Jésus, je brise toute parole prononcée contre moi et ma famille. Aucune arme forgée contre moi ne prospérera. Je ferme toute porte à l'envie, à la peur et à la confusion, et je déclare que je suis couvert par le sang de Jésus. Amen." },
  ]},
  { id: "peace", icon: "🕊️", label: "Paix et santé", intro: "Priez ceci lorsque vous êtes anxieux, fatigué ou en besoin de guérison.", prayers: [
    { title: "Prière pour un esprit calme", text: "Seigneur, mon esprit est chargé et mon cœur est lourd. Je me décharge de tout souci sur toi, car tu prends soin de moi. Fais taire le bruit en moi. Que ta paix, qui surpasse toute intelligence, garde mon cœur et mes pensées. Je me repose en toi. Amen." },
    { title: "Prière pour la guérison", text: "Père, tu es le Dieu qui guérit. Je place devant toi mon corps, mon esprit et mon âme. Restaure ce qui est faible, renouvelle ma force et remplis-moi de vie. Par ses meurtrissures, je suis guéri. Amen." },
  ]},
];

export interface AudioPrayer { id: string; title: string; subtitle: string; script: string }

export const AUDIO_PRAYERS: AudioPrayer[] = [
  { id: "prosperity", title: "Prière pour la prospérité", subtitle: "Ouvrir les portes de la provision", script: "Père céleste, je viens devant toi avec un cœur reconnaissant. Tu es Jéhovah Jiré, le Seigneur qui pourvoit. Tout don excellent vient de toi. Aujourd'hui je place mes finances, mon travail et mon avenir entre tes mains. Ouvre les écluses des cieux sur ma vie. Ouvre des portes que nul ne peut fermer. Donne-moi la sagesse de prendre de bonnes décisions, la créativité pour trouver de nouvelles occasions, et la faveur auprès de chaque personne que je rencontre. Je brise toute chaîne de manque. Le manque n'est pas ma part. Je déclare que je suis béni pour être une bénédiction. Tandis que je sème des graines de foi, qu'elles deviennent une moisson d'abondance, pour ma famille et pour ton royaume. Je crois que tu pourvoiras à tous mes besoins selon ta richesse avec gloire. Merci, Seigneur, pour la provision qui est déjà en chemin. Au nom de Jésus, Amen." },
  { id: "family", title: "Prière pour ma famille", subtitle: "Protection et amour dans la maison", script: "Seigneur, je place ma famille devant toi. Merci pour chaque personne que tu as mise dans ma maison. Couvre-nous de ta protection, comme une poule rassemble ses poussins sous ses ailes. Garde notre sortie et notre entrée. Ôte de notre foyer tout esprit de discorde, de colère et de division. Remplis notre maison de paix, de patience et de bonté. Bénis mes enfants, guide leurs pas et protège leurs cœurs. Bénis chaque mariage de ma famille d'un amour et d'une unité renouvelés. Que notre maison soit un lieu où demeure ta présence, où l'on entend le rire et où chacun se sent en sécurité et aimé. Moi et ma maison, nous servirons l'Éternel. Au nom de Jésus, Amen." },
  { id: "unity", title: "Prière pour l'unité", subtitle: "Guérir les relations brisées", script: "Père, tu es le Dieu de la réconciliation. Tu as envoyé ton Fils pour nous ramener à toi. Aujourd'hui je te demande d'apporter la guérison à chaque relation brisée de ma vie. Là où il y a la distance, apporte la proximité. Là où il y a la blessure, apporte la guérison. Là où il y a l'orgueil, y compris le mien, apporte l'humilité. Aide-moi à pardonner comme tu m'as pardonné. Aide-moi à dire des paroles de vie et non de jugement. Lie ma famille et mes amitiés dans l'amour, qui est le lien parfait de l'unité. Que la paix règne parmi nous. Au nom de Jésus, Amen." },
  { id: "morning", title: "Consécration du matin", subtitle: "Commencer la journée avec Dieu", script: "Bonjour, Seigneur. C'est ici la journée que tu as faite, et je m'en réjouirai. Avant toute chose, je te donne cette journée. Prends mes pensées, mes paroles et mes actes, et sers-t'en pour ta gloire. Va devant moi dans chaque réunion, chaque tâche et chaque conversation. Donne-moi la force pour ce qui m'attend et la paix dans chaque défi. Que je voie ta main à l'œuvre aujourd'hui. Remplis-moi de joie, de patience et d'amour pour les personnes que je rencontre. Tes compassions se renouvellent chaque matin, grande est ta fidélité. J'entre dans cette journée avec toi. Amen." },
  { id: "night", title: "Prière du soir pour la paix", subtitle: "Se reposer sous la protection de Dieu", script: "Seigneur, tandis que cette journée s'achève, je te remercie de m'avoir porté jusqu'ici. Je remets entre tes mains chaque souci, chaque tâche inachevée et chaque pensée lourde. Pardonne-moi là où j'ai manqué, et aide-moi à pardonner aux autres. Apaise mon esprit et calme mon cœur. Que tes anges veillent sur ma maison et ma famille pendant la nuit. Je me couche et je m'endors en paix, car toi seul, ô Éternel, tu me donnes la sécurité. Restaure mon corps et mon âme pendant mon repos, et que je me réveille renouvelé, prêt pour une nouvelle journée avec toi. Amen." },
  { id: "blessing", title: "Prière de bénédiction", subtitle: "Recevoir la faveur de Dieu", script: "Que l'Éternel te bénisse et qu'il te garde. Que l'Éternel fasse luire sa face sur toi et qu'il t'accorde sa grâce. Que l'Éternel tourne sa face vers toi et qu'il te donne la paix. Père, je reçois ta bénédiction aujourd'hui. Que ta faveur m'entoure comme un bouclier. Que je sois béni dans la ville et béni dans les champs, béni à mon entrée et béni à ma sortie. Que tout ce que j'entreprends prospère. Fais de moi une bénédiction pour tous ceux qui m'entourent. Je reçois des portes inattendues, des rencontres divines et les réponses à des prières longtemps attendues. Merci, Père, pour ta bonté et ta miséricorde qui m'accompagnent tous les jours de ma vie. Au nom de Jésus, Amen." },
];

export interface Mission { id: string; label: string; hint: string }

export const MISSION_POOL: Mission[] = [
  { id: "pray", label: "Prière du matin", hint: "Écoutez ou lisez une prière" },
  { id: "verse", label: "Méditer le verset du jour", hint: "Lisez-le lentement, deux fois" },
  { id: "thanks", label: "Remercier pour 3 choses", hint: "Dites-les à voix haute à Dieu" },
  { id: "declare", label: "Déclarer la prospérité", hint: "Dites : « Le manque n'est pas ma part » 3 fois" },
  { id: "family", label: "Bénir votre famille", hint: "Priez une minute pour chaque membre" },
  { id: "forgive", label: "Accorder le pardon", hint: "Pardonnez à quelqu'un dans votre cœur aujourd'hui" },
  { id: "give", label: "Acte de générosité", hint: "Aidez ou bénissez quelqu'un, même simplement" },
  { id: "audio", label: "Écouter un audio de prière", hint: "Ouvrez l'onglet Audios et priez avec lui" },
  { id: "night", label: "Prière du soir pour la paix", hint: "Remettez vos soucis à Dieu avant de dormir" },
  { id: "psalm", label: "Lire le Psaume 23", hint: "Lisez-le à voix haute, lentement" },
  { id: "silence", label: "5 minutes de silence avec Dieu", hint: "Restez tranquille et écoutez" },
  { id: "write", label: "Écrire une demande de prière", hint: "Notez-la et priez dessus" },
  { id: "share", label: "Partager un verset", hint: "Envoyez le verset du jour à quelqu'un que vous aimez" },
  { id: "fast", label: "Petit jeûne", hint: "Renoncez aujourd'hui à un confort et offrez-le à Dieu" },
  { id: "work", label: "Consacrer votre travail", hint: "Priez sur votre travail avant de commencer" },
];

function hash(key: string): number {
  let h = 2166136261;
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h;
}

export function missionsOfDay(dayKey: string, count = 3): Mission[] {
  return [...MISSION_POOL]
    .map((m) => ({ m, k: hash(dayKey + ":" + m.id) }))
    .sort((a, b) => a.k - b.k)
    .slice(0, count)
    .map((x) => x.m);
}

export const MILESTONES = [3, 7, 14, 21, 30, 60, 100];
