// Standardskabene (src/data/standardskabe.json, skrives af scripts/standardskabe.mjs): små skabe med faste mål, hver med sin
// egen side, pris og foto. Joachim 23-12-2026: produkter til Googles produktbjælke.
import DATA from '../data/standardskabe.json';
import { eksempelLink } from './forside';

export type Skab = (typeof DATA.skabe)[number];
export const SKABE = DATA.skabe as Skab[];
export const TYPER = DATA.typer;
export const kr = (n: number) => n.toLocaleString('da-DK');
export const billede = (s: Skab) => `/billeder/standardskabe/${s.id}.jpg`;
export const sti = (s: { id: string }) => `standardskabe/${s.id}/`;
export const designer = (s: Skab) => eksempelLink({ produkt: 'locker', st: s.st });
/** Samme skab i de andre farver (også skabet selv), og samme type og farve i de andre størrelser. */
export const farverAf = (s: Skab) => SKABE.filter((x) => x.gruppe === s.gruppe);
export const stoerrelserAf = (s: Skab) => SKABE.filter((x) => x.type === s.type && x.farve === s.farve);
/** Farven i klar olie er gruppens hovedside: farvesiderne ligner hinanden, så søgemaskinerne får én adresse pr. størrelse. */
export const hovedside = (s: Skab) => farverAf(s)[0];
