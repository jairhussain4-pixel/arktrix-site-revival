/** Static content for the members area (/members). Pure data, browser-safe. */

export interface Verse { ref: string; text: string; tag: VerseTag }
export type VerseTag = "provision" | "anxiety" | "family" | "guidance" | "gratitude" | "strength";

export const VERSE_TAGS: { id: VerseTag; label: string }[] = [
  { id: "provision", label: "Provision" },
  { id: "anxiety", label: "Anxiety & Peace" },
  { id: "family", label: "Family" },
  { id: "guidance", label: "Guidance" },
  { id: "gratitude", label: "Gratitude" },
  { id: "strength", label: "Strength" },
];

export const VERSES: Verse[] = [
  { ref: "Philippians 4:19", tag: "provision", text: "And my God will meet all your needs according to the riches of his glory in Christ Jesus." },
  { ref: "Deuteronomy 8:18", tag: "provision", text: "But remember the Lord your God, for it is he who gives you the ability to produce wealth." },
  { ref: "Malachi 3:10", tag: "provision", text: "Test me in this, says the Lord Almighty, and see if I will not throw open the floodgates of heaven and pour out so much blessing that there will not be room enough to store it." },
  { ref: "Proverbs 3:9-10", tag: "provision", text: "Honor the Lord with your wealth, with the firstfruits of all your crops; then your barns will be filled to overflowing." },
  { ref: "2 Corinthians 9:8", tag: "provision", text: "And God is able to bless you abundantly, so that in all things at all times, having all that you need, you will abound in every good work." },
  { ref: "Psalm 23:1", tag: "provision", text: "The Lord is my shepherd, I lack nothing." },
  { ref: "Matthew 6:33", tag: "provision", text: "But seek first his kingdom and his righteousness, and all these things will be given to you as well." },
  { ref: "Proverbs 10:22", tag: "provision", text: "The blessing of the Lord brings wealth, without painful toil for it." },
  { ref: "Luke 6:38", tag: "provision", text: "Give, and it will be given to you. A good measure, pressed down, shaken together and running over, will be poured into your lap." },
  { ref: "Philippians 4:6-7", tag: "anxiety", text: "Do not be anxious about anything, but in every situation, by prayer and petition, with thanksgiving, present your requests to God. And the peace of God will guard your hearts and your minds." },
  { ref: "1 Peter 5:7", tag: "anxiety", text: "Cast all your anxiety on him because he cares for you." },
  { ref: "Matthew 11:28", tag: "anxiety", text: "Come to me, all you who are weary and burdened, and I will give you rest." },
  { ref: "John 14:27", tag: "anxiety", text: "Peace I leave with you; my peace I give you. Do not let your hearts be troubled and do not be afraid." },
  { ref: "Isaiah 26:3", tag: "anxiety", text: "You will keep in perfect peace those whose minds are steadfast, because they trust in you." },
  { ref: "Psalm 46:10", tag: "anxiety", text: "Be still, and know that I am God." },
  { ref: "Psalm 4:8", tag: "anxiety", text: "In peace I will lie down and sleep, for you alone, Lord, make me dwell in safety." },
  { ref: "Joshua 24:15", tag: "family", text: "As for me and my household, we will serve the Lord." },
  { ref: "Psalm 127:1", tag: "family", text: "Unless the Lord builds the house, the builders labor in vain." },
  { ref: "Colossians 3:14", tag: "family", text: "And over all these virtues put on love, which binds them all together in perfect unity." },
  { ref: "Ephesians 4:32", tag: "family", text: "Be kind and compassionate to one another, forgiving each other, just as in Christ God forgave you." },
  { ref: "Proverbs 22:6", tag: "family", text: "Start children off on the way they should go, and even when they are old they will not turn from it." },
  { ref: "Psalm 133:1", tag: "family", text: "How good and pleasant it is when God's people live together in unity!" },
  { ref: "Acts 16:31", tag: "family", text: "Believe in the Lord Jesus, and you will be saved, you and your household." },
  { ref: "Proverbs 3:5-6", tag: "guidance", text: "Trust in the Lord with all your heart and lean not on your own understanding; in all your ways submit to him, and he will make your paths straight." },
  { ref: "Psalm 32:8", tag: "guidance", text: "I will instruct you and teach you in the way you should go; I will counsel you with my loving eye on you." },
  { ref: "James 1:5", tag: "guidance", text: "If any of you lacks wisdom, you should ask God, who gives generously to all without finding fault, and it will be given to you." },
  { ref: "Jeremiah 29:11", tag: "guidance", text: "For I know the plans I have for you, declares the Lord, plans to prosper you and not to harm you, plans to give you hope and a future." },
  { ref: "Psalm 119:105", tag: "guidance", text: "Your word is a lamp for my feet, a light on my path." },
  { ref: "Isaiah 30:21", tag: "guidance", text: "Whether you turn to the right or to the left, your ears will hear a voice behind you, saying, This is the way; walk in it." },
  { ref: "1 Thessalonians 5:18", tag: "gratitude", text: "Give thanks in all circumstances; for this is God's will for you in Christ Jesus." },
  { ref: "Psalm 118:24", tag: "gratitude", text: "This is the day the Lord has made; let us rejoice and be glad in it." },
  { ref: "Psalm 100:4", tag: "gratitude", text: "Enter his gates with thanksgiving and his courts with praise; give thanks to him and praise his name." },
  { ref: "James 1:17", tag: "gratitude", text: "Every good and perfect gift is from above, coming down from the Father of the heavenly lights." },
  { ref: "Lamentations 3:22-23", tag: "gratitude", text: "Because of the Lord's great love we are not consumed, for his compassions never fail. They are new every morning; great is your faithfulness." },
  { ref: "Psalm 103:2", tag: "gratitude", text: "Praise the Lord, my soul, and forget not all his benefits." },
  { ref: "Isaiah 41:10", tag: "strength", text: "So do not fear, for I am with you; do not be dismayed, for I am your God. I will strengthen you and help you." },
  { ref: "Philippians 4:13", tag: "strength", text: "I can do all this through him who gives me strength." },
  { ref: "Joshua 1:9", tag: "strength", text: "Be strong and courageous. Do not be afraid; do not be discouraged, for the Lord your God will be with you wherever you go." },
  { ref: "Isaiah 40:31", tag: "strength", text: "Those who hope in the Lord will renew their strength. They will soar on wings like eagles; they will run and not grow weary." },
  { ref: "Romans 8:28", tag: "strength", text: "And we know that in all things God works for the good of those who love him, who have been called according to his purpose." },
  { ref: "Psalm 91:11", tag: "strength", text: "For he will command his angels concerning you to guard you in all your ways." },
  { ref: "Isaiah 54:17", tag: "strength", text: "No weapon forged against you will prevail." },
  { ref: "Numbers 6:24-26", tag: "gratitude", text: "The Lord bless you and keep you; the Lord make his face shine on you and be gracious to you; the Lord turn his face toward you and give you peace." },
  { ref: "Romans 15:13", tag: "strength", text: "May the God of hope fill you with all joy and peace as you trust in him, so that you may overflow with hope." },
];

/** Same verse for everyone on a given calendar day; changes every day. */
export function verseOfDay(dayKey: string): Verse {
  let h = 0;
  for (const c of dayKey) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return VERSES[h % VERSES.length]!;
}

export interface Prayer { title: string; text: string }
export interface PrayerCategory { id: string; icon: string; label: string; intro: string; prayers: Prayer[] }

export const PRAYER_CATEGORIES: PrayerCategory[] = [
  { id: "finance", icon: "💰", label: "Finances", intro: "Pray these when facing debts, bills or decisions about money.", prayers: [
    { title: "Prayer to Open Financial Doors", text: "Heavenly Father, You are the owner of all silver and gold. I bring my finances before You today. Open the doors that no one can shut and close the doors that lead me away from Your blessing. Give me wisdom in every decision, creativity in my work and favor with the people I meet. I declare that lack is not my portion. I receive Your provision with a grateful heart, in Jesus' name. Amen." },
    { title: "Prayer for Freedom from Debt", text: "Lord, You see every debt and every weight I carry. I refuse to live in fear. Teach me to manage what You have given me, show me new sources of income and make a way where there seems to be no way. As You multiplied the widow's oil, multiply what is in my hands until every debt is paid and I can bless others. In Jesus' name. Amen." },
    { title: "Prayer over My Work", text: "Father, I dedicate my work and my hands to You. Bless the work of my hands as You promised. Let me be diligent, honest and excellent, and let my work bring glory to Your name. Give me favor with my employers and clients, and let every task I do today bear good fruit. Amen." },
  ]},
  { id: "family", icon: "👨‍👩‍👧", label: "Family", intro: "Pray these over your home, your marriage and your children.", prayers: [
    { title: "Prayer of Protection over My Home", text: "Lord, I cover my home and every person in it with Your protection. Let Your angels camp around us. Remove every spirit of strife, fear and division. Let our home be a place of peace, love and laughter. As for me and my household, we will serve the Lord. Amen." },
    { title: "Prayer for My Children", text: "Father, I give my children into Your hands. Guide their steps, guard their hearts and protect their minds. Surround them with good friends and wise teachers. Let them grow in wisdom and stature, and in favor with You and with people. Let them know You personally all the days of their lives. Amen." },
    { title: "Prayer for My Marriage", text: "Lord, bless my marriage. Renew the love, patience and kindness between us. Teach us to forgive quickly, to listen with care and to speak with grace. Make us one in purpose and in faith. What You have joined together, let no one separate. Amen." },
  ]},
  { id: "unity", icon: "🤝", label: "Unity & Forgiveness", intro: "Pray these to heal broken relationships and release bitterness.", prayers: [
    { title: "Prayer for Reconciliation", text: "Father, You are the God who restores. I bring before You the relationships that are broken. Soften hearts, including mine. Give me the humility to take the first step and the words that heal. Where there was division, let there be unity, in the name of Jesus. Amen." },
    { title: "Prayer to Release Forgiveness", text: "Lord, I choose today to forgive those who hurt me. I release them into Your hands, and I release myself from the weight of bitterness. Heal the wounds of my heart and fill the empty places with Your peace. Thank You for forgiving me first. Amen." },
  ]},
  { id: "blessing", icon: "✨", label: "Blessing & Favor", intro: "Pray these to start new seasons and ask for God's favor.", prayers: [
    { title: "Prayer for Divine Favor", text: "Father, let Your favor surround me like a shield. Go before me in every meeting, every interview and every conversation. Let doors open that were closed and let me find grace in the eyes of those who can help me. I receive unexpected blessings today, in Jesus' name. Amen." },
    { title: "Prayer for a New Season", text: "Lord, You make all things new. I leave behind the disappointments of the past and step into the season You have prepared. Give me eyes to see the new thing You are doing and the courage to walk in it. Amen." },
    { title: "Prayer of Gratitude", text: "Father, thank You for the breath in my lungs, for my family, for every meal and every provision. Thank You for the blessings I see and those I do not yet see. My heart overflows with gratitude. Amen." },
  ]},
  { id: "protection", icon: "🛡️", label: "Protection", intro: "Pray these against fear, envy and every attack.", prayers: [
    { title: "Prayer of Psalm 91", text: "I dwell in the shelter of the Most High and rest in the shadow of the Almighty. You are my refuge and my fortress, my God in whom I trust. You deliver me from every snare. No harm will overtake me, for You command Your angels to guard me in all my ways. Amen." },
    { title: "Prayer to Break Envy and Bondage", text: "In the name of Jesus, I break every word spoken against me and my family. No weapon formed against me shall prosper. I close every door to envy, fear and confusion and declare that I am covered by the blood of Jesus. Amen." },
  ]},
  { id: "peace", icon: "🕊️", label: "Peace & Health", intro: "Pray these when anxious, tired or in need of healing.", prayers: [
    { title: "Prayer for a Calm Mind", text: "Lord, my mind is full and my heart is heavy. I cast every care on You, because You care for me. Quiet the noise inside me. Let Your peace, which surpasses all understanding, guard my heart and my mind. I rest in You. Amen." },
    { title: "Prayer for Healing", text: "Father, You are the God who heals. I bring my body, mind and soul before You. Restore what is weak, renew my strength and fill me with life. By His wounds I am healed. Amen." },
  ]},
];

export interface AudioPrayer { id: string; title: string; subtitle: string; script: string }

export const AUDIO_PRAYERS: AudioPrayer[] = [
  { id: "prosperity", title: "Prayer for Prosperity", subtitle: "Open the doors of provision", script: "Heavenly Father, I come before You with a grateful heart. You are Jehovah Jireh, the Lord who provides. Every good and perfect gift comes from You. Today I place my finances, my work and my future in Your hands. Open the windows of heaven over my life. Open doors that no one can shut. Give me wisdom to make good decisions, creativity to find new opportunities, and favor with every person I meet. I break every chain of lack and scarcity. Lack is not my portion. I declare that I am blessed to be a blessing. As I sow seeds of faith, let them grow into a harvest of abundance, for my family and for Your kingdom. I trust that You will supply all my needs according to Your riches in glory. Thank You, Lord, for the provision that is already on its way. In the name of Jesus, Amen." },
  { id: "family", title: "Prayer for My Family", subtitle: "Protection and love in the home", script: "Lord, I lift up my family before You. Thank You for every person You have placed in my home. Cover us with Your protection, like a hen covers her chicks under her wings. Guard our going out and our coming in. Remove every spirit of strife, anger and division from our home. Fill our house with peace, patience and kindness. Bless my children, guide their steps and protect their hearts. Bless every marriage in my family with renewed love and unity. Let our home be a place where Your presence dwells, where laughter is heard and where everyone feels safe and loved. As for me and my household, we will serve the Lord. In Jesus' name, Amen." },
  { id: "unity", title: "Prayer for Unity", subtitle: "Healing broken relationships", script: "Father, You are the God of reconciliation. You sent Your Son to bring us back to You. Today I ask You to bring healing to every broken relationship in my life. Where there is distance, bring closeness. Where there is hurt, bring healing. Where there is pride, including my own, bring humility. Help me forgive as You have forgiven me. Help me speak words of life and not of judgment. Bind my family and my friendships together in love, which is the perfect bond of unity. Let peace reign among us. In the name of Jesus, Amen." },
  { id: "morning", title: "Morning Consecration", subtitle: "Start your day with God", script: "Good morning, Lord. This is the day that You have made, and I will rejoice and be glad in it. Before I do anything else, I give this day to You. Take my thoughts, my words and my actions and use them for Your glory. Go before me in every meeting, every task and every conversation. Give me strength for what lies ahead and peace in every challenge. Let me see Your hand at work today. Fill me with joy, patience and love for the people I meet. Your mercies are new every morning, great is Your faithfulness. I walk into this day with You. Amen." },
  { id: "night", title: "Night Prayer of Peace", subtitle: "Rest under God's protection", script: "Lord, as this day comes to an end, I thank You for carrying me through it. I release every worry, every unfinished task and every heavy thought into Your hands. Forgive me where I have fallen short, and help me forgive others. Quiet my mind and calm my heart. Let Your angels watch over my home and my family through the night. In peace I will lie down and sleep, for You alone, Lord, make me dwell in safety. Restore my body and my soul as I rest, and let me wake up renewed and ready for a new day with You. Amen." },
  { id: "blessing", title: "Prayer of Blessing", subtitle: "Receive God's favor", script: "The Lord bless you and keep you. The Lord make His face shine upon you and be gracious to you. The Lord turn His face toward you and give you peace. Father, I receive Your blessing today. Let Your favor surround me like a shield. Let me be blessed in the city and blessed in the field, blessed when I come in and blessed when I go out. Let everything I put my hands to prosper. Make me a blessing to everyone around me. I receive unexpected doors, divine connections and answers to long-awaited prayers. Thank You, Father, for Your goodness and mercy that follow me all the days of my life. In Jesus' name, Amen." },
];

export interface Mission { id: string; label: string; hint: string }

/** Pool of missions; 3 new ones are picked every calendar day. */
export const MISSION_POOL: Mission[] = [
  { id: "pray", label: "Morning prayer", hint: "Listen to or read one prayer" },
  { id: "verse", label: "Meditate on today's verse", hint: "Read it slowly, twice" },
  { id: "thanks", label: "Give thanks for 3 things", hint: "Say them out loud to God" },
  { id: "declare", label: "Declare prosperity", hint: "Say: 'Lack is not my portion' 3 times" },
  { id: "family", label: "Bless your family", hint: "Pray one minute for each family member" },
  { id: "forgive", label: "Release forgiveness", hint: "Forgive someone in your heart today" },
  { id: "give", label: "Act of generosity", hint: "Help or bless someone, even in a small way" },
  { id: "audio", label: "Listen to a prayer audio", hint: "Open the Audios tab and pray along" },
  { id: "night", label: "Night prayer of peace", hint: "Hand your worries to God before sleep" },
  { id: "psalm", label: "Read Psalm 23", hint: "Read it out loud, slowly" },
  { id: "silence", label: "5 minutes in silence with God", hint: "Be still and listen" },
  { id: "write", label: "Write one prayer request", hint: "Write it down and pray over it" },
  { id: "share", label: "Share a verse", hint: "Send today's verse to someone you love" },
  { id: "fast", label: "Small fast", hint: "Give up one comfort today and offer it to God" },
  { id: "work", label: "Dedicate your work", hint: "Pray over your work before you start" },
];

function hash(key: string): number {
  let h = 2166136261;
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h;
}

/** Same 3 missions for everyone on a given day; a new set every day. */
export function missionsOfDay(dayKey: string, count = 3): Mission[] {
  return [...MISSION_POOL]
    .map((m) => ({ m, k: hash(dayKey + ":" + m.id) }))
    .sort((a, b) => a.k - b.k)
    .slice(0, count)
    .map((x) => x.m);
}

export const MILESTONES = [3, 7, 14, 21, 30, 60, 100];
