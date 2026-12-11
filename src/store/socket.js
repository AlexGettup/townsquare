import i18n from "../i18n";
import serverUrl from "../serverUrl";
import { publicGameOver } from "./modules/session";

class LiveSession {
  constructor(store) {
    // our own live session server lives in the voice server's Worker
    // (voice-server/src/live.js); VUE_APP_LIVE_SERVER=original (or no voice
    // server) syncs games through the original project's server instead
    this._isOwnServer =
      !!serverUrl && process.env.VUE_APP_LIVE_SERVER !== "original";
    this._wss = this._isOwnServer
      ? serverUrl.replace(/^http/, "ws") + "/live/"
      : "wss://clocktower.live:8001/";
    // our own server doesn't measure latency: each client measures its own
    // (half the round trip of ["rtt"]) and the ping carries it
    this._latency = 0;
    this._rttStart = 0;
    this._socket = null;
    this._isSpectator = true;
    this._gamestate = [];
    this._store = store;
    this._pingInterval = 30 * 1000; // 30 seconds between pings
    this._pingTimer = null;
    this._reconnectTimer = null;
    this._players = {}; // map of players connected to a session
    this._pings = {}; // map of player IDs to ping
    this._hostedChannel = null; // ST: the session the seats belong to
    this._isResuming = false; // ST: connecting to that session again
    this._notify = new Audio(require("@/assets/sounds/roles-notify.mp3"));
    // reconnect to previous session
    const { sessionId, isGameResumed } = this._store.state.session;
    if (sessionId) {
      if (isGameResumed) this._resumeHosting(sessionId);
      this.connect(sessionId);
    }
  }

  /**
   * The storyteller reloaded the page: it's still the same game, so the seats
   * stay. Those who were connected count as such until their ping is overdue,
   * instead of flickering as gone in the meantime.
   * @param channel
   * @private
   */
  _resumeHosting(channel) {
    this._hostedChannel = channel;
    const now = new Date().getTime();
    this._store.state.players.players.forEach(({ id, connected }) => {
      if (id && connected) this._players[id] = now;
    });
  }

  /**
   * Open a new session for the passed channel.
   * @param channel
   * @private
   */
  _open(channel) {
    this.disconnect();
    this._socket = new WebSocket(
      this._wss +
        channel +
        "/" +
        (this._isSpectator
          ? encodeURIComponent(this._store.state.session.playerId) +
            "?secret=" +
            encodeURIComponent(this._store.state.session.playerSecret)
          : "host"),
    );
    this._socket.addEventListener("message", this._handleMessage.bind(this));
    this._socket.onopen = this._onOpen.bind(this);
    this._socket.onclose = (err) => {
      this._socket = null;
      clearInterval(this._pingTimer);
      this._pingTimer = null;
      // coming back to our own game, the host in the way is probably ourselves:
      // the old connection, until the server notices it's dead
      const isOwnHostInTheWay = err.code === 1000 && this._isResuming;
      if (err.code !== 1000 || isOwnHostInTheWay) {
        // connection interrupted, reconnect after 3 seconds
        this._store.commit("session/setReconnecting", true);
        this._reconnectTimer = setTimeout(
          () => this.connect(channel),
          3 * 1000,
        );
      } else {
        this._store.commit("session/setSessionId", "");
        if (err.reason) alert(err.reason);
      }
    };
  }

  /**
   * Send a message through the socket.
   * @param command
   * @param params
   * @private
   */
  _send(command, params) {
    if (this._socket && this._socket.readyState === 1) {
      this._socket.send(JSON.stringify([command, params]));
    }
  }

  /**
   * Send a message directly to a single playerId, if provided.
   * Otherwise broadcast it.
   * @param playerId player ID or "host", optional
   * @param command
   * @param params
   * @private
   */
  _sendDirect(playerId, command, params) {
    if (playerId) {
      this._send("direct", { [playerId]: [command, params] });
    } else {
      this._send(command, params);
    }
  }

  /**
   * Open event handler for socket.
   * @private
   */
  _onOpen() {
    if (this._isSpectator) {
      this._sendDirect(
        "host",
        "getGamestate",
        this._store.state.session.playerId,
      );
    } else {
      this.sendGamestate();
    }
    this._ping();
  }

  /**
   * The app is visible again (back from another app, screen unlocked…):
   * phones freeze background tabs, so reconnect or ping right away instead
   * of waiting for the next timer.
   */
  wakeUp() {
    if (!this._isSpectator || !this._store.state.session.sessionId) return;
    if (this._socket && this._socket.readyState === 1) {
      this._ping();
    } else if (!this._socket) {
      clearTimeout(this._reconnectTimer);
      this.connect(this._store.state.session.sessionId);
    }
  }

  /**
   * Send a ping message with player ID and ST flag.
   * @private
   */
  _ping() {
    this._handlePing();
    if (this._isOwnServer && this._socket && this._socket.readyState === 1) {
      // answered by the server itself (exactly this text), see _handleMessage
      this._rttStart = new Date().getTime();
      this._socket.send('["rtt"]');
    }
    this._send("ping", [
      this._isSpectator
        ? this._store.state.session.playerId
        : Object.keys(this._players).length,
      // the original server replaces "latency" with both ends' latency
      this._isOwnServer ? this._latency : "latency",
    ]);
    clearTimeout(this._pingTimer);
    this._pingTimer = setTimeout(this._ping.bind(this), this._pingInterval);
  }

  /**
   * Handle an incoming socket message.
   * @param data
   * @private
   */
  _handleMessage({ data }) {
    let command, params;
    try {
      [command, params] = JSON.parse(data);
    } catch (err) {
      console.log("unsupported socket message", data);
    }
    switch (command) {
      case "getGamestate":
        this.sendGamestate(params);
        // a player (re)connected: hand them their character if they missed it
        this._resendRole(params);
        break;
      case "edition":
        this._updateEdition(params);
        break;
      case "npcs":
        this._updateNpcs(params);
        break;
      case "gs":
        this._updateGamestate(params);
        break;
      case "clear":
        if (!this._isSpectator) return;
        this._store.dispatch("players/clearRoles");
        break;
      case "player":
        this._updatePlayer(params);
        break;
      case "newRole":
        this._receiveNewRole(params);
        break;
      case "claim":
        this._updateSeat(params);
        break;
      case "rtt":
        if (this._rttStart) {
          this._latency = Math.round(
            (new Date().getTime() - this._rttStart) / 2,
          );
          this._rttStart = 0;
        }
        break;
      case "ping":
        this._handlePing(params);
        break;
      case "nomination":
        if (!this._isSpectator) return;
        // create vote history record (a secret vote isn't known to players)
        if (!params && !this._store.state.session.isVoteHidden) {
          this._store.commit("session/addHistory", {
            players: this._store.state.players.players,
            day: this._store.state.grimoire.nightCount,
          });
        }
        this._store.commit("session/nomination", { nomination: params });
        break;
      case "swap":
        if (!this._isSpectator) return;
        this._store.commit("players/swap", params);
        break;
      case "move":
        if (!this._isSpectator) return;
        this._store.commit("players/move", params);
        break;
      case "remove":
        if (!this._isSpectator) return;
        this._store.commit("players/remove", params);
        break;
      case "marked":
        if (!this._isSpectator) return;
        this._store.commit("session/setMarkedPlayer", params);
        break;
      case "isNight":
        if (!this._isSpectator) return;
        this._store.commit("toggleNight", params);
        break;
      case "nightCount":
        if (!this._isSpectator) return;
        this._store.commit("setNightCount", params);
        break;
      case "dayTimer":
        if (!this._isSpectator) return;
        this._store.commit("session/setDayTimer", params);
        break;
      case "gameOver":
        if (!this._isSpectator) return;
        this._store.commit("session/setGameOver", params);
        break;
      case "newGame":
        // same seats, a new game: forget our role, reminders and diary
        if (!this._isSpectator) return;
        this._store.dispatch("players/clearRoles");
        this._store.commit("session/setGameOver", null);
        this._store.commit("session/setShownGrimoire", null);
        this._store.commit("session/newGame");
        break;
      case "announce":
        if (!this._isSpectator || !params || !params.id) return;
        this._store.commit("session/setAnnouncement", {
          id: String(params.id).slice(0, 40),
          key: params.key ? String(params.key).slice(0, 40) : null,
          text: params.text ? String(params.text).slice(0, 200) : null,
        });
        break;
      case "grimoire":
        // only sent to us (Spy): the storyteller's grimoire to look at
        if (!this._isSpectator) return;
        this._store.commit("session/setShownGrimoire", params);
        break;
      case "grimoireSeen":
        if (this._isSpectator) return;
        this._store.commit("session/setGrimoireView", {
          playerId: params,
          status: "seen",
        });
        break;
      case "allowSelfNaming":
        if (!this._isSpectator) return;
        this._store.commit("session/setAllowSelfNaming", params);
        break;
      case "isVoteHistoryAllowed":
        if (!this._isSpectator) return;
        this._store.commit("session/setVoteHistoryAllowed", params);
        this._store.commit("session/clearVoteHistory");
        break;
      case "isVoteWatchingAllowed":
        if (!this._isSpectator) return;
        this._store.commit("session/setVoteWatchingAllowed", params);
        break;
      case "votingSpeed":
        if (!this._isSpectator) return;
        this._store.commit("session/setVotingSpeed", params);
        break;
      case "clearVoteHistory":
        if (!this._isSpectator) return;
        this._store.commit("session/clearVoteHistory");
        break;
      case "isVoteInProgress":
        if (!this._isSpectator) return;
        this._store.commit("session/setVoteInProgress", params);
        break;
      case "pointing":
        if (!this._isSpectator) return;
        this._store.commit("session/setPointing", params || null);
        break;
      case "isVoteHidden":
        if (!this._isSpectator) return;
        this._store.commit("session/setVoteHidden", !!params);
        break;
      case "vote":
        this._handleVote(params);
        break;
      case "lock":
        this._handleLock(params);
        break;
      case "bye":
        this._handleBye(params);
        break;
      case "handRaised":
        this._updateHandRaised(params);
        break;
      case "pronouns":
        this._updatePlayerPronouns(params);
        break;
      case "avatar":
        this._updatePlayerAvatar(params);
        break;
      case "name":
        this._updatePlayerName(params);
        break;
    }
  }

  /**
   * Connect to a new live session, either as host or spectator.
   * Set a unique playerId if there isn't one yet (or the previous one is obsolete).
   * @param channel
   */
  async connect(channel) {
    function toBase64URL(u8Array) {
      return btoa(String.fromCharCode(...u8Array))
        .replaceAll("+", "-")
        .replaceAll("/", "_")
        .replace(/=+$/, "");
    }
    let playerId = this._store.state.session.playerId;
    if (!playerId || playerId.indexOf("__s_") !== 0) {
      const playerSecret = crypto.getRandomValues(new Uint8Array(32));
      const digestInput = new Uint8Array([
        155,
        113,
        7,
        193,
        229,
        225,
        124,
        147,
        153,
        27,
        254,
        60,
        164,
        234,
        108,
        10,
        ...playerSecret,
      ]);
      playerId =
        "__s_" +
        toBase64URL(
          new Uint8Array(await crypto.subtle.digest("SHA-256", digestInput)),
        );
      this._store.commit("session/setPlayerId", playerId);
      this._store.commit("session/setPlayerSecret", toBase64URL(playerSecret));
    }
    this._pings = {};
    this._store.commit("session/setPlayerCount", 0);
    this._store.commit("session/setPing", 0);
    this._isSpectator = this._store.state.session.isSpectator;
    this._isResuming = !this._isSpectator && channel === this._hostedChannel;
    if (!this._isSpectator && !this._isResuming) {
      // clear all claimed and reserved seats when hosting a new session, but
      // not when reconnecting to ours (network cut, page reload)
      this._store.commit("session/setDealtRoles", {});
      this._store.state.players.players.forEach((player) => {
        this._store.commit("players/update", {
          player: player,
          property: "id",
          value: "",
        });
        this._store.commit("players/update", {
          player: player,
          property: "connected",
          value: false,
        });
      });
    }
    this._hostedChannel = this._isSpectator ? null : channel;
    this._open(channel);
  }

  /**
   * Leave the current session for good: coming back later is a new game.
   */
  leave() {
    this._hostedChannel = null;
    this.disconnect();
  }

  /**
   * Close the current session, if any.
   */
  disconnect() {
    this._pings = {};
    this._store.commit("session/setPlayerCount", 0);
    this._store.commit("session/setPing", 0);
    this._store.commit("session/setReconnecting", false);
    clearTimeout(this._reconnectTimer);
    clearInterval(this._pingTimer);
    this._pingTimer = null;
    if (this._socket) {
      if (this._isSpectator) {
        this._sendDirect("host", "bye", this._store.state.session.playerId);
      }
      // its close event arrives later and must not touch a newer session
      this._socket.onclose = null;
      this._socket.close(1000);
      this._socket = null;
    }
  }

  /**
   * Publish the current gamestate.
   * Optional param to reduce traffic. (send only player data)
   * @param playerId
   * @param isLightweight
   */
  sendGamestate(playerId = "", isLightweight = false) {
    if (this._isSpectator) return;
    this._gamestate = this._store.state.players.players.map((player) => ({
      name: player.name,
      id: player.id,
      connected: player.connected,
      isDead: player.isDead,
      isVoteless: player.isVoteless,
      hasTwoVotes: player.hasTwoVotes,
      handRaised: player.handRaised,
      pronouns: player.pronouns,
      avatar: player.avatar || "",
      hasNominated: !!player.hasNominated,
      wasNominated: !!player.wasNominated,
      ...(player.role && player.role.team === "traveller"
        ? { roleId: player.role.id }
        : {}),
    }));
    if (isLightweight) {
      this._sendDirect(playerId, "gs", {
        gamestate: this._gamestate,
        isLightweight,
      });
    } else {
      const { session, grimoire, npcs } = this._store.state;
      this.sendEdition(playerId);
      this._sendDirect(playerId, "gs", {
        gamestate: this._gamestate,
        isNight: grimoire.isNight,
        nightCount: grimoire.nightCount,
        dayTimer: this._dayTimerToSend(),
        gameOver: publicGameOver(session.gameOver),
        allowSelfNaming: session.allowSelfNaming,
        isVoteHistoryAllowed: session.isVoteHistoryAllowed,
        isVoteWatchingAllowed: session.isVoteWatchingAllowed,
        nomination: session.nomination,
        votingSpeed: session.votingSpeed,
        lockedVote: session.lockedVote,
        isVoteInProgress: session.isVoteInProgress,
        isVoteHidden: session.isVoteHidden,
        pointing: session.pointing,
        markedPlayer: session.markedPlayer,
        npcs: npcs.map((f) => (f.isCustom ? f : { id: f.id })),
        // a secret vote's hands stay with the storyteller
        ...(session.nomination && !session.isVoteHidden
          ? { votes: session.votes }
          : {}),
      });
    }
  }

  /**
   * Update the gamestate based on incoming data.
   * @param data
   * @private
   */
  _updateGamestate(data) {
    if (!this._isSpectator) return;
    const {
      gamestate,
      isLightweight,
      isNight,
      nightCount,
      dayTimer,
      gameOver,
      allowSelfNaming,
      isVoteHistoryAllowed,
      isVoteWatchingAllowed,
      nomination,
      votingSpeed,
      votes,
      lockedVote,
      isVoteInProgress,
      isVoteHidden,
      pointing,
      markedPlayer,
      npcs,
    } = data;
    const players = this._store.state.players.players;
    // adjust number of players
    if (players.length < gamestate.length) {
      for (let x = players.length; x < gamestate.length; x++) {
        this._store.commit("players/add", gamestate[x].name);
      }
    } else if (players.length > gamestate.length) {
      for (let x = players.length; x > gamestate.length; x--) {
        this._store.commit("players/remove", x - 1);
      }
    }
    // update status for each player
    gamestate.forEach((state, x) => {
      const player = players[x];
      const { roleId } = state;
      // update relevant properties
      [
        "name",
        "id",
        "connected",
        "isDead",
        "isVoteless",
        "hasTwoVotes",
        "handRaised",
        "pronouns",
        "avatar",
        "hasNominated",
        "wasNominated",
      ].forEach((property) => {
        const value = state[property];
        if (player[property] !== value) {
          this._store.commit("players/update", { player, property, value });
        }
      });
      // roles are special, because of travellers
      if (roleId && player.role.id !== roleId) {
        const role =
          this._store.state.roles.get(roleId) ||
          this._store.getters.rolesJSONbyId.get(roleId);
        if (role) {
          this._store.commit("players/update", {
            player,
            property: "role",
            value: role,
          });
        }
      } else if (!roleId && player.role.team === "traveller") {
        this._store.commit("players/update", {
          player,
          property: "role",
          value: {},
        });
      }
    });
    if (!isLightweight) {
      this._store.commit("toggleNight", !!isNight);
      this._store.commit("setNightCount", nightCount || 0);
      this._store.commit("session/setDayTimer", dayTimer || null);
      this._store.commit("session/setGameOver", gameOver || null);
      this._store.commit("session/setAllowSelfNaming", allowSelfNaming);
      this._store.commit("session/setVoteHistoryAllowed", isVoteHistoryAllowed);
      this._store.commit(
        "session/setVoteWatchingAllowed",
        isVoteWatchingAllowed,
      );
      this._store.commit("session/nomination", {
        nomination,
        votes,
        votingSpeed,
        lockedVote,
        isVoteInProgress,
      });
      this._store.commit("session/setVoteHidden", !!isVoteHidden);
      this._store.commit("session/setPointing", pointing || null);
      this._store.commit("session/setMarkedPlayer", markedPlayer);
      this._store.commit("setNpcs", {
        npcs: npcs.map((f) => this._store.state.otherNpcs.get(f.id) || f),
      });
      // the storyteller may just be back from a reload: say we're here now
      // rather than at the next ping
      this._ping();
    }
  }

  /**
   * Publish a grimoire clear event. ST only
   */
  sendClear() {
    if (this._isSpectator) return;
    this._store.commit("session/setDealtRoles", {});
    this._send("clear");
  }

  /**
   * Publish an edition update. ST only
   * @param playerId
   */
  sendEdition(playerId = "") {
    if (this._isSpectator) return;
    const { edition } = this._store.state;
    let roles;
    if (!edition.isOfficial) {
      roles = this._store.getters.customRolesStripped;
    }
    this._sendDirect(playerId, "edition", {
      edition: edition.isOfficial ? { id: edition.id } : edition,
      ...(roles ? { roles } : {}),
    });
  }

  /**
   * Update edition and roles for custom editions.
   * @param edition
   * @param roles
   * @private
   */
  _updateEdition({ edition, roles }) {
    if (!this._isSpectator) return;
    this._store.commit("setEdition", edition);
    if (roles) {
      this._store.commit("setCustomRoles", roles);
      const missing = [];
      roles.forEach(({ id }) => {
        if (
          id &&
          !this._store.state.roles.get(id) &&
          !this._store.state.otherNpcs.get(id)
        ) {
          missing.push(id);
        }
      });
      if (missing.length) {
        alert(i18n.t("dialogs.missingRoles", { roles: missing.join(", ") }));
        this.disconnect();
        this._store.commit("toggleModal", "edition");
      }
    }
  }

  /**
   * Publish an npc update. ST only
   */
  sendNpcs() {
    if (this._isSpectator) return;
    this._send(
      "npcs",
      this._store.state.npcs.map((f) => (f.isCustom ? f : { id: f.id })),
    );
  }

  /**
   * Update npc roles.
   * @param npcs
   * @private
   */
  _updateNpcs(npcs) {
    if (!this._isSpectator) return;
    this._store.commit("setNpcs", {
      npcs: npcs.map((f) => this._store.state.otherNpcs.get(f.id) || f),
    });
  }

  /**
   * Publish a player update.
   * @param player
   * @param property
   * @param value
   */
  sendPlayer({ player, property, value }) {
    if (
      this._isSpectator ||
      property === "reminders" ||
      property === "hasResponded" ||
      property === "alignmentIndex" ||
      property === "voteWeight"
    )
      return;
    const index = this._store.state.players.players.indexOf(player);
    if (property === "role") {
      if (value.team && value.team === "traveller") {
        // update local gamestate to remember this player as a traveller
        if (this._gamestate[index]) this._gamestate[index].roleId = value.id;
        this._send("player", {
          index,
          property,
          value: value.id,
        });
      } else if (this._gamestate[index] && this._gamestate[index].roleId) {
        // player was previously a traveller
        delete this._gamestate[index].roleId;
        this._send("player", { index, property, value: "" });
      }
    } else {
      this._send("player", { index, property, value });
    }
  }

  /**
   * Update a player based on incoming data. Player only.
   * @param index
   * @param property
   * @param value
   * @private
   */
  _updatePlayer({ index, property, value }) {
    if (!this._isSpectator) return;
    const player = this._store.state.players.players[index];
    if (!player) return;
    // special case where a player stops being a traveller
    if (property === "role") {
      if (!value && player.role.team === "traveller") {
        // reset to an unknown role
        this._store.commit("players/update", {
          player,
          property: "role",
          value: {},
        });
      } else {
        // load role, first from session, the global, then fail gracefully
        const role =
          this._store.state.roles.get(value) ||
          this._store.getters.rolesJSONbyId.get(value) ||
          {};
        // the storyteller sends our character again when we reconnect:
        // keep our notes and don't ring if we already have it
        if (
          this._store.state.session.playerId === player.id &&
          role.id &&
          player.role.id === role.id
        ) {
          return;
        }
        if (
          this._store.state.session.playerId === player.id &&
          role.team !== "traveller"
        ) {
          this._store.dispatch("players/clearRoles");
          this._ring();
        }
        this._store.commit("players/update", {
          player,
          property: "role",
          value: role,
        });
      }
    } else {
      // just update the player otherwise
      this._store.commit("players/update", { player, property, value });
    }
  }

  /** The sound of getting a character, unless muted. */
  _ring() {
    if (this._store.state.grimoire.isMuted) return;
    this._notify.currentTime = 0;
    if (this._notify.setSinkId) {
      const { outputId } = this._store.state.voice;
      this._notify.setSinkId(outputId).catch(() => {});
    }
    this._notify.play().catch((err) => {
      console.warn("Audio play prevented by browser policy - ", err);
    });
  }

  /**
   * Player: the storyteller gave us a new character mid-game (Snake Charmer,
   * Pit-Hag…). Unlike dealing, what we noted on the other seats stays.
   */
  _receiveNewRole({ index, role: roleId, alignmentIndex }) {
    if (!this._isSpectator) return;
    const player = this._store.state.players.players[index];
    if (!player || player.id !== this._store.state.session.playerId) return;
    const role =
      this._store.state.roles.get(roleId) ||
      this._store.getters.rolesJSONbyId.get(roleId) ||
      this._store.state.otherTravellers.get(roleId);
    if (!role) return;
    this._store.commit("players/update", {
      player,
      property: "role",
      value: role,
    });
    this._store.commit("players/update", {
      player,
      property: "alignmentIndex",
      value: alignmentIndex || 0,
    });
    this._ring();
  }

  /**
   * Storyteller: send one player their new character and alignment (see the
   * session/sendCharacter action). Only that player gets it.
   */
  sendNewRole({ playerId, roleId, alignmentIndex }) {
    if (this._isSpectator) return;
    const index = this._store.state.players.players.findIndex(
      (player) => player.id === playerId,
    );
    if (index < 0) return;
    this._sendDirect(playerId, "newRole", {
      index,
      role: roleId,
      alignmentIndex,
    });
  }

  /**
   * Send a hand raised update
   * @param player
   * @param value
   * @param isFromSockets
   */
  sendHandRaised({ player, value, isFromSockets }) {
    //send hand raised only for the seated player or storyteller
    //Do not re-send for an update that was recieved from the sockets layer
    if (
      isFromSockets ||
      (this._isSpectator && this._store.state.session.playerId !== player.id)
    )
      return;
    const index = this._store.state.players.players.indexOf(player);
    this._send("handRaised", [index, value]);
  }

  /**
   * Publish a player pronouns update
   * @param player
   * @param value
   * @param isFromSockets
   */
  sendPlayerPronouns({ player, value, isFromSockets }) {
    //send pronoun only for the seated player or storyteller
    //Do not re-send pronoun data for an update that was recieved from the sockets layer
    if (
      isFromSockets ||
      (this._isSpectator && this._store.state.session.playerId !== player.id)
    )
      return;
    const index = this._store.state.players.players.indexOf(player);
    this._send("pronouns", [index, value]);
  }

  /**
   * Publish the picture a player chose for their seat
   * @param player
   * @param value
   * @param isFromSockets
   */
  sendPlayerAvatar({ player, value, isFromSockets }) {
    // like pronouns: only the seated player or the storyteller, and not
    // again for what came from the sockets layer
    if (
      isFromSockets ||
      (this._isSpectator && this._store.state.session.playerId !== player.id)
    )
      return;
    const index = this._store.state.players.players.indexOf(player);
    this._send("avatar", [index, value]);
  }

  /**
   * Publish a player name update
   * @param player
   * @param value
   * @param isFromSockets
   */
  sendPlayerName({ player, value, isFromSockets }) {
    //send name only for the seated player or storyteller
    //Do not re-send name data for an update that was recieved from the sockets layer
    if (
      isFromSockets ||
      (this._isSpectator && this._store.state.session.playerId !== player.id)
    )
      return;
    const index = this._store.state.players.players.indexOf(player);
    this._send("name", [index, value]);
  }

  /**
   * Update raised hands based on incoming data.
   * @param index
   * @param value
   * @private
   */
  _updateHandRaised([index, value]) {
    const player = this._store.state.players.players[index];

    this._store.commit("players/update", {
      player,
      property: "handRaised",
      value,
      isFromSockets: true,
    });
  }

  /**
   * Update a seat's picture based on incoming data.
   * @param index
   * @param value
   * @private
   */
  _updatePlayerAvatar([index, value]) {
    const player = this._store.state.players.players[index];
    if (!player) return;
    this._store.commit("players/update", {
      player,
      property: "avatar",
      value: typeof value === "string" ? value : "",
      isFromSockets: true,
    });
  }

  /**
   * Update a pronouns based on incoming data.
   * @param index
   * @param value
   * @private
   */
  _updatePlayerPronouns([index, value]) {
    const player = this._store.state.players.players[index];

    this._store.commit("players/update", {
      player,
      property: "pronouns",
      value,
      isFromSockets: true,
    });
  }

  /**
   * Update a name based on incoming data.
   * @param index
   * @param value
   * @private
   */
  _updatePlayerName([index, value]) {
    const player = this._store.state.players.players[index];

    this._store.commit("players/update", {
      player,
      property: "name",
      value,
      isFromSockets: true,
    });
  }

  /**
   * Handle a ping message by another player / storyteller
   * @param playerIdOrCount
   * @param latency
   * @private
   */
  _handlePing([playerIdOrCount = 0, latency] = []) {
    const now = new Date().getTime();
    if (this._isOwnServer && latency !== undefined) {
      // the sender's latency plus ours, as the original server worked it out
      latency = (parseInt(latency, 10) || 0) + this._latency;
    }
    if (!this._isSpectator) {
      // remove players that haven't sent a ping in twice the timespan
      for (let player in this._players) {
        if (now - this._players[player] > this._pingInterval * 2) {
          delete this._players[player];
          delete this._pings[player];
        }
      }
      // reserve previously claimed seats for players that are no longer connected
      this._store.state.players.players.forEach((player) => {
        if (player.connected && !this._players[player.id]) {
          this._store.commit("players/update", {
            player: player,
            property: "connected",
            value: false,
          });
        }
      });
      // store new player data
      if (playerIdOrCount) {
        this._players[playerIdOrCount] = now;
        if (typeof playerIdOrCount === "string") {
          this._restoreSeat(playerIdOrCount);
        }
        const ping = parseInt(latency, 10);
        if (ping && ping > 0 && ping < 30 * 1000) {
          // ping to Players
          this._pings[playerIdOrCount] = ping;
          const pings = Object.values(this._pings);
          this._store.commit(
            "session/setPing",
            Math.round(pings.reduce((a, b) => a + b, 0) / pings.length),
          );
        }
      }
    } else if (latency) {
      // ping to ST
      this._store.commit("session/setPing", parseInt(latency, 10));
    }
    // update player count
    if (!this._isSpectator || playerIdOrCount) {
      this._store.commit(
        "session/setPlayerCount",
        this._isSpectator ? playerIdOrCount : Object.keys(this._players).length,
      );
    }
  }

  /**
   * A player whose seat was reserved (no ping for a while) is back: give
   * them their seat again without having to claim it. ST only
   * @param playerId
   * @private
   */
  _restoreSeat(playerId) {
    const player = this._store.state.players.players.find(
      (player) => player.id === playerId,
    );
    if (!player || player.connected) return;
    this._store.commit("players/update", {
      player,
      property: "connected",
      value: true,
    });
    this._resendRole(playerId);
  }

  /**
   * Send a player the character they were dealt, if any. ST only
   * @param playerId
   * @private
   */
  _resendRole(playerId) {
    if (this._isSpectator || !playerId) return;
    const roleId = this._store.state.session.dealtRoles[playerId];
    if (!roleId) return;
    const index = this._store.state.players.players.findIndex(
      (player) => player.id === playerId,
    );
    if (index < 0) return;
    this._sendDirect(playerId, "player", {
      index,
      property: "role",
      value: roleId,
    });
    // an alignment sent with a new character (Snake Charmer, Goon…)
    const alignmentIndex = this._store.state.session.dealtAlignments[playerId];
    if (alignmentIndex) {
      this._sendDirect(playerId, "player", {
        index,
        property: "alignmentIndex",
        value: alignmentIndex,
      });
    }
  }

  /**
   * Handle a player leaving the sessions. ST only
   * @param playerId
   * @private
   */
  _handleBye(playerId) {
    if (this._isSpectator) return;
    delete this._players[playerId];
    this._store.state.players.players.forEach((player) => {
      if (player.id === playerId) {
        this._store.commit("players/update", {
          player: player,
          property: "id",
          value: "",
        });
        this._store.commit("players/update", {
          player: player,
          property: "connected",
          value: "false",
        });
      }
    });
    this._store.commit(
      "session/setPlayerCount",
      Object.keys(this._players).length,
    );
  }

  /**
   * Claim a seat, needs to be confirmed by the Storyteller.
   * Seats already occupied or reserved can't be claimed.
   * @param seat either -1 to vacate or the index of the seat claimed
   */
  claimSeat(seat) {
    if (!this._isSpectator) return;
    const players = this._store.state.players.players;
    const playerId = this._store.state.session.playerId;
    const player = players[seat];
    if (
      players.length > seat &&
      (seat < 0 || !player.id || (player.id === playerId && !player.connected))
    ) {
      this._send("claim", [seat, this._store.state.session.playerId]);
    }
  }

  /**
   * Update a player id associated with that seat.
   * @param index seat index or -1
   * @param value playerId to add / remove
   * @private
   */
  _updateSeat([index, value]) {
    if (this._isSpectator) return;
    const idProperty = "id";
    const connectedProperty = "connected";
    const players = this._store.state.players.players;
    // remove previous seat
    const oldIndex = players.findIndex(({ id }) => id === value);
    if (oldIndex >= 0 && oldIndex !== index) {
      this._store.commit("players/update", {
        player: players[oldIndex],
        property: idProperty,
        value: "",
      });
      this._store.commit("players/update", {
        player: players[oldIndex],
        property: connectedProperty,
        value: false,
      });
    }
    // add playerId to new seat unless it is already occupied by or reserved for another player
    if (index >= 0) {
      const player = players[index];
      if (!player || (player.id && player.id !== value)) return;
      this._store.commit("players/update", {
        player: player,
        property: idProperty,
        value: value,
      });
      this._store.commit("players/update", {
        player: player,
        property: connectedProperty,
        value: true,
      });
    }
    // claiming a seat counts as a ping. Register it first: the check for
    // players that went away would take the seat's "connected" straight back
    // from a player whose first ping was sent before this storyteller arrived
    this._players[value] = new Date().getTime();
    this._handlePing([value]);
    // a player claiming their seat again gets the character they were dealt
    if (index >= 0) this._resendRole(value);
  }

  /**
   * Distribute player roles to all seated players in a direct message.
   * This will be split server side so that each player only receives their own (sub)message.
   */
  distributeRoles() {
    if (this._isSpectator) return;
    const message = {};
    const dealtRoles = {};
    this._store.state.players.players.forEach((player, index) => {
      if (!player.id || !player.role || !player.role.id) return;
      // remembered for every seated player, also those away right now
      dealtRoles[player.id] = player.role.id;
      if (player.connected) {
        message[player.id] = [
          "player",
          { index, property: "role", value: player.role.id },
        ];
      }
    });
    this._store.commit("session/setDealtRoles", dealtRoles);
    this._store.commit("session/setDealtAlignments", {});
    if (Object.keys(message).length) {
      this._send("direct", message);
    }
  }

  /**
   * A player nomination. ST only
   * This also syncs the voting speed to the players.
   * Payload can be an object with {nomination} property or just the nomination itself, or undefined.
   * @param payload [nominator, nominee]|{nomination}
   */
  nomination(payload) {
    if (this._isSpectator) return;
    const nomination = payload ? payload.nomination || payload : payload;
    const players = this._store.state.players.players;
    if (
      !nomination ||
      (players.length > nomination[0] && players.length > nomination[1])
    ) {
      this.setVotingSpeed(this._store.state.session.votingSpeed);
      this._send("nomination", nomination);
    }
  }

  /** Tell players about the pointing vote (open, revealed, over). ST only */
  setPointing() {
    if (this._isSpectator) return;
    this._send("pointing", this._store.state.session.pointing);
  }

  /** Tell players whether this vote is secret. ST only */
  setVoteHidden() {
    if (this._isSpectator) return;
    this._send("isVoteHidden", this._store.state.session.isVoteHidden);
  }

  /**
   * Set the isVoteInProgress status. ST only
   */
  setVoteInProgress() {
    if (this._isSpectator) return;
    this._send("isVoteInProgress", this._store.state.session.isVoteInProgress);
  }

  /**
   * The day timer as players need it: what is left, not this device's clock.
   */
  _dayTimerToSend() {
    const timer = this._store.state.session.dayTimer;
    if (!timer) return null;
    return {
      remaining: timer.endsAt - Date.now(),
      duration: timer.duration,
    };
  }

  /** Send the night count and the day timer. ST only */
  setNightCount() {
    if (this._isSpectator) return;
    this._send("nightCount", this._store.state.grimoire.nightCount);
  }
  setDayTimer() {
    if (this._isSpectator) return;
    this._send("dayTimer", this._dayTimerToSend());
  }
  /**
   * Show a player (Spy) the grimoire, only to them: as it is now, or as the
   * storyteller edited it for them. ST only
   */
  showGrimoire(playerId, grimoire) {
    if (this._isSpectator || !playerId) return;
    this._sendDirect(
      playerId,
      "grimoire",
      grimoire || this._store.getters["session/grimoireSnapshot"],
    );
  }
  /** Player: tell only the storyteller we are done with the grimoire. */
  grimoireSeen() {
    if (!this._isSpectator) return;
    this._sendDirect(
      "host",
      "grimoireSeen",
      this._store.state.session.playerId,
    );
  }

  /** Tell the whole town the storyteller's announcement. ST only */
  announce() {
    const { announcement } = this._store.state.session;
    // the app's own ("Time's up") happen on every device by themselves
    if (this._isSpectator || !announcement || announcement.local) return;
    this._send("announce", announcement);
  }

  /** Tell the players a new game starts in the same seats. ST only */
  newGame() {
    if (this._isSpectator) return;
    this._send("newGame", null);
  }

  /** Send the end of the game (winner and grimoire), or that it's over. ST only */
  setGameOver() {
    if (this._isSpectator) return;
    this._send("gameOver", publicGameOver(this._store.state.session.gameOver));
  }

  /**
   * Send the isNight status. ST only
   */
  setIsNight() {
    if (this._isSpectator) return;
    this._send("isNight", this._store.state.grimoire.isNight);
  }

  /**
   * Send the isVoteHistoryAllowed state. ST only
   */
  setVoteHistoryAllowed() {
    if (this._isSpectator) return;
    this._send(
      "isVoteHistoryAllowed",
      this._store.state.session.isVoteHistoryAllowed,
    );
  }

  /**
   * Sends the allowSelfNaming state. ST only
   */
  setAllowSelfNaming() {
    if (this._isSpectator) return;
    this._send("allowSelfNaming", this._store.state.session.allowSelfNaming);
  }

  /**
   * Send the isVoteWatchingAllowed state. ST only
   */
  setVoteWatchingAllowed() {
    if (this._isSpectator) return;
    this._send(
      "isVoteWatchingAllowed",
      this._store.state.session.isVoteWatchingAllowed,
    );
  }

  /**
   * Send the voting speed. ST only
   * @param votingSpeed voting speed in seconds, minimum 1
   */
  setVotingSpeed(votingSpeed) {
    if (this._isSpectator) return;
    if (votingSpeed) {
      this._send("votingSpeed", votingSpeed);
    }
  }

  /**
   * Set which player is on the block. ST only
   * @param playerIndex, player id or -1 for empty
   */
  setMarked(playerIndex) {
    if (this._isSpectator) return;
    this._send("marked", playerIndex);
  }

  /**
   * Clear the vote history for everyone. ST only
   */
  clearVoteHistory() {
    if (this._isSpectator) return;
    this._send("clearVoteHistory");
  }

  /**
   * Send a vote. Player or ST
   * @param index Seat of the player
   * @param sync Flag whether to sync this vote with others or not
   */
  vote([index]) {
    const player = this._store.state.players.players[index];
    if (
      this._store.state.session.playerId === player.id ||
      !this._isSpectator
    ) {
      // send vote only if it is your own vote or you are the storyteller
      const message = [
        index,
        this._store.state.session.votes[index],
        !this._isSpectator,
      ];
      if (!this._store.state.session.isVoteHidden) {
        this._send("vote", message);
      } else if (this._isSpectator) {
        // secret vote: only the storyteller gets our hand
        this._sendDirect("host", "vote", message);
      } else if (player.id) {
        // and the storyteller changing it tells only that player
        this._sendDirect(player.id, "vote", message);
      }
    }
  }

  /**
   * Handle an incoming vote, but only if it is from ST or unlocked.
   * @param index
   * @param vote
   * @param fromST
   */
  _handleVote([index, vote, fromST]) {
    const { session, players } = this._store.state;
    const playerCount = players.players.length;
    const indexAdjusted =
      (index - 1 + playerCount - session.nomination[1]) % playerCount;
    if (fromST || indexAdjusted >= session.lockedVote - 1) {
      this._store.commit("session/vote", [index, vote]);
    }
  }

  /**
   * Lock a vote. ST only
   */
  lockVote() {
    if (this._isSpectator) return;
    const { lockedVote, votes, nomination } = this._store.state.session;
    const { players } = this._store.state.players;
    const index = (nomination[1] + lockedVote - 1) % players.length;
    // a secret vote's hands aren't told as the clock hand passes them
    this._send(
      "lock",
      this._store.state.session.isVoteHidden
        ? [lockedVote]
        : [lockedVote, votes[index]],
    );
  }

  /**
   * Update vote lock and the locked vote, if it differs. Player only
   * @param lock
   * @param vote
   * @private
   */
  _handleLock([lock, vote]) {
    if (!this._isSpectator) return;
    this._store.commit("session/lockVote", lock);
    if (lock > 1 && vote !== undefined) {
      const { lockedVote, nomination } = this._store.state.session;
      const { players } = this._store.state.players;
      const index = (nomination[1] + lockedVote - 1) % players.length;
      if (this._store.state.session.votes[index] !== vote) {
        this._store.commit("session/vote", [index, vote]);
      }
    }
  }

  /**
   * Swap two player seats. ST only
   * @param payload
   */
  swapPlayer(payload) {
    if (this._isSpectator) return;
    this._send("swap", payload);
  }

  /**
   * Move a player to another seat. ST only
   * @param payload
   */
  movePlayer(payload) {
    if (this._isSpectator) return;
    this._send("move", payload);
  }

  /**
   * Remove a player. ST only
   * @param payload
   */
  removePlayer(payload) {
    if (this._isSpectator) return;
    this._send("remove", payload);
  }
}

export default (store) => {
  // setup
  const session = new LiveSession(store);

  // phones pause the app in the background: catch up when it's back
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") session.wakeUp();
  });
  window.addEventListener("online", () => session.wakeUp());

  // listen to actions
  store.subscribeAction(({ type }) => {
    if (type === "players/clearRoles") {
      session.sendClear();
    }
  });

  // listen to mutations
  store.subscribe(({ type, payload }, state) => {
    switch (type) {
      case "session/setSessionId":
        if (state.session.sessionId) {
          session.connect(state.session.sessionId);
        } else {
          window.location.hash = "";
          session.leave();
        }
        break;
      case "session/claimSeat":
        session.claimSeat(payload);
        break;
      case "session/setDealtRole":
        session.sendNewRole(payload);
        break;
      case "session/distributeRoles":
        if (payload) {
          session.distributeRoles();
          // dealing again starts a new game: the old grimoire goes away
          if (state.session.gameOver) {
            store.commit("session/setGameOver", null);
          }
        }
        break;
      case "session/nomination":
      case "session/setNomination":
        session.nomination(payload);
        break;
      case "session/setVoteInProgress":
        session.setVoteInProgress(payload);
        break;
      case "session/setVoteHidden":
        session.setVoteHidden();
        break;
      case "session/setPointing":
        session.setPointing();
        break;
      case "session/voteSync":
        session.vote(payload);
        break;
      case "session/lockVote":
        session.lockVote();
        break;
      case "session/setVotingSpeed":
        session.setVotingSpeed(payload);
        break;
      case "session/clearVoteHistory":
        session.clearVoteHistory();
        break;
      case "session/setAllowSelfNaming":
        session.setAllowSelfNaming();
        break;
      case "session/setVoteHistoryAllowed":
        session.setVoteHistoryAllowed();
        break;
      case "session/setVoteWatchingAllowed":
        session.setVoteWatchingAllowed();
        break;
      case "toggleNight":
        session.setIsNight();
        // the grimoire is only shown at night
        if (!state.grimoire.isNight) {
          if (state.session.shownGrimoire) {
            store.commit("session/setShownGrimoire", null);
          }
          if (Object.keys(state.session.grimoireViews).length) {
            store.commit("session/setGrimoireView", null);
          }
        }
        break;
      case "setNightCount":
        session.setNightCount();
        break;
      case "session/setDayTimer":
        session.setDayTimer();
        break;
      case "session/setGameOver":
        session.setGameOver();
        break;
      case "session/newGame":
        session.newGame();
        break;
      case "session/setAnnouncement":
        session.announce();
        break;
      case "session/setGrimoireView":
        if (payload && payload.status === "sent") {
          session.showGrimoire(payload.playerId, payload.grimoire);
        }
        break;
      case "session/closeShownGrimoire":
        session.grimoireSeen();
        break;
      case "setEdition":
        session.sendEdition();
        break;
      case "setNpcs":
        session.sendNpcs();
        break;
      case "session/setMarkedPlayer":
        session.setMarked(payload);
        break;
      case "players/swap":
        session.swapPlayer(payload);
        break;
      case "players/move":
        session.movePlayer(payload);
        break;
      case "players/remove":
        session.removePlayer(payload);
        break;
      case "players/set":
      case "players/clear":
      case "players/add":
        session.sendGamestate("", true);
        break;
      case "players/update":
        if (payload.property === "handRaised") {
          session.sendHandRaised(payload);
        } else if (payload.property === "pronouns") {
          session.sendPlayerPronouns(payload);
        } else if (payload.property === "avatar") {
          session.sendPlayerAvatar(payload);
        } else if (payload.property === "name") {
          session.sendPlayerName(payload);
        } else {
          session.sendPlayer(payload);
        }
        break;
    }
  });

  // check for session Id in hash
  const sessionId = window.location.hash.substr(1);
  if (sessionId) {
    store.commit("session/setSpectator", true);
    store.commit("session/setSessionId", sessionId);
    store.commit("toggleGrimoire", false);
  }
};
