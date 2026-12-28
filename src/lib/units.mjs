// The color system. Geologic periods use the colors of the International Chronostratigraphic Chart, youngest first,
// with rounded ages in millions of years. Used by the home page, the period ribbon and scripts/cutaway.mjs.
export const PERIODS = [
  { id: 'quaternary', name: 'Quaternary', color: '#F9F97F', age: '2.6 million years ago to today' },
  { id: 'neogene', name: 'Neogene', color: '#FFE619', age: '23 to 2.6 million years ago' },
  { id: 'paleogene', name: 'Paleogene', color: '#FD9A52', age: '66 to 23 million years ago' },
  { id: 'cretaceous', name: 'Cretaceous', color: '#7FC64E', age: '145 to 66 million years ago' },
  { id: 'jurassic', name: 'Jurassic', color: '#34B2C9', age: '201 to 145 million years ago' },
  { id: 'triassic', name: 'Triassic', color: '#812B92', age: '252 to 201 million years ago' },
  { id: 'permian', name: 'Permian', color: '#F04028', age: '299 to 252 million years ago' },
  { id: 'carboniferous', name: 'Carboniferous', color: '#67A599', age: '359 to 299 million years ago' },
  { id: 'devonian', name: 'Devonian', color: '#CB8C37', age: '419 to 359 million years ago' },
  { id: 'silurian', name: 'Silurian', color: '#B3E1B6', age: '443 to 419 million years ago' },
  { id: 'ordovician', name: 'Ordovician', color: '#009270', age: '485 to 443 million years ago' },
  { id: 'cambrian', name: 'Cambrian', color: '#7FA056', age: '539 to 485 million years ago' },
];

export const periodById = id => PERIODS.find(p => p.id === id);

/**
 * The contact between two rock units, as the top edge of the older one, in a 1600 × 28 box. An erosion surface is
 * irregular; a contact between layers laid down one after the other is nearly straight.
 */
export function contactPath(seed = 1, eroded = true) {
  const amp = eroded ? 1 : 0.28, y = x => 14 + amp * (6 * Math.sin(x / 97 + seed) + 3.4 * Math.sin(x / 41 + seed * 2.3) + 2 * Math.sin(x / 17.5 + seed * 5.1) * Math.sin(x / 230 + seed));
  let d = `M0 ${y(0).toFixed(1)}`;
  for (let x = 16; x <= 1600; x += 16) d += `L${x} ${y(x).toFixed(1)}`;
  return d;
}
