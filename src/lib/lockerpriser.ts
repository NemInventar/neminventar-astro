// Lockerpriser til de håndskrevne sider på engelsk, svensk og norsk (/en/lockers/, /sv/, /no/). Ét hjem, så sprogene ikke skrider fra
// hinanden. Regnet i designeren 23-12-2026 og kontrolleret mod api.neminventar.dk 25-12-2026: kr. pr. rum ekskl. moms, uden
// levering og montage, med STANDARDHÆNGSEL og fræset greb, hvor andet ikke står. Linket åbner præcis den væg.
// Samme tal som de danske sider (/hvad-koster-lockers, /omklaedningsskabe, /lockers-til-kontor).
// EUR, SEK og NOK regnes fra kurserne herunder, så de aldrig er håndtal.
const D = 'https://designer.neminventar.dk/designer?lang=en&p=locker&t=';
export type LockerPris = { dkk: number; link: string };
export const LOCKERPRIS = {
  pine: { dkk: 1940, link: D + 'eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoibm9lZ2xlIn0' },
  birch: { dkk: 2240, link: D + 'eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJiaXJrIiwiaGFlbmdzZWwiOiJzdGFuZGFyZCIsImxhYXMiOiJub2VnbGUifQ' },
  compact: { dkk: 2500, link: D + 'eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrb21wYWt0IiwiaGFlbmdzZWwiOiJzdGFuZGFyZCIsImxhYXMiOiJub2VnbGUifQ' },
  code: { dkk: 2300, link: D + 'eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoia29kZSJ9' },
  // samme væg med blåbejdsede låger
  stained: { dkk: 2200, link: D + 'eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6NTAsImQiOjQ1LCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoibm9lZ2xlIiwiZnJvbnQiOiJmYXJ2ZSIsImZhcnZlIjp7ImxhYWdlIjoiYmxhYSJ9fQ' },
  pupil: { dkk: 1700, link: D + 'eyJzb2VqbGVyIjo0LCJyYWVra2VyIjozLCJiIjozMCwiaCI6NDAsImQiOjQwLCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoibm9lZ2xlIn0' },
  tall30: { dkk: 2840, link: D + 'eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6OTAsImQiOjUwLCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoibm9lZ2xlIn0' },
  tall40: { dkk: 3420, link: D + 'eyJzb2VqbGVyIjo0LCJyYWVra2VyIjoyLCJiIjo0MCwiaCI6OTAsImQiOjUwLCJtYXQiOiJrcnlkcyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoibm9lZ2xlIn0' },
  phone: { dkk: 1000, link: D + 'eyJzb2VqbGVyIjozLCJyYWVra2VyIjoxMCwiYiI6MjYsImgiOjE2LCJkIjoyOCwibWF0Ijoia3J5ZHMiLCJzb2trZWwiOiJ1ZGVuIiwibGFhcyI6ImhhZW5nZWxhYXMifQ' },
  office: { dkk: 2640, link: D + 'eyJzb2VqbGVyIjo4LCJyYWVra2VyIjoyLCJiIjozNSwiaCI6NDUsImQiOjQ1LCJtYXQiOiJiaXJrIiwiaGFlbmdzZWwiOiJzdGFuZGFyZCIsImxhYXMiOiJrb2RlIn0' },
  // 8 rum på 40 × 90 cm i birk, kodelås, rustfrit greb og krog
  staff: { dkk: 4520, link: D + 'eyJzb2VqbGVyIjo0LCJyYWVra2VyIjoyLCJiIjo0MCwiaCI6OTAsImQiOjUwLCJtYXQiOiJiaXJrIiwibGFhcyI6ImtvZGUiLCJncmViIjoicnVzdGZyaSIsImtyb2ciOiJrcm9nIn0' },
  // samme otte rum med mørkegrå bejdsede låger og bronzefarvet designgreb
  staffDark: { dkk: 5020, link: D + 'eyJzb2VqbGVyIjo0LCJyYWVra2VyIjoyLCJiIjo0MCwiaCI6OTAsImQiOjUwLCJtYXQiOiJiaXJrIiwiZnJvbnQiOiJmYXJ2ZSIsImZhcnZlIjp7ImxhYWdlIjoiY2hhcmNvYWwifSwiZ3JlYiI6Imx1a3N1cyIsImhhZW5nc2VsIjoic3RhbmRhcmQiLCJsYWFzIjoia29kZSIsImtyb2ciOiJrcm9nIn0' },
  // 10 høje skabe på 30 × 190 cm i fyr, hylde, krog, huller øverst i lågen og nøglelås
  fullHeight: { dkk: 6140, link: D + 'eyJzb2VqbGVyIjoxMCwicmFla2tlciI6MSwiYiI6MzAsImgiOjE5MCwiZCI6NTAsIm1hdCI6ImtyeWRzIiwiaHVsbGVyIjoidG9wIiwiaHlsZGVyIjoiZW4iLCJrcm9nIjoia3JvZyIsImxhYXMiOiJub2VnbGUifQ' },
  // 12 rum på 30 × 90 cm i kompaktlaminat med kodelås
  gym: { dkk: 4140, link: D + 'eyJzb2VqbGVyIjo2LCJyYWVra2VyIjoyLCJiIjozMCwiaCI6OTAsImQiOjUwLCJtYXQiOiJrb21wYWt0IiwiZmFydmUiOnsia29tcGFrdCI6ImNoaWNhZ28tY29uY3JldGUifSwiaGFlbmdzZWwiOiJzdGFuZGFyZCIsImxhYXMiOiJrb2RlIn0' },
  // 48 rum på 30 × 50 cm i fyr med nøglelås, 16 søjler og tre rækker
  wall48: { dkk: 1900, link: D + 'eyJzb2VqbGVyIjoxNiwicmFla2tlciI6MywiYiI6MzAsImgiOjUwLCJkIjo0NSwibWF0Ijoia3J5ZHMiLCJoYWVuZ3NlbCI6InN0YW5kYXJkIiwibGFhcyI6Im5vZWdsZSJ9' },
} satisfies Record<string, LockerPris>;

// Hele væggen (ikke pr. rum): 24 rum på 30 × 50 cm i fyr med nøglelås, uden og med to bænke på 120 cm med ryg. Regnet samme sted 25-12-2026.
export const LOCKERVAEG = {
  wall24: { dkk: 46560, link: D + 'eyJzb2VqbGVyIjoxMiwicmFla2tlciI6MiwiYiI6MzAsImgiOjUwLCJkIjo0NSwibWF0Ijoia3J5ZHMiLCJoYWVuZ3NlbCI6InN0YW5kYXJkIiwibGFhcyI6Im5vZWdsZSJ9' },
  bench24: { dkk: 56520, link: D + 'eyJzb2VqbGVyIjoxMiwicmFla2tlciI6MiwiYiI6MzAsImgiOjUwLCJkIjo0NSwibWF0Ijoia3J5ZHMiLCJoYWVuZ3NlbCI6InN0YW5kYXJkIiwibGFhcyI6Im5vZWdsZSIsImJhZW5rZSI6ImVmdGVyIiwiYmxvayI6NiwiYmwiOjEyMH0' },
} satisfies Record<string, LockerPris>;

export const EUR_KURS = 7.46; // kr. for 1 euro
export const SEK_KURS = 1.5035; // svenske kroner for 1 dansk krone, ECB 24-12-2026
export const iSek = (dkk: number) => Math.round(dkk * SEK_KURS);
export const NOK_KURS = 1.4267; // norske kroner for 1 dansk krone, ECB 24-12-2026
export const iNok = (dkk: number) => Math.round(dkk * NOK_KURS);
