/**
 * Practice game: how a made-up player answers an info card at night, from
 * what that player would know at a real table and nothing more.
 *
 * - Their own character and alignment: the token dealt to them, or the last
 *   "You are" card they got (the Lunatic told they are the Imp, a Snake
 *   Charmer's swap).
 * - Their evil teammates, only from the cards they got: a Minion knows the
 *   Demon once shown "This is the Demon", a Demon knows the Minions once
 *   shown "These are your Minions". Good players never know who is good.
 * - Characters "not in play" sent to them (the Demon's bluffs).
 * - What they chose before (the Butler's master, "different to last night").
 *
 * Then they choose at random within the ability's rules ("not yourself", "a
 * dead player"), and the evil leave alone the teammates they know. A few
 * characters keep their tricks, at fixed odds: the Imp passes the Demon on,
 * the Po charges up, the Vigormortis kills one of their Minions, the No
 * Dashii leaves their poisoned neighbours alive, the Pit-Hag makes a Demon.
 * The Fang Gu jumps when their random pick lands on an Outsider.
 *
 * Kept apart from Vue and the store so it can be tried on its own.
 */

import { CHOICES, SEATS_TO_CHOOSE, alignmentOf, partsOf } from "./cards";
import { neighboursOf, pickOne } from "./practiceDay";

// evil characters whose choice protects instead of hurting
const PROTECTS_EVIL = ["devilsadvocate"];
// whoever they chose before, they keep choosing most nights
const KEEPS_CHOICE = { butler: 0.75, sailor: 0.3 };
// a Demon that may choose themselves to pass the Demon on (Imp)
const STARPASS = { imp: 0.1 };
// characters that choose a good character with "choose a character"
const NAMES_GOOD = ["philosopher", "cerenovus", "pixie", "huntsman"];
// characters that choose an evil one: the Courtier makes them drunk
const NAMES_EVIL = ["courtier"];
// characters that may only choose a character of these types, with the
// chance of each type
const CHARACTER_TEAMS = {
  summoner: { demon: 1 },
  engineer: { demon: 0.6, minion: 0.4 },
};
// the Po, some nights, chooses no-one to choose 3 players the next
const PO_CHARGE = 0.2;
// evil characters that choose a player and a character at once
const PAIRS = ["cerenovus", "pithag"];
// the Vigormortis kills one of their Minions (who keeps their ability)
const VIGOR_MINION = 0.1;
// the Pit-Hag makes a Demon (deaths that night are arbitrary), from night 3
const PITHAG_DEMON = 0.1;
// characters who don't know their alignment, whatever their token says
const UNAWARE_ALIGNMENT = ["ogre"];
// characters told "you are" a character of another team who keep theirs
const KEEPS_ALIGNMENT = ["alchemist"];
// "do you use your ability?" on another character's card: how often yes
// (the Demon swaps for the Barber; the Al-Hadikhia's targets choose to
// live; the Harlot's target agrees, the Demon hardly ever)
const ANSWERS_YES = {
  barber: 0.95,
  alhadikhia: 0.7,
  harlot: (me) => ((me.role || {}).team === "demon" ? 0.1 : 0.5),
};
// after the Hatter dies, an evil player keeps their character
const HATTER_KEEPS = 0.5;
// on a card with these, "you are" doesn't change their character
const NOT_YOU_ARE = ["cerenovus", "boffin"];
// the Wizard's wishes (practice.wishes.*): simple ones to run by hand
export const WISHES = [
  "grimoire",
  "goodDrunk",
  "becomeDemon",
  "win",
  "poisonGood",
  "falseInfo",
  "tinker",
  "announce",
  "demonSafe",
  "goodInPlay",
  "noDemonNomination",
  "registersEvil",
];
// never dealt nor made in this fork
const NEVER = ["drunk", "marionette"];

/** "a player (not yourself)" and the like, read from the ability. */
export const rulesOf = (ability = "") => {
  const text = ability.toLowerCase();
  return {
    notSelf: /not yourself|not you\b/.test(text),
    notTravellers: /or travellers\)/.test(text),
    deadOnly: /choose (a|1|2) dead player/.test(text),
    aliveOnly: /choose (a|an|1|2|3) (alive|living) player/.test(text),
    differentEachNight: /different to last night/.test(text),
  };
};

/**
 * What one made-up player knows, from their token and the cards the
 * storyteller sent them (oldest first).
 *
 * player: { id, name, role, alignmentIndex, isDead }
 * cards: [{ card, choice }] sent to them
 * roleById(id): a character
 */
export const knowledgeOf = (player, cards, roleById) => {
  let role = player.role && player.role.id ? player.role : null;
  let alignment = role ? alignmentOf(role.team, player.alignmentIndex) : null;
  const tokenId = role && role.id;
  // the Ogre doesn't learn their alignment from their token
  if (role && UNAWARE_ALIGNMENT.includes(role.id)) {
    alignment = alignmentOf(role.team, 0);
  }
  const demons = new Set();
  const minions = new Set();
  const notInPlay = new Set();
  const choices = [];
  // the last card asking them to choose went unanswered (the Po's no-one)
  let skipped = false;
  cards.forEach(({ card, choice }) => {
    if (!card) return;
    // made mad by the Cerenovus, or the Boffin's borrowed ability: the
    // character shown isn't theirs
    const madness = partsOf(card).some(({ roles }) =>
      roles.some((id) => NOT_YOU_ARE.includes(id)),
    );
    partsOf(card).forEach((part) => {
      if (part.phrase === "youAre" && !madness) {
        const told = part.roles.length && roleById(part.roles[0]);
        if (told && told.id) {
          role = told;
          // the Alchemist has a Minion's ability, and stays good
          if (!KEEPS_ALIGNMENT.includes(tokenId)) {
            alignment = alignmentOf(told.team, 0);
          }
        }
        if (part.alignment) alignment = part.alignment;
      }
      if (part.phrase === "thisIsTheDemon") {
        part.players.forEach((name) => demons.add(name));
      }
      if (part.phrase === "theseAreYourMinions") {
        part.players.forEach((name) => minions.add(name));
      }
      if (part.phrase === "notInPlay") {
        part.roles.forEach((id) => notInPlay.add(id));
      }
    });
    if (choice && choice.length) choices.push({ phrase: card.phrase, choice });
    const asks = partsOf(card).some(({ phrase }) => CHOICES.includes(phrase));
    if (asks || CHOICES.includes(card.phrase)) {
      skipped = !(choice && choice.length);
    }
  });
  const isEvil = alignment === "evil";
  return {
    name: player.name,
    isDead: !!player.isDead,
    role: role || {},
    alignment,
    // evil players they know of (good players know none)
    teammates: isEvil
      ? [...demons, ...minions].filter((name) => name !== player.name)
      : [],
    // the Demon, as far as an evil player knows (not themselves)
    demons: isEvil ? [...demons].filter((name) => name !== player.name) : [],
    bluffs: [...notInPlay],
    choices,
    skipped,
  };
};

const shuffled = (list, random) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

/**
 * Pick `count` names, by groups: everyone in the first group (shuffled)
 * before anyone in the second, and so on.
 */
const pickFrom = (groups, count, random) => {
  const picked = [];
  groups.forEach((group) => {
    shuffled(group, random).forEach((name) => {
      if (picked.length < count && !picked.includes(name)) picked.push(name);
    });
  });
  return picked.length === count ? picked : null;
};

const nameOf = ({ name }) => name;

/**
 * The seats a made-up player taps: { seats: [names] }, or null when they
 * can't choose that many.
 *
 * me: from knowledgeOf; players: [{ name, isDead }] in seat order;
 * nightCount: the night it is (1 the first one).
 */
export const chooseSeats = (
  me,
  players,
  count,
  { nightCount = 1, random = Math.random } = {},
) => {
  const role = me.role || {};
  const rules = rulesOf(role.ability);
  const last = me.choices.length
    ? me.choices[me.choices.length - 1].choice
    : [];
  const isEvil = me.alignment === "evil";

  // the Demon passes the Demon on, if a Minion they know of is alive
  const starpass = STARPASS[role.id];
  if (starpass && count === 1 && nightCount > 1 && !me.isDead) {
    const minionAlive = players.some(
      ({ name, isDead }) => !isDead && me.teammates.includes(name),
    );
    if (minionAlive && random() < starpass) return { seats: [me.name] };
  }

  // the Butler keeps their master
  const keeps = KEEPS_CHOICE[role.id];
  if (keeps && last.length === count && random() < keeps) {
    const still = last.every((name) =>
      players.some((player) => player.name === name),
    );
    if (still) return { seats: [...last] };
  }

  let candidates = players.filter(({ name, isDead, role: seatRole }) => {
    // travellers are public: anyone can tell them apart
    const traveller = seatRole && seatRole.team === "traveller";
    if (rules.notTravellers && traveller) return false;
    if (rules.notSelf && name === me.name) return false;
    if (rules.deadOnly && !isDead) return false;
    if (rules.aliveOnly && isDead) return false;
    if (rules.differentEachNight && last.includes(name)) return false;
    return true;
  });
  if (candidates.length < count) candidates = players;
  const alive = candidates.filter(({ isDead }) => !isDead).map(nameOf);
  const dead = candidates.filter(({ isDead }) => isDead).map(nameOf);
  const without = (list, names) => list.filter((name) => !names.includes(name));
  const others = (list) => without(list, [me.name]);
  const self = candidates.some(({ name }) => name === me.name) ? [me.name] : [];
  const side = [...me.teammates, me.name];

  let groups;
  if (rules.deadOnly) {
    groups = [others(dead), dead];
  } else if (isEvil && PROTECTS_EVIL.includes(role.id)) {
    // their side first, themselves included
    groups = [alive.filter((name) => side.includes(name)), alive];
  } else if (isEvil) {
    // anyone not on their side as far as they know, and not last night's
    // target if they can help it
    const targets = without(alive, side);
    groups = [without(targets, last), targets, others(alive)];
    if (count === 1 && nightCount > 1) {
      // the Vigormortis now and then kills one of their Minions
      const minions = me.teammates.filter(
        (name) => alive.includes(name) && !me.demons.includes(name),
      );
      if (role.id === "vigormortis" && minions.length) {
        if (random() < VIGOR_MINION)
          return { seats: [pickOne(minions, random)] };
      }
      // the No Dashii leaves their poisoned neighbours alive
      if (role.id === "nodashii") {
        const poisoned = neighboursOf(me.name, players);
        groups = [without(targets, poisoned), ...groups];
      }
    }
  } else {
    // someone else alive, then the dead, themselves last
    groups = [others(alive), others(dead), self];
  }
  const seats = pickFrom([...groups, candidates.map(nameOf)], count, random);
  return seats ? { seats } : null;
};

/**
 * The character they name with "choose a character": a role ID, or null.
 * scriptRoles: the script's characters, without travellers, Fabled and Loric.
 */
export const chooseCharacter = (
  me,
  scriptRoles,
  { random = Math.random } = {},
) => {
  const role = me.role || {};
  const notMine = scriptRoles.filter(
    ({ id }) => id !== role.id && !NEVER.includes(id),
  );
  const good = notMine.filter(({ team }) => team === "townsfolk");
  if (PAIRS.includes(role.id) && me.alignment === "evil") {
    return pairRole(me, { scriptRoles, random });
  }
  if (CHARACTER_TEAMS[role.id]) {
    // only the types on the script, then one of them by its chance
    const chances = Object.entries(CHARACTER_TEAMS[role.id]).filter(([team]) =>
      notMine.some((other) => other.team === team),
    );
    let roll = random() * chances.reduce((sum, [, chance]) => sum + chance, 0);
    const found = chances.find(([, chance]) => (roll -= chance) < 0);
    const team = found ? found[0] : chances.length && chances[0][0];
    const allowed = notMine.filter((other) => other.team === team);
    if (allowed.length) return pickOne(allowed, random).id;
  }
  // the Courtier: most likely the Demon, else a Minion
  if (NAMES_EVIL.includes(role.id) && me.alignment !== "evil") {
    const team = random() < 0.6 ? "demon" : "minion";
    const evil = notMine.filter((other) => other.team === team);
    if (evil.length) return pickOne(evil, random).id;
  }
  const list =
    (NAMES_GOOD.includes(role.id) || me.alignment === "evil") && good.length
      ? good
      : notMine;
  const picked = pickOne(list, random);
  return picked ? picked.id : null;
};

/**
 * The character the Cerenovus or the Pit-Hag pairs with their player: a
 * role ID or null. The Cerenovus: any Townsfolk. The Pit-Hag: mostly an
 * Outsider, else a Townsfolk (it may not be in play).
 */
export const pairRole = (
  me,
  { scriptRoles = [], random = Math.random } = {},
) => {
  const role = me.role || {};
  const usable = scriptRoles.filter(
    ({ id }) => id !== role.id && !NEVER.includes(id),
  );
  const of = (team) => usable.filter((other) => other.team === team);
  let picked = null;
  if (role.id === "cerenovus") picked = pickOne(of("townsfolk"), random);
  if (role.id === "pithag") {
    picked =
      (random() < 0.6 && pickOne(of("outsider"), random)) ||
      pickOne(of("townsfolk"), random);
  }
  return picked ? picked.id : null;
};

/**
 * The Cerenovus and the Pit-Hag: a player and a character at once. From
 * night 3 the Pit-Hag now and then makes a Minion they know a Demon.
 * Returns { seats: [name], role } or null.
 */
export const pairOf = (me, context) => {
  const {
    players,
    scriptRoles = [],
    nightCount = 1,
    random = Math.random,
  } = context;
  // the Pit-Hag makes one of their Minions a Demon (alignment doesn't
  // change: a good player made a Demon would stay good)
  if ((me.role || {}).id === "pithag" && nightCount >= 3) {
    const minions = players
      .filter(
        ({ name, isDead }) =>
          !isDead && me.teammates.includes(name) && !me.demons.includes(name),
      )
      .map(nameOf);
    const demons = scriptRoles.filter(
      ({ team, id }) => team === "demon" && !NEVER.includes(id),
    );
    if (minions.length && demons.length && random() < PITHAG_DEMON) {
      return {
        seats: [pickOne(minions, random)],
        role: pickOne(demons, random).id,
      };
    }
  }
  const chosen = chooseSeats(me, players, 1, context);
  if (!chosen) return null;
  const role = pairRole(me, context);
  return role ? { seats: chosen.seats, role } : null;
};

/**
 * Yes or no to "Do you use your ability?": a once-per-game ability gets
 * used more as the nights go by; the Philosopher wants one straight away.
 */
export const useAbility = (
  me,
  { nightCount = 1, players = [], random = Math.random } = {},
) => {
  const role = me.role || {};
  if (role.id === "philosopher") return random() < 0.8;
  // the Professor waits for someone to bring back
  if (role.id === "professor") {
    const dead = players.filter(
      ({ name, isDead }) => isDead && name !== me.name,
    );
    return dead.length > 0 && random() < 0.6;
  }
  const chance = Math.min(0.2 + 0.15 * Math.max(nightCount - 1, 0), 0.85);
  return random() < chance;
};

/**
 * The pointing vote (Boomdandy): at someone else alive, and for the evil
 * not at a teammate they know of.
 */
export const pointAt = (me, { players, random = Math.random }) => {
  const alive = players
    .filter(({ isDead, name }) => !isDead && name !== me.name)
    .map(nameOf);
  const away = alive.filter((name) => !me.teammates.includes(name));
  const seats = pickFrom([away, alive, players.map(nameOf)], 1, random);
  return seats ? { seats } : null;
};

/**
 * The Gambler: another alive player and a guess at their character, both
 * at random. Returns { seats: [name], guess: role ID } or null.
 */
export const gamble = (
  me,
  { players, scriptRoles = [], random = Math.random },
) => {
  const target = pickOne(
    players.filter(({ name, isDead }) => name !== me.name && !isDead),
    random,
  );
  const guess = pickOne(
    scriptRoles.filter(({ id }) => id !== (me.role || {}).id),
    random,
  );
  return target && guess ? { seats: [target.name], guess: guess.id } : null;
};

/**
 * The Po: some nights no-one, to choose 3 players the next night (an
 * unanswered card last time). Returns { nobody: true }, { seats: [name],
 * more: [two names] } (the other two, said in the chat: a card only takes
 * one or two seats) or null to choose like any Demon.
 */
export const poChoice = (me, context) => {
  const { nightCount = 1, random = Math.random } = context;
  if (nightCount < 2) return null;
  if (me.skipped) {
    const three = chooseSeats(me, context.players, 3, context);
    if (three)
      return { seats: three.seats.slice(0, 1), more: three.seats.slice(1) };
    return null;
  }
  return random() < PO_CHARGE ? { nobody: true } : null;
};

/**
 * The Demon swaps 2 players' characters for the Barber: any 2 players,
 * alive or dead, themselves included, but no other Demon they know of.
 * Returns { seats: [two names] } or null.
 */
export const barberSwap = (me, { players = [], random = Math.random }) => {
  const names = players.map(nameOf).filter((name) => !me.demons.includes(name));
  const first = pickOne(names, random);
  const second = pickOne(
    names.filter((name) => name !== first),
    random,
  );
  return first && second ? { seats: [first, second] } : null;
};

/**
 * The Hatter died: a Minion or the Demon picks a character of their own
 * type, half the time their own. Returns a role ID or null.
 */
export const hatterChoice = (
  me,
  { scriptRoles = [], random = Math.random },
) => {
  const role = me.role || {};
  if (random() < HATTER_KEEPS) return role.id || null;
  const others = scriptRoles.filter(
    ({ id, team }) =>
      team === role.team && id !== role.id && !NEVER.includes(id),
  );
  const picked = pickOne(others, random);
  return picked ? picked.id : role.id || null;
};

/**
 * The Kazali, on the first night: which players are which Minions, as many
 * as the player count asks for (travellers aside). Returns { seats: [name],
 * role, pairs: [{ name, role }] } (the first pair on the card, the rest in
 * the chat) or null.
 */
export const kazaliMinions = (
  me,
  { players = [], scriptRoles = [], random = Math.random },
) => {
  const seated = players.filter(
    ({ role }) => !role || role.team !== "traveller",
  );
  const count = seated.length >= 13 ? 3 : seated.length >= 10 ? 2 : 1;
  let names = seated.map(nameOf).filter((name) => name !== me.name);
  let minions = scriptRoles.filter(
    ({ team, id }) => team === "minion" && !NEVER.includes(id),
  );
  const pairs = [];
  while (pairs.length < count && names.length && minions.length) {
    const name = pickOne(names, random);
    const minion = pickOne(minions, random);
    pairs.push({ name, role: minion.id });
    names = names.filter((other) => other !== name);
    minions = minions.filter(({ id }) => id !== minion.id);
  }
  if (!pairs.length) return null;
  return {
    seats: [pairs[0].name],
    role: pairs[0].role,
    pairs: pairs.slice(1),
  };
};

/**
 * What a made-up player answers to a card, or null when it asks nothing:
 * { seats: [names] } (with the Gambler's `guess`, a role ID, the Po's
 * `more`, two more names, or the Cerenovus' and Pit-Hag's `role`),
 * { nobody: true } (the Po chooses no-one), { roleId } (with the
 * Cerenovus' and Pit-Hag's `target`, a name) or { answer: "yes" | "no" }
 * (with the Wizard's `wish`, a key of practice.wishes).
 */
export const decide = (me, card, context) => {
  if (!card) return null;
  if (card.phrase === "pointAtPlayer") return pointAt(me, context);
  const seats = SEATS_TO_CHOOSE[card.phrase];
  const role = me.role || {};
  if (seats === 1 && role.id === "gambler") {
    const bet = gamble(me, context);
    if (bet) return bet;
  }
  if (seats === 1 && role.id === "po" && me.alignment === "evil") {
    const po = poChoice(me, context);
    if (po) return po;
  }
  if (seats === 1 && role.id === "kazali" && (context.nightCount || 1) <= 1) {
    const made = kazaliMinions(me, context);
    if (made) return made;
  }
  const pairs = PAIRS.includes(role.id) && me.alignment === "evil";
  if (seats === 1 && pairs) {
    const pair = pairOf(me, context);
    if (pair) return pair;
  }
  // another character's card (the Barber's swap): their rules, not ours
  const shown = partsOf(card)
    .filter(({ phrase }) => phrase !== "notInPlay")
    .flatMap(({ roles }) => roles);
  if (seats === 2 && shown.includes("barber")) {
    const swap = barberSwap(me, context);
    if (swap) return swap;
  }
  if (seats) return chooseSeats(me, context.players, seats, context);
  const phrases = [card.phrase, ...partsOf(card).map(({ phrase }) => phrase)];
  if (phrases.includes("chooseCharacter") && shown.includes("hatter")) {
    const roleId = hatterChoice(me, context);
    if (roleId) return { roleId };
  }
  if (phrases.includes("chooseCharacter") && pairs) {
    // the character on the card, the player in the chat
    const pair = pairOf(me, context);
    if (pair) return { roleId: pair.role, target: pair.seats[0] };
  }
  if (phrases.includes("chooseCharacter")) {
    const roleId = chooseCharacter(me, context.scriptRoles, context);
    return roleId ? { roleId } : null;
  }
  // another character's question: the Barber's swap, the Al-Hadikhia's
  // "do you choose to live?", the Harlot's "do you agree?"
  const asked = Object.keys(ANSWERS_YES).find((id) => shown.includes(id));
  if (phrases.includes("useAbility") && asked) {
    const random = context.random || Math.random;
    const yes = ANSWERS_YES[asked];
    const odds = typeof yes === "function" ? yes(me) : yes;
    return { answer: random() < odds ? "yes" : "no" };
  }
  // the Wizard: one wish per game, said with the yes
  if (phrases.includes("useAbility") && role.id === "wizard") {
    if (context.wished || !useAbility(me, context)) return { answer: "no" };
    return { answer: "yes", wish: pickOne(WISHES, context.random) };
  }
  if (phrases.includes("useAbility")) {
    return { answer: useAbility(me, context) ? "yes" : "no" };
  }
  return null;
};
