// Single-zero (European) roulette rules, paid at standard casino odds.

// Pockets in wheel order, going clockwise from 0.
export const WHEEL_ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];

export const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

export const colourOf = (n) => (n === 0 ? 'green' : REDS.has(n) ? 'red' : 'black');

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

export const OUTSIDE = {
  red: { label: 'Red', nums: [...REDS] },
  black: { label: 'Black', nums: range(1, 36).filter((n) => !REDS.has(n)) },
  odd: { label: 'Odd', nums: range(1, 36).filter((n) => n % 2 === 1) },
  even: { label: 'Even', nums: range(1, 36).filter((n) => n % 2 === 0) },
  low: { label: '1 to 18', nums: range(1, 18) },
  high: { label: '19 to 36', nums: range(19, 36) },
  dozen1: { label: '1st dozen', nums: range(1, 12) },
  dozen2: { label: '2nd dozen', nums: range(13, 24) },
  dozen3: { label: '3rd dozen', nums: range(25, 36) },
  col1: { label: 'Column 1', nums: range(0, 11).map((c) => c * 3 + 1) },
  col2: { label: 'Column 2', nums: range(0, 11).map((c) => c * 3 + 2) },
  col3: { label: 'Column 3', nums: range(0, 11).map((c) => c * 3 + 3) },
};

// Board grid: 12 columns, 3 rows. Row 0 is the top row (3, 6, 9 ...).
export const numberAt = (col, row) => col * 3 + (3 - row);
export const cellOf = (n) => ({ col: Math.floor((n - 1) / 3), row: 2 - ((n - 1) % 3) });

export const insideKey = (nums) => 'n:' + [...nums].sort((a, b) => a - b).join(',');

export function betNumbers(key) {
  if (key.startsWith('n:')) return key.slice(2).split(',').map(Number);
  return OUTSIDE[key].nums;
}

// Total returned to the player (stake included). 36/n gives 35:1, 17:1, 11:1, 8:1, 5:1, 2:1, 1:1.
export function returnFor(key, stake, result) {
  const nums = betNumbers(key);
  return nums.includes(result) ? (stake * 36) / nums.length : 0;
}

export const oddsText = (key) => `${36 / betNumbers(key).length - 1} to 1`;

export function betName(key) {
  if (!key.startsWith('n:')) return OUTSIDE[key].label;
  const nums = betNumbers(key);
  const list = nums.join(nums.length > 2 ? ', ' : ' & ');
  if (nums.length === 1) return `Number ${nums[0]}`;
  if (nums.length === 2) return `Split ${list}`;
  if (nums.length === 3) return nums.includes(0) ? `Trio ${list}` : `Street ${list}`;
  if (nums.length === 4) return nums.includes(0) ? `First four 0 to 3` : `Corner ${list}`;
  return `Six line ${nums[0]} to ${nums[5]}`;
}

// Fair random pocket (0-36) from the device's secure random generator, without modulo bias.
export function randomPocketIndex() {
  const limit = Math.floor(0x100000000 / 37) * 37;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf); while (buf[0] >= limit);
  return buf[0] % 37;
}
