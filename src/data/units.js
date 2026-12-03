// Fictional as-built records for demo enclosures. Every unit is built to order, so each one differs.
export const UNITS = [
  {
    serial: 'GS-24-1187',
    customer: 'Hanbit Logistics',
    site: 'Pyeongtaek warehouse B, loading dock 3',
    model: 'DB-400 distribution board',
    shipped: '2024-03-14',
    rating: '400 A, 3-phase 380 V, IP54 indoor',
    components: [
      { tag: 'MCCB-M', item: 'Main breaker 400AF/400AT, 50 kA, electronic trip unit with LTD/STD/INST settings' },
      { tag: 'MCCB-1..8', item: 'Branch breakers 100AF/100AT (trip rating 100 A), feeders to conveyors 1-8' },
      { tag: 'SPD-1', item: 'Surge protective device Type 2, red/green status window' },
      { tag: 'PM-1', item: 'Power meter with trip event log' },
      { tag: 'FAN-1', item: 'Roof fan 120 m3/h with thermostat set to 35 C' },
    ],
    drawings: [
      { page: 1, title: 'Front layout and door labels' },
      { page: 2, title: 'Single-line diagram, main breaker and feeders' },
      { page: 3, title: 'Main breaker trip unit settings table' },
    ],
    tests: { date: '2024-03-12', insulation: 'All feeders above 100 megaohm at 500 V DC', withstand: 'Passed 2.5 kV for 1 min', tripUnit: 'In = 400 A. LTD pickup 0.9 x In = 360 A; STD 6 x In = 2400 A, 0.2 s; INST 10 x In = 4000 A' },
    history: ['2025-06-02: conveyor 5 motor replaced by customer; feeder MCCB-5 load increased'],
  },
  {
    serial: 'GS-24-1203',
    customer: 'Daesung Water Works',
    site: 'Booster pump station 2, outdoor pad',
    model: 'MCC-6 motor control center, outdoor stainless enclosure',
    shipped: '2024-05-02',
    rating: '6 motor starters, 380 V, IP65 outdoor, anti-condensation heater',
    components: [
      { tag: 'MC-1..6', item: 'Magnetic contactors 50 A with overload relays (EOCR)' },
      { tag: 'HTR-1', item: 'Anti-condensation heater 100 W with hygrostat set to 70% RH' },
      { tag: 'DS-1', item: 'Door gasket, EPDM, replaced every 3 years' },
      { tag: 'DR-1', item: 'Breather drain plug at bottom' },
    ],
    drawings: [
      { page: 1, title: 'Front layout and door labels' },
      { page: 2, title: 'Motor starter wiring, MC-1 to MC-6' },
      { page: 3, title: 'Heater and hygrostat wiring' },
    ],
    tests: { date: '2024-04-29', insulation: 'All circuits above 200 megaohm', withstand: 'Passed', ipTest: 'IP65 water jet test passed' },
    history: ['2025-11-20: customer reported condensation on door after cold night'],
  },
  {
    serial: 'GS-25-0042',
    customer: 'Mirae Semicon',
    site: 'Fab utility room, column C-12',
    model: 'CP-2 control panel for exhaust scrubber',
    shipped: '2025-01-20',
    rating: '24 V DC control, 220 V AC supply, IP42',
    components: [
      { tag: 'SMPS-1', item: '24 V DC power supply 10 A with DC OK LED' },
      { tag: 'F1-F4', item: 'Control fuses 2 A, blown-fuse indicator' },
      { tag: 'PL-1..6', item: 'Pilot lamps: power, run, alarm' },
      { tag: 'PLC-1', item: 'PLC with I/O, run LED' },
      { tag: 'DI-1', item: 'Door interlock switch, cuts control power when door opens' },
    ],
    drawings: [
      { page: 1, title: 'Front layout and door labels' },
      { page: 2, title: 'Control power: SMPS, fuses F1-F4, door interlock' },
      { page: 3, title: 'PLC I/O and pilot lamps' },
    ],
    tests: { date: '2025-01-17', insulation: 'Above 100 megaohm', functional: 'All lamps and interlock checked' },
    history: [],
  },
  {
    serial: 'GS-25-0117',
    customer: 'Seoul Metro Depot',
    site: 'Workshop 4, wall-mounted',
    model: 'DB-160 distribution board with door interlock handle',
    shipped: '2025-04-08',
    rating: '160 A, 3-phase 380 V, IP43',
    components: [
      { tag: 'MCCB-M', item: 'Main breaker 160AF with rotary door-interlock handle' },
      { tag: 'H-1', item: 'Rotary handle: door opens only when breaker is OFF; defeat screw for authorized staff only' },
      { tag: 'LK-1', item: 'Padlock hasp on handle' },
    ],
    drawings: [
      { page: 1, title: 'Front layout and door labels' },
      { page: 2, title: 'Rotary handle and door interlock assembly' },
    ],
    tests: { date: '2025-04-05', insulation: 'Above 100 megaohm', functional: 'Handle interlock verified' },
    history: [],
  },
  {
    serial: 'GS-25-0230',
    customer: 'Ocean Cold Chain',
    site: 'Freezer warehouse roof, outdoor',
    model: 'OE-3 outdoor enclosure for refrigeration controls',
    shipped: '2025-07-15',
    rating: 'IP66, painted steel, cooling fan with filter',
    components: [
      { tag: 'FAN-1', item: 'Filter fan 230 V with thermostat set to 30 C' },
      { tag: 'FLT-1', item: 'Fan filter mat, replace every 6 months' },
      { tag: 'TS-1', item: 'Thermostat' },
      { tag: 'TT-1', item: 'Internal temperature transmitter to BMS' },
    ],
    drawings: [
      { page: 1, title: 'Front layout and door labels' },
      { page: 2, title: 'Fan, thermostat and filter wiring' },
    ],
    tests: { date: '2025-07-11', insulation: 'Above 100 megaohm', functional: 'Fan starts at 30 C' },
    history: ['2026-01-10: filter mat replaced'],
  },
  {
    serial: 'GS-26-0009',
    customer: 'Hanbit Logistics',
    site: 'Pyeongtaek warehouse C, sorter line',
    model: 'MCC-4 motor control center',
    shipped: '2026-02-03',
    rating: '4 motor starters, 380 V, IP54',
    components: [
      { tag: 'MC-1..4', item: 'Magnetic contactors 32 A, 220 V AC coils' },
      { tag: 'CT-1', item: 'Control transformer 380/220 V, 500 VA' },
      { tag: 'EOCR-1..4', item: 'Electronic overload relays' },
    ],
    drawings: [
      { page: 1, title: 'Front layout and door labels' },
      { page: 2, title: 'Contactor coil circuit and control transformer' },
    ],
    tests: { date: '2026-01-30', insulation: 'Above 100 megaohm', functional: 'All starters verified' },
    history: [],
  },
];

const clean = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const WORD_DIGITS = { ZERO: '0', OH: '0', O: '0', ONE: '1', TWO: '2', TO: '2', TOO: '2', THREE: '3', FOUR: '4', FOR: '4', FIVE: '5', SIX: '6', SEVEN: '7', EIGHT: '8', NINE: '9' };

/** Turn speech like "G S two four one one eight seven" or "241187" into a normalized key. */
export function normalizeSerialSpeech(text) {
  const words = String(text || '').toUpperCase().replace(/[-,.]/g, ' ').split(/\s+/).filter(Boolean);
  return words.map((w) => WORD_DIGITS[w] ?? w).join('').replace(/[^A-Z0-9]/g, '');
}

/** Find a unit by full serial, by its digits only (keypad), or by the last 4 digits. */
export function findUnit(input) {
  const key = normalizeSerialSpeech(input);
  if (!key) return null;
  const digits = key.replace(/\D/g, '');
  return (
    UNITS.find((u) => clean(u.serial) === key) ||
    UNITS.find((u) => clean(u.serial).replace(/\D/g, '') === digits && digits.length >= 6) ||
    (digits.length === 4 ? UNITS.filter((u) => u.serial.endsWith(digits)).at(0) : null) ||
    null
  );
}
