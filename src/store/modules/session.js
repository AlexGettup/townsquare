import { alignmentOf } from "../../cards";

/**
 * Handle a vote request.
 * If the vote is from a seat that is already locked, ignore it.
 * @param state session state
 * @param index seat of the player in the circle
 * @param vote number of votes
 */
const handleVote = (state, [index, vote]) => {
  if (!state.nomination) return;
  state.votes = [...state.votes];
  state.votes[index] =
    vote === undefined ? Math.abs(state.votes[index] - 1) : vote;
};

const state = () => ({
  sessionId: "",
  isSpectator: false,
  isReconnecting: false,
  playerCount: 0,
  ping: 0,
  playerId: "",
  claimedSeat: -1,
  nomination: false,
  votes: [],
  lockedVote: 0,
  votingSpeed: 1000,
  allowSelfNaming: true,
  isVoteInProgress: false,
  // secret vote (Organ Grinder): players only send their hand to the
  // storyteller, and only the storyteller sees hands and the count
  isVoteHidden: false,
  voteHistory: [],
  markedPlayer: -1,
  isVoteHistoryAllowed: true,
  isVoteWatchingAllowed: true,
  isRolesDistributed: false,
  // ST: characters handed out to each player ID, so a player who was away
  // (phone in the background…) still gets theirs
  dealtRoles: {},
  // ST: alignmentIndex sent to a player with their character (Snake
  // Charmer, Fang Gu, Goon), by player ID, for the same reason
  dealtAlignments: {},
  // ST: this page load picked up a saved game (see store/persistence.js)
  isGameResumed: false,
  // the day timer everyone sees: { endsAt (this device's clock), duration }
  dayTimer: null,
  // the game ended: { winner: "good" | "evil", players: [{ roleId,
  // alignmentIndex, reminders }] by seat, bluffs: [roleId], revealed: [seat
  // index], done }. The grim reveal: every token lies face down until the
  // storyteller turns it over (revealed); once all are (done), the winner,
  // reminders and bluffs show. Players get only what is revealed so far
  // (publicGameOver) and see this grimoire instead of their own until the
  // storyteller deals again
  gameOver: null,
  // ST, on touch screens: the face-down token they turned over for themselves
  // only, during the grim reveal (seat index, -1 for none). Never sent
  grimPeek: -1,
  // the storyteller's latest announcement to the town: { id, key, text }, a
  // preset (key, translated on each device) or their own words (text)
  announcement: null,
  // player: the storyteller's grimoire they were shown (Spy), same shape as
  // gameOver without the winner. Until they close it or day comes
  shownGrimoire: null,
  // ST: player ID -> "sent" | "seen", the grimoire shown to them tonight
  grimoireViews: {},
  // ST: player ID whose grimoire to show is being edited (GrimoireEditor)
  editingGrimoireFor: null,
  // pointing vote (Boomdandy), the same for everyone: null, { since } while
  // players point (each answers a card, see chat), then { since, pairs:
  // [[from, to] names] } once the storyteller reveals who pointed at whom
  pointing: null,
  messages: [],
});

/** The grim reveal is going on: some tokens still lie face down. */
export const isRevealing = (gameOver) => !!gameOver && gameOver.done === false;

/**
 * What players may know of the end of the game: the seats turned over so far,
 * and the winner, reminders and bluffs once every seat is.
 */
export const publicGameOver = (gameOver) => {
  if (!isRevealing(gameOver)) return gameOver;
  const revealed = gameOver.revealed || [];
  return {
    winner: null,
    done: false,
    revealed,
    players: gameOver.players.map((seat, index) =>
      revealed.includes(index)
        ? { roleId: seat.roleId, alignmentIndex: seat.alignmentIndex }
        : null,
    ),
    bluffs: [],
  };
};

const getters = {
  /** ST: the grimoire as it is now, as players get to see it. */
  grimoireSnapshot: (state, getters, rootState) => ({
    players: rootState.players.players.map(
      ({ role, alignmentIndex, reminders }) => ({
        roleId: (role && role.id) || "",
        alignmentIndex: alignmentIndex || 0,
        reminders: reminders.map((reminder) => ({ ...reminder })),
      }),
    ),
    bluffs: rootState.bluffs.map((role) => (role && role.id) || ""),
  }),
  /**
   * Today's highest execution vote that reached the majority, the one a new
   * nomination has to tie or beat: { count, nominees: [names] }, or null.
   * Two or more at the top are tied (nobody is about to die).
   */
  votesToBeat: (state, getters, rootState) => {
    const day = rootState.grimoire.nightCount;
    const today = state.voteHistory.filter(
      (vote) =>
        vote.day === day &&
        vote.type === "Execution" &&
        vote.count >= vote.majority,
    );
    if (!today.length) return null;
    const count = Math.max(...today.map((vote) => vote.count));
    const nominees = today
      .filter((vote) => vote.count === count)
      .map(({ nominee }) => nominee);
    return { count, nominees };
  },
  /** Players: the grimoire to show instead of theirs, if any. */
  revealedGrimoire: (state) =>
    state.isSpectator ? state.gameOver || state.shownGrimoire : null,
};

const actions = {
  /**
   * Storyteller: start a pointing vote (Boomdandy). Every seated player gets
   * a card to point at a seat; only the storyteller sees the answers until
   * they reveal them.
   */
  startPointing({ state, commit, dispatch, rootState }) {
    if (state.isSpectator) return;
    commit("setPointing", { since: Date.now() });
    rootState.players.players.forEach(({ id }) => {
      if (!id) return;
      dispatch(
        "chat/sendCard",
        {
          to: id,
          card: {
            phrase: "pointAtPlayer",
            text: "",
            roles: [],
            players: [],
            number: null,
            answer: null,
          },
        },
        { root: true },
      );
    });
  },
  /**
   * Storyteller: one player nominates another (seat indexes). Both get their
   * mark next to the name until the day ends (synced to the players).
   */
  nominate({ commit, rootState }, [from, to]) {
    commit("nomination", { nomination: [from, to] });
    const { players } = rootState.players;
    [
      [players[from], "hasNominated"],
      [players[to], "wasNominated"],
    ].forEach(([player, property]) => {
      if (player && !player[property]) {
        commit(
          "players/update",
          { player, property, value: true },
          { root: true },
        );
      }
    });
  },
  /**
   * Storyteller: end the game. Everyone sees the winner and the grimoire as it
   * is now, by day, back in the plaza.
   */
  /**
   * Storyteller: start a new game with the same players in the same seats.
   * Roles, reminders, deaths, votes, nights and the end of the last game go
   * away; players clear theirs when they get "newGame" (socket.js).
   */
  newGame({ state, commit, dispatch, rootState }) {
    if (state.isSpectator) return;
    if (state.nomination) commit("nomination");
    if (state.dayTimer) commit("setDayTimer", null);
    if (rootState.grimoire.isNight)
      commit("toggleNight", false, { root: true });
    commit("setNightCount", 0, { root: true });
    commit("setMarkedPlayer", -1);
    commit("clearVoteHistory");
    commit("setGameOver", null);
    commit("setPointing", null);
    commit("setGrimoireView", null);
    commit("setDealtRoles", {});
    commit("setDealtAlignments", {});
    commit("distributeRoles", false);
    dispatch("players/clearRoles", undefined, { root: true });
    commit("newGame");
  },
  /**
   * Storyteller: give one seated player a new character and alignment (Snake
   * Charmer, Pit-Hag, Barber, Fang Gu, Goon…), on the grimoire and on their
   * device only, with a "You are" card. Nobody else learns anything.
   */
  sendCharacter({ state, commit, dispatch }, { player, role, alignmentIndex }) {
    if (state.isSpectator || !player || !player.id || !role || !role.id) return;
    commit(
      "players/update",
      { player, property: "role", value: role },
      { root: true },
    );
    commit(
      "players/update",
      { player, property: "alignmentIndex", value: alignmentIndex },
      { root: true },
    );
    // the socket sends it to that player (store/socket.js)
    commit("setDealtRole", {
      playerId: player.id,
      roleId: role.id,
      alignmentIndex,
    });
    dispatch(
      "chat/sendCard",
      {
        to: player.id,
        card: {
          phrase: "youAre",
          text: "",
          roles: [role.id],
          players: [],
          number: null,
          answer: null,
          alignment: alignmentOf(role.team, alignmentIndex),
        },
      },
      { root: true },
    );
  },
  endGame({ state, commit, dispatch, getters, rootState }, winner) {
    if (state.isSpectator) return;
    if (state.nomination) commit("nomination");
    if (state.dayTimer) commit("setDayTimer", null);
    if (rootState.grimoire.isNight)
      commit("toggleNight", false, { root: true });
    const snapshot = getters.grimoireSnapshot;
    // empty seats have nothing to turn over
    const revealed = snapshot.players
      .map((seat, index) => (seat.roleId ? -1 : index))
      .filter((index) => index >= 0);
    commit("setGrimPeek", -1);
    commit("setGameOver", {
      winner,
      ...snapshot,
      revealed,
      done: revealed.length === snapshot.players.length,
    });
    dispatch("voice/gather", { sound: false }, { root: true });
  },
  /**
   * Storyteller, grim reveal: turn one seat's token over for everyone. The
   * last one shows the winner, reminders and bluffs.
   */
  revealSeat({ state, commit }, index) {
    const { gameOver } = state;
    if (state.isSpectator || !isRevealing(gameOver)) return;
    if (gameOver.revealed.includes(index) || !gameOver.players[index]) return;
    const revealed = [...gameOver.revealed, index];
    commit("setGrimPeek", -1);
    commit("setGameOver", {
      ...gameOver,
      revealed,
      done: revealed.length >= gameOver.players.length,
    });
  },
};

// mutations helper functions
const set = (key) => (state, val) => {
  state[key] = val;
};

const mutations = {
  setPlayerId: set("playerId"),
  setPlayerSecret: set("playerSecret"),
  setSpectator: set("isSpectator"),
  setReconnecting: set("isReconnecting"),
  setPlayerCount: set("playerCount"),
  setPing: set("ping"),
  setVotingSpeed: set("votingSpeed"),
  setVoteInProgress: set("isVoteInProgress"),
  setVoteHidden: set("isVoteHidden"),
  setMarkedPlayer: set("markedPlayer"),
  setNomination: set("nomination"),
  setAllowSelfNaming: set("allowSelfNaming"),
  setVoteHistoryAllowed: set("isVoteHistoryAllowed"),
  setVoteWatchingAllowed: set("isVoteWatchingAllowed"),
  claimSeat: set("claimedSeat"),
  distributeRoles: set("isRolesDistributed"),
  setDealtRoles: set("dealtRoles"),
  setDealtAlignments: set("dealtAlignments"),
  /** One player's new character (see the sendCharacter action). */
  setDealtRole(state, { playerId, roleId, alignmentIndex }) {
    state.dealtRoles = { ...state.dealtRoles, [playerId]: roleId };
    state.dealtAlignments = {
      ...state.dealtAlignments,
      [playerId]: alignmentIndex,
    };
  },
  setGameResumed: set("isGameResumed"),
  /** Start ({ remaining, duration } in ms) or stop (null) the day timer. */
  setGameOver(state, gameOver) {
    state.gameOver = gameOver;
    if (!isRevealing(gameOver)) state.grimPeek = -1;
  },
  setGrimPeek: set("grimPeek"),
  setAnnouncement: set("announcement"),
  setShownGrimoire: set("shownGrimoire"),
  /** Player: done looking at the grimoire (tells the storyteller). */
  closeShownGrimoire(state) {
    state.shownGrimoire = null;
  },
  /**
   * ST: { playerId, status: "sent" | "seen" }, or null to forget them all.
   * "sent" may carry the grimoire to send, edited (see GrimoireEditor).
   */
  setPointing: set("pointing"),
  setEditingGrimoire: set("editingGrimoireFor"),
  setGrimoireView(state, view) {
    state.grimoireViews = view
      ? { ...state.grimoireViews, [view.playerId]: view.status }
      : {};
  },
  setDayTimer(state, timer) {
    state.dayTimer = timer
      ? { endsAt: Date.now() + timer.remaining, duration: timer.duration }
      : null;
  },
  setVoteHistory: set("voteHistory"),
  setSessionId(state, sessionId) {
    state.sessionId = sessionId
      .toLocaleLowerCase()
      .replace(/[^0-9a-z]/g, "")
      .substr(0, 10);
  },
  nomination(
    state,
    { nomination, votes, votingSpeed, lockedVote, isVoteInProgress } = {},
  ) {
    state.nomination = nomination || false;
    state.votes = votes || [];
    state.votingSpeed = votingSpeed || state.votingSpeed;
    state.lockedVote = lockedVote || 0;
    state.isVoteInProgress = isVoteInProgress || false;
  },
  /**
   * Create an entry in the vote history log. Requires current player array because it might change later in the game.
   * Only stores votes that were completed.
   * @param state
   * @param payload { players, day } (day: the day count, to know today's
   * votes), or just the players
   */
  addHistory(state, payload) {
    const { players, day } = Array.isArray(payload)
      ? { players: payload }
      : payload;
    if (!state.isVoteHistoryAllowed && state.isSpectator) return;
    if (!state.nomination || state.lockedVote <= players.length) return;
    const isExile = players[state.nomination[1]].role.team === "traveller";
    const votes = [];
    let count = 0;
    for (var i = 0; i < players.length; i++) {
      const vote = state.votes[i] === true ? 1 : state.votes[i] || 0;
      const weight = players[i].voteWeight || 1;
      count += vote * weight;
      // a Thief's target counts against: listed with a minus sign
      for (var j = 0; j < vote * Math.abs(weight); j++) {
        votes.push(weight < 0 ? "−" + players[i].name : players[i].name);
      }
    }

    state.voteHistory.push({
      timestamp: new Date(),
      day,
      nominator: players[state.nomination[0]].name,
      nominee: players[state.nomination[1]].name,
      type: isExile ? "Exile" : "Execution",
      majority: Math.ceil(
        players.filter((player) => !player.isDead || isExile).length / 2,
      ),
      votes: votes,
      count: count,
    });
  },
  clearVoteHistory(state) {
    state.voteHistory = [];
  },
  /** Marks the start of a new game (see the newGame action); no state. */
  // eslint-disable-next-line no-unused-vars
  newGame(state) {},
  /**
   * Store a vote with and without syncing it to the live session.
   * This is necessary in order to prevent infinite voting loops.
   * @param state
   * @param vote
   */
  vote: handleVote,
  voteSync: handleVote,
  lockVote(state, lock) {
    state.lockedVote = lock !== undefined ? lock : state.lockedVote + 1;
  },
};

export default {
  namespaced: true,
  state,
  getters,
  actions,
  mutations,
};
