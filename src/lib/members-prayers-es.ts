/** Prayer categories and audio prayers for the Spanish members area. */

export interface Prayer {
  title: string;
  text: string;
}

export interface PrayerCategory {
  id: string;
  icon: string;
  label: string;
  intro: string;
  prayers: Prayer[];
}

export const PRAYER_CATEGORIES: PrayerCategory[] = [
  {
    id: "finance",
    icon: "💰",
    label: "Finanzas",
    intro: "Ora estas oraciones cuando enfrentes deudas, cuentas o decisiones de dinero.",
    prayers: [
      {
        title: "Oración para abrir puertas financieras",
        text: "Padre celestial, Tú eres el dueño de toda la plata y el oro. Hoy pongo mis finanzas delante de Ti. Abre las puertas que nadie puede cerrar y cierra las que me alejan de Tu bendición. Dame sabiduría en cada decisión, creatividad en mi trabajo y favor con las personas que encuentre. Declaro que la escasez no es mi porción. Recibo Tu provisión con un corazón agradecido, en el nombre de Jesús. Amén.",
      },
      {
        title: "Oración por libertad de las deudas",
        text: "Señor, Tú ves cada deuda y cada peso que cargo. Me niego a vivir con miedo. Enséñame a administrar lo que me has dado, muéstrame nuevas fuentes de ingreso y abre camino donde parece no haberlo. Así como multiplicaste el aceite de la viuda, multiplica lo que hay en mis manos hasta que cada deuda quede pagada y yo pueda bendecir a otros. En el nombre de Jesús. Amén.",
      },
      {
        title: "Oración sobre mi trabajo",
        text: "Padre, te dedico mi trabajo y mis manos. Bendice la obra de mis manos, como lo prometiste. Que sea diligente, honesto y excelente, y que mi trabajo glorifique Tu nombre. Dame favor con mis empleadores y clientes, y que cada tarea de hoy dé buen fruto. Amén.",
      },
    ],
  },
  {
    id: "family",
    icon: "👨‍👩‍👧",
    label: "Familia",
    intro: "Ora estas oraciones por tu hogar, tu matrimonio y tus hijos.",
    prayers: [
      {
        title: "Oración de protección sobre mi hogar",
        text: "Señor, cubro mi hogar y a cada persona que vive en él con Tu protección. Que Tus ángeles acampen a nuestro alrededor. Quita todo espíritu de contienda, miedo y división. Que nuestro hogar sea un lugar de paz, amor y risa. Yo y mi casa serviremos al Señor. Amén.",
      },
      {
        title: "Oración por mis hijos",
        text: "Padre, entrego a mis hijos en Tus manos. Guía sus pasos, guarda sus corazones y protege sus mentes. Rodéalos de buenos amigos y de maestros sabios. Que crezcan en sabiduría y en estatura, y en gracia para contigo y para con las personas. Que te conozcan de manera personal todos los días de su vida. Amén.",
      },
      {
        title: "Oración por mi matrimonio",
        text: "Señor, bendice mi matrimonio. Renueva el amor, la paciencia y la bondad entre nosotros. Enséñanos a perdonar pronto, a escuchar con cuidado y a hablar con gracia. Haznos uno en propósito y en fe. Lo que Tú uniste, que nadie lo separe. Amén.",
      },
    ],
  },
  {
    id: "unity",
    icon: "🤝",
    label: "Unidad y perdón",
    intro: "Ora estas oraciones para sanar relaciones rotas y soltar la amargura.",
    prayers: [
      {
        title: "Oración por la reconciliación",
        text: "Padre, Tú eres el Dios que restaura. Traigo delante de Ti las relaciones que están rotas. Ablanda los corazones, incluido el mío. Dame la humildad para dar el primer paso y las palabras que sanan. Donde hubo división, que haya unidad, en el nombre de Jesús. Amén.",
      },
      {
        title: "Oración para soltar el perdón",
        text: "Señor, hoy elijo perdonar a quienes me hirieron. Los entrego en Tus manos, y me libero del peso de la amargura. Sana las heridas de mi corazón y llena los lugares vacíos con Tu paz. Gracias por perdonarme primero. Amén.",
      },
    ],
  },
  {
    id: "blessing",
    icon: "✨",
    label: "Bendición y favor",
    intro: "Ora estas oraciones para comenzar temporadas nuevas y pedir el favor de Dios.",
    prayers: [
      {
        title: "Oración por el favor divino",
        text: "Padre, que Tu favor me rodee como un escudo. Ve delante de mí en cada reunión, cada entrevista y cada conversación. Que se abran puertas que estaban cerradas y que halle gracia ante quienes pueden ayudarme. Recibo bendiciones inesperadas hoy, en el nombre de Jesús. Amén.",
      },
      {
        title: "Oración por una temporada nueva",
        text: "Señor, Tú haces nuevas todas las cosas. Dejo atrás las decepciones del pasado y entro en la temporada que has preparado. Dame ojos para ver lo nuevo que estás haciendo y el valor para caminar en ello. Amén.",
      },
      {
        title: "Oración de gratitud",
        text: "Padre, gracias por el aliento en mis pulmones, por mi familia, por cada comida y cada provisión. Gracias por las bendiciones que veo y por las que aún no veo. Mi corazón rebosa de gratitud. Amén.",
      },
    ],
  },
  {
    id: "protection",
    icon: "🛡️",
    label: "Protección",
    intro: "Ora estas oraciones contra el miedo, la envidia y todo ataque.",
    prayers: [
      {
        title: "Oración del Salmo 91",
        text: "El que habita al abrigo del Altísimo morará bajo la sombra del Omnipotente. Tú eres mi refugio y mi fortaleza, mi Dios en quien confío. Tú me libras de toda trampa. Ningún mal me alcanzará, porque mandas a Tus ángeles que me guarden en todos mis caminos. Amén.",
      },
      {
        title: "Oración para romper la envidia y la atadura",
        text: "En el nombre de Jesús, rompo toda palabra dicha contra mí y contra mi familia. Ninguna arma forjada contra mí prosperará. Cierro toda puerta a la envidia, al miedo y a la confusión, y declaro que estoy cubierto por la sangre de Jesús. Amén.",
      },
    ],
  },
  {
    id: "peace",
    icon: "🕊️",
    label: "Paz y salud",
    intro: "Ora estas oraciones cuando sientas ansiedad, cansancio o necesites sanidad.",
    prayers: [
      {
        title: "Oración por una mente en calma",
        text: "Señor, mi mente está llena y mi corazón está pesado. Echo toda preocupación sobre Ti, porque Tú cuidas de mí. Silencia el ruido dentro de mí. Que Tu paz, que sobrepasa todo entendimiento, guarde mi corazón y mi mente. Descanso en Ti. Amén.",
      },
      {
        title: "Oración por sanidad",
        text: "Padre, Tú eres el Dios que sana. Traigo mi cuerpo, mi mente y mi alma delante de Ti. Restaura lo que está débil, renueva mis fuerzas y lléname de vida. Por Sus heridas fui sanado. Amén.",
      },
    ],
  },
];

export interface AudioPrayer {
  id: string;
  title: string;
  subtitle: string;
  script: string;
}

export const AUDIO_PRAYERS: AudioPrayer[] = [
  {
    id: "prosperity",
    title: "Oración por la Prosperidad",
    subtitle: "Abre las puertas de la provisión",
    script:
      "Padre celestial, vengo delante de Ti con un corazón agradecido. Tú eres Jehová Jireh, el Señor que provee. Toda buena dádiva y todo don perfecto vienen de Ti. Hoy pongo mis finanzas, mi trabajo y mi futuro en Tus manos. Abre las ventanas de los cielos sobre mi vida. Abre puertas que nadie pueda cerrar. Dame sabiduría para tomar buenas decisiones, creatividad para encontrar nuevas oportunidades y favor con cada persona que encuentre. Rompo toda cadena de escasez. La escasez no es mi porción. Declaro que soy bendecido para bendecir. Al sembrar semillas de fe, que crezcan en una cosecha de abundancia, para mi familia y para Tu reino. Confío en que suplirás todo lo que me falta conforme a Tus riquezas en gloria. Gracias, Señor, por la provisión que ya viene en camino. En el nombre de Jesús, amén.",
  },
  {
    id: "family",
    title: "Oración por Mi Familia",
    subtitle: "Protección y amor en el hogar",
    script:
      "Señor, levanto a mi familia delante de Ti. Gracias por cada persona que has puesto en mi hogar. Cúbrenos con Tu protección, como la gallina cubre a sus polluelos bajo sus alas. Guarda nuestra salida y nuestra entrada. Quita de nuestro hogar todo espíritu de contienda, enojo y división. Llena nuestra casa de paz, paciencia y bondad. Bendice a mis hijos, guía sus pasos y protege sus corazones. Bendice cada matrimonio de mi familia con amor renovado y unidad. Que nuestro hogar sea un lugar donde more Tu presencia, donde se oiga la risa y donde todos se sientan seguros y amados. Yo y mi casa serviremos al Señor. En el nombre de Jesús, amén.",
  },
  {
    id: "unity",
    title: "Oración por la Unidad",
    subtitle: "Sanidad para relaciones rotas",
    script:
      "Padre, Tú eres el Dios de la reconciliación. Enviaste a Tu Hijo para acercarnos a Ti. Hoy te pido que traigas sanidad a cada relación rota de mi vida. Donde hay distancia, trae cercanía. Donde hay herida, trae sanidad. Donde hay orgullo, incluido el mío, trae humildad. Ayúdame a perdonar como Tú me has perdonado. Ayúdame a hablar palabras de vida y no de juicio. Une a mi familia y a mis amistades con amor, que es el vínculo perfecto de la unidad. Que la paz reine entre nosotros. En el nombre de Jesús, amén.",
  },
  {
    id: "morning",
    title: "Consagración de la Mañana",
    subtitle: "Empieza tu día con Dios",
    script:
      "Buenos días, Señor. Este es el día que Tú hiciste, y me gozaré y alegraré en él. Antes de hacer cualquier otra cosa, te entrego este día. Toma mis pensamientos, mis palabras y mis acciones, y úsalos para Tu gloria. Ve delante de mí en cada reunión, cada tarea y cada conversación. Dame fuerzas para lo que viene y paz en cada desafío. Que hoy vea Tu mano obrando. Lléname de gozo, paciencia y amor por las personas que encuentre. Tus misericordias son nuevas cada mañana; grande es Tu fidelidad. Camino hacia este día contigo. Amén.",
  },
  {
    id: "night",
    title: "Oración Nocturna de Paz",
    subtitle: "Descansa bajo la protección de Dios",
    script:
      "Señor, al terminar este día, te doy gracias por sostenerme. Entrego en Tus manos cada preocupación, cada tarea pendiente y cada pensamiento pesado. Perdóname donde fallé, y ayúdame a perdonar a otros. Aquieta mi mente y calma mi corazón. Que Tus ángeles velen por mi hogar y mi familia durante la noche. En paz me acostaré y dormiré, porque solo Tú, Señor, me haces vivir confiado. Restaura mi cuerpo y mi alma mientras descanso, y que despierte renovado y listo para un nuevo día contigo. Amén.",
  },
  {
    id: "blessing",
    title: "Oración de Bendición",
    subtitle: "Recibe el favor de Dios",
    script:
      "Jehová te bendiga y te guarde. Jehová haga resplandecer su rostro sobre ti y tenga de ti misericordia. Jehová alce sobre ti su rostro y ponga en ti paz. Padre, hoy recibo Tu bendición. Que Tu favor me rodee como un escudo. Que sea bendecido en la ciudad y bendecido en el campo, bendecido al entrar y bendecido al salir. Que prospere todo lo que ponga en mis manos. Hazme de bendición para todos los que me rodean. Recibo puertas inesperadas, conexiones divinas y respuestas a oraciones largamente esperadas. Gracias, Padre, por Tu bondad y misericordia que me siguen todos los días de mi vida. En el nombre de Jesús, amén.",
  },
];
