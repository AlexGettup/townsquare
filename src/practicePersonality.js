/**
 * Practice game: each made-up player gets a personality at random when the
 * practice starts. It only changes how often they nominate and how often
 * they raise their hand (times the usual chance, see src/practiceDay.js):
 *
 * - normal: now and then.
 * - quiet: nominates and votes little.
 * - hothead: nominates and votes a lot.
 * - follower: hardly ever nominates, but raises their hand a lot.
 *
 * Kept apart from Vue and the store so it can be tried on its own.
 */

export const PERSONALITIES = {
  normal: { nominate: 1, vote: 1 },
  quiet: { nominate: 0.4, vote: 0.6 },
  hothead: { nominate: 2, vote: 1.5 },
  follower: { nominate: 0.25, vote: 1.6 },
};

// how often each one comes out: a normal player more often
const ODDS = {
  normal: 2,
  quiet: 1,
  hothead: 1,
  follower: 1,
};

export const PERSONALITY_IDS = Object.keys(PERSONALITIES);

/** A personality at random (its key). */
export const rollPersonality = (random = Math.random) => {
  const total = Object.values(ODDS).reduce((sum, odds) => sum + odds, 0);
  let roll = random() * total;
  for (const id of PERSONALITY_IDS) {
    roll -= ODDS[id];
    if (roll < 0) return id;
  }
  return "normal";
};

/** The traits of a personality key (normal if unknown). */
export const traitsOf = (id) => PERSONALITIES[id] || PERSONALITIES.normal;
