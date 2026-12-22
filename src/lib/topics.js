// Ce que l'on ressent ou ce que l'on vit → des versets choisis et relus un par un.
// k : débuts de mots (sans accents) qui déclenchent le thème, en français et en anglais ; une expression garde ses espaces.
const T = (id, fr, en, k, refs) => ({ id, fr, en, k: k.split(',').map((x) => x.trim()), refs: refs.split(' ') });

export const TOPICS = [
  T('sad', 'Quand on est triste', 'When you are sad', 'trist,chagrin,deprim,moral,cafard,pleur,mal au coeur,malheureu,sad,unhappy,cry,down,depress,heartbroken,vide', '93:3-5 94:5-6 13:28 12:86 3:139 9:40 21:87-88 35:34'),
  T('fear', 'Quand on a peur', 'When you are afraid', 'peur,angoiss,anxi,inquiet,inquiet,stress,panique,crain,afraid,scared,fear,worr,anxious,nervous', '13:28 20:46 9:51 3:173 10:62 41:30 2:286 6:17'),
  T('alone', 'Quand on se sent seul(e)', 'When you feel alone', 'seul,solitude,isole,abandonn,alone,lonely,loneliness,abandoned', '50:16 2:186 93:3-5 20:46 57:4 58:7 21:89-90'),
  T('hard', 'Dans l’épreuve', 'In hardship', 'epreuve,difficil,dur,galere,souffr,probleme,malheur,hardship,difficult,struggl,suffer,problem,trial,tough', '94:5-6 2:155-157 2:286 65:7 21:83-84 64:11 2:216 39:10'),
  T('patience', 'La patience', 'Patience', 'patien,endur,attendre,attente,sabr,wait,persever', '2:153 11:115 39:10 70:5 3:200 16:127 40:55 103:1-3'),
  T('grief', 'Dans le deuil', 'In grief', 'deuil,mort,deces,decede,perdu quelqu,perte,enterr,grief,death,died,passed away,loss,funeral,mourning', '2:156-157 89:27-30 3:185 13:28 12:86 55:26-27 67:1-2'),
  T('ill', 'Dans la maladie', 'In illness', 'malad,sante,guer,hopital,operation,cancer,medecin,douleur,ill,sick,health,heal,hospital,surgery,doctor,pain', '26:78-80 21:83-84 17:82 10:57 6:17 2:155-157 94:5-6'),
  T('exam', 'Avant un examen, un défi', 'Before an exam or a challenge', 'examen,exam,concours,bac,partiel,entretien,presentation,oral,reussi,permis,test,interview,challenge,succeed', '20:25-28 94:5-6 65:3 20:114 3:159 53:39 2:286'),
  T('work', 'Le travail, l’argent', 'Work and money', 'lost my job,perdu mon travail,perdu mon job,travail,boulot,emploi,job,chomage,argent,rizq,salaire,subsistance,business,pauvre,work,money,unemploy,provision,income,poor', '65:3 11:6 51:58 28:24 62:10 67:15 34:39 71:10-12'),
  T('debt', 'Avec des dettes', 'In debt', 'dette,credit,rembours,huissier,decouvert,debt,loan,owe', '65:7 2:280 94:5-6 65:3 2:261'),
  T('couple', 'Le couple', 'Marriage and love', 'couple,mari,epou,femme,amour,mariage,marier,fiance,conjoint,husband,wife,spouse,marriage,marry,love,engaged', '30:21 25:74 4:19 2:216 24:32 28:24 4:35'),
  T('divorce', 'La séparation', 'Separation', 'divorc,separ,rupture,rompu,quitt,ex mari,breakup,broke up,left me,separat', '4:130 65:7 2:216 93:3-5 94:5-6 65:3'),
  T('parents', 'Les parents', 'Parents', 'parent,mere,maman,pere,papa,mother,mom,mum,father,dad', '17:23-24 31:14 46:15 14:41 19:32 28:13'),
  T('kids', 'Les enfants', 'Children', 'enfant,fils,fille,bebe,education,eduquer,child,kid,son,daughter,baby,raise', '25:74 14:40 31:17 31:18 3:38 37:100-101 2:201'),
  T('hopekid', 'Espérer un enfant', 'Hoping for a child', 'avoir un enfant,tomber enceinte,fertil,steril,fiv,fausse couche,conceive,infertil,ivf,miscarriage,pregnant soon', '21:89-90 3:38 37:100-101 42:49-50 19:4 2:153'),
  T('birth', 'La grossesse, la naissance', 'Pregnancy and birth', 'attends un bebe,attend un bebe,expecting,enceinte,grossesse,accouch,naissance,allait,pregnan,birth,labor,labour,breastfeed,newborn', '19:24-26 31:14 46:15 3:35-37 16:78 28:7'),
  T('forgiven', 'Demander pardon', 'Seeking forgiveness', 'pardon a allah,peche,repent,tawba,istighfar,coupable,culpabil,regret,faute,honte,sin,repent,guilt,regret,ashamed,forgive me,pardonne moi', '39:53 4:110 25:70 20:82 3:135 11:90 42:25 66:8'),
  T('forgive', 'Pardonner aux autres', 'Forgiving others', 'pardonner,rancun,pardonn,excuse,trahi,forgive,resent,betray,grudge', '24:22 42:40 42:43 12:92 41:34 3:134 64:14'),
  T('anger', 'La colère, le conflit', 'Anger and conflict', 'coler,enerv,disput,conflit,agac,haine,fight,anger,angry,argu,conflict,hate,mad at', '3:134 41:34 42:37 7:199 25:63 49:10 17:53'),
  T('envy', 'La jalousie', 'Envy', 'jalou,envi,compar,mauvais oeil,ayn,envy,jealous,compare,evil eye', '113:1-5 20:131 4:32 15:88 59:10'),
  T('gossip', 'La médisance, les paroles', 'Gossip and words', 'medis,ragot,critiqu,calomni,moqu,parle mal,gossip,backbit,slander,mock,rumor', '49:12 49:11 17:53 33:70 50:18 14:24 104:1-3'),
  T('unfair', 'Face à l’injustice', 'Facing injustice', 'injust,oppres,harcel,humili,racis,discrimin,islamophob,unfair,injustic,oppress,bully,harass,humiliat', '14:42 58:1 3:173 5:8 42:40 10:65 66:11'),
  T('justice', 'La justice', 'Justice', 'justice,equit,juste,temoign,fair,witness', '4:135 5:8 4:58 16:90 49:9-10'),
  T('thanks', 'Remercier', 'Gratitude', 'merci,remerci,gratitude,reconnaiss,louang,hamdoul,heureu,content,joie,thank,grateful,praise,happy,joy,blessing', '14:7 55:13 16:18 27:19 93:9-11 31:12 2:152'),
  T('hope', 'Garder espoir', 'Keeping hope', 'espoir,esper,desesp,decourag,abandonner,hope,despair,give up,discourag', '39:53 12:87 94:5-6 15:56 65:7 42:28 2:214'),
  T('trust', 'S’en remettre à Allah', 'Trusting Allah', 'tawakkul,tawakkoul,confiance en allah,confiance,remettre a allah,lacher prise,trust,rely,let go', '65:3 3:159 9:51 33:3 3:173 25:58 40:44'),
  T('choice', 'Une décision à prendre', 'Making a decision', 'decision,decider,choix,choisir,hesit,istikhara,istikhar,consult,decide,choice,choose,crossroad', '2:216 3:159 1:6 18:10 26:62 42:38 28:56'),
  T('path', 'Chercher le chemin', 'Finding the way', 'guid,chemin,perdu,egare,sens de la vie,pourquoi,path,lost,meaning,purpose,way', '1:5-6 51:56 93:6-8 26:62 3:8 29:69 23:115'),
  T('doubt', 'Le doute, la foi', 'Doubt and faith', 'dout,foi,croire,croyan,iman,doubt,faith,believ', '2:260 3:8 48:4 8:2 41:53 57:16 51:20-21'),
  T('prayer', 'La prière', 'Prayer', 'salat,priere,prier,khushu,concentr,rakat,pray,salah', '20:14 2:45 29:45 23:1-2 14:40 11:114 4:103'),
  T('night', 'La prière de la nuit', 'Night prayer', 'tahajjud,tahajjoud,qiyam,priere de nuit,prier la nuit,night prayer,pray at night', '17:79 32:16 51:17-18 73:1-6 39:9 25:64 76:25-26'),
  T('dua', 'Les invocations', 'Supplication', 'invocation,invoqu,dua,doua,douaa,demander a allah,supplicat,ask allah', '2:186 40:60 7:55 27:62 2:201 3:8 25:74'),
  T('quran', 'Lire le Coran', 'Reading the Quran', 'lire le coran,apprendre le coran,memoris,hifz,recit,read quran,memoriz,recite', '96:1-5 54:17 38:29 73:4 7:204 17:9 20:2'),
  T('fast', 'Le jeûne, le Ramadan', 'Fasting and Ramadan', 'jeun,siyam,fast,verset ramadan,verse ramadan', '2:183 2:185 2:186 97:1-5 39:10'),
  T('hajj', 'Le pèlerinage', 'Pilgrimage', 'hajj,omra,umra,pelerin,kaaba,pilgrim', '22:27 2:197 3:97 2:158 22:37 108:1-3'),
  T('give', 'Donner', 'Giving', 'don,donner,charite,sadaqa,zakat,aider,genereu,charity,give,giving,generous,help others', '2:261 3:92 76:8-9 34:39 63:10 2:274 107:1-3'),
  T('study', 'Apprendre', 'Learning', 'apprendre,etud,savoir,connaissance,ecole,science,study,learn,knowledge,school', '20:114 96:1-5 39:9 58:11 2:269 35:28'),
  T('honest', 'La vérité', 'Honesty', 'mensong,mentir,verite,honnet,sincer,lie,lying,truth,honest,sincere', '33:70 9:119 17:36 49:6 4:135'),
  T('humble', 'L’humilité', 'Humility', 'orgueil,arrogan,humili,fier,modest,pride,arrogan,humble,humility,ego', '25:63 31:18 17:37 28:83 57:20'),
  T('women', 'Les femmes', 'Women', 'femmes,feminin,musulmane,maryam,women,woman,mary', '33:35 4:124 16:97 9:71 58:1 66:11 3:195'),
  T('self', 'Se sentir assez bien', 'Feeling good enough', 'confiance en moi,estime,complexe,moche,gros,grosse,physique,apparence,nul,nulle,honte de mon corps,self esteem,ugly,not enough,insecure,body image,worthless', '95:4 17:70 64:3 82:6-8 49:13 93:3-5'),
  T('sleep', 'Trouver le sommeil', 'Finding sleep', 'dormir,sommeil,insomni,cauchemar,nuit blanche,sleep,insomnia,nightmare,cant sleep', '25:47 78:9-11 2:255 13:28 30:23 113:1-5 114:1-6'),
  T('move', 'Se motiver', 'Getting motivated', 'motiv,paress,flemm,procrastin,energie,courage,effort,lazy,procrastinat,energy,discipline', '94:7-8 53:39 29:69 9:105 13:11 99:7-8 3:139'),
  T('start', 'Un nouveau départ', 'A new start', 'nouveau depart,recommenc,demenag,changer de vie,nouvelle vie,nouvel an,new start,start over,moving,new life,new chapter', '17:80 23:29 94:7-8 13:11 65:3 29:20'),
  T('travel', 'En voyage', 'Travelling', 'voyage,avion,route,partir,travel,trip,plane,journey,flight', '43:13-14 17:80 29:20 23:29 67:15'),
  T('protect', 'Demander protection', 'Seeking protection', 'proteg,protection,sorcel,shour,djinn,jinn,waswas,mauvais,protect,evil,magic', '2:255 113:1-5 114:1-6 23:97-98 12:64 13:11'),
  T('friends', 'Les amis, la fraternité', 'Friendship', 'ami,amitie,frere,soeur,fraternit,voisin,friend,brother,sister,neighbor,neighbour', '49:10 49:13 59:9 43:67 4:36 3:103'),
  T('time', 'Le temps qui passe', 'Time passing', 'temps qui passe,vieill,age,anniversaire,jeunesse,time passes,aging,old age,birthday,youth', '103:1-3 30:54 59:18 25:62 63:9-11 46:15'),
  T('nature', 'La création', 'Creation', 'nature,ciel,etoile,la mer,ocean,animau,oiseau,abeille,montagne,pluie,creation,sky,star,sea,animal,bird,bee,mountain,rain', '3:190-191 24:41 16:68-69 67:3-4 30:50 88:17-20 36:33-36'),
  T('light', 'La lumière', 'Light', 'lumiere,noor,nour,nur,tenebre,obscur,light,dark', '24:35 33:43 5:16 2:257 57:28'),
  T('paradise', 'Le Paradis', 'Paradise', 'paradis,jannah,janna,firdaws,paradise,heaven', '32:17 18:107-108 39:73 50:31-35 3:133 89:27-30'),
  T('food', 'Bien manger', 'Eating well', 'manger,nourriture,halal,repas,food,eat,meal', '7:31 2:168 16:114 80:24'),
  T('musa', 'Moïse (Moussa)', 'Moses (Musa)', 'moise,moussa,musa,moses', '20:25-28 26:61-63 20:46 28:7 28:24'),
  T('ibrahim', 'Abraham (Ibrahim)', 'Abraham (Ibrahim)', 'abraham,ibrahim,brahim', '2:260 21:69 14:40 2:127 37:99'),
  T('isa', 'Jésus et Marie (Issa, Maryam)', 'Jesus and Mary (Isa, Maryam)', 'jesus,issa,isa,marie,maryam,meriem', '3:45 3:42 19:24-26 19:30-33'),
  T('yusuf', 'Joseph (Youssouf)', 'Joseph (Yusuf)', 'joseph,youssouf,youssef,yusuf', '12:4 12:18 12:87 12:90 12:92'),
  T('nuh', 'Noé (Nouh)', 'Noah (Nuh)', 'noe,nouh,nuh,noah,arche,ark', '11:41 71:10-12 37:75 23:29'),
  T('yunus', 'Jonas (Younous)', 'Jonah (Yunus)', 'jonas,younous,younes,yunus,jonah,baleine,whale', '21:87-88 37:139-144'),
  T('ayyub', 'Job (Ayoub)', 'Job (Ayyub)', 'ayoub,ayyoub,ayyub', '21:83-84 38:44'),
  T('sulayman', 'Salomon (Souleymane)', 'Solomon (Sulayman)', 'salomon,souleyman,suleyman,sulayman,solomon', '27:19 38:30'),
  T('muhammad', 'Le Prophète Muhammad ﷺ', 'The Prophet Muhammad ﷺ', 'muhammad,mohamed,mohammed,mahomet,prophete,prophet,messager', '9:128 33:21 21:107 68:4 94:1-4 33:56'),
  T('peace', 'Trouver la paix', 'Finding peace', 'paix,calme,apais,serein,tranquil,serenit,sakina,peace,calm,serene,relax', '13:28 48:4 89:27-30 10:62 20:2 36:58 6:54'),
];

// Mots qui disent un danger réel : Noor ne répond pas par un verset, elle oriente vers une aide humaine.
const CRISIS = ['suicid', 'me tuer', 'veux mourir', 'voudrais mourir', 'aimerais mourir', 'envie de mourir', 'prefere mourir', 'preferais mourir', 'prefererais mourir', 'veux crever', 'envie de crever', 'en finir avec la vie', 'en finir avec tout', 'envie d en finir', 'veux en finir', 'vais en finir', 'voudrais en finir', 'plus envie de vivre', 'plus vivre', 'marre de vivre', 'fatigue de vivre', 'fatiguee de vivre', 'force de vivre', 'raison de vivre', 'vie ne vaut plus',
  'envie de disparaitre', 'veux disparaitre', 'voudrais disparaitre', 'disparaitre pour toujours', 'me faire du mal', 'me fais du mal', 'faire mal a moi', 'scarifi', 'me pendre', 'mettre fin a mes jours', 'mettre fin a ma vie', 'mieux si je mourais', 'mieux sans moi',
  'kill myself', 'killing myself', 'want to die', 'wanna die', 'wish i was dead', 'wish i were dead', 'better off dead', 'better off without me', 'end my life', 'take my life', 'take my own life', 'end it all', 'hurt myself', 'hurting myself', 'harm myself', 'cut myself', 'cutting myself', 'self harm', 'no reason to live', 'don t want to live', 'dont want to live', 'don t want to be alive', 'dont want to be alive', 'tired of living', 'want to disappear'];
export const isCrisis = (n) => CRISIS.some((x) => ` ${n}`.includes(` ${x}`));
export const HELPLINES = {
  FR: { n: '3114', fr: 'Numéro national de prévention du suicide, gratuit, jour et nuit', en: 'National suicide prevention line, free, day and night' },
  BE: { n: '0800 32 123', fr: 'Centre de Prévention du Suicide, gratuit, jour et nuit', en: 'Suicide Prevention Centre, free, day and night' },
  CH: { n: '143', fr: 'La Main Tendue, jour et nuit', en: 'La Main Tendue, day and night' },
  CA: { n: '988', fr: 'Ligne d’aide en cas de crise de suicide, jour et nuit', en: 'Suicide Crisis Helpline, day and night' },
  US: { n: '988', fr: 'Ligne d’aide en cas de crise, jour et nuit', en: 'Suicide & Crisis Lifeline, day and night' },
  GB: { n: '116 123', fr: 'Samaritans, gratuit, jour et nuit', en: 'Samaritans, free, day and night' },
  IE: { n: '116 123', fr: 'Samaritans, gratuit, jour et nuit', en: 'Samaritans, free, day and night' },
};

const FIGURES = new Set(['musa', 'ibrahim', 'isa', 'yusuf', 'nuh', 'yunus', 'ayyub', 'sulayman', 'muhammad']);

// Thèmes qui correspondent à une phrase déjà normalisée, du plus au moins probable.
export function matchTopics(n) {
  const words = n.split(' ');
  return TOPICS.map((t) => {
    let s = 0;
    for (const k of t.k) {
      if (k.includes(' ')) { if (` ${n} `.includes(` ${k}`)) s += 3; }
      else if (k.length <= 4 ? words.some((w) => w === k || w === `${k}s` || w === `${k}e` || w === `${k}es`) : words.some((w) => w.startsWith(k))) s += 1 + k.length / 20;
    }
    return { t, s: FIGURES.has(t.id) ? s * 4 : s };
  }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).map((x) => x.t);
}
