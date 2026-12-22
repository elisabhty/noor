// L'heure de l'app. `?t=2027-02-10T17:40` dans l'adresse simule une date : utile pour tester et montrer
// Noor pendant le Ramadan, un vendredi ou en voyage. `?tz=Africa/Casablanca` simule le fuseau du téléphone.
const params = typeof location === 'undefined' ? new URLSearchParams() : new URLSearchParams(location.search);
const wanted = params.get('t') ? new Date(params.get('t')).getTime() : NaN;
let shift = Number.isFinite(wanted) ? wanted - Date.now() : 0;

export const now = () => new Date(Date.now() + shift);
export const simulatedZone = params.get('tz') || null;
export const isSimulated = () => shift !== 0;
// Pour les tests.
export const setNow = (date) => { shift = date ? new Date(date).getTime() - Date.now() : 0; };
