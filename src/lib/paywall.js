// Ce qui est gratuit et ce que Noor+ ajoute. Tant que `live` est false, rien n'est bloqué et aucun achat n'est déclenché.
// Passer à true une fois RevenueCat / StoreKit branché dans `purchase`. Les prix affichés doivent être ceux d'App Store Connect.
// Règle de la maison : prier ne se paie pas. Heures, qibla, Coran, apprendre à prier et réponses restent gratuits, toujours.
export const PAYWALL = {
  live: false,
  trialDays: 7,
  yearly: { fr: '24,99 €', en: '€24.99', month: { fr: '2,08 €', en: '€2.08' } },
  lifetime: { fr: '59,99 €', en: '€59.99' },
};
// Les limites de la version gratuite : un proche dans un autre lieu, les dix premiers mots, un premier parcours.
export const FREE = { places: 2, words: 10, journeys: 1 };
export const plus = (s) => !PAYWALL.live || !!s?.premium;

export async function purchase(/* plan */) {
  if (!PAYWALL.live) return { ok: true, simulated: true };
  throw new Error('Achat non branché');
}
