/** Static content for the Portuguese members area (/members-pt). Pure data, browser-safe, European Portuguese (pt-PT). */

export interface Verse { ref: string; text: string; tag: VerseTag }
export type VerseTag = "provision" | "anxiety" | "family" | "guidance" | "gratitude" | "strength";

export const VERSE_TAGS_PT: { id: VerseTag; label: string }[] = [
  { id: "provision", label: "Provisão" },
  { id: "anxiety", label: "Ansiedade e Paz" },
  { id: "family", label: "Família" },
  { id: "guidance", label: "Orientação" },
  { id: "gratitude", label: "Gratidão" },
  { id: "strength", label: "Força" },
];

export const VERSES_PT: Verse[] = [
  { ref: "Filipenses 4:19", tag: "provision", text: "O meu Deus, segundo as suas riquezas, suprirá todas as vossas necessidades em glória, por Cristo Jesus." },
  { ref: "Deuteronómio 8:18", tag: "provision", text: "Antes te lembrarás do Senhor teu Deus, porque Ele é o que te dá força para adquirires riqueza." },
  { ref: "Malaquias 3:10", tag: "provision", text: "Fazei prova de Mim nisto, diz o Senhor dos Exércitos, se Eu não vos abrir as janelas do céu e não derramar sobre vós uma bênção tal até que não haja lugar suficiente para a recolherdes." },
  { ref: "Provérbios 3:9-10", tag: "provision", text: "Honra o Senhor com os teus bens e com as primícias de toda a tua colheita; e se encherão os teus celeiros abundantemente." },
  { ref: "2 Coríntios 9:8", tag: "provision", text: "E Deus é poderoso para tornar abundante em vós toda a graça, a fim de que, tendo sempre, em tudo, toda a suficiência, abundeis em toda a boa obra." },
  { ref: "Salmos 23:1", tag: "provision", text: "O Senhor é o meu pastor; nada me faltará." },
  { ref: "Mateus 6:33", tag: "provision", text: "Mas buscai primeiro o reino de Deus, e a sua justiça, e todas estas coisas vos serão acrescentadas." },
  { ref: "Provérbios 10:22", tag: "provision", text: "A bênção do Senhor é que enriquece; e não traz consigo dores." },
  { ref: "Lucas 6:38", tag: "provision", text: "Dai, e ser-vos-á dado; boa medida, recalcada, sacudida e transbordante vos deitarão no regaço." },
  { ref: "Filipenses 4:6-7", tag: "anxiety", text: "Não estejais inquietos por coisa alguma; antes as vossas petições sejam em tudo conhecidas diante de Deus pela oração e súplica, com ação de graças. E a paz de Deus guardará os vossos corações e as vossas mentes." },
  { ref: "1 Pedro 5:7", tag: "anxiety", text: "Lançando sobre Ele toda a vossa ansiedade, porque Ele tem cuidado de vós." },
  { ref: "Mateus 11:28", tag: "anxiety", text: "Vinde a Mim, todos os que estais cansados e oprimidos, e Eu vos aliviarei." },
  { ref: "João 14:27", tag: "anxiety", text: "Deixo-vos a paz, a minha paz vos dou; não se turbe o vosso coração, nem se atemorize." },
  { ref: "Isaías 26:3", tag: "anxiety", text: "Tu conservarás em paz aquele cuja mente está firme em Ti; porque ele confia em Ti." },
  { ref: "Salmos 46:10", tag: "anxiety", text: "Aquietai-vos, e sabei que Eu sou Deus." },
  { ref: "Salmos 4:8", tag: "anxiety", text: "Em paz também me deitarei e dormirei, porque só Tu, Senhor, me fazes habitar em segurança." },
  { ref: "Josué 24:15", tag: "family", text: "Porém, eu e a minha casa serviremos ao Senhor." },
  { ref: "Salmos 127:1", tag: "family", text: "Se o Senhor não edificar a casa, em vão trabalham os que a edificam." },
  { ref: "Colossenses 3:14", tag: "family", text: "E, sobre tudo isto, revesti-vos de amor, que é o vínculo da perfeição." },
  { ref: "Efésios 4:32", tag: "family", text: "Antes sede uns para com os outros benignos, misericordiosos, perdoando-vos uns aos outros, como também Deus vos perdoou em Cristo." },
  { ref: "Provérbios 22:6", tag: "family", text: "Instrui o menino no caminho em que deve andar, e até quando envelhecer não se desviará dele." },
  { ref: "Salmos 133:1", tag: "family", text: "Oh! Quão bom e quão suave é que os irmãos vivam em união!" },
  { ref: "Atos 16:31", tag: "family", text: "Crê no Senhor Jesus Cristo e serás salvo, tu e a tua casa." },
  { ref: "Provérbios 3:5-6", tag: "guidance", text: "Confia no Senhor de todo o teu coração, e não te estribes no teu próprio entendimento. Reconhece-O em todos os teus caminhos, e Ele endireitará as tuas veredas." },
  { ref: "Salmos 32:8", tag: "guidance", text: "Instruir-te-ei, e ensinar-te-ei o caminho que deves seguir; guiar-te-ei com os meus olhos." },
  { ref: "Tiago 1:5", tag: "guidance", text: "E, se algum de vós tem falta de sabedoria, peça-a a Deus, que a todos dá liberalmente e não o lança em rosto, e ser-lhe-á dada." },
  { ref: "Jeremias 29:11", tag: "guidance", text: "Porque Eu bem sei os pensamentos que tenho a vosso respeito, diz o Senhor; pensamentos de paz, e não de mal, para vos dar o fim que esperais." },
  { ref: "Salmos 119:105", tag: "guidance", text: "Lâmpada para os meus pés é a tua palavra, e luz para o meu caminho." },
  { ref: "Isaías 30:21", tag: "guidance", text: "E os teus ouvidos ouvirão a palavra do que está por detrás de ti, dizendo: Este é o caminho, andai nele, sem vos desviardes nem para a direita nem para a esquerda." },
  { ref: "1 Tessalonicenses 5:18", tag: "gratitude", text: "Em tudo dai graças, porque esta é a vontade de Deus em Cristo Jesus para convosco." },
  { ref: "Salmos 118:24", tag: "gratitude", text: "Este é o dia que fez o Senhor; regozijemo-nos, e alegremo-nos nele." },
  { ref: "Salmos 100:4", tag: "gratitude", text: "Entrai pelas portas d'Ele com ação de graças, e nos seus átrios com louvor; louvai-O, e bendizei o seu nome." },
  { ref: "Tiago 1:17", tag: "gratitude", text: "Toda a boa dádiva e todo o dom perfeito vem do alto, descendo do Pai das luzes." },
  { ref: "Lamentações 3:22-23", tag: "gratitude", text: "As misericórdias do Senhor são a causa de não sermos consumidos, porque as suas misericórdias não têm fim; renovam-se cada manhã. Grande é a tua fidelidade." },
  { ref: "Salmos 103:2", tag: "gratitude", text: "Bendize, ó minha alma, ao Senhor, e não te esqueças de nenhum de seus benefícios." },
  { ref: "Isaías 41:10", tag: "strength", text: "Não temas, porque Eu sou contigo; não te assombres, porque Eu sou teu Deus; Eu te fortaleço, e te ajudo." },
  { ref: "Filipenses 4:13", tag: "strength", text: "Posso todas as coisas n'Aquele que me fortalece." },
  { ref: "Josué 1:9", tag: "strength", text: "Esforça-te, e tem bom ânimo; não temas, nem te espantes; porque o Senhor teu Deus é contigo, por onde quer que andares." },
  { ref: "Isaías 40:31", tag: "strength", text: "Mas os que esperam no Senhor renovarão as forças, subirão com asas como águias; correrão, e não se cansarão." },
  { ref: "Romanos 8:28", tag: "strength", text: "E sabemos que todas as coisas contribuem juntamente para o bem daqueles que amam a Deus, daqueles que são chamados segundo o seu propósito." },
  { ref: "Salmos 91:11", tag: "strength", text: "Porque aos seus anjos dará ordem a teu respeito, para te guardarem em todos os teus caminhos." },
  { ref: "Isaías 54:17", tag: "strength", text: "Toda a ferramenta preparada contra ti não prosperará." },
  { ref: "Números 6:24-26", tag: "gratitude", text: "O Senhor te abençoe e te guarde; o Senhor faça resplandecer o seu rosto sobre ti, e tenha misericórdia de ti; o Senhor sobre ti levante o seu rosto e te dê a paz." },
  { ref: "Romanos 15:13", tag: "strength", text: "Ora, o Deus de esperança vos encha de todo o gozo e paz em crença, para que abundeis em esperança." },
];

/** Same verse for everyone on a given calendar day; changes every day. */
export function verseOfDayPt(dayKey: string): Verse {
  let h = 0;
  for (const c of dayKey) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return VERSES_PT[h % VERSES_PT.length]!;
}

export interface Prayer { title: string; text: string }
export interface PrayerCategory { id: string; icon: string; label: string; intro: string; prayers: Prayer[] }

export const PRAYER_CATEGORIES_PT: PrayerCategory[] = [
  {
    id: "finance",
    icon: "💰",
    label: "Finanças",
    intro: "Reza estas orações quando enfrentares dívidas, contas ou decisões sobre dinheiro.",
    prayers: [
      {
        title: "Oração para Abrir Portas Financeiras",
        text: "Pai Celestial, Tu és o dono de toda a prata e de todo o ouro. Entrego hoje as minhas finanças diante de Ti. Abre as portas que ninguém pode fechar e fecha as portas que me afastam da Tua bênção. Dá-me sabedoria em cada decisão, criatividade no meu trabalho e favor junto das pessoas que encontro. Declaro que a falta não é a minha porção. Recebo a Tua provisão com um coração grato, em nome de Jesus. Ámen.",
      },
      {
        title: "Oração para Libertação de Dívidas",
        text: "Senhor, Tu vês cada dívida e cada peso que carrego. Recuso-me a viver com medo. Ensina-me a gerir o que me deste, mostra-me novas fontes de rendimento e abre um caminho onde parece não haver saída. Assim como multiplicaste o azeite da viúva, multiplica o que está nas minhas mãos até que todas as dívidas sejam pagas e eu possa abençoar outros. Em nome de Jesus. Ámen.",
      },
      {
        title: "Oração pelo Meu Trabalho",
        text: "Pai, dedico a Ti o meu trabalho e o esforço das minhas mãos. Abençoa a obra das minhas mãos como prometeste. Ajuda-me a ser diligente, honesto e excelente, e que o meu trabalho dê glória ao Teu nome. Concede-me favor junto dos meus empregadores e clientes, e que cada tarefa que eu faça hoje dê bons frutos. Ámen.",
      },
    ],
  },
  {
    id: "family",
    icon: "👨‍👩‍👧",
    label: "Família",
    intro: "Reza estas orações pela tua casa, pelo teu casamento e pelos teus filhos.",
    prayers: [
      {
        title: "Oração de Proteção sobre o Meu Lar",
        text: "Senhor, cubro a minha casa e cada pessoa nela com a Tua proteção. Que os Teus anjos acampem ao nosso redor. Afasta todo o espírito de contenda, medo e divisão. Faz do nosso lar um lugar de paz, amor e alegria. Quanto a mim e à minha casa, serviremos ao Senhor. Ámen.",
      },
      {
        title: "Oração pelos Meus Filhos",
        text: "Pai, entrego os meus filhos nas Tuas mãos. Guia os seus passos, guarda os seus corações e protege as suas mentes. Rodeia-os de bons amigos e professores sábios. Faz com que cresçam em sabedoria e estatura, e em favor diante de Ti e das pessoas. Que Te conheçam pessoalmente todos os dias das suas vidas. Ámen.",
      },
      {
        title: "Oração pelo Meu Casamento",
        text: "Senhor, abençoa o meu casamento. Renova o amor, a paciência e a bondade entre nós. Ensina-nos a perdoar depressa, a ouvir com atenção e a falar com graça. Torna-nos um só em propósito e em fé. O que Tu uniste, ninguém o separe. Ámen.",
      },
    ],
  },
  {
    id: "unity",
    icon: "🤝",
    label: "Unidade e Perdão",
    intro: "Reza estas orações para curar relações feridas e libertar a amargura.",
    prayers: [
      {
        title: "Oração pela Reconciliação",
        text: "Pai, Tu és o Deus que restaura. Trago diante de Ti as relações que estão quebradas. Enternece os corações, incluindo o meu. Dá-me a humildade para dar o primeiro passo e as palavras que curam. Onde houve divisão, que haja unidade, em nome de Jesus. Ámen.",
      },
      {
        title: "Oração para Libertar o Perdão",
        text: "Senhor, escolho hoje perdoar aqueles que me magoaram. Entrego-os nas Tuas mãos e liberto-me do peso da amargura. Cura as feridas do meu coração e enche os espaços vazios com a Tua paz. Obrigado por me teres perdoado primeiro. Ámen.",
      },
    ],
  },
  {
    id: "blessing",
    icon: "✨",
    label: "Bênção e Favor",
    intro: "Reza estas orações para iniciar novas etapas e pedir o favor de Deus.",
    prayers: [
      {
        title: "Oração pelo Favor Divino",
        text: "Pai, que o Teu favor me rodeie como um escudo. Vai à minha frente em cada reunião, cada entrevista e cada conversa. Que se abram portas que estavam fechadas e que eu encontre graça aos olhos de quem me pode ajudar. Recebo hoje bênçãos inesperadas, em nome de Jesus. Ámen.",
      },
      {
        title: "Oração por uma Nova Etapa",
        text: "Senhor, Tu fazes novas todas as coisas. Deixo para trás as desilusões do passado e entro na nova etapa que preparaste. Dá-me olhos para ver o que de novo estás a fazer e coragem para caminhar nisso. Ámen.",
      },
      {
        title: "Oração de Gratidão",
        text: "Pai, obrigado pelo ar nos meus pulmões, pela minha família, por cada refeição e por cada provisão. Obrigado pelas bênçãos que já vejo e por aquelas que ainda não consigo ver. O meu coração transborda de gratidão. Ámen.",
      },
    ],
  },
  {
    id: "protection",
    icon: "🛡️",
    label: "Proteção",
    intro: "Reza estas orações contra o medo, a inveja e todo o ataque.",
    prayers: [
      {
        title: "Oração do Salmo 91",
        text: "Habito no esconderijo do Altíssimo e descanso à sombra do Omnipotente. Tu és o meu refúgio e a minha fortaleza, o meu Deus em quem confio. Tu livras-me de todo o laço. Nenhum mal me alcançará, porque dás ordem aos Teus anjos para me guardarem em todos os meus caminhos. Ámen.",
      },
      {
        title: "Oração para Quebrar a Inveja e Opressões",
        text: "Em nome de Jesus, quebro toda a palavra contrária lançada sobre mim e sobre a minha família. Nenhuma arma forjada contra mim prosperará. Fecho toda a porta à inveja, ao medo e à confusão, e declaro que estou coberto pelo sangue de Jesus. Ámen.",
      },
    ],
  },
  {
    id: "peace",
    icon: "🕊️",
    label: "Paz e Saúde",
    intro: "Reza estas orações quando te sentires ansioso, cansado ou a precisar de cura.",
    prayers: [
      {
        title: "Oração por uma Mente Serena",
        text: "Senhor, a minha mente está cheia e o meu coração pesado. Lanço sobre Ti toda a minha ansiedade, porque Tu cuidas de mim. Acalma o ruído dentro de mim. Que a Tua paz, que excede todo o entendimento, guarde o meu coração e os meus pensamentos. Descanso em Ti. Ámen.",
      },
      {
        title: "Oração pela Cura",
        text: "Pai, Tu és o Deus que cura. Trago diante de Ti o meu corpo, a minha mente e a minha alma. Restaura o que está fraco, renova as minhas forças e enche-me de vida. Pelas Tuas pisaduras fui sarado. Ámen.",
      },
    ],
  },
];

export interface AudioPrayer { id: string; title: string; subtitle: string; script: string }

export const AUDIO_PRAYERS_PT: AudioPrayer[] = [
  {
    id: "prosperity",
    title: "Oração pela Prosperidade",
    subtitle: "Abre as portas da provisão",
    script: "Pai Celestial, apresento-me diante de Ti com um coração grato. Tu és Jeová Jireh, o Senhor que provê.",
  },
  {
    id: "family",
    title: "Oração pela Minha Família",
    subtitle: "Proteção e amor no lar",
    script: "Senhor, elevo a minha família diante de Ti. Obrigado por cada pessoa que colocaste no meu lar.",
  },
  {
    id: "unity",
    title: "Oração pela Unidade",
    subtitle: "Curar relações quebradas",
    script: "Pai, Tu és o Deus da reconciliação. Traz cura a cada relação ferida na minha vida.",
  },
  {
    id: "morning",
    title: "Consagração da Manhã",
    subtitle: "Começa o teu dia com Deus",
    script: "Bom dia, Senhor. Este é o dia que Tu fizeste; antes de tudo, entrego-Te este dia.",
  },
  {
    id: "night",
    title: "Oração da Noite de Paz",
    subtitle: "Descansa sob a proteção de Deus",
    script: "Senhor, ao terminar este dia, agradeço-Te por me teres sustentado e entrego-Te toda a preocupação.",
  },
  {
    id: "blessing",
    title: "Oração de Bênção",
    subtitle: "Recebe o favor de Deus",
    script: "O Senhor te abençoe e te guarde; o Senhor faça resplandecer o Seu rosto sobre ti e te dê a paz.",
  },
];

export interface Mission { id: string; label: string; hint: string }

export const MISSION_POOL_PT: Mission[] = [
  { id: "pray", label: "Oração da manhã", hint: "Ouve ou lê uma oração" },
  { id: "verse", label: "Meditar no versículo de hoje", hint: "Lê-o devagar, duas vezes" },
  { id: "thanks", label: "Agradecer por 3 coisas", hint: "Diz-las em voz alta a Deus" },
  { id: "declare", label: "Declarar prosperidade", hint: "Diz: 'A falta não é a minha porção' 3 vezes" },
  { id: "family", label: "Abençoar a tua família", hint: "Reza um minuto por cada familiar" },
  { id: "forgive", label: "Libertar o perdão", hint: "Perdoa alguém no teu coração hoje" },
  { id: "give", label: "Gesto de generosidade", hint: "Ajuda ou abençoa alguém, mesmo num pequeno gesto" },
  { id: "audio", label: "Ouvir um áudio de oração", hint: "Abre o separador Áudios e reza junto" },
  { id: "night", label: "Oração da noite de paz", hint: "Entrega as tuas preocupações a Deus antes de dormir" },
  { id: "psalm", label: "Ler o Salmo 23", hint: "Lê-o em voz alta, devagar" },
  { id: "silence", label: "5 minutos em silêncio com Deus", hint: "Aquieta-te e escuta" },
  { id: "write", label: "Escrever um pedido de oração", hint: "Escreve-o e reza por ele" },
  { id: "share", label: "Partilhar um versículo", hint: "Envia o versículo de hoje a alguém de quem gostas" },
  { id: "fast", label: "Pequeno jejum", hint: "Abdica de um conforto hoje e oferece-o a Deus" },
  { id: "work", label: "Dedicar o teu trabalho", hint: "Reza pelo teu trabalho antes de começares" },
];

function hash(key: string): number {
  let h = 2166136261;
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h;
}

/** Same 3 missions for everyone on a given day; a new set every day. */
export function missionsOfDayPt(dayKey: string, count = 3): Mission[] {
  return [...MISSION_POOL_PT]
    .map((m) => ({ m, k: hash(dayKey + ":" + m.id) }))
    .sort((a, b) => a.k - b.k)
    .slice(0, count)
    .map((x) => x.m);
}

export const MILESTONES_PT = [3, 7, 14, 21, 30, 60, 100];
