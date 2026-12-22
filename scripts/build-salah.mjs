// La prière, mot à mot → src/data/salah.json. Écrit ici à la main, une ligne par mot :
//   arabe | mot du lexique | prononciation | sens en français | sens en anglais
// Les passages du Coran reprennent le texte arabe et la traduction de public/quran (jamais recopiés à la main).
// Un tiret au début de la prononciation colle le mot au précédent. La prononciation anglaise est déduite de la française.
// Formules recoupées avec sunnah.com (Hisn al-Muslim 28, 33, 38, 39, 41, 48, 52, 53). À faire relire par un imam avant publication.
import { readFileSync, writeFileSync } from 'node:fs';
const surah = (n) => JSON.parse(readFileSync(new URL(`../public/quran/${n}.json`, import.meta.url), 'utf8'));
const en = (t) => t.replace(/oû/g, 'oo').replace(/ou/g, 'u').replace(/î/g, 'ee').replace(/â/g, 'aa').replace(/ch/g, 'sh').replace(/Oû/g, 'Oo').replace(/Ou/g, 'U').replace(/Î/g, 'Ee').replace(/Â/g, 'Aa').replace(/Ch/g, 'Sh');
const word = (l) => { const [ar, id, tr, f, e] = l.split('|').map((x) => x.trim()); return { ar, id, tr: [tr, en(tr)], g: [f, e] }; };
const words = (t) => t.trim().split('\n').map((x) => x.trim()).filter(Boolean).map(word);
const line = (t, f, e) => ({ w: words(t), fr: f, en: e });
// Un passage du Coran : un bloc par verset, sans l'arabe, qui vient du texte.
const quran = (n, blocks) => surah(n).map(([ar, f, e], i) => {
  const w = blocks[i].trim().split('\n').map((x) => x.trim()).filter(Boolean), a = ar.split(' ');
  if (w.length !== a.length) throw new Error(`${n}:${i + 1} : ${a.length} mots en arabe, ${w.length} ici`);
  return { a: i + 1, w: w.map((x, j) => word(`${a[j]}|${x}`)), fr: f, en: e };
});

const phrases = {
  takbir: { name: ['Allâhou akbar', 'Allahu akbar'], when: ['À chaque changement de position', 'At every change of position'], src: ['Boukhari 789', 'Bukhari 789'], lines: [line(`
    اللَّهُ|allah|Allâhou|Allah|Allah
    أَكْبَرُ|akbar|akbar|est plus grand|is greater`, 'Allah est le plus grand', 'Allah is the Greatest')] },
  opening: { name: ['L’ouverture', 'The opening'], when: ['Juste après le premier « Allâhou akbar »', 'Right after the first “Allahu akbar”'], optional: true, src: ['Abou Daoud 775, Tirmidhi 242', 'Abu Dawud 775, Tirmidhi 242'], lines: [line(`
    سُبْحَانَكَ|subhan|Soubhânaka|Gloire à Toi|Glory be to You
    اللَّهُمَّ|allah|-llâhoumma|ô Allah|O Allah
    وَبِحَمْدِكَ|hamd|wa bi-hamdika|et louange à Toi|and praise be to You`, 'Gloire et louange à Toi, ô Allah', 'Glory and praise be to You, O Allah'), line(`
    وَتَبَارَكَ|baraka|wa tabâraka|et béni est|and blessed is
    اسْمُكَ|ism|-smouka|Ton nom|Your name
    وَتَعَالَى|ala|wa taʿâlâ|et élevée est|and exalted is
    جَدُّكَ||jaddouka|Ta majesté|Your majesty`, 'Béni est Ton nom, élevée est Ta majesté', 'Blessed is Your name, exalted is Your majesty'), line(`
    وَلَا|la|wa lâ|et il n’y a pas|and there is no
    إِلَٰهَ|ilah|ilâha|de divinité|god
    غَيْرُكَ|ghayr|ghayrouk|autre que Toi|other than You`, 'et nulle divinité en dehors de Toi', 'and there is no god but You')] },
  refuge: { name: ['Demander protection', 'Seeking refuge'], when: ['Avant de réciter le Coran', 'Before reciting the Quran'], optional: true, src: ['Coran 16:98', 'Quran 16:98'], lines: [line(`
    أَعُوذُ||Aʿoûdhou|Je cherche protection|I seek refuge
    بِاللَّهِ|allah|bi-llâhi|auprès d’Allah|with Allah
    مِنَ||mina|contre|from
    الشَّيْطَانِ||ch-chaytâni|le diable|the devil
    الرَّجِيمِ||r-rajîm|le banni|the outcast`, 'Je cherche protection auprès d’Allah contre le diable banni', 'I seek refuge with Allah from the outcast devil')] },
  fatiha: { name: ['Al-Fatiha', 'Al-Fatiha'], quran: 1, when: ['Debout, dans chaque rak’a', 'Standing, in every rak’ah'], src: ['Boukhari 756, Mouslim 394', 'Bukhari 756, Muslim 394'], lines: quran(1, [`
    ism|Bismi|Au nom d’|In the name of
    allah|-llâhi|Allah|Allah
    rahma|r-Rahmâni|le Tout Miséricordieux|the Entirely Merciful
    rahma|r-Rahîm|le Très Miséricordieux|the Especially Merciful`, `
    hamd|Al-hamdou|La louange|All praise
    allah|li-llâhi|est à Allah|is for Allah
    rabb|Rabbi|Seigneur|Lord
    alamin|l-ʿâlamîn|des mondes|of the worlds`, `
    rahma|Ar-Rahmâni|le Tout Miséricordieux|the Entirely Merciful
    rahma|r-Rahîm|le Très Miséricordieux|the Especially Merciful`, `
    malik|Mâliki|Maître|Master
    yawm|yawmi|du jour|of the Day
    din|d-dîn|de la rétribution|of Recompense`, `
    iyyaka|Iyyâka|C’est Toi seul|You alone
    abd|naʿboudou|que nous adorons|we worship
    iyyaka|wa iyyâka|et c’est Toi seul|and You alone
    nastain|nastaʿîn|à qui nous demandons aide|we ask for help`, `
    ihdina|Ihdina|Guide-nous|Guide us
    sirat|-s-sirâta|sur le chemin|to the path
    mustaqim|l-moustaqîm|droit|that is straight`, `
    sirat|Sirâta|Le chemin|The path
    alladhi|-lladhîna|de ceux|of those
    anamta|anʿamta|que Tu as comblés|You have favoured
    sur|ʿalayhim|(sur eux)|(upon them)
    ghayr|ghayri|non pas|not
    maghdub|l-maghdoûbi|de ceux qui ont encouru la colère|of those who earned anger
    sur|ʿalayhim|(sur eux)|(upon them)
    la|wa la|ni|nor
    dallin|-d-dâllîn|des égarés|of those astray`]) },
  amin: { name: ['Âmîn', 'Ameen'], when: ['Après Al-Fatiha', 'After Al-Fatiha'], src: ['Boukhari 780', 'Bukhari 780'], lines: [line(`
    آمِين|amin|Âmîn|Exauce-nous|Answer us`, 'Exauce-nous', 'Answer our prayer')] },
  ikhlas: { name: ['Al-Ikhlas', 'Al-Ikhlas'], quran: 112, when: ['Après Al-Fatiha, dans les deux premières rak’at', 'After Al-Fatiha, in the first two rak’ahs'], src: ['Coran 112', 'Quran 112'], lines: quran(112, [`
    qul|Qoul|Dis|Say
    huwa|houwa|Il est|He is
    allah|-llâhou|Allah|Allah
    ahad|ahad|Unique|One`, `
    allah|Allâhou|Allah|Allah
    samad|s-samad|Celui dont tout dépend|the One all depend on`, `
    la|Lam|Il n’a pas|He has not
    walad|yalid|engendré|begotten
    la|wa lam|et n’a pas|and was not
    walad|yoûlad|été engendré|begotten`, `
    la|Wa lam|et il n’est|and there is
    kana|yakoun|pas|not
    li|lahou|à Lui|to Him
    kufu|koufouwan|d’égal|any equal
    ahad|ahad|personne|anyone`]) },
  kawthar: { name: ['Al-Kawthar', 'Al-Kawthar'], quran: 108, when: ['Après Al-Fatiha : la plus courte', 'After Al-Fatiha: the shortest one'], src: ['Coran 108', 'Quran 108'], lines: quran(108, [`
    inna|Innâ|Nous, vraiment|We, truly
    |aʿtaynâka|t’avons donné|have given you
    |l-kawthar|l’Abondance|abundance`, `
    salah|Fa-salli|Prie donc|So pray
    rabb|li-Rabbika|pour ton Seigneur|to your Lord
    |wa-nhar|et sacrifie|and sacrifice`, `
    inna|Inna|Vraiment|Truly
    |châni-aka|celui qui te hait|the one who hates you
    huwa|houwa|c’est lui|he is
    |l-abtar|le coupé de tout|the one cut off`]) },
  asr: { name: ['Al-‘Asr', 'Al-‘Asr'], quran: 103, when: ['Après Al-Fatiha', 'After Al-Fatiha'], src: ['Coran 103', 'Quran 103'], lines: quran(103, [`
    |Wa-l-ʿasr|Par le temps|By time`, `
    inna|Inna|Vraiment|Truly
    |-l-insâna|l’être humain|mankind
    |la-fî|est en|is in
    |khousr|perte|loss`, `
    illa|Illa|sauf|except
    alladhi|-lladhîna|ceux qui|those who
    amin|âmanoû|croient|believe
    |wa ʿamilou|et font|and do
    salih|-s-sâlihâti|de bonnes actions|good deeds
    |wa tawâsaw|et se conseillent|and advise each other
    |bi-l-haqqi|la vérité|to truth
    |wa tawâsaw|et se conseillent|and advise each other
    |bi-s-sabr|la patience|to patience`]) },
  bow: { name: ['Incliné', 'Bowing'], when: ['Incliné, trois fois', 'Bowing, three times'], times: 3, src: ['Mouslim 772, Tirmidhi 262', 'Muslim 772, Tirmidhi 262'], lines: [line(`
    سُبْحَانَ|subhan|Soubhâna|Gloire à|Glory be to
    رَبِّيَ|rabb|Rabbiya|mon Seigneur|my Lord
    الْعَظِيمِ|azim|-l-ʿadhîm|l’Immense|the Magnificent`, 'Gloire à mon Seigneur, l’Immense', 'Glory be to my Lord, the Magnificent')] },
  rise: { name: ['En te relevant', 'Rising'], when: ['En te redressant', 'While standing back up'], src: ['Boukhari 789', 'Bukhari 789'], lines: [line(`
    سَمِعَ|sami|Samiʿa|entend|hears
    اللَّهُ|allah|-llâhou|Allah|Allah
    لِمَنْ|alladhi|liman|celui qui|the one who
    حَمِدَهُ|hamd|hamidah|Le loue|praises Him`, 'Allah entend celui qui Le loue', 'Allah hears the one who praises Him')] },
  praise: { name: ['Debout, après l’inclinaison', 'Standing after bowing'], when: ['Une fois debout', 'Once standing'], src: ['Boukhari 789', 'Bukhari 789'], lines: [line(`
    رَبَّنَا|rabb|Rabbanâ|Notre Seigneur|Our Lord
    وَلَكَ|li|wa laka|à Toi|to You
    الْحَمْدُ|hamd|-l-hamd|la louange|is the praise`, 'Notre Seigneur, à Toi la louange', 'Our Lord, to You belongs all praise')] },
  prostrate: { name: ['Prosterné', 'Prostrating'], when: ['Le front au sol, trois fois', 'Forehead on the ground, three times'], times: 3, src: ['Mouslim 772, Tirmidhi 262', 'Muslim 772, Tirmidhi 262'], lines: [line(`
    سُبْحَانَ|subhan|Soubhâna|Gloire à|Glory be to
    رَبِّيَ|rabb|Rabbiya|mon Seigneur|my Lord
    الْأَعْلَى|ala|-l-aʿlâ|le Très-Haut|the Most High`, 'Gloire à mon Seigneur, le Très-Haut', 'Glory be to my Lord, the Most High')] },
  between: { name: ['Assis entre les deux', 'Sitting in between'], when: ['Assis, entre les deux prosternations', 'Sitting, between the two prostrations'], times: 2, src: ['Abou Daoud 874', 'Abu Dawud 874'], lines: [line(`
    رَبِّ|rabb|Rabbi|Mon Seigneur|My Lord
    اغْفِرْ|ghafara|-ghfir|pardonne|forgive
    لِي|li|lî|-moi|me`, 'Mon Seigneur, pardonne-moi', 'My Lord, forgive me')] },
  tashahhud: { name: ['Le tachahhoud', 'The tashahhud'], when: ['Assis, après deux rak’at et à la fin', 'Sitting, after two rak’ahs and at the end'], src: ['Boukhari 831, Mouslim 402', 'Bukhari 831, Muslim 402'], lines: [line(`
    التَّحِيَّاتُ|tahiyya|At-tahiyyâtou|Les salutations|Greetings
    لِلَّهِ|allah|li-llâhi|sont à Allah|are for Allah
    وَالصَّلَوَاتُ|salah|wa-s-salawâtou|et les prières|and prayers
    وَالطَّيِّبَاتُ|tayyib|wa-t-tayyibât|et les bonnes choses|and good things`, 'Les salutations sont à Allah, ainsi que les prières et les bonnes choses', 'All greetings, prayers and good things are for Allah'), line(`
    السَّلَامُ|salam|As-salâmou|La paix|Peace
    عَلَيْكَ|sur|ʿalayka|sur toi|be upon you
    أَيُّهَا||ayyouha|ô|O
    النَّبِيُّ|nabi|-n-nabiyyou|Prophète|Prophet
    وَرَحْمَةُ|rahma|wa rahmatou|et la miséricorde|and the mercy
    اللَّهِ|allah|-llâhi|d’Allah|of Allah
    وَبَرَكَاتُهُ|baraka|wa barakâtouh|et Ses bénédictions|and His blessings`, 'Que la paix soit sur toi, ô Prophète, ainsi que la miséricorde d’Allah et Ses bénédictions', 'Peace be upon you, O Prophet, and the mercy of Allah and His blessings'), line(`
    السَّلَامُ|salam|As-salâmou|La paix|Peace
    عَلَيْنَا|sur|ʿalaynâ|sur nous|be upon us
    وَعَلَى|sur|wa ʿalâ|et sur|and upon
    عِبَادِ|abd|ʿibâdi|les serviteurs|the servants
    اللَّهِ|allah|-llâhi|d’Allah|of Allah
    الصَّالِحِينَ|salih|-s-sâlihîn|vertueux|who are righteous`, 'Que la paix soit sur nous et sur les serviteurs vertueux d’Allah', 'Peace be upon us and upon the righteous servants of Allah'), line(`
    أَشْهَدُ|shahida|Ach-hadou|Je témoigne|I bear witness
    أَنْ|an|al|qu’|that
    لَا|la|lâ|il n’y a pas|there is no
    إِلَٰهَ|ilah|ilâha|de divinité|god
    إِلَّا|illa|illa|sauf|except
    اللَّهُ|allah|-llâh|Allah|Allah`, 'Je témoigne qu’il n’y a de divinité qu’Allah', 'I bear witness that there is no god but Allah'), line(`
    وَأَشْهَدُ|shahida|wa ach-hadou|et je témoigne|and I bear witness
    أَنَّ|an|anna|que|that
    مُحَمَّدًا|muhammad|Mouhammadan|Mouhammad|Muhammad
    عَبْدُهُ|abd|ʿabdouhou|est Son serviteur|is His servant
    وَرَسُولُهُ|rasul|wa rasoûlouh|et Son messager|and His messenger`, 'et je témoigne que Mouhammad est Son serviteur et Son messager', 'and I bear witness that Muhammad is His servant and His messenger')] },
  ibrahim: { name: ['Prière sur le Prophète', 'Prayer upon the Prophet'], when: ['Assis, à la fin de la prière', 'Sitting, at the end of the prayer'], src: ['Boukhari 3370, Mouslim 406', 'Bukhari 3370, Muslim 406'], lines: [line(`
    اللَّهُمَّ|allah|Allâhoumma|Ô Allah|O Allah
    صَلِّ|salah|salli|accorde Tes grâces|send Your grace
    عَلَى|sur|ʿalâ|à|upon
    مُحَمَّدٍ|muhammad|Mouhammadin|Mouhammad|Muhammad
    وَعَلَى|sur|wa ʿalâ|et à|and upon
    آلِ|al|âli|la famille|the family
    مُحَمَّدٍ|muhammad|Mouhammad|de Mouhammad|of Muhammad`, 'Ô Allah, accorde Tes grâces à Mouhammad et à la famille de Mouhammad', 'O Allah, send Your grace upon Muhammad and the family of Muhammad'), line(`
    كَمَا|kama|kamâ|comme|as
    صَلَّيْتَ|salah|sallayta|Tu les as accordées|You sent it
    عَلَى|sur|ʿalâ|à|upon
    إِبْرَاهِيمَ|ibrahim|Ibrâhîma|Abraham|Abraham
    وَعَلَى|sur|wa ʿalâ|et à|and upon
    آلِ|al|âli|la famille|the family
    إِبْرَاهِيمَ|ibrahim|Ibrâhîm|d’Abraham|of Abraham`, 'comme Tu les as accordées à Abraham et à la famille d’Abraham', 'as You sent it upon Abraham and the family of Abraham'), line(`
    إِنَّكَ|inna|innaka|Tu es vraiment|You are truly
    حَمِيدٌ|hamd|hamîdoun|digne de louange|worthy of praise
    مَجِيدٌ|majid|majîd|plein de gloire|full of glory`, 'Tu es vraiment digne de louange et de gloire', 'You are truly worthy of praise and glory'), line(`
    اللَّهُمَّ|allah|Allâhoumma|Ô Allah|O Allah
    بَارِكْ|baraka|bârik|bénis|bless
    عَلَى|sur|ʿalâ|(sur)|(upon)
    مُحَمَّدٍ|muhammad|Mouhammadin|Mouhammad|Muhammad
    وَعَلَى|sur|wa ʿalâ|et (sur)|and (upon)
    آلِ|al|âli|la famille|the family
    مُحَمَّدٍ|muhammad|Mouhammad|de Mouhammad|of Muhammad`, 'Ô Allah, bénis Mouhammad et la famille de Mouhammad', 'O Allah, bless Muhammad and the family of Muhammad'), line(`
    كَمَا|kama|kamâ|comme|as
    بَارَكْتَ|baraka|bârakta|Tu as béni|You blessed
    عَلَى|sur|ʿalâ|(sur)|(upon)
    إِبْرَاهِيمَ|ibrahim|Ibrâhîma|Abraham|Abraham
    وَعَلَى|sur|wa ʿalâ|et (sur)|and (upon)
    آلِ|al|âli|la famille|the family
    إِبْرَاهِيمَ|ibrahim|Ibrâhîm|d’Abraham|of Abraham`, 'comme Tu as béni Abraham et la famille d’Abraham', 'as You blessed Abraham and the family of Abraham'), line(`
    إِنَّكَ|inna|innaka|Tu es vraiment|You are truly
    حَمِيدٌ|hamd|hamîdoun|digne de louange|worthy of praise
    مَجِيدٌ|majid|majîd|plein de gloire|full of glory`, 'Tu es vraiment digne de louange et de gloire', 'You are truly worthy of praise and glory')] },
  salam: { name: ['Le salut', 'The salam'], when: ['Pour finir, la tête à droite puis à gauche', 'To finish, turning the head right then left'], src: ['Mouslim 582, Abou Daoud 996', 'Muslim 582, Abu Dawud 996'], lines: [line(`
    السَّلَامُ|salam|As-salâmou|La paix|Peace
    عَلَيْكُمْ|sur|ʿalaykoum|sur vous|be upon you
    وَرَحْمَةُ|rahma|wa rahmatou|et la miséricorde|and the mercy
    اللَّهِ|allah|-llâh|d’Allah|of Allah`, 'Que la paix et la miséricorde d’Allah soient sur vous', 'Peace and the mercy of Allah be upon you')] },
};

// Le lexique : les mots de la prière. ar | prononciation | sens | meaning | un repère pour s'en souvenir | hint
const LEX = `
allah|اللَّه|Allâh|Allah, Dieu|Allah, God|Il ouvre et ferme chaque prière.|It opens and closes every prayer.
akbar|أَكْبَر|akbar|plus grand|greater|Plus grand que tout ce qui t’occupe en ce moment.|Greater than anything on your mind right now.
rabb|رَبّ|rabb|Seigneur|Lord|Celui qui crée, qui prend soin et qui fait grandir. Rabbî : mon Seigneur. Rabbanâ : notre Seigneur.|The One who creates, cares and nurtures. Rabbee: my Lord. Rabbana: our Lord.
subhan|سُبْحَان|soubhân|gloire, pureté|glory, perfection|Dire qu’Il est au-dessus de tout défaut.|Saying that He is above any flaw.
hamd|حَمْد|hamd|louange|praise|Mouhammad, Ahmad, Hamid : ces prénoms viennent de ce mot.|Muhammad, Ahmad, Hamid: these names come from this word.
rahma|رَحْمَة|rahma|miséricorde|mercy|Rahmân et Rahîm ont la même racine. C’est aussi celle du ventre maternel, rahim.|Rahman and Rahim share its root. So does rahim, the mother’s womb.
sur|عَلَى|ʿalâ|sur|upon|ʿAlayka : sur toi. ʿAlaynâ : sur nous. ʿAlaykoum : sur vous.|ʿAlayka: upon you. ʿAlayna: upon us. ʿAlaykum: upon you all.
salam|سَلَام|salâm|paix|peace|Islam et mouslim ont la même racine.|Islam and Muslim share its root.
azim|عَظِيم|ʿadhîm|immense|magnificent|Tu t’inclines devant l’Immense.|You bow before the Magnificent.
ala|أَعْلَى|aʿlâ|très haut|most high|Tu dis « le Très-Haut » au moment où ton front est au plus bas.|You say “the Most High” when your forehead is at its lowest.
la|لَا|lâ|non, ne pas|no, not|Lam est son petit frère : « n’a pas ».|Lam is its little brother: “did not”.
ghafara|غَفَرَ|ghafara|pardonner|to forgive|Astaghfiroullah : je demande pardon à Allah.|Astaghfirullah: I ask Allah for forgiveness.
li|لِ|li|à, pour|to, for|Laka : à Toi. Lî : à moi. Lahou : à Lui.|Laka: to You. Lee: to me. Lahu: to Him.
abd|عَبْد|ʿabd|adorateur, serviteur|worshipper, servant|ʿAbd-Allah : serviteur d’Allah.|ʿAbd-Allah: servant of Allah.
iyyaka|إِيَّاكَ|iyyâka|Toi seul|You alone|Placé en premier dans la phrase : Toi, et personne d’autre.|It comes first in the sentence: You, and no one else.
sirat|صِرَاط|sirât|chemin|path|Le chemin que tu demandes au moins dix-sept fois par jour.|The path you ask for at least seventeen times a day.
sami|سَمِعَ|samiʿa|entendre|to hear|As-Samîʿ, Celui qui entend tout.|As-Samee’, the All-Hearing.
alamin|عَالَمِين|ʿâlamîn|les mondes|the worlds|Tout ce qui existe, visible ou non.|Everything that exists, seen or unseen.
malik|مَالِك|mâlik|maître, qui possède|master, owner|Malik est aussi un prénom.|Malik is also a first name.
yawm|يَوْم|yawm|jour|day|Al-yawm : aujourd’hui.|Al-yawm: today.
din|دِين|dîn|rétribution ; religion|recompense; religion|Ici, le jour où chacun reçoit ce qu’il a fait.|Here, the day when everyone receives what they did.
nastain|نَسْتَعِين|nastaʿîn|nous demandons aide|we ask for help|« Nous » : même seul, tu pries avec tous les autres.|“We”: even alone, you pray with everyone else.
ihdina|اهْدِنَا|ihdinâ|guide-nous|guide us|Houdâ, la guidée, vient de la même racine.|Huda, guidance, comes from the same root.
mustaqim|مُسْتَقِيم|moustaqîm|droit|straight|Istiqâma : tenir droit, être constant.|Istiqama: staying upright, being steady.
anamta|أَنْعَمْتَ|anʿamta|Tu as comblé|You have favoured|Niʿma : un bienfait.|Niʿma: a blessing.
ghayr|غَيْر|ghayr|pas, autre que|not, other than|Il écarte ce qui suit.|It sets aside what follows.
maghdub|مَغْضُوب|maghdoûb|ayant encouru la colère|having earned anger|Ghadab : la colère.|Ghadab: anger.
dallin|ضَالِّين|dâllîn|égarés|those astray|Ceux qui ont perdu le chemin.|Those who lost the path.
alladhi|الَّذِينَ|alladhîna|ceux qui|those who|Un mot très courant du Coran.|A very common word in the Quran.
ism|اِسْم|ism|nom|name|Bismillah : au nom d’Allah.|Bismillah: in the name of Allah.
amin|آمِين|âmîn|exauce-nous|answer us|Le même « amen » dans plusieurs religions.|The same “amen” in several religions.
qul|قُلْ|qoul|dis|say|Quatre courtes sourates commencent par ce mot.|Four short surahs begin with this word.
huwa|هُوَ|houwa|Lui, Il|He|Tu l’entends au début d’Al-Ikhlas.|You hear it at the start of Al-Ikhlas.
ahad|أَحَد|ahad|unique, un|one, unique|Ahad, ahad : le cri de Bilal.|Ahad, ahad: the cry of Bilal.
samad|صَمَد|samad|dont tout dépend|on whom all depend|On a besoin de Lui, Il n’a besoin de personne.|All need Him, He needs no one.
walad|وَلَد|walad|enfant, engendrer|child, to beget|Yalid, yoûlad : engendrer, être engendré.|Yalid, yoolad: to beget, to be begotten.
kana|كَانَ|kâna|être|to be|Yakoun : il est, il soit.|Yakun: he is.
kufu|كُفُو|koufou|égal|equal|Personne ne Lui est comparable.|No one is comparable to Him.
tahiyya|تَحِيَّة|tahiyya|salutation|greeting|Tahiyyât est le pluriel.|Tahiyyat is the plural.
salah|صَلَاة|salât|prière|prayer|Salât, salli, salawât : une seule racine.|Salat, salli, salawat: one single root.
tayyib|طَيِّب|tayyib|bon, pur|good, pure|Tu l’entends aussi à table : tayyib, c’est bon.|You also hear it at the table: tayyib, it’s good.
nabi|نَبِيّ|nabî|prophète|prophet|An-nabî : le Prophète.|An-nabi: the Prophet.
baraka|بَرَكَة|baraka|bénédiction|blessing|Bârak Allâhou fîk, moubârak : la même racine.|Barak Allahu feek, mubarak: the same root.
salih|صَالِح|sâlih|vertueux, bon|righteous, good|Salih est aussi un prénom, et celui d’un prophète.|Salih is also a first name, and that of a prophet.
shahida|شَهِدَ|chahida|témoigner|to bear witness|La chahâda : l’attestation de foi.|The shahada: the testimony of faith.
an|أَنْ|an|que|that|Un petit mot qui relie.|A small linking word.
ilah|إِلَٰه|ilâh|divinité|god|Lâ ilâha illa-llâh.|La ilaha illa-llah.
illa|إِلَّا|illâ|sauf|except|Il va souvent avec lâ : « il n’y a pas… sauf ».|It often follows la: “there is no… except”.
muhammad|مُحَمَّد|Mouhammad|celui qu’on loue|the praised one|Son nom vient de hamd, la louange.|His name comes from hamd, praise.
rasul|رَسُول|rasoûl|messager|messenger|Risâla : un message, une lettre.|Risala: a message, a letter.
al|آل|âl|famille|family|Âl ʿImrân, la sourate 3 : la famille d’Imrân.|Al ʿImran, surah 3: the family of Imran.
kama|كَمَا|kamâ|comme|as|Il relie Mouhammad à Abraham.|It links Muhammad to Abraham.
ibrahim|إِبْرَاهِيم|Ibrâhîm|Abraham|Abraham|Père d’Ismaël et d’Isaac.|Father of Ishmael and Isaac.
inna|إِنَّ|inna|vraiment|truly|Il insiste sur ce qui suit.|It stresses what follows.
majid|مَجِيد|majîd|plein de gloire|full of glory|Un des noms d’Allah, et un prénom : ʿAbd al-Majîd.|One of Allah’s names, and a first name: ʿAbd al-Majid.`;
const lex = Object.fromEntries(LEX.trim().split('\n').map((l) => { const [id, ar, tr, f, e, hf, he] = l.split('|'); return [id, { ar, tr: [tr, en(tr)], g: [f, e], hint: [hf, he] }]; }));
for (const [k, p] of Object.entries(phrases)) for (const l of p.lines) for (const w of l.w) { if (w.id && !lex[w.id]) throw new Error(`${k} : mot inconnu « ${w.id} »`); if (!w.g[0] || !w.g[1]) throw new Error(`${k} : sens manquant pour ${w.ar}`); }

const S = (...x) => x; // [fr, en]
const wudu = [
  { zone: 'heart', t: S('L’intention', 'The intention'), d: S('Dans ton cœur, sans la dire : tu te prépares à prier. Puis « Bismillah ».', 'In your heart, without saying it: you are getting ready to pray. Then “Bismillah”.') },
  { zone: 'hands', n: 3, t: S('Les mains', 'The hands'), d: S('Jusqu’aux poignets, en passant entre les doigts.', 'Up to the wrists, and between the fingers.') },
  { zone: 'mouth', n: 3, t: S('La bouche', 'The mouth'), d: S('Prends de l’eau de la main droite et rince.', 'Take water with your right hand and rinse.') },
  { zone: 'nose', n: 3, t: S('Le nez', 'The nose'), d: S('Aspire un peu d’eau, puis rejette-la.', 'Breathe in a little water, then blow it out.') },
  { zone: 'face', n: 3, must: true, t: S('Le visage', 'The face'), d: S('Du haut du front au menton, d’une oreille à l’autre.', 'From the top of the forehead to the chin, ear to ear.') },
  { zone: 'arms', n: 3, must: true, t: S('Les bras', 'The arms'), d: S('Jusqu’aux coudes compris. Le droit, puis le gauche.', 'Up to and including the elbows. Right, then left.') },
  { zone: 'head', n: 1, must: true, t: S('La tête', 'The head'), d: S('Passe tes mains mouillées sur la tête, puis dans les oreilles.', 'Pass your wet hands over your head, then your ears.') },
  { zone: 'feet', n: 3, must: true, t: S('Les pieds', 'The feet'), d: S('Jusqu’aux chevilles comprises. Le droit, puis le gauche.', 'Up to and including the ankles. Right, then left.') },
];

// Les questions qui bloquent. a : la réponse courte. more : le détail. src : d'où elle vient. imam : ce qui change selon les écoles.
const doubts = [
  { id: 'count', k: 'combien de rakat j ai fait,oublie combien,doute sur la,doute sur le nombre,troisieme ou quatrieme,3 ou 4,2 ou 3,perdu le compte,je sais plus ou j en suis,doute dans ma priere,forgot how many,lost count,doubt about my prayer,not sure how many rak', q: S('Je ne sais plus combien de rak’at j’ai faites', 'I lost count of my rak’ahs'), a: S('Garde le nombre dont tu es sûr(e), le plus petit, et termine.', 'Keep the number you are sure of, the smaller one, and finish.'), more: S('Puis fais deux prosternations avant le salut.', 'Then make two prostrations before the salam.'), src: S('Mouslim 571', 'Muslim 571'), imam: S('Certaines écoles placent ces deux prosternations après le salut.', 'Some schools place these two prostrations after the salam.'), go: ['pray', { mode: 'count' }], cta: S('Compter avec Noor', 'Count with Noor') },
  { id: 'late', k: 'rate fajr,rate la priere,rate asr,rate dhuhr,rate maghrib,rate isha,rate ma priere,rate une priere,manque la priere,manque fajr,pas reveille,endormi,oublie de prier,oublie la priere,oublie ma priere,missed fajr,missed my prayer,missed a prayer,overslept,slept through,forgot to pray,rattraper une priere,rattraper fajr,make up a prayer', q: S('J’ai dormi ou oublié une prière', 'I slept through or forgot a prayer'), a: S('Prie-la dès que tu te réveilles ou que tu t’en souviens.', 'Pray it as soon as you wake up or remember.'), more: S('Aucune autre réparation n’est demandée.', 'Nothing else is asked to make up for it.'), src: S('Boukhari 597, Mouslim 684', 'Bukhari 597, Muslim 684'), go: ['reminders', {}], cta: S('Régler un réveil', 'Set an alarm') },
  { id: 'water', k: 'pas d eau,sans eau,tayammum,tayamoum,tayammoum,no water,without water,peux pas toucher l eau,ablutions seches,dry ablution', q: S('Je n’ai pas d’eau, ou elle me fait du mal', 'I have no water, or it harms me'), a: S('Le tayammum remplace les ablutions.', 'Tayammum takes the place of wudu.'), more: S('Pose tes paumes sur de la terre propre, puis passe-les sur ton visage et sur tes mains.', 'Place your palms on clean earth, then pass them over your face and hands.'), src: S('Coran 5:6, Boukhari 338', 'Quran 5:6, Bukhari 338'), imam: S('Une ou deux fois, jusqu’aux poignets ou aux coudes : cela change selon les écoles.', 'Once or twice, to the wrists or the elbows: it varies between schools.'), refs: ['5:6'] },
  { id: 'sit', k: 'prier assis,prier assise,priere assise,sur une chaise,peux pas me lever,peux pas me baisser,peux pas me prosterner,mal au genou,mal au dos,malade pour prier,alite,pray sitting,pray on a chair,can t stand,can t bow,can t prostrate,fauteuil roulant,wheelchair,enceinte pour prier', q: S('Je ne peux pas me tenir debout ou me prosterner', 'I can’t stand or prostrate'), a: S('Prie assis. Et si tu ne peux pas, allongé sur le côté.', 'Pray sitting. And if you can’t, lying on your side.'), more: S('Incline-toi un peu pour l’inclinaison, un peu plus bas pour la prosternation. Fais ce que tu peux.', 'Lean a little for bowing, a little lower for prostrating. Do what you can.'), src: S('Boukhari 1117', 'Bukhari 1117'), go: ['pray', { seated: true }], cta: S('Prier assis avec Noor', 'Pray seated with Noor') },
  { id: 'travel', k: 'priere du voyageur,prier en voyage,raccourcir,voyage priere,priere en voyage,traveller s prayer,traveler s prayer,shorten prayer,shorten my prayer,pray while travel,praying while travel,qasr,grouper les prieres,combiner les prieres,regrouper,combine prayers', q: S('Je suis en voyage', 'I am travelling'), a: S('Dhuhr, Asr et Isha passent de quatre à deux rak’at.', 'Dhuhr, Asr and Isha go from four to two rak’ahs.'), more: S('Fajr et Maghrib ne changent pas.', 'Fajr and Maghrib stay the same.'), src: S('Coran 4:101, Mouslim 686', 'Quran 4:101, Muslim 686'), imam: S('À partir de quelle distance, pendant combien de jours, et quand regrouper deux prières : cela dépend des écoles.', 'From what distance, for how many days, and when to combine two prayers: it depends on the school.'), go: ['pray', { travel: true }], cta: S('S’entraîner à deux rak’at', 'Practise two rak’ahs') },
  { id: 'period', k: 'mes regles,j ai mes regles,regles et priere,menstru,mes lunes,on my period,my period,menses,postnatal,apres l accouchement,lochies', q: S('J’ai mes règles', 'I am on my period'), a: S('Tu ne pries pas ces jours-là, et tu ne les rattrapes pas.', 'You don’t pray on those days, and you don’t make them up.'), more: S('Seuls les jours de jeûne se rattrapent. Le dhikr et les invocations restent là pour toi.', 'Only missed fasts are made up. Dhikr and supplications are still there for you.'), src: S('Mouslim 335', 'Muslim 335'), act: 'pause', cta: S('Mettre Noor en pause', 'Pause Noor') },
  { id: 'arabic', k: 'parle pas arabe,sais pas lire l arabe,comprends pas l arabe,connais pas la fatiha,sais pas la fatiha,connais aucune sourate,connais pas de sourate,prier en francais,don t speak arabic,don t know arabic,can t read arabic,don t know the fatiha,don t know any surah,pray in english', q: S('Je ne connais pas encore les mots', 'I don’t know the words yet'), a: S('Commence avec ces mots : Soubhâna-llâh, al-hamdou li-llâh, lâ ilâha illa-llâh, Allâhou akbar.', 'Start with these words: Subhan Allah, alhamdulillah, la ilaha illa Allah, Allahu akbar.'), more: S('Le Prophète ﷺ les a enseignés à un homme qui n’arrivait pas à retenir de Coran. Apprends Al-Fatiha en parallèle, verset après verset.', 'The Prophet ﷺ taught them to a man who could not memorise any Quran. Learn Al-Fatiha alongside, verse by verse.'), src: S('Abou Daoud 832', 'Abu Dawud 832'), go: ['phrase', { id: 'fatiha' }], cta: S('Apprendre Al-Fatiha', 'Learn Al-Fatiha') },
  { id: 'broken', k: 'ablutions cassees,ablutions annulees,casse les ablutions,annule les ablutions,annule mes ablutions,casse mes ablutions,perdu mes ablutions,perdu les ablutions,rompt les ablutions,refaire mes ablutions,refaire les ablutions,breaks wudu,break my wudu,broke my wudu,lose my wudu,lost my wudu,invalidate,pete,gaz', q: S('Mes ablutions tiennent-elles encore ?', 'Is my wudu still valid?'), a: S('Les toilettes, un gaz ou un sommeil profond les annulent.', 'Using the toilet, passing gas or deep sleep breaks it.'), more: S('Un simple doute ne suffit pas : sans certitude, elles tiennent.', 'A mere doubt is not enough: unless you are certain, it stands.'), src: S('Boukhari 135 et 137', 'Bukhari 135 and 137'), imam: S('Saigner ou toucher son conjoint : les écoles diffèrent.', 'Bleeding, or touching your spouse: schools differ.'), go: ['wudu', {}], cta: S('Revoir les ablutions', 'Review wudu') },
  { id: 'mistake', k: 'trompe dans ma priere,trompe dans la priere,trompee dans ma priere,trompee dans la priere,trompe pendant,trompee pendant,erreur dans ma priere,erreur dans la priere,oublie une prosternation,oublie le tachahhoud,oublie de dire,mistake in my prayer,mistake in prayer,forgot a prostration,forgot the tashahhud,prosternation de l oubli,sujud sahw,soujoud sahw', q: S('Je me suis trompé(e) pendant ma prière', 'I made a mistake while praying'), a: S('Continue, et fais deux prosternations à la fin : celles de l’oubli.', 'Carry on, and make two prostrations at the end: those of forgetfulness.'), more: S('Une erreur de récitation se corrige, et tu reprends.', 'If you slip while reciting, correct it and carry on.'), src: S('Mouslim 572', 'Muslim 572'), ask: true, imam: S('S’il te manque un geste essentiel, refais la rak’a concernée et demande conseil.', 'If you missed an essential part, redo that rak’ah and ask for advice.') },
  { id: 'mosque', k: 'arrive en retard a la mosquee,retard a la mosquee,rejoindre l imam,rejoindre la priere,priere deja commencee,late to the mosque,late for jamaah,join the prayer,prayer already started,premiere fois a la mosquee,first time at the mosque', q: S('J’arrive à la mosquée, la prière a commencé', 'I reach the mosque and prayer has started'), a: S('Marche calmement, rejoins l’imam où il en est, puis complète seul ce qui te manque.', 'Walk calmly, join the imam where he is, then complete alone what you missed.'), src: S('Mouslim 602', 'Muslim 602') },
  { id: 'years', k: 'pas prie depuis,arrete de prier,plus prie depuis,jamais prie,reprendre la priere,revenir a la priere,recommencer a prier,haven t prayed in,stopped praying,never prayed,start praying again,get back to prayer,return to prayer', q: S('Je n’ai pas prié depuis longtemps', 'I haven’t prayed in a long time'), a: S('Commence par la prochaine. Une seule.', 'Start with the next one. Just one.'), more: S('La porte n’est jamais fermée.', 'The door is never closed.'), refs: ['39:53'], src: S('Coran 39:53', 'Quran 39:53'), ask: true, imam: S('Faut-il rattraper les années passées ? Les savants ne sont pas tous d’accord.', 'Should past years be made up? Scholars do not all agree.'), go: ['pray', {}], cta: S('Répéter la prochaine prière', 'Rehearse the next prayer') },
  { id: 'work', k: 'prier au travail,au travail pour prier,prier au bureau,prier a l ecole,prier au lycee,pray at work,pray at school,time to pray at work,pas le temps de prier,no time to pray', q: S('Au travail ou en cours, je n’ai pas le temps', 'At work or in class, I have no time'), a: S('Une prière a une plage, pas une minute précise.', 'A prayer has a window, not a single minute.'), window: true, ask: true, imam: S('Si aucune pause ne tombe dedans, demande à ton imam ce que tu peux faire.', 'If no break falls within it, ask your imam what you can do.'), go: ['reminders', {}], cta: S('Me prévenir avant la fin', 'Warn me before it ends') },
  { id: 'qibla', k: 'mauvaise direction,sais pas ou est la qibla,trompe de direction,trompe de qibla,wrong direction,wrong qibla,don t know the qibla', q: S('Je ne trouve pas la direction', 'I can’t find the direction'), a: S('Cherche du mieux que tu peux, puis prie.', 'Do your best to find it, then pray.'), src: S('Coran 2:115', 'Quran 2:115'), refs: ['2:115'], go: ['qibla', {}], cta: S('Trouver la qibla', 'Find the qibla') },
];

// Ce qui change d'une école à l'autre, pour ne surprendre personne.
const schools = [
  { t: S('Les bras, debout', 'Arms, standing'), d: S('Croisés sur le ventre ou la poitrine. Le long du corps chez beaucoup de malikites.', 'Folded on the belly or chest. At the sides for many Malikis.') },
  { t: S('Lever les mains', 'Raising the hands'), d: S('Au tout début, dans toutes les écoles. Aussi en s’inclinant et en se relevant chez les chaféites et les hanbalites.', 'At the very start in every school. Also when bowing and rising for Shafi’is and Hanbalis.') },
  { t: S('L’ouverture', 'The opening'), d: S('Hanafites, chaféites et hanbalites disent une formule avant Al-Fatiha. Les malikites commencent directement.', 'Hanafis, Shafi’is and Hanbalis say a formula before Al-Fatiha. Malikis start directly.') },
  { t: S('« Bismillah » dans Al-Fatiha', '“Bismillah” in Al-Fatiha'), d: S('À voix haute chez les chaféites, à voix basse chez les hanafites et les hanbalites. Les malikites ne la disent pas dans les prières obligatoires.', 'Aloud for Shafi’is, silently for Hanafis and Hanbalis. Malikis don’t say it in obligatory prayers.') },
  { t: S('Le tachahhoud', 'The tashahhud'), d: S('Chaféites et malikites ont une version un peu différente. Toutes viennent des compagnons du Prophète ﷺ.', 'Shafi’is and Malikis use a slightly different version. All come from the Prophet’s ﷺ companions.') },
  { t: S('Le qounoût de Fajr', 'Qunut at Fajr'), d: S('Une invocation ajoutée chez les malikites et les chaféites.', 'An extra supplication for Malikis and Shafi’is.') },
  { t: S('Le salut', 'The salam'), d: S('Un seul chez les malikites, deux dans les autres écoles.', 'One for Malikis, two in the other schools.') },
  { t: S('Homme ou femme', 'Man or woman'), d: S('Les mots sont les mêmes. Certaines écoles conseillent aux femmes une posture plus resserrée.', 'The words are the same. Some schools advise women to keep a more compact posture.') },
];

// Les mots qu'on entend partout et qu'on n'ose pas demander.
const glossary = `
rak a,raka,rakat,rakaa,rakah,rak at,rakats|Rak’a|Une unité de prière : debout, incliné, puis deux prosternations.|One unit of prayer: standing, bowing, then two prostrations.
fard,fardh,obligatoire|Fard|Ce qui est obligatoire. Les cinq prières du jour sont fard.|What is obligatory. The five daily prayers are fard.
sunna,sounna,sunnah|Sunna|L’exemple du Prophète ﷺ. Une prière « sunna » est recommandée, en plus des cinq.|The example of the Prophet ﷺ. A “sunnah” prayer is recommended, on top of the five.
wudu,woudou,woudhou,oudou,wudhu|Wudu|Les ablutions : se laver avant de prier.|Washing before prayer.
ghusl,ghousl|Ghusl|Le grand lavage de tout le corps, après un rapport, la fin des règles ou les suites de couches.|The full body wash, after intimacy, a period or childbirth bleeding.
qibla,kibla|Qibla|La direction de la Kaaba, à La Mecque.|The direction of the Kaaba, in Makkah.
adhan,adhane,azan|Adhan|L’appel à la prière, quand son heure arrive.|The call to prayer, when its time comes.
iqama,iqamah|Iqama|Le second appel, juste avant que l’imam commence.|The second call, right before the imam starts.
sujud,soujoud,sajda|Sujud|La prosternation, le front au sol.|Prostration, with the forehead on the ground.
ruku,roukou|Ruku|L’inclinaison, les mains sur les genoux.|Bowing, with the hands on the knees.
tachahhoud,tashahhud,tahiyat,tahiyyat,at tahiyat|Tachahhoud|Les mots dits assis, après deux rak’at et à la fin.|The words said while sitting, after two rak’ahs and at the end.
takbir|Takbir|Dire « Allâhou akbar ».|Saying “Allahu akbar”.
tasbih|Tasbih|Répéter « Soubhâna-llâh ». Aussi le nom du chapelet.|Repeating “Subhan Allah”. Also the name of prayer beads.
tasmia,basmala,basmalah|Basmala|Dire « Bismillah » : au nom d’Allah.|Saying “Bismillah”: in the name of Allah.
dhikr,dikr,zikr|Dhikr|Se souvenir d’Allah en répétant une formule.|Remembering Allah by repeating a phrase.
doua,du a,dua,invocation|Dou’a|Une demande faite à Allah, avec tes mots, dans ta langue.|A request made to Allah, in your own words, in your own language.
qunut,qounout,kounout|Qounoût|Une invocation dite debout pendant la prière. Son moment change selon les écoles.|A supplication said standing during prayer. When it is said depends on the school.
witr|Witr|Une prière en nombre impair, après Isha.|A prayer with an odd number of rak’ahs, after Isha.
tahajjud,tahajjoud,qiyam|Tahajjoud|Les prières de la nuit, après avoir dormi.|Night prayers, after some sleep.
tarawih,taraweeh|Tarawih|Les prières du soir, pendant le Ramadan.|Evening prayers during Ramadan.
jumu a,joumoua,joumou a,jumua,jumuah|Joumou’a|La prière du vendredi, à la mosquée, à l’heure de Dhuhr.|The Friday prayer at the mosque, at Dhuhr time.
janaza,djanaza|Janaza|La prière pour un défunt.|The prayer for someone who has died.
imam|Imam|Celui qui dirige la prière.|The person who leads the prayer.
halal,hallal|Halal|Ce qui est permis.|What is allowed.
haram,harram|Haram|Ce qui est interdit. Aussi le lieu sacré, à La Mecque et à Médine.|What is forbidden. Also the sacred place, in Makkah and Madinah.
niyya,niya,niyah,intention|Niyya|L’intention, dans le cœur.|The intention, in the heart.
chahada,shahada|Chahada|L’attestation de foi : il n’y a de divinité qu’Allah, et Mouhammad est Son messager.|The testimony of faith: there is no god but Allah, and Muhammad is His messenger.
inchallah,insha allah,in cha allah,inshallah|In châ’ Allah|Si Allah le veut.|If Allah wills.
macha allah,mashallah,masha allah|Mâ châ’ Allah|Ce qu’Allah a voulu. Se dit devant quelque chose de beau.|What Allah has willed. Said when seeing something beautiful.
astaghfirullah,astaghfiroullah|Astaghfiroullah|Je demande pardon à Allah.|I ask Allah for forgiveness.
subhanallah,soubhanallah,subhan allah,soubhan allah|Soubhâna-llâh|Gloire à Allah.|Glory be to Allah.
alhamdulillah,hamdoulillah,hamdoullah,al hamdoulillah|Al-hamdou li-llâh|La louange est à Allah.|Praise be to Allah.
salam aleykoum,salam alaykoum,salamou alaykoum,assalamu alaykum,as salamou aleykoum|As-salâmou ʿalaykoum|Que la paix soit sur vous.|Peace be upon you.`.trim().split('\n').map((l) => { const [k, t, f, e] = l.split('|'); return { k: k.split(','), t, fr: f, en: e }; });

// En français, l'espace avant ? ! : ; et dans les guillemets est insécable.
const nb = (k, v) => (typeof v === 'string' && k !== 'k' ? v.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0') : v);
writeFileSync(new URL('../src/data/salah.json', import.meta.url), JSON.stringify({ phrases, lex, wudu, doubts, schools, glossary }, nb) + '\n');
console.log(`${Object.keys(phrases).length} formules, ${Object.keys(lex).length} mots, ${doubts.length} questions, ${glossary.length} définitions`);
