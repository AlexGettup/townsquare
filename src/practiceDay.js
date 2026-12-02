/**
 * Practice game, by day: how a made-up player nominates, votes and uses a
 * day ability. Almost everything is at random: the practice is for the
 * storyteller to get used to the app, not to play against clever players.
 *
 * - Each one nominates now and then and raises their hand now and then,
 *   more or less often by their personality (src/practicePersonality.js).
 *   The evil do both more often, and leave alone the teammates they know.
 * - A few abilities still change how they act: with the Vortox on the
 *   script they push for an execution every day, with 3 alive and the
 *   Mayor alive they hold back, the Virgin gets nominated now and then
 *   (to test her), and a Saint about to be executed nominates someone else
 *   to get off the block. They read these from the grimoire.
 * - The last day (3 alive, without the Mayor standoff): every alive player
 *   nominates once the storyteller opens nominations, unless the only one
 *   left to nominate is themselves, and the dead spend their ghost vote.
 *   Each good player picks at random whom they think is the Demon and
 *   nominates and votes for that player only; the evil go for anyone who
 *   isn't a teammate they know.
 * - Day abilities (the Slayer, the Gossip, the Moonchild, the Klutz, the
 *   Juggler, the Artist) are used at random, never on themselves.
 *
 * "me" is what the player knows (practiceBrain's knowledgeOf): their
 * character, their alignment and the evil teammates they were shown.
 *
 * Kept apart from Vue and the store so it can be tried on its own.
 */

import { partsOf } from "./cards";
import { PERSONALITIES } from "./practicePersonality";

// how likely each alive player is to want to nominate, when the
// storyteller opens nominations and on the second and last call (times
// their personality's `nominate`)
export const NOMINATE_AT = {
  nominationsOpen: 0.12,
  secondCall: 0.1,
  lastCall: 0.15,
};
// each nomination already made today makes the next one less likely
const NOMINATE_TIRED = 0.75;
// how likely they raise their hand (times their personality's `vote`)
const VOTE_YES = 0.35;
// the evil nominate and vote this many times more often
const EVIL_NOMINATE = 2;
const EVIL_VOTE = 1.5;
// the evil vote against a teammate they know this often
const EVIL_TEAMMATE = 0.1;
// a dead player spends their only vote this many times as often
const GHOST = 0.3;
// with 3 alive and the Mayor alive: they nominate and vote this much
const MAYOR = 0.3;
// the Vortox on the script and nobody about to die yet: no execution
// today loses the game, so they nominate (on the last call) and vote more
const VORTOX_NOMINATE = 3;
const VORTOX_VOTE = 1.8;
// a good nominator picks the Virgin (never nominated yet) this often
const VIRGIN = 0.25;
// day abilities: the Slayer shoots, the Gossip speaks, the Artist asks,
// this likely on each day
const SLAYER = 0.35;
const GOSSIP = 0.5;
const ARTIST = 0.4;
// the Juggler: up to this many guesses
const JUGGLES = 5;
// chances never go over this
const MAX = 0.95;

const chance = (value) => Math.min(Math.max(value, 0), MAX);

/** One of the list at random, or null if it's empty. */
export const pickOne = (list, random = Math.random) =>
  list.length ? list[Math.floor(random() * list.length)] : null;

/** The two closest alive players on each side (the Empath's neighbours). */
export const neighboursOf = (name, players) => {
  const seat = players.findIndex((player) => player.name === name);
  if (seat < 0) return [];
  const found = [];
  [1, -1].forEach((step) => {
    for (let n = 1; n < players.length; n++) {
      const other =
        players[(seat + step * n + players.length) % players.length];
      if (other.name === name) break;
      if (!other.isDead) {
        if (!found.includes(other.name)) found.push(other.name);
        break;
      }
    }
  });
  return found;
};

/**
 * Three players alive, one of them the Mayor (as the grimoire says): no
 * execution may win the game for the good, so they hold back.
 * players: [{ isDead, role }] in seat order.
 */
export const isMayorStandoff = (players) => {
  const alive = players.filter(({ isDead }) => !isDead);
  return (
    alive.length === 3 &&
    alive.some(({ role }) => !!role && role.id === "mayor")
  );
};

/**
 * The last day: three players alive and no Mayor standoff. Whoever is
 * executed today decides the game, so everyone nominates and votes.
 * players: [{ isDead, role }] in seat order.
 */
export const isFinalDay = (players) =>
  players.filter(({ isDead }) => !isDead).length === 3 &&
  !isMayorStandoff(players);

/**
 * The last day: whom a good player thinks is the Demon, one of the other
 * alive players at random (a name), or null.
 */
export const finalSuspect = (me, { alive, random = Math.random }) =>
  pickOne(
    alive.filter((name) => name !== me.name),
    random,
  );

/**
 * The last day: whom they nominate, always someone if they can (a name),
 * or null when the only one left is themselves. A good player nominates
 * their suspect if they still can, someone else otherwise; the evil
 * nominate someone who isn't a teammate they know.
 */
export const finalNomination = (
  me,
  { nominees, suspect = null, random = Math.random },
) => {
  const others = nominees.filter((name) => name !== me.name);
  if (me.alignment === "evil") {
    const away = others.filter((name) => !me.teammates.includes(name));
    return pickOne(away.length ? away : others, random);
  }
  return others.includes(suspect) ? suspect : pickOne(others, random);
};

/**
 * The last day: do they raise their hand? A good player only for their
 * suspect; the evil for anyone who isn't a teammate they know.
 */
export const finalVote = (me, { nominee, suspect = null }) => {
  if (!nominee || nominee === me.name) return false;
  if (me.alignment === "evil") return !me.teammates.includes(nominee);
  return nominee === suspect;
};

/**
 * The one about to die today, if any: the name alone at the top of
 * votesToBeat (a tie means nobody is about to die).
 */
export const condemnedOf = (block) =>
  block && block.nominees.length === 1 ? block.nominees[0] : null;

/**
 * Whom they nominate now, a name, or null when they don't want to.
 *
 * nominees: names that can be nominated now; call: the storyteller's call
 * (a NOMINATE_AT key); today: nominations made today; mayor:
 * isMayorStandoff(); vortox: no execution today loses the game; virgin: an
 * alive Virgin nobody nominated yet (a name) or null.
 */
export const nominationOf = (
  me,
  {
    nominees,
    call,
    today = 0,
    mayor = false,
    vortox = false,
    virgin = null,
    traits = PERSONALITIES.normal,
    random = Math.random,
  },
) => {
  const isEvil = me.alignment === "evil";
  let odds =
    (NOMINATE_AT[call] || 0) *
    traits.nominate *
    (isEvil ? EVIL_NOMINATE : 1) *
    Math.pow(NOMINATE_TIRED, today);
  if (mayor) odds *= MAYOR;
  if (vortox && call === "lastCall") odds *= VORTOX_NOMINATE;
  if (random() >= chance(odds)) return null;
  const others = nominees.filter((name) => name !== me.name);
  if (!isEvil && virgin && others.includes(virgin) && random() < VIRGIN) {
    return virgin;
  }
  const away = others.filter((name) => !me.teammates.includes(name));
  return pickOne(away.length ? away : others, random);
};

/**
 * A Saint about to be executed nominates someone else to get off the
 * block: whom (a name), or null. condemned: condemnedOf().
 */
export const saintEscape = (
  me,
  { condemned, nominees, random = Math.random },
) => {
  if (condemned !== me.name || me.alignment !== "good") return null;
  if (me.role.id !== "saint") return null;
  return pickOne(
    nominees.filter((name) => name !== me.name),
    random,
  );
};

/**
 * Do they raise their hand? nominee: a name; dead: the vote costs them
 * their ghost vote; mayor: isMayorStandoff(); vortox: no execution today
 * loses the game.
 */
export const votesFor = (
  me,
  {
    nominee,
    dead = false,
    mayor = false,
    vortox = false,
    traits = PERSONALITIES.normal,
    random = Math.random,
  },
) => {
  if (nominee === me.name) return false;
  const isEvil = me.alignment === "evil";
  let odds = VOTE_YES * traits.vote * (isEvil ? EVIL_VOTE : 1);
  if (isEvil && me.teammates.includes(nominee)) odds = EVIL_TEAMMATE;
  if (dead) odds *= GHOST;
  if (mayor) odds *= MAYOR;
  if (vortox) odds *= VORTOX_VOTE;
  return random() < chance(odds);
};

// alive players other than themselves
const othersOf = (me, alive) => alive.filter((name) => name !== me.name);

/** The Slayer shoots today? Whom (a name) or null. Once per game. */
export const slayerShot = (me, { alive, random = Math.random }) => {
  if (me.role.id !== "slayer" || random() >= SLAYER) return null;
  return pickOne(othersOf(me, alive), random);
};

/** The Gossip's public statement today: whom they say is the Demon. */
export const gossipStatement = (me, { alive, random = Math.random }) => {
  if (me.role.id !== "gossip" || random() >= GOSSIP) return null;
  return pickOne(othersOf(me, alive), random);
};

/** The Moonchild learns they died: the alive player they choose. */
export const moonchildChoice = (me, { alive, random = Math.random }) =>
  me.role.id === "moonchild" ? pickOne(othersOf(me, alive), random) : null;

/** The Klutz learns they died: the alive player they choose. */
export const klutzChoice = (me, { alive, random = Math.random }) =>
  me.role.id === "klutz" ? pickOne(othersOf(me, alive), random) : null;

/**
 * The Juggler's guesses on their first day: [{ name, roleId }] or null.
 * Two to five other players, each with a character of the script.
 */
export const jugglerGuesses = (
  me,
  { alive, scriptRoles, random = Math.random },
) => {
  if (me.role.id !== "juggler") return null;
  const others = othersOf(me, alive);
  const roles = scriptRoles.filter(({ id }) => id !== me.role.id);
  if (!others.length || !roles.length) return null;
  const count = Math.min(2 + Math.floor(random() * (JUGGLES - 1)), JUGGLES);
  const guesses = [];
  const left = [...others];
  while (guesses.length < count && left.length) {
    const name = left.splice(Math.floor(random() * left.length), 1)[0];
    guesses.push({ name, roleId: pickOne(roles, random).id });
  }
  return guesses;
};

/** The Artist's one question today ("is X the Demon?"): a name or null. */
export const artistQuestion = (me, { alive, random = Math.random }) => {
  if (me.role.id !== "artist" || random() >= ARTIST) return null;
  return pickOne(othersOf(me, alive), random);
};

/**
 * The character the Cerenovus made them mad about, from these cards (the
 * ones from last night): a card showing the Cerenovus and another
 * character. A role ID or null.
 */
export const madnessIn = (cards) => {
  let mad = null;
  cards.forEach(({ card }) => {
    if (!card) return;
    const roles = partsOf(card)
      .filter(({ phrase }) => phrase !== "notInPlay")
      .flatMap(({ roles }) => roles);
    if (!roles.includes("cerenovus")) return;
    const other = roles.find((id) => id !== "cerenovus");
    if (other) mad = other;
  });
  return mad;
};

/**
 * Made mad by the Harpy: the player they must be mad is evil (a name), from
 * the cards that show the Harpy and a player, or null. The last one wins.
 */
export const harpyMadnessIn = (cards) => {
  let target = null;
  cards.forEach(({ card }) => {
    if (!card) return;
    const parts = partsOf(card).filter(({ phrase }) => phrase !== "notInPlay");
    if (!parts.some(({ roles }) => roles.includes("harpy"))) return;
    const players = parts.flatMap(({ players }) => players);
    if (players.length) target = players[0];
  });
  return target;
};
