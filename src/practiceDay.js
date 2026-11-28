/**
 * Practice game, by day: what the made-up players think of each other, what
 * they say in the town square, whom they nominate and how they vote. Like
 * src/practiceBrain.js, from what each one knows and nothing more, and kept
 * apart from Vue and the store.
 *
 * Suspicion: a number per player, from a hunch rolled each morning (0 to 0.8)
 * plus what the storyteller told them at night (a "yes" from the Fortune
 * Teller, the Empath's number, "one of these two is the Poisoner") and what
 * others claimed (someone claiming their own character). Around 1 they
 * would nominate or vote, from 2 they are fairly sure. The hunch lasts the
 * game and drifts a little each morning; the good also read the votes (who
 * held back on a likely evil player, who piled on a trusted one).
 *
 * The evil players know who is on their side only from their cards. They
 * push on good players the town already doubts and protect their teammates,
 * but now and then vote or nominate one of them to look good.
 *
 * Sects & Violets: the Juggler guesses on their first day, the Savant visits
 * the storyteller each day, the Artist asks one question, the Klutz chooses
 * when they learn they died, a player the Cerenovus made mad claims that
 * character the next day, the Mutant never claims an Outsider. With the
 * Vortox on the script the good want an execution every day.
 */

import { partsOf } from "./cards";
import { PERSONALITIES } from "./practicePersonality";

// the biggest morning hunch about someone, with nothing else to go on
const HUNCH = 0.8;
// how sure they need to be to nominate, when nominations open and on the
// storyteller's second and last call
export const NOMINATE_AT = {
  nominationsOpen: 1,
  secondCall: 0.9,
  lastCall: 0.75,
};
// with someone already about to die, they need to be this much surer
const BLOCK_EXTRA = 0.5;
// an evil player votes for (or nominates) a teammate to look good
export const SACRIFICE = 0.15;
// an evil player raises a hand against a good one: this often, plus up
// to EVIL_FOLLOW when the town already doubts them (they vote like the
// town, so they don't stand out, nor pile on everyone)
const EVIL_YES = 0.3;
const EVIL_FOLLOW = 0.4;
// how sure a good player needs to be to raise a hand
const VOTE_AT = 1.1;
// a dead player spends their only vote only when this sure
const GHOST_SURE = 2;
// the Slayer shoots once they are this sure, or at random from day 3
const SLAYER_SURE = 2;
// on a careful day (isCarefulDay) the good only execute when this sure
const CAREFUL_SURE = 2.5;
// with the Vortox on the script and nobody about to die: no execution today
// loses the game, so on the last call they nominate and vote much sooner
export const VORTOX_NOMINATE = 0.3;
const VORTOX_VOTE = 0.6;
// the Artist asks once they doubt someone this much (or now and then from
// day 3)
const ARTIST_SURE = 1.2;
// the Juggler: up to this many guesses
const JUGGLES = 5;

const GOOD_TEAMS = ["townsfolk", "outsider"];
const EVIL_TEAMS = ["minion", "demon"];

/**
 * Three players alive, one of them claimed the Mayor: no execution wins
 * for the good (if the Mayor is real), so they hold back.
 * players: [{ name, isDead }]; claims: name -> role ID.
 */
export const isMayorStandoff = (players, claims) => {
  const alive = players.filter(({ isDead }) => !isDead);
  return (
    alive.length === 3 && alive.some(({ name }) => claims[name] === "mayor")
  );
};

/**
 * A day when the good hold back and only execute when very sure: the
 * Mayor's standoff, or 4 alive (a wrong execution leaves 3, the Demon kills
 * at night and 2 are left: the evil win). players: [{ name, isDead }].
 */
export const isCarefulDay = (players, claims) =>
  isMayorStandoff(players, claims) ||
  players.filter(({ isDead }) => !isDead).length === 4;

/**
 * How much the evil want a good character out of the way once it is
 * claimed, 0 to 1: the ones who learn something every night first (a
 * Fortune Teller, an Empath), then those who protect or hunt; whoever
 * already told all they learn on the first night, hardly. Below 0: the
 * Demon would rather not kill them (the Ravenkeeper and the Sage learn
 * something when they die).
 */
export const THREATS = {
  fortuneteller: 1,
  empath: 1,
  dreamer: 0.9,
  undertaker: 0.8,
  savant: 0.8,
  flowergirl: 0.7,
  towncrier: 0.7,
  oracle: 0.6,
  chambermaid: 0.6,
  exorcist: 0.6,
  slayer: 0.6,
  mathematician: 0.5,
  monk: 0.5,
  seamstress: 0.4,
  innkeeper: 0.4,
  juggler: 0.3,
  artist: 0.3,
  ravenkeeper: -0.6,
  sage: -0.6,
};
// a good player with such a character hides it on the first day more
// often, the more they think it through (their logic)
const EXPOSED = 0.7;
const EXPOSED_HIDES = 0.35;

/**
 * How likely a good player keeps their character to themselves on the
 * first day: their personality's hides, more with a character the Demon
 * would kill first (see THREATS).
 */
export const hidingChance = (roleId, traits = PERSONALITIES.normal) =>
  Math.min(
    0.9,
    (traits.hides || 0) +
      ((THREATS[roleId] || 0) >= EXPOSED ? EXPOSED_HIDES * traits.logic : 0),
  );

const add = (scores, name, amount) => {
  if (name in scores) scores[name] += amount;
};

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

/** One of the list at random, or null when it is empty. */
export const pickOne = (list, random = Math.random) =>
  list.length ? list[Math.floor(random() * list.length)] : null;

/**
 * The name they doubt most (the highest score), or the one they trust most
 * (the lowest), the first of the list on a tie; null when none.
 */
export const mostDoubted = (names, scores) =>
  [...names].sort((a, b) => (scores[b] || 0) - (scores[a] || 0))[0] || null;
export const mostTrusted = (names, scores) =>
  [...names].sort((a, b) => (scores[a] || 0) - (scores[b] || 0))[0] || null;

// what one source can move someone's suspicion, at most: their own night
// info (the Empath's numbers night after night don't add up for ever)...
const OWN_INFO = [-3, 4.5];
// ...and what they heard in the town square
const HEARD_INFO = [-2.5, 3.5];
// someone they doubt this little is someone they trust (their info and a
// pair they appear in)
const TRUSTED = -0.8;
// a claimed Virgin whose first nominator was executed at once: she is the
// Virgin, sober and healthy, and so a Townsfolk. Her nominator registered
// as a Townsfolk (one, or a Spy)
const PROVEN_VIRGIN = -3;
const PROVEN_NOMINATOR = -1.5;

/**
 * A new morning hunch about everyone else: name -> 0..size (the
 * personality's hunch).
 */
export const rollHunches = (
  me,
  players,
  random = Math.random,
  size = HUNCH,
) => {
  const hunches = {};
  players.forEach(({ name }) => {
    if (name !== me.name) hunches[name] = random() * size;
  });
  return hunches;
};

// how much of a hunch changes each morning (the rest stays from the day
// before, so a doubt builds up instead of being rolled again)
const HUNCH_DRIFT = 0.3;

/**
 * This morning's hunch about everyone else, from yesterday's (before:
 * name -> hunch, or none on the first day): each moves HUNCH_DRIFT of the
 * way to a new roll. Stays between 0 and size.
 */
export const driftHunches = (
  me,
  players,
  before,
  random = Math.random,
  size = HUNCH,
) => {
  const fresh = rollHunches(me, players, random, size);
  if (!before) return fresh;
  Object.keys(fresh).forEach((name) => {
    if (name in before) {
      fresh[name] = before[name] + (fresh[name] - before[name]) * HUNCH_DRIFT;
    }
  });
  return fresh;
};

/**
 * The lines of night info a player has, ready to be read (their own, or
 * what someone said in the town square): [{ phrase, players, roles,
 * number, answer, about, neighbours }]. `about`: the players they had
 * chosen (a Fortune Teller's yes or no is about them); `neighbours`: their
 * alive neighbours when they got it (the Empath's number is about them).
 *
 * cards: [{ card, choice, at }]; seatsAt(at): the seats as they were then.
 *
 * What they can tell from the night itself: an Exorcist (roleId) who chose
 * someone on a night nobody died (quietAt(at): no-one died the night of that
 * moment) has a line of their own, `quiet`, about that player: the Demon
 * didn't wake, so likely that one.
 */
export const infoOf = (
  name,
  cards,
  seatsAt,
  { roleId = null, quietAt } = {},
) => {
  let lastChoice = [];
  const lines = [];
  cards.forEach(({ card, choice, at }) => {
    if (!card) return;
    partsOf(card).forEach((part) => {
      if (SECRET.includes(part.phrase)) return;
      lines.push({
        ...part,
        about: lastChoice,
        neighbours: neighboursOf(name, seatsAt(at)),
        at,
      });
    });
    if (choice && choice.length) {
      lastChoice = choice;
      if (
        QUIET_NIGHT_ROLES.includes(roleId) &&
        choice[0] !== name &&
        quietAt &&
        quietAt(at)
      ) {
        lines.push({
          phrase: null,
          roles: [],
          players: [choice[0]],
          number: null,
          answer: null,
          alignment: null,
          quiet: true,
          about: [],
          neighbours: [],
          at,
        });
      }
    }
  });
  return lines;
};

// characters whose choice on a night nobody died says something (see infoOf)
const QUIET_NIGHT_ROLES = ["exorcist"];
// how much a quiet night counts against whoever they chose: a Demon the
// Exorcist chose doesn't wake that night (the wiki's "How to Run"). Not the
// Sailor: when they choose the Demon, the storyteller usually makes the
// Sailor the drunk one, so a quiet night says nothing about their choice
const QUIET_CHOSEN = { exorcist: 2.5 };

// lines only the evil team sees, never read as info about others
const SECRET = ["youAre", "thisIsTheDemon", "theseAreYourMinions", "notInPlay"];

/**
 * What one line of night info says about each player: name -> amount (more
 * is more suspicious). role: the character who learned it (the real one,
 * or the one claimed by whoever told it); self: who learned it; claims:
 * name -> role ID claimed; trusted(name): whoever reads it trusts them;
 * logic: how much they reason with it (the personality); evilReader: an
 * evil player shown a good one pushes them instead (the Evil Twin);
 * players: [{ name, isDead }] in seat order; scoreOf(name): what whoever
 * reads it thinks of them so far; dayVotes(at): the nominations of the
 * last day before that moment ([{ nominator, voters }], the Flowergirl's
 * and the Town Crier's day).
 */
export const evidenceOf = (
  line,
  {
    role,
    self,
    claims,
    roleById,
    trusted,
    logic,
    evilReader = false,
    players = [],
    scoreOf = () => 0,
    dayVotes = () => [],
  },
) => {
  const found = {};
  const put = (name, amount) => {
    if (name === self) return;
    found[name] = (found[name] || 0) + amount;
  };
  const hasNumber = line.number !== null && line.number !== undefined;
  // the Exorcist chose them and nobody died that night: likely the Demon
  if (line.quiet && QUIET_CHOSEN[role] && line.players.length === 1) {
    put(line.players[0], QUIET_CHOSEN[role]);
    return found;
  }
  // whoever they doubt most, if they doubt anyone (1 or more)
  const topDoubted = () => {
    let best = null;
    players.forEach(({ name }) => {
      if (name === self || scoreOf(name) < 1) return;
      if (best === null || scoreOf(name) > scoreOf(best)) best = name;
    });
    return best;
  };
  // "Carl: Evil" on a line of its own: as if shown an evil character
  if (
    line.alignment &&
    line.players.length === 1 &&
    !line.roles.length &&
    !evilReader
  ) {
    put(line.players[0], line.alignment === "evil" ? 2.5 : -2);
  }
  // the Chef: pairs of evil neighbours. 0: whoever they doubt most has no
  // evil neighbour; more: their neighbours are a little suspicious
  if (role === "chef" && hasNumber && !line.players.length) {
    const top = topDoubted();
    if (top) {
      neighboursOf(top, players).forEach((name) =>
        put(name, line.number ? 0.4 * Math.min(line.number, 2) : -0.3),
      );
    }
    return found;
  }
  // the Clockmaker: steps from the Demon to the nearest Minion. Those that
  // far from whoever they doubt most are a little suspicious
  if (role === "clockmaker" && hasNumber && !line.players.length) {
    const top = topDoubted();
    const seat = players.findIndex(({ name }) => name === top);
    if (top && line.number > 0 && seat >= 0) {
      [1, -1].forEach((step) => {
        const other =
          players[
            (((seat + step * line.number) % players.length) + players.length) %
              players.length
          ];
        if (other && other.name !== top) put(other.name, 0.5);
      });
    }
    return found;
  }
  // the Oracle: how many dead players are evil
  if (role === "oracle" && hasNumber && !line.players.length) {
    players
      .filter(({ name, isDead }) => isDead && name !== self)
      .forEach(({ name }) => {
        if (!line.number) put(name, -0.8);
        else if (scoreOf(name) >= 0.5) {
          put(name, 0.4 * Math.min(line.number, 3));
        }
      });
    return found;
  }
  // the Flowergirl (did the Demon vote?) and the Town Crier (did a Minion
  // nominate?) about the last day: those who voted, or nominated
  if (
    (role === "flowergirl" || role === "towncrier") &&
    line.answer &&
    !line.players.length
  ) {
    const votes = dayVotes(line.at);
    const names = [
      ...new Set(
        role === "flowergirl"
          ? votes.flatMap(({ voters }) => voters)
          : votes.map(({ nominator }) => nominator),
      ),
    ];
    const amount =
      line.answer === "yes" ? Math.min(0.6, 2 / (names.length || 1)) : -0.3;
    names.forEach((name) => put(name, amount));
    return found;
  }
  // the Mathematician's number is about everyone's info (see heardBy)
  if (role === "mathematician" && hasNumber && !line.players.length) {
    return found;
  }
  const teams = line.roles.map((id) => (roleById(id) || {}).team);
  const isGood = (team) => GOOD_TEAMS.includes(team);
  const isEvil = (team) => EVIL_TEAMS.includes(team);
  const about = line.players.length ? line.players : line.about || [];
  // the Dreamer: 1 good and 1 evil character, one of them true
  // what they claimed is the good one: likely true; neither: they lie
  if (role === "dreamer" && teams.some(isGood) && teams.some(isEvil)) {
    about.forEach((name) => {
      const claimed = claims[name];
      const goodShown = line.roles.filter(
        (id, index) => isGood(teams[index]) && id === claimed,
      );
      if (goodShown.length) put(name, -0.6 * (0.5 + logic));
      else if (claimed) put(name, 1 + logic);
      else put(name, 1);
    });
    return found;
  }
  // the Sage: the Demon is one of these two
  if (role === "sage" && line.players.length === 2 && !teams.length) {
    line.players.forEach((name) => put(name, 1.75));
    return found;
  }
  // the Seamstress: "no", the two are not on the same side
  // "yes", the same side: one they trust vouches for the other
  if (role === "seamstress" && line.answer && about.length === 2) {
    if (line.answer === "no") about.forEach((name) => put(name, 1));
    else {
      const sure = about.filter((name) => name === self || trusted(name));
      if (sure.length === 1 && logic >= 0.5) {
        put(
          about.find((name) => !sure.includes(name)),
          -1,
        );
      }
    }
    return found;
  }
  if (line.players.length && teams.length && teams.every(Boolean)) {
    const shown = line.players;
    if (teams.some(isEvil)) {
      // "one of these is the Poisoner": all on the other one if they trust
      // one of them
      const sure = shown.filter((name) => trusted(name));
      if (shown.length === 2 && sure.length === 1 && logic >= 0.5) {
        put(
          shown.find((name) => !sure.includes(name)),
          2.5,
        );
      } else {
        shown.forEach((name) => put(name, 2.5 / shown.length + 0.5));
      }
    } else if (shown.length === 1) {
      // one good player shown alone (the Grandmother's grandchild) is
      // trusted for sure; an evil player shown a good one (the Evil Twin's
      // twin) pushes them
      put(shown[0], evilReader ? 2 : -2);
    } else {
      // "one of these is the Chef": the one who claimed it is almost sure,
      // someone else claiming it lies (or is the Spy)
      const roleId = line.roles[0];
      const claimants = Object.keys(claims).filter(
        (name) => claims[name] === roleId && name !== self,
      );
      const inside = claimants.filter((name) => shown.includes(name));
      if (inside.length === 1) {
        put(inside[0], -(1 + 1.5 * logic));
      } else {
        shown.forEach((name) => put(name, -0.5));
      }
      claimants
        .filter((name) => !shown.includes(name))
        .forEach((name) => put(name, 1.5 * logic));
    }
  }
  // a yes or no about the players they chose (the Fortune Teller): a "yes"
  // with one they trust (or themselves) is all on the other
  if (line.answer && about.length) {
    if (line.answer === "yes") {
      const sure = about.filter((name) => name === self || trusted(name));
      const rest = about.filter((name) => !sure.includes(name));
      const all = sure.length && rest.length && logic >= 0.5;
      rest.forEach((name) => put(name, all ? 3 : 2));
    } else {
      about.forEach((name) => put(name, -1));
    }
  }
  // the Empath's number about their alive neighbours that night
  if (hasNumber && role === "empath" && line.neighbours) {
    const near = line.neighbours;
    if (!line.number) near.forEach((name) => put(name, -1.5));
    else {
      const sure = near.filter((name) => trusted(name));
      if (line.number === 1 && sure.length === 1 && logic >= 0.5) {
        put(
          near.find((name) => !sure.includes(name)),
          2.4,
        );
      } else near.forEach((name) => put(name, line.number * 1.2));
    }
  }
  // the Librarian's 0: no Outsiders in play, whoever claims one lies
  if (hasNumber && !line.number && role === "librarian") {
    Object.keys(claims).forEach((name) => {
      if ((roleById(claims[name]) || {}).team === "outsider") {
        put(name, 1.5 * logic);
      }
    });
  }
  return found;
};

/**
 * What everyone said they learned in the town square (statements: [{
 * speaker, roleId, lines }]), as heard by `me`: name -> amount. Each one
 * counts as much as they believe the speaker (their trust, less the more
 * they doubt them). Info pointing at them, a good player, makes them doubt
 * whoever said it.
 */
const heardBy = (me, statements, base, context) => {
  const {
    traits,
    claims,
    roleById,
    players,
    dayVotes,
    accusations = [],
    convictionOf = () => 1,
    provenGood = [],
  } = context;
  const heard = {};
  // how much they believe a speaker: their trust, less the more they doubt
  // them, more the more convincing the speaker is
  const beliefIn = (speaker) =>
    traits.trust *
    clamp(1 - base[speaker] / 2, 0, 1.2) *
    convictionOf(speaker) *
    (provenGood.includes(speaker) ? DEAD_BELIEVED : 1);
  // all that each one told, read together (their Empath numbers night
  // after night are one reading each)
  const told = {};
  statements.forEach(({ speaker, roleId, lines }) => {
    if (speaker === me.name || !(speaker in base)) return;
    if (!told[speaker] || told[speaker].roleId !== roleId) {
      told[speaker] = { roleId, lines: [] };
    }
    told[speaker].lines.push(...lines);
  });
  // a believed Mathematician says some abilities went wrong last night:
  // everyone's info counts a little less; and more so for a careful
  // listener when the script can poison or make drunk
  const doubt =
    (1 - misfiresHeard(me, statements, base)) *
    (1 - 0.5 * (traits.doubts || 0) * (context.risk || 0));
  Object.entries(told).forEach(([speaker, { roleId, lines }]) => {
    const belief = beliefIn(speaker) * doubt;
    const found = readAll(lines, {
      role: roleId,
      self: speaker,
      claims,
      roleById,
      trusted: (name) => name === me.name || (base[name] || 0) < TRUSTED,
      logic: traits.logic,
      players,
      scoreOf: (name) => (name === me.name ? -5 : base[name] || 0),
      dayVotes,
    });
    Object.entries(found).forEach(([name, amount]) => {
      // "you are evil", to a good player, or about someone the Demon
      // killed since: the speaker lies or is wrong
      const wrong =
        me.alignment === "good" &&
        (name === me.name || provenGood.includes(name));
      if (wrong && amount > 0.5) {
        heard[speaker] = (heard[speaker] || 0) + 0.6 + 0.6 * traits.logic;
      }
      if (name === me.name) return;
      heard[name] = (heard[name] || 0) + amount * belief;
    });
  });
  // "I suspect X" with no reason given: each one's latest, and only from a
  // very convincing speaker. It moves the trusting and the novices a
  // little, the careful ones (strategists, veterans) hardly or not at all
  const gullible =
    clamp((traits.trust - 0.4) / 0.55, 0, 1) * (1 - 0.5 * traits.logic);
  const latest = {};
  accusations.forEach(({ speaker, name }) => (latest[speaker] = name));
  Object.entries(latest).forEach(([speaker, name]) => {
    if (speaker === me.name || !(speaker in base)) return;
    if (convictionOf(speaker) < CONVINCING) return;
    if (name === me.name) {
      // a good player accused: the accuser is wrong, or lies
      if (me.alignment === "good") {
        heard[speaker] = (heard[speaker] || 0) + 0.2;
      }
      return;
    }
    heard[name] =
      (heard[name] || 0) +
      ACCUSATION * clamp(1 - base[speaker] / 2, 0, 1.2) * gullible;
  });
  return heard;
};

/**
 * A believed Mathematician said some abilities went wrong (their highest
 * number): how much less info counts, 0 to 0.3.
 */
const misfiresHeard = (me, statements, base) => {
  const numbers = statements
    .filter(
      ({ speaker, roleId }) =>
        roleId === "mathematician" &&
        speaker !== me.name &&
        speaker in base &&
        (base[speaker] || 0) < 1,
    )
    .flatMap(({ lines }) => lines.map(({ number }) => number || 0));
  return 0.1 * Math.min(Math.max(0, ...numbers), 3);
};

// characters that can make a good player's info wrong (poisoned, drunk, or
// the Vortox's false info), and how much each one on the script makes a
// careful player doubt. The Drunk and the Marionette are never dealt here
const DROISONERS = {
  poisoner: 0.35,
  widow: 0.3,
  nodashii: 0.25,
  pukka: 0.25,
  vigormortis: 0.15,
  vortox: 0.5,
  sailor: 0.1,
  innkeeper: 0.1,
  courtier: 0.1,
  minstrel: 0.1,
  philosopher: 0.05,
  goon: 0.05,
  sweetheart: 0.05,
};

/** How likely the script makes info wrong: 0 to 0.6 (role IDs). */
export const scriptRisk = (script = []) =>
  Math.min(
    0.6,
    script.reduce((sum, id) => sum + (DROISONERS[id] || 0), 0),
  );

// at most, how much of their own info a good player sets aside
const MAX_DOUBT = 0.6;
// what one clash between their info and what others told adds, and how
// much the others' info must say against theirs to count as one
const CLASH = 0.2;
const HEARD_CLASH = 0.6;

// what someone the Demon killed at night said counts this much more: they
// were good, so their info was true (unless poisoned)
const DEAD_BELIEVED = 1.6;

// how much one "I suspect X" counts, at most (a very gullible listener)
const ACCUSATION = 0.15;
// only a speaker this convincing (convictionFactor of 8 or more) sways
// anyone with a bare "I suspect X"
const CONVINCING = 1.25;

/**
 * All the lines of one player's info read together: name -> amount. The
 * Empath's numbers are averaged over the nights each player sat next to
 * them, not added up (a "1" three nights running is the same "1").
 */
const readAll = (lines, context) => {
  const total = {};
  const readings = {};
  lines.forEach((line) => {
    const found = evidenceOf(line, context);
    const nightly =
      context.role === "empath" &&
      line.number !== null &&
      line.number !== undefined;
    Object.entries(found).forEach(([name, amount]) => {
      if (nightly) (readings[name] = readings[name] || []).push(amount);
      else total[name] = (total[name] || 0) + amount;
    });
  });
  Object.entries(readings).forEach(([name, list]) => {
    const mean = list.reduce((sum, amount) => sum + amount, 0) / list.length;
    total[name] = (total[name] || 0) + mean;
  });
  return total;
};

/**
 * What the claims in the town square say, to `me`: name -> amount. Someone
 * claiming their own character lies; two others claiming the same one,
 * one of them lies (how much it counts: the personality's logic); a
 * claimed Saint is left alone; from day 2 someone alive who never said
 * what they are is a little suspicious (the personality's quiet), and on
 * the first day whoever said they'd rather not say it yet (hidden: names).
 */
const claimsSay = (
  me,
  { claims, players, traits, day, hidden = [], convictionOf = () => 1 },
) => {
  const said = {};
  const put = (name, amount) => (said[name] = (said[name] || 0) + amount);
  const good = me.alignment !== "evil";
  const byRole = {};
  Object.entries(claims).forEach(([name, roleId]) => {
    if (name === me.name) return;
    (byRole[roleId] = byRole[roleId] || []).push(name);
    if (good && roleId === me.role.id) put(name, 3);
    if (good && roleId === "saint") put(name, -1.2);
  });
  const alive = players.filter(({ isDead }) => !isDead).map(({ name }) => name);
  Object.values(byRole).forEach((names) => {
    const living = names.filter((name) => alive.includes(name));
    if (living.length < 2) return;
    // the less convincing one is doubted more
    living.forEach((name) =>
      put(name, (0.4 + 1.2 * traits.logic) * (2 - convictionOf(name))),
    );
  });
  if (day >= 2 && traits.quiet) {
    alive
      .filter((name) => name !== me.name && !claims[name])
      .forEach((name) => put(name, traits.quiet));
  } else if (traits.quiet) {
    // the first day: only whoever said they'd rather not say it yet
    alive
      .filter(
        (name) => name !== me.name && !claims[name] && hidden.includes(name),
      )
      .forEach((name) => put(name, traits.quiet));
  }
  return said;
};

// reading the votes: a nominee they doubt this much was likely evil...
const VOTE_SURE = 1.5;
// ...and whoever kept their hand down on them, alive, is a little more
// doubted (the evil rarely vote on a teammate), whoever raised it a little
// less; whoever voted on someone they trust is a little more doubted
const HELD_BACK = 0.2;
const JOINED = -0.1;
const PILED_ON = 0.25;
// what the votes can move someone's suspicion, at most
const VOTES_SAY = [-0.5, 1.2];

/**
 * What the votes so far say, to a good player who thinks them through:
 * name -> amount. pastVotes: every nomination of the game ([{ nominee,
 * nominator, voters }], names); scores: what they think so far; the more
 * logic, the more it counts. A vote on themselves, or on someone the Demon
 * killed since (provenGood: names), counts as one on someone trusted, and
 * whoever nominated them is doubted too.
 */
export const votesSay = (
  me,
  pastVotes,
  scores,
  players,
  traits,
  provenGood = [],
) => {
  const said = {};
  const put = (name, amount) => {
    if (name === me.name) return;
    said[name] = (said[name] || 0) + amount;
  };
  const weight = 0.3 + 0.7 * traits.logic;
  const alive = players.filter(({ isDead }) => !isDead).map(({ name }) => name);
  pastVotes.forEach(({ nominee, nominator, voters }) => {
    const sure = nominee === me.name || provenGood.includes(nominee);
    const doubt = sure ? -5 : scores[nominee];
    if (doubt === undefined) return;
    if (doubt >= VOTE_SURE) {
      alive
        .filter((name) => name !== nominee)
        .forEach((name) =>
          put(name, (voters.includes(name) ? JOINED : HELD_BACK) * weight),
        );
    } else if (doubt <= TRUSTED) {
      voters
        .filter((name) => name !== nominee)
        .forEach((name) => put(name, PILED_ON * weight));
      if (sure && nominator) put(nominator, PILED_ON * weight);
    }
  });
  Object.keys(said).forEach(
    (name) => (said[name] = clamp(said[name], ...VOTES_SAY)),
  );
  return said;
};

/**
 * What a made-up player thinks of the others: name -> suspicion. Around 1
 * they would nominate or vote, from 2 they are fairly sure.
 *
 * me: from knowledgeOf (practiceBrain.js); cards: [{ card, choice, at }]
 * sent to them, oldest first; players: [{ name, isDead }] in seat order;
 * hunches: from rollHunches; claims: name -> role ID claimed in the town
 * square; statements: what others said they learned ([{ speaker, roleId,
 * lines }], lines from infoOf); traits: their personality
 * (practicePersonality.js); seatsAt(at): the seats when a card came (who
 * was alive); day: the day it is; roleById(id): a character;
 * accusations: who said "I suspect X" ([{ speaker, name }]); hidden: who
 * said on the first day they'd rather not say what they are (names);
 * convictionOf(name): how convincing someone is (practicePersonality.js's
 * convictionFactor, 1 on average); dayVotes(at): see evidenceOf;
 * virginKills: a claimed Virgin's nominator executed at once ([{ virgin,
 * nominator }]), nobody doubts either of them after that;
 * pastVotes: every nomination of the game so far ([{ nominee, voters }]),
 * read by the good (votesSay); executed: who was executed by day (names;
 * the other dead were killed at night, so good).
 */
export const suspicionsOf = (me, context) => thinkOf(me, context).scores;

/**
 * Like suspicionsOf, and how much of their own night info they set aside
 * because they may be poisoned or drunk: { scores, doubt, why }. doubt: 0
 * to 0.6 (their personality's doubts, times how likely it is); why:
 * "clash" (their info goes against what others told), "script" (the
 * script has characters that do it) or null. script: the role IDs on the
 * script.
 */
export const thinkOf = (
  me,
  {
    script = [],
    cards,
    players,
    hunches,
    claims,
    roleById,
    statements = [],
    traits = PERSONALITIES.normal,
    seatsAt = () => players,
    day = 1,
    accusations = [],
    hidden = [],
    convictionOf = () => 1,
    dayVotes = () => [],
    virginKills = [],
    pastVotes = [],
    executed = [],
    quietAt = null,
  },
) => {
  // killed at night (dead, not executed): good, as far as anyone can tell
  const provenGood = players
    .filter(({ name, isDead }) => isDead && !executed.includes(name))
    .map(({ name }) => name);
  const scores = {};
  // the Virgin's ability went off: both are what they look like, whatever
  // else they hear (applied before reading info, so they are believed, and
  // again at the end)
  const proven = () =>
    virginKills.forEach(({ virgin, nominator }) => {
      if (virgin in scores) {
        scores[virgin] = Math.min(scores[virgin], PROVEN_VIRGIN);
      }
      if (nominator in scores) {
        scores[nominator] = Math.min(scores[nominator], PROVEN_NOMINATOR);
      }
    });
  players.forEach(({ name, isDead }) => {
    if (name === me.name) return;
    // killed at night: most likely good
    scores[name] = (hunches[name] || 0) - (isDead ? 1 : 0);
  });
  // what the town square says about claims
  Object.entries(
    claimsSay(me, { claims, players, traits, day, hidden, convictionOf }),
  ).forEach(([name, amount]) => add(scores, name, amount));
  proven();
  // their own night info, read with what they trust so far
  const before = { ...scores };
  const own = readAll(
    infoOf(me.name, cards, seatsAt, { roleId: me.role.id, quietAt }),
    {
      role: me.role.id,
      self: me.name,
      claims,
      roleById,
      trusted: (name) => (before[name] || 0) < TRUSTED,
      logic: traits.logic,
      evilReader: me.alignment === "evil",
      players,
      scoreOf: (name) => before[name] || 0,
      dayVotes,
    },
  );
  const ownAdded = {};
  Object.entries(own).forEach(([name, amount]) => {
    ownAdded[name] = clamp(amount * traits.weight, ...OWN_INFO);
    add(scores, name, ownAdded[name]);
  });
  // what others said they learned, as much as they believe them
  const risk = scriptRisk(script);
  const base = { ...scores };
  const heard = heardBy(me, statements, base, {
    traits,
    claims,
    roleById,
    players,
    dayVotes,
    accusations,
    convictionOf,
    risk,
    provenGood,
  });
  Object.entries(heard).forEach(([name, amount]) =>
    add(scores, name, clamp(amount, ...HEARD_INFO)),
  );
  // a good player may be poisoned or drunk: the script can do it, their
  // info goes against what others told, or a believed Mathematician says
  // abilities went wrong. The careful ones (their doubts) set part of it
  // aside
  let doubt = 0;
  let why = null;
  if (me.alignment !== "evil" && Object.keys(ownAdded).length) {
    const clashes = Object.entries(ownAdded).filter(
      ([name, amount]) =>
        Math.abs(amount) >= 1 &&
        Math.abs(heard[name] || 0) >= HEARD_CLASH &&
        Math.sign(amount) !== Math.sign(heard[name]),
    ).length;
    const likely = risk + CLASH * clashes + misfiresHeard(me, statements, base);
    doubt = Math.min(MAX_DOUBT, (traits.doubts || 0) * likely);
    why = clashes ? "clash" : risk ? "script" : null;
    Object.entries(ownAdded).forEach(([name, amount]) =>
      add(scores, name, -amount * doubt),
    );
  }
  // the good: who held back on whom, and who piled on whom
  if (me.alignment !== "evil" && pastVotes.length) {
    const said = votesSay(
      me,
      pastVotes,
      { ...scores },
      players,
      traits,
      provenGood,
    );
    Object.entries(said).forEach(([name, amount]) => add(scores, name, amount));
  }
  // the good: the Demon is among whoever they haven't confirmed good
  if (me.alignment !== "evil") {
    Object.entries(
      eliminationSays(me, scores, {
        players,
        provenGood,
        virginKills,
        executed,
        traits,
      }),
    ).forEach(([name, amount]) => add(scores, name, amount));
  }
  proven();
  // evil: their teammates are never suspects
  me.teammates.forEach((name) => {
    if (name in scores) scores[name] = -5;
  });
  return { scores, doubt, why };
};

// confirmed good, as far as a good player can tell: this low a suspicion
const CONFIRMED = -1;

/**
 * Who a good player takes for confirmed good (names): killed at night, the
 * Virgin and their nominator when it went off, and whoever they trust this
 * much (CONFIRMED) from what they learned and heard.
 */
export const confirmedOf = (me, scores, provenGood = [], virginKills = []) => [
  ...new Set([
    ...provenGood,
    ...virginKills.flatMap(({ virgin, nominator }) => [virgin, nominator]),
    ...Object.keys(scores).filter(
      (name) => name !== me.name && scores[name] <= CONFIRMED,
    ),
  ]),
];

// how many evil players a game of this many has (the Demon and Minions)
export const evilCountOf = (count) =>
  1 + (count >= 13 ? 3 : count >= 10 ? 2 : 1);

// how much the Demon being among fewer unconfirmed players adds to each one,
// at most (times how much above the start of the game the odds are)
const ELIMINATION = 2.5;

/**
 * The Demon is alive and among whoever a good player hasn't confirmed:
 * name -> amount. The fewer they are, for as many evil as are left (all of
 * them, less the executed they doubted), the more each one is suspected,
 * for a thinking player (their logic).
 */
export const eliminationSays = (
  me,
  scores,
  { players, provenGood = [], virginKills = [], executed = [], traits },
) => {
  const confirmed = confirmedOf(me, scores, provenGood, virginKills);
  const pool = players
    .filter(
      ({ name, isDead }) =>
        !isDead && name !== me.name && !confirmed.includes(name),
    )
    .map(({ name }) => name);
  if (!pool.length || players.length < 2) return {};
  const evil = evilCountOf(players.length);
  const gone = executed.filter((name) => (scores[name] || 0) >= 1).length;
  const left = Math.max(1, evil - gone);
  const odds = Math.min(1, left / pool.length);
  const start = evil / (players.length - 1);
  const amount = ELIMINATION * (0.3 + 0.7 * traits.logic) * (odds - start);
  if (amount <= 0) return {};
  return Object.fromEntries(pool.map((name) => [name, amount]));
};

/**
 * What the town square says of each player: claims and what was told, as
 * heard by an ordinary good player with no info of their own nor hunches.
 * It is what the evil can read of the town (not what each one thinks in
 * private), and the mood the good follow when they nominate and vote.
 */
export const publicOpinion = (context) =>
  suspicionsOf(
    {
      name: null,
      alignment: "good",
      role: {},
      teammates: [],
    },
    {
      ...context,
      cards: [],
      hunches: {},
      traits: { ...PERSONALITIES.normal, quiet: 0.2 },
    },
  );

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
 * How much they want to nominate, and whom: { target, score, reason } or
 * null. reason: "info" (their night info points there), "sameClaim",
 * "hunch", "virgin" (a good player testing a claimed Virgin) or
 * "sacrifice" (evil nominating a teammate).
 *
 * nominees: names that can be nominated now; opinion: publicOpinion();
 * claims: name -> role ID; hasBlock: someone is already about to die;
 * careful: isCarefulDay(); traits: their personality (nerve: how sure they
 * need to be, follow: how much the town's mood counts, virgin: how likely
 * they test a claimed Virgin); day: the day it is; hunches: their gut
 * feelings today (a nomination by hunch doesn't say "my info"); tested:
 * claimed Virgins already nominated once (her ability is spent: nobody
 * tests her again).
 */
export const nominationOf = (
  me,
  scores,
  {
    nominees,
    opinion,
    claims,
    hasBlock,
    careful,
    traits = PERSONALITIES.normal,
    day = 1,
    hunches = {},
    tested = [],
    random = Math.random,
  },
) => {
  const options = nominees.filter((name) => name !== me.name);
  if (!options.length) return null;
  const extra = (hasBlock ? BLOCK_EXTRA : 0) + traits.nerve;
  // the good: only someone they are very sure of on a careful day
  const carefulExtra =
    careful && me.alignment !== "evil" ? CAREFUL_SURE - 1 : 0;
  if (me.alignment === "evil") {
    // the teammate the town doubts most, now and then
    const mate = mostDoubted(
      options.filter((name) => me.teammates.includes(name)),
      opinion,
    );
    if (mate && (opinion[mate] || 0) > 1.2 && random() < SACRIFICE) {
      return { target: mate, score: 2, reason: "sacrifice" };
    }
    const good = options.filter((name) => !me.teammates.includes(name));
    if (!good.length) return null;
    // where the town already looks, with their own hunch
    const ranked = good
      .map((name) => ({
        name,
        score:
          (opinion[name] || 0) * (0.4 + traits.follow) +
          (scores[name] || 0) * 0.5 +
          // a claimed Saint executed wins the game for them
          (claims[name] === "saint" ? 1 : 0),
      }))
      .sort((a, b) => b.score - a.score);
    return {
      target: ranked[0].name,
      score: ranked[0].score - extra,
      reason: "hunch",
    };
  }
  // a claimed Virgin, tested early by a Townsfolk: if the nominator is
  // executed at once, both are who they say
  const virgin = options.find(
    (name) =>
      claims[name] === "virgin" &&
      !tested.includes(name) &&
      (scores[name] || 0) < 1,
  );
  const townsfolk = !["virgin", "saint", "recluse"].includes(me.role.id);
  if (virgin && townsfolk && day <= 2 && !hasBlock && !careful) {
    if (random() < traits.virgin * 0.5) {
      return { target: virgin, score: 1.6, reason: "virgin" };
    }
  }
  const ranked = options
    .map((name) => ({
      name,
      score: (scores[name] || 0) + (opinion[name] || 0) * traits.follow,
    }))
    .sort((a, b) => b.score - a.score);
  const { name, score } = ranked[0];
  const reason =
    claims[name] && claims[name] === me.role.id
      ? "sameClaim"
      : (scores[name] || 0) - (hunches[name] || 0) > 1.2
        ? "info"
        : "hunch";
  return { target: name, score: score - extra - carefulExtra, reason };
};

/**
 * Why their own execution would lose the game for their team: "demon",
 * "saint" or "final" (a good player with 3 alive: 2 would be left), or
 * null. They know it from their character (their token or the last "You
 * are" card); alive: how many are alive.
 */
export const deathLoses = (me, alive) => {
  if (me.alignment === "evil" && me.role.team === "demon") return "demon";
  if (me.alignment === "good" && me.role.id === "saint") return "saint";
  if (me.alignment === "good" && alive === 3) return "final";
  return null;
};

/**
 * The one about to die today, if any: the name alone at the top of
 * votesToBeat (a tie means nobody is about to die).
 */
export const condemnedOf = (block) =>
  block && block.nominees.length === 1 ? block.nominees[0] : null;

/**
 * Someone about to die whose death loses the game for them tries to get
 * off the block: they nominate whoever the town doubts most (the one most
 * likely to tie or beat their vote), not a teammate they know of. Returns
 * { target, reason } (reason from deathLoses) or null.
 *
 * condemned: condemnedOf(); nominees: names that can be nominated now;
 * opinion: publicOpinion(); alive: how many are alive.
 */
export const escapeOf = (
  me,
  scores,
  { condemned, nominees, opinion, alive },
) => {
  if (condemned !== me.name) return null;
  const reason = deathLoses(me, alive);
  if (!reason) return null;
  const options = nominees.filter(
    (name) => name !== me.name && !me.teammates.includes(name),
  );
  if (!options.length) return null;
  const target = options
    .map((name) => ({
      name,
      score: (opinion[name] || 0) + (scores[name] || 0) * 0.3,
    }))
    .sort((a, b) => b.score - a.score)[0].name;
  return { target, reason };
};

/**
 * Do they want whoever is about to die swapped for anyone else? The
 * condemned themselves (if their death loses), the evil if it's the Demon
 * they know of, the good if it's a claimed Saint they believe, or anyone
 * they believe with 3 alive.
 */
export const wantsSwap = (me, scores, { condemned, claims, alive }) => {
  if (!condemned) return false;
  if (condemned === me.name) return !!deathLoses(me, alive);
  if (me.alignment === "evil") return me.demons.includes(condemned);
  const believed = (scores[condemned] || 0) < 1;
  return believed && (claims[condemned] === "saint" || alive === 3);
};

/**
 * Do they raise their hand? nominee and nominator are names; dead: they
 * would spend their ghost vote; opinion: publicOpinion(); mayor: the Mayor's
 * standoff; careful: isCarefulDay(); swap: they want
 * whoever is about to die off the block (wantsSwap); mustExecute: the
 * Vortox is on the script and nobody is about to die yet.
 */
export const votesFor = (
  me,
  scores,
  {
    nominee,
    nominator,
    dead,
    opinion,
    mayor,
    careful,
    swap,
    mustExecute = false,
    traits = PERSONALITIES.normal,
    random = Math.random,
  },
) => {
  if (nominator === me.name && !mayor) return true;
  if (nominee === me.name) return false;
  // anyone but the one about to die (see wantsSwap)
  if (swap) return true;
  // what the town heard is already in their own doubts: the mood counts
  // half here, or the whole town raises its hands together
  const score =
    (scores[nominee] || 0) + (opinion[nominee] || 0) * traits.follow * 0.5;
  if (me.alignment === "evil") {
    if (me.teammates.includes(nominee)) return random() < SACRIFICE;
    if (dead) return random() < 0.15;
    // a good player the whole town trusts (a proven Virgin): a hand up
    // would give them away
    if ((opinion[nominee] || 0) <= PROVEN_VIRGIN) return random() < SACRIFICE;
    return (
      random() <
      EVIL_YES +
        traits.eager +
        Math.min(Math.max(opinion[nominee] || 0, 0), 1) * EVIL_FOLLOW
    );
  }
  // as likely to tip them one way as the other
  const luck = (random() * 2 - 1) * traits.noise;
  if (mustExecute && !dead) return score + luck >= VORTOX_VOTE;
  if (careful) return score >= CAREFUL_SURE;
  if (dead) return score >= GHOST_SURE;
  return score + luck >= VOTE_AT - traits.eager;
};

/**
 * The character they say they are: their own if good; if evil, one of the
 * characters "not in play" they were given, or else a Townsfolk of the
 * script nobody claimed yet (a good Mutant too). Mad about a character
 * (mad, a role ID): that one. Returns a role ID or null.
 */
export const claimFor = (
  me,
  {
    scriptRoles,
    claims,
    mad = null,
    traits = PERSONALITIES.normal,
    random = Math.random,
  },
) => {
  // mad about a character (the Cerenovus): they claim it, or might die
  if (mad) return mad;
  // the Mutant can't say they are an Outsider: they claim a Townsfolk
  const mutant = me.alignment !== "evil" && me.role.id === "mutant";
  if (me.alignment !== "evil" && !mutant) return me.role.id || null;
  const taken = Object.values(claims);
  // a careless bluff: a Townsfolk someone not on their side already claimed
  if (!mutant && random() < traits.slips) {
    const clash = Object.entries(claims)
      .filter(
        ([name, id]) =>
          name !== me.name &&
          !me.teammates.includes(name) &&
          scriptRoles.some(
            (role) => role.id === id && role.team === "townsfolk",
          ),
      )
      .map(([, id]) => id);
    if (clash.length) return pickOne(clash, random);
  }
  const bluffs = mutant ? [] : me.bluffs.filter((id) => !taken.includes(id));
  if (bluffs.length) return pickOne(bluffs, random);
  const free = scriptRoles.filter(
    ({ id, team }) =>
      team === "townsfolk" && id !== me.role.id && !taken.includes(id),
  );
  const picked = pickOne(free, random);
  return picked ? picked.id : null;
};

// characters whose made-up info is only told on the first day (they learn
// it on the first night), those who tell it every day, and those who tell it
// once (the Seamstress)
const FIRST_NIGHT_INFO = [
  "washerwoman",
  "librarian",
  "investigator",
  "chef",
  "grandmother",
  "clockmaker",
];
const NIGHTLY_INFO = [
  "empath",
  "fortuneteller",
  "undertaker",
  "chambermaid",
  "dreamer",
  "mathematician",
  "flowergirl",
  "towncrier",
  "oracle",
];
const ONCE_INFO = ["seamstress"];
// info learned only from the second night (about the day before, the dead)
const FROM_NIGHT_2 = ["undertaker", "flowergirl", "towncrier", "oracle"];

/** The characters an evil player could make up info for. */
export const FAKED_INFO = [...FIRST_NIGHT_INFO, ...NIGHTLY_INFO, ...ONCE_INFO];

/**
 * The night info an evil player makes up for the character they claimed,
 * so their bluff sounds like a real one: lines like those of infoOf (the
 * same shape a card has), or null when they tell nothing. How bold it is
 * comes from their personality's lies:
 * - Washerwoman: one of their teammates or a good player is the character
 *   the teammate claimed (covering them), else two players and a character
 *   one of them claimed.
 * - Librarian: 0, or two players and an Outsider.
 * - Investigator: two good players and a Minion of the script; a bold one
 *   names whoever the town trusts most.
 * - Chef: 0 or 1. Clockmaker: a small number (1 to 3).
 * - Empath: 0 when a teammate sits next to them, else 1 when bold.
 * - Fortune Teller: "no" about a teammate and someone (covering them), or
 *   "yes" about two good players when bold.
 * - Grandmother: a teammate as the grandchild, with the character they
 *   claimed (covering them), or a good player with theirs.
 * - Undertaker: the character of whoever was executed the day before: a
 *   teammate's claim (covering them), the real claim, or a Minion of the
 *   script when bold (so the town thinks it got one).
 * - Chambermaid: two players and how many of them woke at night, from the
 *   characters they claimed.
 * - Dreamer: a teammate with the character they claimed and an evil one, or
 *   when bold a good player with two characters they didn't claim.
 * - Mathematician: 0, or when bold 1 or 2 (everyone's info counts less).
 * - Flowergirl and Town Crier: "no" if their Demon voted (or a Minion they
 *   know nominated) the day before, else "yes" when bold.
 * - Oracle: how many of the dead they know are evil, one more when bold.
 * - Seamstress (once): "yes" about a teammate and a trusted good player, or
 *   "no" about two good players when bold.
 *
 * roleId: the character they claimed; players: [{ name, isDead }] in seat
 * order; claims: name -> role ID; opinion: publicOpinion(); day: the day;
 * votes: the nominations of the day before ([{ nominator, voters }]);
 * executed: who was executed the day before (a name or null); wakes(id):
 * that character wakes at night; told: they already told info for this
 * claim on an earlier day.
 */
export const fakeInfo = (
  me,
  roleId,
  {
    players,
    claims,
    opinion = {},
    scriptRoles = [],
    day = 1,
    votes = [],
    executed = null,
    wakes = () => false,
    told = false,
    traits = PERSONALITIES.normal,
    random = Math.random,
  },
) => {
  if (me.alignment !== "evil" || !roleId) return null;
  if (!FAKED_INFO.includes(roleId)) return null;
  if (FIRST_NIGHT_INFO.includes(roleId) && day !== 1) return null;
  if (FROM_NIGHT_2.includes(roleId) && day < 2) return null;
  if (ONCE_INFO.includes(roleId) && told) return null;
  if (random() >= traits.lies) return null;
  const bold = random() < traits.lies * 0.7;
  const pick = (list) => pickOne(list, random);
  const shuffle = (list) => [...list].sort(() => random() - 0.5);
  const alive = players
    .filter(({ name, isDead }) => !isDead && name !== me.name)
    .map(({ name }) => name);
  const mates = alive.filter((name) => me.teammates.includes(name));
  const good = alive.filter((name) => !me.teammates.includes(name));
  // most trusted by the town first
  const trusted = [...good].sort(
    (a, b) => (opinion[a] || 0) - (opinion[b] || 0),
  );
  const teamOf = (id) =>
    (scriptRoles.find((role) => role.id === id) || {}).team;
  const ofTeam = (team) =>
    scriptRoles.filter(
      (role) =>
        role.team === team && !["drunk", "marionette"].includes(role.id),
    );
  const isGoodRole = (id) => GOOD_TEAMS.includes(teamOf(id));
  // the Demon and the Minions, as far as they know
  const isDemon = me.role.team === "demon";
  const demons = isDemon ? [me.name, ...me.demons] : me.demons;
  const minions = [
    ...(me.role.team === "minion" ? [me.name] : []),
    ...me.teammates.filter((name) => !me.demons.includes(name)),
  ];
  const line = (values) => ({
    phrase: null,
    roles: [],
    players: [],
    number: null,
    answer: null,
    alignment: null,
    about: [],
    neighbours: [],
    ...values,
  });
  const neighbours = neighboursOf(me.name, players);
  if (roleId === "washerwoman") {
    const mate = mates.find((name) => teamOf(claims[name]) === "townsfolk");
    const other = pick(good);
    if (mate && other) {
      return [line({ players: shuffle([mate, other]), roles: [claims[mate]] })];
    }
    const claimed = good.filter((name) => teamOf(claims[name]) === "townsfolk");
    const first = pick(claimed);
    const second = pick(good.filter((name) => name !== first));
    if (!first || !second) return null;
    return [
      line({ players: shuffle([first, second]), roles: [claims[first]] }),
    ];
  }
  if (roleId === "librarian") {
    const outsiders = ofTeam("outsider");
    const two = shuffle(good).slice(0, 2);
    if (!bold || !outsiders.length || two.length < 2) {
      return [line({ number: 0 })];
    }
    return [line({ players: two, roles: [pick(outsiders).id] })];
  }
  if (roleId === "investigator") {
    const found = ofTeam("minion");
    const first = bold ? trusted[0] : pick(good);
    const second = pick(good.filter((name) => name !== first));
    if (!found.length || !first || !second) return null;
    return [
      line({ players: shuffle([first, second]), roles: [pick(found).id] }),
    ];
  }
  if (roleId === "chef") return [line({ number: bold ? 1 : 0 })];
  if (roleId === "clockmaker") {
    const most = Math.max(1, Math.min(3, Math.floor(players.length / 2)));
    return [line({ number: 1 + Math.floor(random() * most) })];
  }
  if (roleId === "empath") {
    const covering = neighbours.some((name) => me.teammates.includes(name));
    const number = covering ? 0 : bold ? 1 : random() < 0.5 ? 1 : 0;
    return [line({ number, neighbours })];
  }
  if (roleId === "fortuneteller") {
    if (mates.length && (!bold || random() < 0.4)) {
      const other = pick(good);
      if (!other) return null;
      return [line({ answer: "no", about: shuffle([pick(mates), other]) })];
    }
    const two = bold
      ? [trusted[0], pick(good.filter((name) => name !== trusted[0]))]
      : shuffle(good).slice(0, 2);
    if (two.length < 2 || !two.every(Boolean)) return null;
    return [line({ answer: bold ? "yes" : "no", about: two })];
  }
  if (roleId === "grandmother") {
    const mate = mates.find((name) => isGoodRole(claims[name]));
    if (mate && (bold || random() < 0.5)) {
      return [line({ players: [mate], roles: [claims[mate]] })];
    }
    const claimed = good.filter(
      (name) => isGoodRole(claims[name]) && claims[name] !== roleId,
    );
    const grandchild = pick(claimed);
    if (!grandchild) return null;
    return [line({ players: [grandchild], roles: [claims[grandchild]] })];
  }
  if (roleId === "undertaker") {
    if (!executed) return null;
    const claimed = claims[executed];
    let shown = claimed && isGoodRole(claimed) ? claimed : null;
    const isMate = me.teammates.includes(executed);
    if (!isMate && bold && ofTeam("minion").length) {
      shown = pick(ofTeam("minion")).id;
    }
    if (!shown) {
      const free = ofTeam("townsfolk").filter(
        ({ id }) => !Object.values(claims).includes(id),
      );
      shown = (pick(free) || {}).id;
    }
    if (!shown) return null;
    return [line({ players: [executed], roles: [shown] })];
  }
  if (roleId === "chambermaid") {
    const two = shuffle(alive).slice(0, 2);
    if (two.length < 2) return null;
    // as if it were true of the characters they claimed
    const number = two.filter(
      (name) => claims[name] && wakes(claims[name]),
    ).length;
    return [line({ number, about: two })];
  }
  if (roleId === "dreamer") {
    const evil = [...ofTeam("minion"), ...ofTeam("demon")];
    const mate = pick(mates.filter((name) => isGoodRole(claims[name])));
    if (mate && evil.length && !bold) {
      return [
        line({
          roles: shuffle([claims[mate], pick(evil).id]),
          about: [mate],
        }),
      ];
    }
    const target = bold ? trusted[0] : pick(good);
    if (!target || !evil.length) return null;
    const goodOnes = [...ofTeam("townsfolk"), ...ofTeam("outsider")].filter(
      ({ id }) => id !== claims[target] && id !== roleId,
    );
    // bold: neither is what they claimed (they lie); else their claim
    const shownGood =
      bold || !isGoodRole(claims[target])
        ? (pick(goodOnes) || {}).id
        : claims[target];
    if (!shownGood) return null;
    return [
      line({ roles: shuffle([shownGood, pick(evil).id]), about: [target] }),
    ];
  }
  if (roleId === "mathematician") {
    return [line({ number: bold ? 1 + Math.floor(random() * 2) : 0 })];
  }
  if (roleId === "flowergirl" || roleId === "towncrier") {
    if (!votes.length) return null;
    const ours = roleId === "flowergirl" ? demons : minions;
    const acted = votes.some(({ nominator, voters }) =>
      roleId === "flowergirl"
        ? voters.some((name) => ours.includes(name))
        : ours.includes(nominator),
    );
    return [line({ answer: acted || !bold ? "no" : "yes" })];
  }
  if (roleId === "oracle") {
    const dead = players.filter(
      ({ name, isDead }) => isDead && name !== me.name,
    );
    if (!dead.length) return null;
    const evil = dead.filter(({ name }) => me.teammates.includes(name)).length;
    const number = bold && evil < dead.length ? evil + 1 : evil;
    return [line({ number })];
  }
  if (roleId === "seamstress") {
    if (mates.length && trusted.length && !bold) {
      return [
        line({
          answer: "yes",
          about: shuffle([pick(mates), trusted[0]]),
        }),
      ];
    }
    const two = shuffle(good).slice(0, 2);
    if (two.length < 2) return null;
    return [line({ answer: bold ? "no" : "yes", about: two })];
  }
  return null;
};

/**
 * The Slayer shoots today? Their target (a name) or null. Once per game:
 * the caller remembers it was used. Day is the day number.
 */
export const slayerShot = (
  me,
  scores,
  { alive, day, random = Math.random },
) => {
  if (me.role.id !== "slayer" || me.alignment !== "good") return null;
  const options = alive.filter((name) => name !== me.name);
  if (!options.length) return null;
  const best = mostDoubted(options, scores);
  if ((scores[best] || 0) >= SLAYER_SURE) return best;
  if (day >= 3 && random() < 0.35) return best;
  return null;
};

/**
 * The Gossip's public statement today: whom they say is the Demon (a name)
 * or null. Each day at most once (the caller remembers it); when they doubt
 * someone enough, or now and then from day 2 to see what happens. The
 * storyteller decides if it was true.
 */
export const gossipStatement = (
  me,
  scores,
  { alive, day, random = Math.random },
) => {
  if (me.role.id !== "gossip" || me.alignment !== "good") return null;
  const options = alive.filter((name) => name !== me.name);
  if (!options.length) return null;
  const best = mostDoubted(options, scores);
  if ((scores[best] || 0) >= 1.2 && random() < 0.7) return best;
  if (day >= 2 && random() < 0.3) return best;
  return null;
};

/**
 * The Moonchild learns they died: the alive player they choose in public
 * (a name) or null. Good: whoever they doubt most (if it's a good player,
 * that one dies tonight). Evil: whoever the town trusts most, not a
 * teammate they know of.
 */
export const moonchildChoice = (me, scores, { alive, opinion = {} }) => {
  if (me.role.id !== "moonchild") return null;
  const options = alive.filter((name) => name !== me.name);
  if (me.alignment === "evil") {
    const good = options.filter((name) => !me.teammates.includes(name));
    return mostTrusted(good, opinion);
  }
  return mostDoubted(options, scores);
};

/**
 * The Klutz learns they died: the alive player they choose in public (a
 * name) or null. If that one is evil, their team loses: the good choose
 * whoever they trust most, an evil Klutz a player not on their side.
 */
export const klutzChoice = (me, scores, { alive }) => {
  if (me.role.id !== "klutz") return null;
  const options = alive.filter(
    (name) => name !== me.name && !me.teammates.includes(name),
  );
  return mostTrusted(options, scores);
};

/**
 * The Juggler's guesses on their first day: [{ name, roleId }] or null.
 * What the players they believe claimed, and the one they doubt most as a
 * Demon of the script, up to 5.
 */
export const jugglerGuesses = (
  me,
  scores,
  { alive, claims, scriptRoles, random = Math.random },
) => {
  if (me.role.id !== "juggler" || me.alignment !== "good") return null;
  const known = (id) => scriptRoles.some((role) => role.id === id);
  const others = alive.filter((name) => name !== me.name);
  const guesses = others
    .filter(
      (name) => claims[name] && known(claims[name]) && (scores[name] || 0) < 1,
    )
    .sort((a, b) => (scores[a] || 0) - (scores[b] || 0))
    .slice(0, JUGGLES - 1)
    .map((name) => ({ name, roleId: claims[name] }));
  const demons = scriptRoles.filter(({ team }) => team === "demon");
  const doubted = mostDoubted(
    others.filter((name) => !guesses.some((guess) => guess.name === name)),
    scores,
  );
  if (doubted && (scores[doubted] || 0) >= 1 && demons.length) {
    guesses.push({ name: doubted, roleId: pickOne(demons, random).id });
  }
  return guesses.length ? guesses : null;
};

/**
 * The Artist's one question today: whom they ask about ("is X the
 * Demon?"), a name, or null. Once per game (the caller remembers it).
 */
export const artistQuestion = (
  me,
  scores,
  { alive, day, random = Math.random },
) => {
  if (me.role.id !== "artist" || me.alignment !== "good") return null;
  const options = alive.filter((name) => name !== me.name);
  if (!options.length) return null;
  const best = mostDoubted(options, scores);
  if ((scores[best] || 0) >= ARTIST_SURE) return best;
  if (day >= 3 && random() < 0.4) return best;
  return null;
};

/**
 * The first "yes" or "no" on a card sent after the Artist's question (from:
 * how many cards they had then), or null.
 */
export const answerAfter = (cards, from) => {
  for (const { card } of cards.slice(from)) {
    if (!card) continue;
    const part = partsOf(card).find(({ answer }) => answer);
    if (part) return part.answer;
  }
  return null;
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
