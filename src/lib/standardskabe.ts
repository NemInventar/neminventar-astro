// Standardskabene (src/data/standardskabe.json, skrives af scripts/standardskabe.mjs): små skabe med faste mål, hver med sin
// egen side, pris og foto. Joachim 23-12-2026: produkter til Googles produktbjælke.
import DATA from '../data/standardskabe.json';
import { eksempelLink, kod } from './forside';
import { STANDARDSKABE_UGER } from './leveringstid';

export type Skab = (typeof DATA.skabe)[number] & { huller?: string; baenk?: boolean; indeliggende?: boolean };
export const SKABE = DATA.skabe as Skab[];
export const TYPER = DATA.typer;
/** Mål i ord, ens på siden og i Google-filen. */
export const maalTekst = (s: Skab) => `${s.maal.b} cm bredt, ${s.maal.h} cm højt og ${s.maal.d} cm dybt`;
export const hulTekst = (s: Skab) => (s.huller === 'top' ? 'Huller øverst i lågen' : s.huller ? 'Huller i hele lågen' : '');
export const kr = (n: number) => n.toLocaleString('da-DK');
export const billede = (s: Skab) => `/billeder/standardskabe/${s.id}.jpg`;
/** Billede nr. 2: samme skab i et lokale, regnet af designerens 3D (scripts/standardskabe_rum.cjs). */
export const rumBillede = (s: Skab) => `/billeder/standardskabe-rum/${s.id}.webp`;
/** Billede nr. 3: lågerne åbne, så man ser rummene. Kun skabene i klar olie, for billedet skal vise netop den vare. */
export const aabentBillede = (s: Skab) => (s.farve === 'Natur' ? `/billeder/standardskabe-rum/${s.id}-aaben.webp` : null);
/** Seks skabe har et billede i et varmt lokale som det første, også hos Google. Skabet i det er vores egen 3D-rendering i de rigtige
 *  mål; kun rummet og lyset er lavet med AI. Billedet på hvid baggrund følger lige efter, for Google vil have ét af dem pr. vare. */
export const STEMNING = new Set(['omklaedningsskab-bredt-4-rum-groen', 'omklaedningsskab-bredt-4-rum-fyr', 'omklaedningsskab-8-rum-groen',
  'sportslocker-baenk-hoej-4-rum-blaa', 'sportslocker-hoej-inde-4-rum-moerkebrun', 'elevskab-16-rum-roedbrun']);
export const stemningsBillede = (s: Skab) => (STEMNING.has(s.id) ? `/billeder/standardskabe-ai/${s.id}.jpg` : null);
/** Alle skabets billeder i den rækkefølge, siden og Google-filen viser dem. Det første er hovedbilledet. */
export const billederAf = (s: Skab) => [stemningsBillede(s), billede(s), rumBillede(s), aabentBillede(s)].filter((x) => x !== null);
export const sti = (s: { id: string }) => `standardskabe/${s.id}/`;
/** Købsknappen: direkte til adresse og betaling (pages/standardskabe/bestil/), uden om designeren. */
export const koeb = (s: Skab) => `standardskabe/bestil/?skab=${s.id}`;
/** Skabet som designerens kode (permalinkets t), som ordren og prisen regnes af. */
export const tilstand = (s: Skab) => kod(s.st);
/** Til den, der vil ændre skabet: designeren åbner med det og med prisen inkl. moms. */
export const tilpas = (s: Skab) => `${eksempelLink({ produkt: 'locker', st: s.st })}&kunde=privat`;
/** Samme skab i de andre farver (også skabet selv), og samme type og farve i de andre størrelser. */
export const farverAf = (s: Skab) => SKABE.filter((x) => x.gruppe === s.gruppe);
export const stoerrelserAf = (s: Skab) => SKABE.filter((x) => x.type === s.type && x.farve === s.farve);
/** Samme skab med den anden slags låge (samme pris, Joachim 24-12-2026), når det findes: [udenpåliggende, indeliggende]. */
export const laagerAf = (s: Skab) => {
  const ude = SKABE.find((x) => x.id === s.id.replace('-inde-', '-')), inde = SKABE.find((x) => x.id === s.id.replace('-inde-', '-').replace(s.type.replace(/-inde$/, ''), (t) => `${t}-inde`));
  return ude && inde ? [ude, inde] : [];
};
/** Farven i klar olie er gruppens hovedside: farvesiderne ligner hinanden, så søgemaskinerne får én adresse pr. størrelse. */
export const hovedside = (s: Skab) => farverAf(s)[0];

/** Google viser kun bestillingsvarer, når den forventede afsendelsesdato står både i filen og på siden, og de skal være ens. Begge
 *  regnes ved build (hver nat): i dag + 6 uger, den lange ende af de 2–6 uger fra bestilling, som siden skriver. */
/** Kalenderdage. Googles side om Offer.shippingDetails siger kun "number of days" om handlingTime; i Merchant Center er tiden før afsendelse
 *  arbejdsdage. Kalenderdage passer med datoen på siden, og læser Google dem som arbejdsdage, lover vi for lidt og ikke for meget. */
export const BYGGES_DAGE = { min: STANDARDSKABE_UGER.min * 7, max: STANDARDSKABE_UGER.max * 7 };
export const AFSENDES = new Date(Date.now() + BYGGES_DAGE.max * 864e5);
/** Fra terminalen til kunden. Fragtmanden sender en sms dagen før, og deres prisliste nævner ingen dage, så 5 er vores eget skøn. */
export const TRANSPORT_DAGE = { min: 1, max: 5 };
const dage = (d: { min: number; max: number }) => ({ '@type': 'QuantitativeValue', minValue: d.min, maxValue: d.max, unitCode: 'DAY' });
/** Leveringstiden til Google (Offer.shippingDetails.deliveryTime): dage fra ordre til afsendelse og dage undervejs. */
export const leveringstid = { '@type': 'ShippingDeliveryTime', handlingTime: dage(BYGGES_DAGE), transitTime: dage(TRANSPORT_DAGE) };
export const afsendesTekst = AFSENDES.toLocaleDateString('da-DK', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Copenhagen' });
export const afsendesIso = AFSENDES.toLocaleDateString('sv-SE', { timeZone: 'Europe/Copenhagen' });
/** Datoen, som Google vil have den, med dansk tid: +0100 om vinteren og +0200 om sommeren. */
export const googleDato = (d: Date) => {
  const dag = d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Copenhagen' });
  const time = Number(new Date(`${dag}T12:00:00Z`).toLocaleTimeString('en-GB', { timeZone: 'Europe/Copenhagen', hour: '2-digit' }).slice(0, 2)) - 12;
  return `${dag}T12:00+0${time}00`;
};
