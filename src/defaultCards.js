/**
 * The card each character gets by default at night, from the official wiki's
 * "How to Run": the Imp gets "Choose a player", the Fortune Teller "Choose 2
 * players" and then "Yes / No" once they answered. Only the card's lines:
 * the info itself (a number, yes or no) is the storyteller's call, since
 * poison, the Vortox or the Spy change it. Everything stays editable and
 * nothing is sent by itself.
 *
 * Each character has up to three cards: `first` (first night), `other`
 * (other nights) and `then` (after they answered tonight's choice). A line is
 * a phrase ("choosePlayer"), or an object with what it already holds and, for
 * a line still to fill, what it waits for (`expect`: a number, yes or no…).
 * A player and a character at once (Gambler, Cerenovus, Pit-Hag) are two
 * cards: the player first, then the character.
 */
import { emptyPart } from "./cards";

const ONE = "choosePlayer";
const TWO = "chooseTwoPlayers";
const THREE = "chooseThreePlayers";
const CHARACTER = "chooseCharacter";
const ABILITY = "useAbility";
const NUMBER = { expect: "number" };
const YES_NO = { expect: "answer" };
// a thumb signal: good or evil (blank for "neither")
const ALIGNMENT = { expect: "alignment" };
// players to point at, filled in from the character's KNOW reminders
const KNOW = (expect) => ({ expect, marked: ["Know"] });
// "You are" and the character they become
const YOU_ARE = { phrase: "youAre", expect: "character" };
// one of these players is the …: two players and a character, from the
// reminders the storyteller placed (the one marked `good` and the WRONG one)
const ONE_OF = (good) => ({
  expect: "playersAndCharacter",
  marked: ["Wrong", good],
  shows: good,
});
const THIS_PLAYER = (reminder) => ({
  phrase: "thisPlayerIs",
  expect: "playerAndCharacter",
  marked: reminder && [reminder],
  shows: reminder,
});

const ONE_LINE = { phrase: ONE };

const EVERY = (lines) => ({ first: lines, other: lines });
const OTHERS = (lines) => ({ other: lines });

export const DEFAULT_CARDS = {
  // Minions and the Demon on the first night (official order)
  minioninfo: { first: [{ phrase: "thisIsTheDemon", suggest: true }] },
  demoninfo: {
    first: [
      { phrase: "theseAreYourMinions", suggest: true },
      { phrase: "notInPlay", suggest: true },
      { phrase: "thisPlayerIs", lunatic: true },
    ],
  },

  // Trouble Brewing
  washerwoman: { first: [ONE_OF("Townsfolk")] },
  librarian: { first: [ONE_OF("Outsider")] },
  investigator: { first: [ONE_OF("Minion")] },
  chef: { first: [NUMBER] },
  empath: EVERY([NUMBER]),
  fortuneteller: { ...EVERY([TWO]), then: [YES_NO] },
  undertaker: OTHERS([{ expect: "character", shows: "Died Today" }]),
  monk: OTHERS([ONE]),
  ravenkeeper: { ...OTHERS([ONE]), then: [THIS_PLAYER()] },
  butler: EVERY([ONE]),
  poisoner: EVERY([ONE]),
  imp: OTHERS([ONE]),

  // Bad Moon Rising
  grandmother: { first: [THIS_PLAYER("Grandchild")] },
  sailor: EVERY([ONE]),
  chambermaid: { ...EVERY([TWO]), then: [NUMBER] },
  exorcist: OTHERS([ONE]),
  innkeeper: OTHERS([TWO]),
  gambler: { ...OTHERS([ONE]), then: [CHARACTER] },
  courtier: EVERY([ABILITY, CHARACTER]),
  professor: OTHERS([ABILITY, ONE]),
  moonchild: EVERY([ONE]),
  // acts as the Demon they think they are: made-up minions and bluffs
  lunatic: {
    first: [{ phrase: "theseAreYourMinions" }, { phrase: "notInPlay" }],
    other: [ONE],
  },
  godfather: {
    first: [{ expect: "characters", outsiders: true }],
    other: [ONE],
  },
  devilsadvocate: EVERY([ONE]),
  assassin: OTHERS([ABILITY, ONE]),
  zombuul: OTHERS([ONE]),
  pukka: EVERY([ONE]),
  shabaloth: OTHERS([TWO]),
  po: OTHERS([ABILITY, ONE]),

  // Sects & Violets
  clockmaker: { first: [NUMBER] },
  dreamer: { ...EVERY([ONE]), then: [{ expect: "twoCharacters" }] },
  snakecharmer: EVERY([ONE]),
  mathematician: EVERY([NUMBER]),
  flowergirl: OTHERS([
    { ...YES_NO, yes: "Demon Voted", no: "Demon Not Voted" },
  ]),
  towncrier: OTHERS([
    { ...YES_NO, yes: "Minion Nominated", no: "Minions Not Nominated" },
  ]),
  oracle: OTHERS([NUMBER]),
  seamstress: { ...EVERY([ABILITY, TWO]), then: [YES_NO] },
  philosopher: EVERY([ABILITY, CHARACTER]),
  juggler: OTHERS([{ ...NUMBER, counts: "Correct" }]),
  sage: EVERY([{ expect: "twoPlayers" }]),
  witch: EVERY([ONE]),
  cerenovus: { ...EVERY([ONE]), then: [CHARACTER] },
  pithag: { ...OTHERS([ONE]), then: [CHARACTER] },
  eviltwin: { first: [THIS_PLAYER("Twin")] },
  fanggu: OTHERS([ONE]),
  vigormortis: OTHERS([ONE]),
  nodashii: OTHERS([ONE]),
  vortox: OTHERS([ONE]),

  // Travellers of the base editions
  bureaucrat: EVERY([ONE]),
  thief: EVERY([ONE]),
  apprentice: { first: [YOU_ARE] },
  harlot: { ...OTHERS([ONE]), then: [THIS_PLAYER()] },
  bonecollector: OTHERS([ABILITY, ONE]),

  // Minions and Demons of the base editions
  // becomes the Demon: "You are" with the Demon in play
  scarletwoman: OTHERS([{ ...YOU_ARE, demon: true }]),

  // Experimental characters: Townsfolk
  alchemist: { first: [YOU_ARE] },
  pixie: { first: [{ expect: "character", shows: "Mad" }] },
  king: OTHERS([{ expect: "character" }]),
  preacher: EVERY([ONE]),
  huntsman: EVERY([ABILITY, ONE]),
  nightwatchman: EVERY([ABILITY, ONE]),
  engineer: EVERY([ABILITY, CHARACTER]),
  steward: { first: [KNOW("player")] },
  knight: { first: [KNOW("twoPlayers")] },
  noble: { first: [KNOW("threePlayers")] },
  bountyhunter: EVERY([KNOW("player")]),
  balloonist: EVERY([KNOW("player")]),
  highpriestess: EVERY([{ expect: "player" }]),
  villageidiot: { ...EVERY([ONE]), then: [ALIGNMENT] },
  general: EVERY([ALIGNMENT]),
  cultleader: EVERY([{ phrase: "youAre", expect: "alignment" }]),
  acrobat: OTHERS([ONE]),
  lycanthrope: OTHERS([ONE]),
  choirboy: OTHERS([{ phrase: "thisIsTheDemon", suggest: true }]),

  // Experimental characters: Outsiders
  ogre: { first: [ONE] },

  // Experimental characters: Minions
  widow: { first: [ONE] },
  organgrinder: EVERY([ABILITY]),
  wizard: EVERY([ABILITY]),
  fearmonger: EVERY([ONE]),
  harpy: EVERY([TWO]),
  // bluffs on the first night; on night 3, a player and then a Demon
  summoner: {
    first: [{ phrase: "notInPlay", suggest: true }],
    other: [{ ...ONE_LINE, when: "Night 3" }],
    then: [CHARACTER],
  },

  // Experimental characters: Demons
  lordoftyphon: OTHERS([ONE]),
  // the first night: a player, and the Minion they become in the chat
  kazali: EVERY([ONE]),
  alhadikhia: OTHERS([THREE]),
  lleech: EVERY([ONE]),
  ojo: OTHERS([CHARACTER]),

  // no token for it: the card's text, for the storyteller to finish
  shugenja: { first: [{ text: "direction" }] },
  yaggababble: { first: [{ text: "secretPhrase" }] },
  mezepheles: { first: [{ text: "secretWord" }] },
};

/**
 * The default card for a character tonight: { lines, text }, or null when it has none. `answered`: they already answered
 * tonight's choice, so it's the card that follows. `game` gives what some
 * lines start with: { players, recipients, roleOf(id) }.
 */
export function defaultCard(roleId, { first, answered, game }) {
  game = { ...game, roleId };
  const cards = DEFAULT_CARDS[roleId];
  if (!cards) return null;
  const lines =
    (answered && cards.then) || (first ? cards.first : cards.other) || null;
  if (!lines) return null;
  // the text the card starts with (a key of cards.defaultText)
  const text = lines.map((line) => line.text).find(Boolean) || null;
  const parts = lines
    .filter((line) => !line.text)
    .map((line) => toPart(line, game))
    .filter((part) => part !== null);
  if (!parts.length && !text) return null;
  return { lines: parts.length ? parts : [emptyPart()], text };
}

function toPart(line, { players, roleOf, roleId }) {
  const spec = typeof line === "string" ? { phrase: line } : line;
  // only once the storyteller marked it (the Summoner's third night)
  if (spec.when && !hasReminder(players, roleId, spec.when)) return null;
  const part = emptyPart(spec.phrase || null);
  if (spec.expect) part.expect = spec.expect;
  if (spec.suggest) part.suggest = true;
  // the Demon learns who the Lunatic is (only when there is one)
  if (spec.lunatic) {
    const lunatics = players.filter(
      ({ role }) => role && role.id === "lunatic",
    );
    if (!lunatics.length) return null;
    part.roles = ["lunatic"];
    part.players = lunatics.map(({ name }) => name);
  }
  // the Scarlet Woman becomes the Demon that was in play
  if (spec.demon) {
    part.roles = [
      ...new Set(
        players
          .filter(({ role }) => role && role.team === "demon")
          .map(({ role }) => role.id)
          .filter((id) => roleOf(id)),
      ),
    ];
  }
  // the Godfather sees the Outsiders in play
  if (spec.outsiders) {
    part.roles = [
      ...new Set(
        players
          .filter(({ role }) => role && role.team === "outsider")
          .map(({ role }) => role.id)
          .filter((id) => roleOf(id)),
      ),
    ];
  }
  // what the storyteller already marked with this character's reminders
  // (only theirs: the info itself stays their call)
  const marked = (name) =>
    players.filter(({ reminders }) =>
      (reminders || []).some(
        (reminder) => reminder.role === roleId && reminder.name === name,
      ),
    );
  // in seat order: which one is the right one must not show
  if (spec.marked)
    part.players = players
      .filter((player) =>
        spec.marked.some((name) => marked(name).includes(player)),
      )
      .map(({ name }) => name);
  if (spec.shows) {
    const shown = marked(spec.shows)
      .map(({ role }) => role && role.id)
      .filter((id) => id && roleOf(id));
    part.roles = [...new Set(shown)];
  }
  if (spec.yes || spec.no) {
    if (marked(spec.yes).length) part.answer = "yes";
    else if (marked(spec.no).length) part.answer = "no";
  }
  if (spec.counts) {
    const count = players.reduce(
      (total, { reminders }) =>
        total +
        (reminders || []).filter(
          (reminder) =>
            reminder.role === roleId && reminder.name === spec.counts,
        ).length,
      0,
    );
    if (count) part.number = count;
  }
  return part;
}

const hasReminder = (players, roleId, name) =>
  players.some(({ reminders }) =>
    (reminders || []).some(
      (reminder) => reminder.role === roleId && reminder.name === name,
    ),
  );
