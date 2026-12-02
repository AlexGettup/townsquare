import i18n from "../i18n";
import { alignmentOf, partsOf } from "../cards";
import { knowledgeOf } from "../practiceBrain";
import {
  NOMINATE_AT,
  artistQuestion,
  condemnedOf,
  finalNomination,
  finalSuspect,
  finalVote,
  gossipStatement,
  isFinalDay,
  isMayorStandoff,
  jugglerGuesses,
  klutzChoice,
  madnessIn,
  harpyMadnessIn,
  moonchildChoice,
  nominationOf,
  pickOne,
  saintEscape,
  slayerShot,
  votesFor,
} from "../practiceDay";
import { rollPersonality, traitsOf } from "../practicePersonality";
import { dmTab } from "./modules/chat";
import { grimoireSeats } from "./modules/practice";
import { STORYTELLER } from "./modules/voice";
import { valueFromReminders } from "./voteValue";

// how likely a made-up player is to raise their hand in an exile
const EXILE_YES = 0.5;
// pauses, in ms: between day abilities at dawn, before a nomination
const TALK_GAP = [2500, 5000];
const NOMINATE_GAP = [3000, 6000];
// the Fisherman visits the storyteller: chance per day, from day 2
const FISHERMAN_VISIT = 0.3;
// the Puzzlemaster guesses who is drunk: chance per day, from day 2
const PUZZLEMASTER_GUESS = 0.2;
// the Amnesiac guesses their ability: chance per day, and what about
const AMNESIAC_GUESS = 0.6;
const AMNESIAC_TOPICS = [
  "dead",
  "votes",
  "neighbours",
  "demon",
  "minions",
  "outsiders",
  "nominations",
  "night",
  "alignment",
];
// the chance that someone mad (Cerenovus, Harpy) breaks madness
const BREAK_MADNESS = 0.05;
// the Pixie says they are their Townsfolk: chance per day, until this day
const PIXIE_CLAIM = 0.5;
const PIXIE_DAYS = 3;

const between = ([min, max]) => min + Math.random() * (max - min);

/**
 * Store plugin for practice games by day, with "Automatic" on (see
 * src/practiceDay.js for how they act, almost all at random):
 *
 * - Nobody talks at dawn, except to use a day ability: the Slayer may
 *   shoot, the Gossip make a statement, the Juggler guess (day 1), the
 *   Savant visit the storyteller and the Artist ask their question (in the
 *   private chat), and a player made mad by the Cerenovus says they are
 *   that character. The Moonchild and the Klutz choose someone when they
 *   learn they died.
 * - When the storyteller announces that nominations are open (and on the
 *   second and last call) someone may nominate, then maybe someone else
 *   after each vote.
 * - When the clock hand starts, each one raises a hand or not.
 * - The last day (3 alive): everyone who can nominates, and each good
 *   player nominates and votes for the one they think is the Demon.
 * - At night, store.$practiceTown.viewOf() tells the cards window what a
 *   made-up player knows (with the grimoire, if they were shown it), so
 *   they choose by it (src/practiceBrain.js).
 *
 * What each one remembers lives here, for this page load.
 */
export default (store) => {
  const isActive = () =>
    store.state.practice.active && !store.state.session.gameOver;
  const isAuto = () => isActive() && store.state.practice.auto;

  // player ID -> { shot, gossiped, moonchild, klutz, juggled, savant,
  // artist, dawnCards, mad, suspect }
  let minds = {};
  // player ID -> the grimoire they were shown (the Spy): { players: [{
  // name, roleId, alignment }], bluffs: [role IDs] }
  let seen = {};
  // the storyteller's open call for nominations (an announcement key)
  let call = null;
  // Virgins already nominated once: her ability is spent (names)
  let tested = [];
  // the last nomination: { nominator, day } (a nominator who dies before
  // the vote was executed by the Virgin: no more nominations that day)
  let lastNomination = null;
  // the day nominations ended (an execution by the Virgin)
  let dayOver = null;
  const timers = new Set();
  // a nomination is on its way (said, about to be made): only one at a time
  let nominating = null;
  let aboutToNominate = false;

  const later = (fn, ms) => {
    const timer = setTimeout(() => {
      timers.delete(timer);
      fn();
    }, ms);
    timers.add(timer);
  };
  const cancelAll = () => {
    timers.forEach((timer) => clearTimeout(timer));
    timers.clear();
    if (nominating) clearTimeout(nominating);
    nominating = null;
    aboutToNominate = false;
  };
  // the next nomination attempt, replacing one already waiting
  const nominateSoon = () => {
    if (aboutToNominate) return;
    if (nominating) clearTimeout(nominating);
    nominating = setTimeout(tryNominate, between(NOMINATE_GAP));
  };
  const forget = () => {
    cancelAll();
    minds = {};
    seen = {};
    call = null;
    tested = [];
    lastNomination = null;
    dayOver = null;
  };

  const roleById = (id) =>
    store.state.roles.get(id) || store.getters.rolesJSONbyId.get(id) || null;
  const roleName = (id) => {
    const role = roleById(id);
    return role ? store.getters.localizeRole(role).name : id;
  };
  const scriptRoles = () =>
    [...store.state.roles.values()].filter(
      ({ team }) => !["traveller", "fabled", "loric"].includes(team),
    );
  const day = () => store.state.grimoire.nightCount || 1;
  // the Vortox on the script, and nobody about to die yet: no execution
  // today loses the game
  const mustExecute = () =>
    store.state.roles.has("vortox") &&
    !condemnedOf(store.getters["session/votesToBeat"]);

  // until: { playerId, messageId }, only that player's cards sent before
  // that one (the card they are answering now)
  const cardsOf = (playerId, until = null) =>
    store.state.chat.messages
      .filter(
        (message) =>
          message.channel === dmTab(playerId) &&
          message.from === STORYTELLER &&
          message.card &&
          !(
            until &&
            until.playerId === playerId &&
            message.id >= until.messageId
          ),
      )
      .map(({ card, choice, at }) => ({ card, choice, at }));

  /** Their personality's traits, rolled now if they have none yet. */
  const traitsFor = (playerId) => {
    let id = store.state.practice.personalities[playerId];
    if (!id) {
      id = rollPersonality();
      store.commit("practice/setPersonality", {
        id: playerId,
        personality: id,
      });
    }
    return traitsOf(id);
  };

  /**
   * An evil player who was shown the grimoire (the Spy) knows the whole
   * evil team.
   */
  const withGrimoire = (me, playerId) => {
    const grimoire = seen[playerId];
    if (!grimoire || me.alignment !== "evil") return me;
    return {
      ...me,
      teammates: grimoire.players
        .filter(
          ({ alignment, name }) => alignment === "evil" && name !== me.name,
        )
        .map(({ name }) => name),
      demons: grimoire.players
        .filter(
          ({ roleId, name }) =>
            name !== me.name && (roleById(roleId) || {}).team === "demon",
        )
        .map(({ name }) => name),
      bluffs: [...new Set([...me.bluffs, ...grimoire.bluffs])],
    };
  };

  /** What a made-up player saw when shown the grimoire. */
  const remember = (playerId, grimoire) => {
    const { players } = store.state.players;
    seen[playerId] = {
      players: grimoire.players.map(({ roleId, alignmentIndex }, index) => {
        const role = roleById(roleId) || {};
        return {
          name: players[index] ? players[index].name : "",
          roleId,
          alignment: alignmentOf(role.team, alignmentIndex),
        };
      }),
      bluffs: (grimoire.bluffs || []).filter(Boolean),
    };
  };

  /** Everyone as the made-up players see themselves. */
  const town = (until = null) => {
    const seats = grimoireSeats(store.state.players.players);
    const people = seats.map((seat) => {
      const cards = cardsOf(seat.id, until);
      const me = withGrimoire(knowledgeOf(seat, cards, roleById), seat.id);
      const mind = minds[seat.id] || (minds[seat.id] = {});
      return { seat, me, mind, cards, traits: traitsFor(seat.id) };
    });
    return { seats, people };
  };
  // the names of the alive ones among town()'s people
  const aliveNames = (people) =>
    people.filter(({ seat }) => !seat.isDead).map(({ seat }) => seat.name);

  /**
   * What a made-up player knows, for the card they are answering
   * (messageId): { me }, or null.
   */
  const viewOf = (playerId, messageId) => {
    if (!isActive()) return null;
    const { people } = town({ playerId, messageId });
    const person = people.find(({ seat }) => seat.id === playerId);
    return person ? { me: person.me } : null;
  };
  store.$practiceTown = { viewOf };

  // a made-up player speaks in the town square, or writes to the
  // storyteller in private
  const say = (playerId, key, values = {}) => {
    if (typeof store.$chat.sayAs !== "function") return;
    store.$chat.sayAs(playerId, i18n.t(`practice.say.${key}`, values));
  };
  const write = (playerId, key, values = {}) => {
    if (typeof store.$chat.writeAs !== "function") return;
    store.$chat.writeAs(playerId, i18n.t(`practice.say.${key}`, values));
  };
  const awake = () => isAuto() && !store.state.grimoire.isNight;

  /** Dawn: day abilities, one after the other. */
  const dawn = () => {
    const { people } = town();
    // made mad last night (the Cerenovus, the Harpy): they say it today
    people.forEach(({ mind, cards }) => {
      const fresh = cards.slice(mind.dawnCards || 0);
      mind.dawnCards = cards.length;
      const mad = madnessIn(fresh);
      mind.mad = mad ? { day: day(), roleId: mad } : null;
      const evil = harpyMadnessIn(fresh);
      mind.harpy = evil ? { day: day(), name: evil } : null;
    });
    const steps = [
      madness,
      pixie,
      slayer,
      gossip,
      sectsAndViolets,
      visits,
      moonchildren,
    ];
    let wait = 0;
    steps.forEach((step) => {
      wait += between(TALK_GAP);
      later(() => {
        if (awake()) step(town().people);
      }, wait);
    });
  };

  /**
   * Made mad by the Cerenovus: they say they are that character. By the
   * Harpy: they say that player is evil. Or, rarely, they break madness.
   */
  const madness = (people) => {
    people.forEach(({ seat, mind }) => {
      if (seat.isDead) return;
      // now and then, someone breaks madness: the storyteller decides
      const breaks = () => Math.random() < BREAK_MADNESS;
      if (mind.mad && mind.mad.day === day()) {
        const role = roleName(mind.mad.roleId);
        say(seat.id, breaks() ? "notMad" : "claim", { role });
      }
      if (mind.harpy && mind.harpy.day === day()) {
        const { name } = mind.harpy;
        say(seat.id, breaks() ? "harpyBreak" : "harpy", { name });
      }
    });
  };

  /**
   * The Pixie says they are the Townsfolk they learnt (mad about it): on
   * days 1 to 3, by chance, once per game.
   */
  const pixie = (people) => {
    people.forEach(({ seat, me, mind, cards }) => {
      if (seat.isDead || me.role.id !== "pixie" || mind.pixie) return;
      if (day() > PIXIE_DAYS || Math.random() >= PIXIE_CLAIM) return;
      const learnt = cards
        .flatMap(({ card }) => (card ? partsOf(card) : []))
        .filter(({ phrase }) => phrase !== "notInPlay")
        .flatMap(({ roles }) => roles)
        .map(roleById)
        .find(
          (role) => role && role.team === "townsfolk" && role.id !== "pixie",
        );
      if (!learnt) return;
      mind.pixie = true;
      say(seat.id, "claim", { role: roleName(learnt.id) });
    });
  };

  /** The Slayer may shoot, once per game. */
  const slayer = (people) => {
    const alive = aliveNames(people);
    people.forEach(({ seat, me, mind }) => {
      if (mind.shot || seat.isDead) return;
      const target = slayerShot(me, { alive });
      if (!target) return;
      mind.shot = true;
      say(seat.id, "slayer", { role: roleName(me.role.id), name: target });
    });
  };

  /** The Gossip may make a statement, once a day. */
  const gossip = (people) => {
    const alive = aliveNames(people);
    people.forEach(({ seat, me, mind }) => {
      if (seat.isDead || mind.gossiped === day()) return;
      const target = gossipStatement(me, { alive });
      if (!target) return;
      mind.gossiped = day();
      say(seat.id, "gossip", { role: roleName(me.role.id), name: target });
    });
  };

  /**
   * Day abilities of Sects & Violets: the Juggler's guesses (day 1), the
   * Savant's visit (each day), the Artist's question (once).
   */
  const sectsAndViolets = (people) => {
    const alive = aliveNames(people);
    people.forEach(({ seat, me, mind }) => {
      if (seat.isDead) return;
      const role = roleName(me.role.id);
      if (me.role.id === "juggler" && day() === 1 && !mind.juggled) {
        mind.juggled = true;
        const guesses = jugglerGuesses(me, {
          alive,
          scriptRoles: scriptRoles(),
        });
        if (!guesses) return;
        say(seat.id, "juggler", {
          role,
          guesses: guesses
            .map(({ name, roleId }) =>
              i18n.t("practice.say.pair", { name, role: roleName(roleId) }),
            )
            .join(" "),
        });
      }
      if (me.role.id === "savant" && mind.savant !== day()) {
        mind.savant = day();
        write(seat.id, "savant", { role });
      }
      if (me.role.id === "artist" && !mind.artist) {
        const name = artistQuestion(me, { alive });
        if (!name) return;
        mind.artist = true;
        write(seat.id, "artist", { role, name });
      }
    });
  };

  /**
   * Private visits: the Fisherman asks for advice and the Puzzlemaster
   * guesses who is drunk (once each, from day 2), the Amnesiac guesses what
   * their ability is about (by chance, each day).
   */
  const visits = (people) => {
    people.forEach(({ seat, me, mind }) => {
      if (seat.isDead) return;
      const role = roleName(me.role.id);
      if (me.role.id === "fisherman" && !mind.fished && day() >= 2) {
        if (Math.random() < FISHERMAN_VISIT) {
          mind.fished = true;
          write(seat.id, "fisherman", { role });
        }
      }
      if (me.role.id === "puzzlemaster" && !mind.puzzled && day() >= 2) {
        const others = people
          .map(({ seat: other }) => other.name)
          .filter((name) => name !== seat.name);
        if (others.length && Math.random() < PUZZLEMASTER_GUESS) {
          mind.puzzled = true;
          write(seat.id, "puzzlemaster", { role, name: pickOne(others) });
        }
      }
      if (me.role.id === "amnesiac" && mind.amnesiac !== day()) {
        mind.amnesiac = day();
        if (Math.random() < AMNESIAC_GUESS) {
          const topic = i18n.t(`practice.topics.${pickOne(AMNESIAC_TOPICS)}`);
          write(seat.id, "amnesiac", { role, topic });
        }
      }
    });
  };

  /**
   * Dead Moonchildren and Klutzes who haven't chosen yet choose someone, in
   * public.
   */
  const moonchildren = (people) => {
    const alive = aliveNames(people);
    people.forEach(({ seat, me, mind }) => {
      // brought back (Shabaloth, Professor): they choose again next time
      if (!seat.isDead) mind.moonchild = mind.klutz = false;
      if (!seat.isDead) return;
      const role = roleName(me.role.id);
      const klutz = !mind.klutz && klutzChoice(me, { alive });
      if (klutz) {
        mind.klutz = true;
        say(seat.id, "klutz", { role, name: klutz });
      }
      const target = !mind.moonchild && moonchildChoice(me, { alive });
      if (target) {
        mind.moonchild = true;
        say(seat.id, "moonchild", { role, name: target });
      }
    });
  };

  /**
   * The last day: whom this good player thinks is the Demon, picked once a
   * day among the alive (again if that one died meanwhile).
   */
  const suspectOf = (person, alive) => {
    const { me, mind } = person;
    const kept = mind.suspect;
    if (kept && kept.day === day() && alive.includes(kept.name)) {
      return kept.name;
    }
    const name = finalSuspect(me, { alive });
    mind.suspect = name ? { day: day(), name } : null;
    return name;
  };

  /** Nominate now: say it, then the nomination itself a moment later. */
  const nominate = (playerId, target, key, values = {}) => {
    say(playerId, key, { name: target, ...values });
    aboutToNominate = true;
    nominating = setTimeout(() => {
      nominating = null;
      aboutToNominate = false;
      if (!isAuto() || store.state.session.nomination) return;
      const seats = store.state.players.players;
      const from = seats.findIndex(({ id }) => id === playerId);
      const to = seats.findIndex(({ name }) => name === target);
      if (from < 0 || to < 0 || seats[to].wasNominated) return;
      const mind = minds[playerId] || (minds[playerId] = {});
      if (seats[from].hasNominated && !bansheeMayNominate(seats[from], mind)) {
        return;
      }
      mind.hasNominatedOnce = true;
      const today = mind.nominations && mind.nominations.day === day();
      mind.nominations = {
        day: day(),
        count: (today ? mind.nominations.count : 0) + 1,
      };
      store.dispatch("session/nominate", [from, to]);
    }, 1500);
  };

  /**
   * The Banshee with her ability (the "Has Ability" reminder): she may
   * nominate twice per day, alive or dead.
   */
  const bansheeMayNominate = (player, mind) => {
    const hasAbility = (player.reminders || []).some(
      ({ role, name }) => role === "banshee" && name === "Has Ability",
    );
    if (!player.role || player.role.id !== "banshee" || !hasAbility) {
      return false;
    }
    const { nominations } = mind;
    return !nominations || nominations.day !== day() || nominations.count < 2;
  };

  /** A Saint about to be executed nominates someone else. */
  const tryEscape = (people, nominees) => {
    const condemned = condemnedOf(store.getters["session/votesToBeat"]);
    if (!condemned) return false;
    const person = people.find(({ seat }) => seat.name === condemned);
    const player =
      person &&
      store.state.players.players.find(({ id }) => id === person.seat.id);
    if (!player || player.isDead || player.hasNominated) return false;
    const target = saintEscape(person.me, { condemned, nominees });
    if (!target) return false;
    nominate(person.seat.id, target, "escape.saint", {
      role: roleName(person.me.role.id),
    });
    return true;
  };

  /** Someone may nominate, picked at random among those who want to. */
  const tryNominate = () => {
    nominating = null;
    const { session, grimoire, players } = store.state;
    if (!isAuto() || grimoire.isNight || session.nomination) return;
    if (dayOver === day()) return;
    const { seats, people } = town();
    // a Bishop alive: only the storyteller nominates
    const bishop = seats.some(
      ({ role, isDead }) => !isDead && role && role.id === "bishop",
    );
    if (bishop) return;
    const nominees = players.players
      .filter((player) => !player.wasNominated && !player.isDead)
      .map(({ name }) => name);
    if (tryEscape(people, nominees) || !call) return;
    const virgin = seats.find(
      ({ role, name, isDead }) =>
        !isDead &&
        role &&
        role.id === "virgin" &&
        !tested.includes(name) &&
        nominees.includes(name),
    );
    const canNominate = ({ seat, me, mind }) => {
      const player = players.players.find(({ id }) => id === seat.id);
      // the Golem nominates once per game
      if (me.role.id === "golem" && mind.hasNominatedOnce) return false;
      if (player && bansheeMayNominate(player, mind)) return true;
      return player && !player.isDead && !player.hasNominated;
    };
    // the last day: everyone nominates, nobody holds back
    if (isFinalDay(seats)) {
      const alive = aliveNames(people);
      const wishes = people
        .filter(canNominate)
        .map((person) => ({
          person,
          target: finalNomination(person.me, {
            nominees,
            suspect: suspectOf(person, alive),
          }),
        }))
        .filter(({ target }) => target);
      const wish = pickOne(wishes);
      if (!wish) call = null;
      else nominate(wish.person.seat.id, wish.target, "nominate.plain");
      return;
    }
    const context = {
      nominees,
      call,
      today: players.players.filter((player) => player.hasNominated).length,
      mayor: isMayorStandoff(seats),
      vortox: mustExecute(),
      virgin: virgin ? virgin.name : null,
    };
    const wishes = people
      .filter(canNominate)
      .map((person) => ({
        person,
        target: nominationOf(person.me, { ...context, traits: person.traits }),
      }))
      .filter(({ target }) => target);
    const wish = pickOne(wishes);
    if (!wish) {
      // nobody wants to: until the storyteller calls again
      call = null;
      return;
    }
    nominate(wish.person.seat.id, wish.target, "nominate.plain");
  };

  /** A Butler's master (the last player they chose), or null if none yet. */
  const butlerMaster = (me) => {
    if (me.role.id !== "butler") return null;
    const chosen = me.choices.filter(({ phrase }) => phrase === "choosePlayer");
    return chosen.length ? chosen[chosen.length - 1].choice[0] : null;
  };

  /** The clock hand starts: everyone raises a hand or not. */
  const vote = () => {
    const { players } = store.state.players;
    const { nomination } = store.state.session;
    if (!nomination) return;
    const nominee = players[nomination[1]];
    const isExile = !!nominee && nominee.role.team === "traveller";
    const { seats, people } = town();
    const mayor = isMayorStandoff(seats);
    const vortox = mustExecute();
    const finalDay = isFinalDay(seats);
    const alive = aliveNames(people);
    const counts = {};
    const decide = (player, index) => {
      const canVote = !player.isVoteless || isExile;
      // the vote costs them their ghost vote (not in an exile, nor for a
      // Banshee with her ability)
      const spendsGhostVote =
        player.isDead && !isExile && valueFromReminders(player.reminders) !== 2;
      const person = people.find(({ seat }) => seat.id === player.id);
      let yes = false;
      if (canVote && isExile) yes = Math.random() < EXILE_YES;
      else if (canVote && person && finalDay) {
        // the last day: the dead spend their ghost vote on it too
        yes = finalVote(person.me, {
          nominee: nominee && nominee.name,
          suspect: suspectOf(person, alive),
        });
      } else if (canVote && person) {
        yes = votesFor(person.me, {
          nominee: nominee && nominee.name,
          dead: spendsGhostVote,
          mayor,
          vortox,
          traits: person.traits,
        });
      }
      // the Zealot votes for every nomination with 5 or more alive
      // (travellers count)
      const zealot =
        !isExile &&
        person &&
        !player.isDead &&
        person.me.role.id === "zealot" &&
        alive.length >= 5;
      if (zealot) yes = true;
      // the Butler only votes if their master does
      const master = !isExile && person ? butlerMaster(person.me) : null;
      if (yes && master !== null) {
        const seat = players.findIndex(({ name }) => name === master);
        yes = seat >= 0 && counts[seat] > 0;
      }
      counts[index] = yes ? (player.hasTwoVotes ? 2 : 1) : 0;
    };
    const isButler = (player) => {
      const person = people.find(({ seat }) => seat.id === player.id);
      return !!person && butlerMaster(person.me) !== null;
    };
    players.forEach((player, index) => {
      if (!isButler(player)) decide(player, index);
    });
    players.forEach((player, index) => {
      if (isButler(player)) decide(player, index);
    });
    players.forEach((player, index) => {
      if (store.state.session.votes[index] !== counts[index]) {
        store.commit("session/voteSync", [index, counts[index]]);
      }
    });
  };

  store.subscribe(({ type, payload }, state) => {
    if (type === "practice/setActive" && !payload) forget();
    if (!isActive()) return;
    switch (type) {
      // the grimoire shown to a made-up player (the Spy)
      case "session/setGrimoireView":
        if (payload && payload.status === "sent" && payload.playerId) {
          remember(
            payload.playerId,
            payload.grimoire || store.getters["session/grimoireSnapshot"],
          );
        }
        break;
      case "toggleNight":
        cancelAll();
        call = null;
        if (!state.grimoire.isNight && isAuto() && state.grimoire.nightCount)
          dawn();
        break;
      case "session/setAnnouncement":
        if (payload && NOMINATE_AT[payload.key] && isAuto()) {
          call = payload.key;
          nominateSoon();
        }
        break;
      // a vote is over: the next one may nominate
      case "session/nomination":
        if (state.session.nomination) {
          const [from, to] = state.session.nomination;
          const seats = grimoireSeats(state.players.players);
          if (seats[from] && seats[to]) {
            lastNomination = { nominator: seats[from].name, day: day() };
            const { role, name } = seats[to];
            if (role && role.id === "virgin" && !tested.includes(name)) {
              tested.push(name);
            }
          }
        }
        if (!state.session.nomination && isAuto()) nominateSoon();
        break;
      case "players/update":
        if (
          payload &&
          payload.property === "isDead" &&
          payload.value &&
          !state.grimoire.isNight
        ) {
          // the nominator died before any vote: the Virgin's ability
          const name = payload.player.name;
          const voted = state.session.voteHistory.some(
            (entry) => entry.day === day() && entry.nominator === name,
          );
          if (
            lastNomination &&
            lastNomination.day === day() &&
            lastNomination.nominator === name &&
            !voted
          ) {
            dayOver = day();
            call = null;
          }
          // a Moonchild or a Klutz executed chooses at once
          if (isAuto()) {
            later(() => {
              if (awake()) moonchildren(town().people);
            }, between(TALK_GAP));
          }
        }
        break;
      case "session/lockVote":
        if (state.session.lockedVote === 1) vote();
        break;
      case "practice/setAuto":
        if (!payload) {
          cancelAll();
          call = null;
        }
        break;
      case "session/newGame":
      case "session/setGameOver":
        if (type === "session/newGame" || payload) forget();
        break;
    }
  });
};
