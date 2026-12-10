// Everything personal lives here, so it's easy to change.
export const CONFIG = {
  title: "John's Casino",
  startingChips: 100,
  topUp: 100,
  chipValues: [1, 5, 10, 25, 100],
  christmasMessage: 'Merry Christmas Dad & Yaz!',
  christmasFrom: 'Love from Adam, Edith & Elsie x',
  people: {
    john: { name: 'John', colour: '#ff8fbf' },
    yaz: { name: 'Yaz', colour: '#b58cff' },
  },
  // Dealers take turns, one each round.
  dealers: [
    { id: 'edith', name: 'Edith' },
    { id: 'elsie', name: 'Elsie' },
  ],
};

// What the dealers say. Each line is also a sound file the girls can record:
// audio/<edith|elsie>/<key>.m4a  (see RECORDING-SCRIPT.md)
export const LINES = {
  welcome: "Welcome to John's Casino!",
  'place-bets': 'Place your bets, please!',
  'no-more-bets': 'No more bets!',
  'john-turn': "Papa John, it's your turn!",
  'yaz-turn': "Yaz, it's your turn!",
  winner: 'Winner, winner!',
  'big-winner': 'Wow! Big winner!',
  unlucky: 'Ooh, unlucky!',
  'merry-christmas': 'Merry Christmas!',
  'so-close': 'Ooh, so close!',
  'papa-on-fire': "Papa John, you're on fire!",
  'yaz-on-fire': "Yaz, you're on fire!",
  'papa-wins-again': 'Papa John wins again!',
  'yaz-wins-again': 'Yaz wins again!',
};
