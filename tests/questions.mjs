// Des questions comme on les écrit vraiment, et la réponse attendue. Lu par noor.test.mjs.
// forme : question → ce qui doit ressortir (doubt:id, learn:x, word:x, term:x, phrase:x, rakat, prayer, topic…)
export const QUESTIONS = `
comment prier → learn:pray
je ne sais pas prier → learn:pray
apprends moi à prier → learn:pray
je viens de me convertir → learn:pray
je débute la prière par où commencer → learn:pray
how do I pray → learn:pray
i'm a new muslim → learn:pray
comment faire les ablutions → learn:wudu
how to do wudu → learn:wudu
combien de rakat pour asr → rakat
how many rakats isha → rakat
combien de rakat dans une journée → rakat
que dit on en prosternation → phrase:prostrate
qu'est ce qu'on dit quand on s'incline → phrase:bow
at tahiyat → phrase:tashahhud
que veut dire rabb → word:rabb
what does subhana mean → word:subhan
ça veut dire quoi al hamd → word:hamd
que veut dire samia allahou liman hamidah → phrase:rise
que veut dire hamdoulillah → term:Al-hamdou li-llâh
c'est quoi une rak'a → term:Rak’a
c'est quoi le witr → term:Witr
qunut → term:Qounoût
c'est quoi la différence entre fard et sunna → term:Fard
j'ai oublié combien de rakat j'ai fait → doubt:count
j'ai un doute sur la 3e rakat → doubt:count
i forgot how many rakats → doubt:count
je me suis endormi et j'ai raté fajr → doubt:late
j'ai oublié de prier dhuhr → doubt:late
i missed fajr this morning → doubt:late
pas d'eau pour les ablutions → doubt:water
tayammum → doubt:water
je peux prier assise → doubt:sit
j'ai mal au genou je peux pas me prosterner → doubt:sit
prière du voyageur → doubt:travel
puis je raccourcir la prière → doubt:travel
j'ai mes règles → doubt:period
je ne parle pas arabe → doubt:arabic
je ne connais pas la fatiha → doubt:arabic
qu'est ce qui annule les ablutions → doubt:broken
j'ai peté pendant la prière → doubt:broken
je me suis trompée dans ma prière → doubt:mistake
je suis arrivé en retard à la mosquée → doubt:mosque
je n'ai pas prié depuis des années → doubt:years
comment prier au travail → doubt:work
je ne sais pas où est la qibla → doubt:qibla
combien de temps il me reste pour asr → prayer
asr demain → prayer
fajr → prayer
qibla → qibla
tahajjud → night
sourate al fatiha → surah
al fatiha → surah
quand appeler maman → call
ai je le droit de prier avec du vernis → ruling
est ce que c'est halal de prier en chaussures → ruling
je suis triste → topic
quelle heure est-il à casablanca → clock
c'est quand le ramadan → date
`.trim().split('\n').map((l) => l.split(' → '));
