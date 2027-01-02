// Lockerpriser til de håndskrevne sider på engelsk, svensk og norsk (/en/lockers/, /sv/, /no/). Ét hjem, så sprogene ikke skrider fra
// hinanden: væggene står i src/data/fra-modeller.json ("lockerpriser"), og beløbene regnes af designerens egen prismodel
// (scripts/fra_priser.mjs). Kr. pr. rum ekskl. moms, uden levering og montage, med STANDARDHÆNGSEL og fræset greb, hvor andet ikke
// står. Linket åbner præcis den væg. Samme tal som de danske sider (/hvad-koster-lockers, /omklaedningsskabe, /lockers-til-kontor).
// EUR, SEK og NOK regnes fra kurserne herunder, så de aldrig er håndtal.
import { fraPris, lockerVaeg } from './frapris.ts';
import { kod } from './forside.ts';
export type LockerPris = { dkk: number; link: string };
const pris = (id: string): LockerPris => { const v = lockerVaeg(id); return { dkk: v.dkk, link: `https://designer.neminventar.dk/designer?lang=en&p=locker&t=${kod(v.st)}` }; };
export const LOCKERPRIS = {
  pine: pris('pine'), birch: pris('birch'), compact: pris('compact'), code: pris('code'),
  stained: pris('stained'),       // samme væg med blåbejdsede låger
  pupil: pris('pupil'), tall30: pris('tall30'), tall40: pris('tall40'), phone: pris('phone'), office: pris('office'),
  staff: pris('staff'),           // 8 rum på 40 × 90 cm i birk, kodelås, rustfrit greb og krog
  staffDark: pris('staffDark'),   // samme otte rum med mørkegrå bejdsede låger og bronzefarvet designgreb
  fullHeight: pris('fullHeight'), // 10 høje skabe på 30 × 190 cm i fyr, hylde, krog, huller øverst i lågen og nøglelås
  gym: pris('gym'),               // 12 rum på 30 × 90 cm i kompaktlaminat med kodelås
  wall48: pris('wall48'),         // 48 rum på 30 × 50 cm i fyr med nøglelås, 16 søjler og tre rækker
} satisfies Record<string, LockerPris>;

// Hele væggen (ikke pr. rum): 24 rum på 30 × 50 cm i fyr med nøglelås, uden og med to bænke på 120 cm med ryg.
export const LOCKERVAEG = { wall24: pris('wall24'), bench24: pris('bench24') } satisfies Record<string, LockerPris>;

// Basismodellerne, siderne begynder med (lib/frapris.ts), i samme form, til første række i tabellerne.
const basis = (id: string): LockerPris => { const f = fraPris(id, 'en'); return { dkk: f.ex, link: f.href }; };
export const BASIS = { elev: basis('elev'), taske: basis('taske'), kontor: basis('kontor'), mobil: basis('mobil') } satisfies Record<string, LockerPris>;

export const EUR_KURS = 7.46; // kr. for 1 euro
export const SEK_KURS = 1.5035; // svenske kroner for 1 dansk krone, ECB 24-12-2026
export const iSek = (dkk: number) => Math.round(dkk * SEK_KURS);
export const NOK_KURS = 1.4267; // norske kroner for 1 dansk krone, ECB 24-12-2026
export const iNok = (dkk: number) => Math.round(dkk * NOK_KURS);
