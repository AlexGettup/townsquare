<template>
  <div id="controls" :class="{ 'menu-open': grimoire.isMenuOpen }">
    <!-- players: the diary of the game (its votes included) -->
    <span
      class="nomlog-summary diary"
      v-if="
        session.isSpectator &&
        (session.sessionId || $store.state.practice.active)
      "
      @click="toggleModal('diary')"
      :title="$t('diary.title')"
    >
      <font-awesome-icon icon="book" />
    </span>
    <span
      class="nomlog-summary"
      v-show="
        !session.isSpectator && session.voteHistory.length && session.sessionId
      "
      @click="toggleModal('voteHistory')"
      :title="
        $tc('menu.recentNominations', session.voteHistory.length, {
          count: session.voteHistory.length,
        })
      "
    >
      <font-awesome-icon icon="book-dead" />
      {{ session.voteHistory.length }}
    </span>
    <span
      class="session"
      :class="{
        spectator: session.isSpectator,
        reconnecting: session.isReconnecting,
        speaking:
          session.isSpectator && !!voice.speaking.host && canHearVoice('host'),
      }"
      v-if="session.sessionId"
      @click="openTab('game')"
      :title="
        $t('menu.sessionPlayers', { count: session.playerCount }) +
        (session.ping
          ? ' ' + $t('menu.sessionLatency', { ms: session.ping })
          : '')
      "
    >
      <font-awesome-icon icon="broadcast-tower" />
      {{ session.playerCount }}
    </span>
    <!-- storyteller: announce something to the whole town -->
    <span
      class="announce"
      v-if="
        !session.isSpectator &&
        (session.sessionId || $store.state.practice.active)
      "
      @click="toggleModal('announce')"
      :title="$t('announce.title')"
    >
      <font-awesome-icon icon="bullhorn" />
    </span>
    <!-- storyteller, by day: what was sent and answered last night -->
    <span
      class="night-summary"
      v-if="
        !session.isSpectator &&
        !grimoire.isNight &&
        $store.state.nightLog.nights.length
      "
      @click="toggleModal('nightSummary')"
      :title="$t('nightSummary.open')"
    >
      <font-awesome-icon icon="clipboard-list" />
    </span>
    <span
      class="day-night"
      v-if="!session.isSpectator"
      @click="toggleNight"
      :title="
        (grimoire.isNight ? $t('menu.switchToDay') : $t('menu.switchToNight')) +
        ' [S]'
      "
    >
      <font-awesome-icon :icon="grimoire.isNight ? 'sun' : 'moon'" />
    </span>
    <span
      class="reference"
      @click="$store.commit('requestCharacterSheet')"
      :title="$t('menu.referenceSheet') + ' [C]'"
    >
      <font-awesome-icon icon="address-card" />
    </span>
    <!-- voice chat: our microphone, beside the cog -->
    <VoiceButtons />
    <div class="menu" ref="menu" :class="{ open: grimoire.isMenuOpen }">
      <font-awesome-icon icon="cog" @click="toggleMenu" />
      <ul>
        <template v-if="tab === 'game'">
          <!-- Storyteller, before the first night: the setup as numbered
               steps, like the official app -->
          <template v-if="isSetup">
            <li class="headline">{{ $t("menu.newGame") }}</li>
            <li class="step" @click="setupStep(1)">
              <span>
                <b class="number">1</b>{{ $t("menu.stepGather") }}
                <font-awesome-icon
                  :icon="isGather ? 'chevron-down' : 'chevron-right'"
                />
              </span>
              <em class="keycap">1</em>
            </li>
            <template v-if="isGather">
              <li class="sub" v-if="!session.sessionId" @click="hostSession">
                {{ $t("menu.host") }}<em class="key">[H]</em>
              </li>
              <template v-else>
                <li class="sub" @click="copySessionUrl">
                  {{ $t("menu.copyPlayerLink") }}
                  <em><font-awesome-icon icon="copy" /></em>
                </li>
                <li class="sub" @click="copySessionCode">
                  {{ $t("menu.copySessionCode") }}
                  <em class="code">{{ session.sessionId }}</em>
                </li>
              </template>
              <li class="sub" @click="addPlayer" v-if="players.length < 20">
                {{ $t("menu.addPlayer") }}<em class="key">[A]</em>
              </li>
              <li
                class="sub"
                @click="randomizeSeatings"
                v-if="players.length > 2"
              >
                {{ $t("menu.randomizeSeats") }}
                <em><font-awesome-icon icon="dice" /></em>
              </li>
              <li class="sub" @click="clearPlayers" v-if="players.length">
                {{ $t("menu.removeAll") }}
                <em><font-awesome-icon icon="trash-alt" /></em>
              </li>
            </template>
            <li class="step" @click="setupStep(2)">
              <span><b class="number">2</b>{{ $t("menu.selectEdition") }}</span>
              <em class="keycap">2</em>
            </li>
            <li class="step" @click="setupStep(3)">
              <span><b class="number">3</b>{{ $t("menu.stepRules") }}</span>
              <em class="keycap">3</em>
            </li>
            <li class="step" @click="setupStep(4)">
              <span><b class="number">4</b>{{ $t("menu.addNpcs") }}</span>
              <em class="keycap">4</em>
            </li>
            <li
              class="step"
              :class="{ disabled: players.length < 5 }"
              @click="setupStep(5)"
            >
              <span
                ><b class="number">5</b>{{ $t("menu.chooseAndAssign") }}</span
              >
              <em class="keycap">5</em>
            </li>
            <li
              class="step start"
              :class="{ disabled: !players.length }"
              @click="setupStep(6)"
            >
              <span
                ><b class="number">6</b>{{ $t("menu.startFirstNight") }}</span
              >
              <em class="keycap">6</em>
            </li>
            <li
              v-if="session.sessionId && showSendCharacters"
              @click="distributeRoles"
            >
              {{ $t("menu.sendCharacters") }}
              <em><font-awesome-icon icon="seedling" /></em>
            </li>
            <li v-if="players.length" @click="newGame">
              {{ $t("menu.clearGrimoire") }}
              <em><font-awesome-icon icon="trash-alt" /></em>
            </li>
          </template>

          <!-- Storyteller, once the first night has started -->
          <template v-else-if="!session.isSpectator">
            <li class="headline">
              {{
                grimoire.isNight
                  ? $t("menu.nightNumber", { n: grimoire.nightCount })
                  : $t("menu.dayNumber", { n: grimoire.nightCount })
              }}
            </li>
            <li @click="toggleNight">
              {{
                grimoire.isNight
                  ? $t("menu.switchToDay")
                  : $t("menu.switchToNight")
              }}
              <em class="key">[S]</em>
            </li>
            <li @click="toggleGrimoire">
              {{
                grimoire.isPublic
                  ? $t("menu.showGrimoire")
                  : $t("menu.hideGrimoire")
              }}
              <em><font-awesome-icon icon="eye-slash" /></em>
            </li>
            <li @click="lowerHands">
              {{ $t("menu.lowerAllHands") }}
              <em><font-awesome-icon icon="sign-language" /></em>
            </li>
            <!-- Ferryman: every dead player gets their ghost vote back -->
            <li @click="returnGhostVotes" v-if="hasSpentGhostVotes">
              {{ $t("menu.returnGhostVotes") }}
              <em><font-awesome-icon icon="ghost" /></em>
            </li>
            <!-- Boomdandy: everyone points at a player -->
            <li
              @click="startPointing"
              v-if="canPoint && !session.pointing"
              :title="$t('menu.pointingHint')"
            >
              {{ $t("menu.pointing") }}
              <em><font-awesome-icon icon="hand-point-up" /></em>
            </li>
            <li @click="toggleModal('voteHistory')">
              {{ $t("menu.voteHistory") }}<em class="key">[V]</em>
            </li>
            <li
              v-if="session.sessionId && showSendCharacters"
              @click="distributeRoles"
            >
              {{ $t("menu.sendCharacters") }}
              <em><font-awesome-icon icon="seedling" /></em>
            </li>
            <li v-if="!session.gameOver" @click="toggleModal('endGame')">
              {{ $t("menu.endGame") }}<em class="key">[G]</em>
            </li>
            <li v-else @click="undoEndGame">
              {{ $t("menu.undoEndGame") }}
            </li>
            <li @click="newGame">
              {{ $t("menu.newGame") }}
              <em><font-awesome-icon icon="trash-alt" /></em>
            </li>
          </template>

          <!-- Player -->
          <template v-else>
            <li class="headline">{{ $t("menu.playing") }}</li>
            <li @click="copySessionUrl">
              {{ $t("menu.copyPlayerLink") }}
              <em><font-awesome-icon icon="copy" /></em>
            </li>
            <li @click="copySessionCode">
              {{ $t("menu.copySessionCode") }}
              <em class="code">{{ session.sessionId }}</em>
            </li>
            <li @click="toggleModal('reference')">
              {{ $t("menu.referenceSheet") }}<em class="key">[C]</em>
            </li>
            <li @click="toggleModal('nightOrder')">
              {{ $t("menu.nightOrderSheet") }}<em class="key">[N]</em>
            </li>
            <li
              v-if="session.voteHistory.length"
              @click="toggleModal('voteHistory')"
            >
              {{ $t("menu.voteHistory") }}<em class="key">[V]</em>
            </li>
            <li v-if="players.length" @click="toggleGrimoire">
              {{
                grimoire.isPublic
                  ? $t("menu.showGrimoire")
                  : $t("menu.hideGrimoire")
              }}
              <em><font-awesome-icon icon="eye-slash" /></em>
            </li>
            <li v-if="players.length" @click="clearRoles">
              {{ $t("menu.clearAll") }}
              <em><font-awesome-icon icon="trash-alt" /></em>
            </li>
          </template>

          <!-- no live session yet: join one as a player -->
          <li v-if="!session.sessionId && isSetup" @click="joinSession">
            {{ $t("menu.join") }}<em class="key">[J]</em>
          </li>
          <template v-else-if="session.sessionId">
            <li v-if="session.ping">
              <small>
                {{
                  session.isSpectator
                    ? $t("menu.delayToHost")
                    : $t("menu.delayToPlayers")
                }}
              </small>
              <em>{{ session.ping }}ms</em>
            </li>
            <li @click="leaveSession">
              {{ $t("menu.leaveSession") }}
              <em><font-awesome-icon icon="sign-out-alt" /></em>
            </li>
          </template>
          <!-- the storyteller's switches go last -->
          <template v-if="!isSetup && !session.isSpectator">
            <li @click="toggleGuidedNight">
              {{ $t("menu.guidedNight") }}
              <em>
                <font-awesome-icon
                  :icon="[
                    'fas',
                    grimoire.isGuidedNight ? 'check-square' : 'square',
                  ]"
                />
              </em>
            </li>
            <li @click="toggleNightOrder">
              {{ $t("menu.nightOrder") }}
              <em>
                <font-awesome-icon
                  :icon="[
                    'fas',
                    grimoire.isNightOrder ? 'check-square' : 'square',
                  ]"
                />
              </em>
            </li>
            <li v-if="session.sessionId" @click="setVoteWatching">
              {{ $t("menu.secretVote") }}
              <em>
                <font-awesome-icon
                  :icon="[
                    'fas',
                    !session.isVoteWatchingAllowed ? 'check-square' : 'square',
                  ]"
                />
              </em>
            </li>
          </template>
        </template>

        <template v-if="tab === 'shortcuts'">
          <!-- every keyboard shortcut, like the official app -->
          <li class="headline">{{ $t("menu.shortcuts") }}</li>
          <li
            v-for="shortcut in shortcuts"
            :key="shortcut.key"
            class="shortcut"
            :class="{ info: shortcut.info }"
            @click="!shortcut.info && $parent.runShortcut(shortcut.key)"
          >
            <small>{{ $t("shortcuts." + shortcut.text) }}</small>
            <em class="keycap">{{
              shortcut.label || shortcut.key.toUpperCase()
            }}</em>
          </li>
        </template>

        <template v-if="tab === 'settings'">
          <!-- Settings: personal preferences, audio and help -->
          <li class="headline">{{ $t("menu.settings") }}</li>
          <li v-if="players.length">
            {{ $t("menu.zoom") }}
            <em>
              <font-awesome-icon
                @click="setZoom(grimoire.zoom - 1)"
                icon="search-minus"
              />
              {{ Math.round(100 + grimoire.zoom * 10) }}%
              <font-awesome-icon
                @click="setZoom(grimoire.zoom + 1)"
                icon="search-plus"
              />
            </em>
          </li>
          <li class="language" @click="cycleLocale">
            {{ $t("menu.language") }}
            <em>
              <span
                v-for="locale in locales"
                :key="locale.code"
                :class="{ active: grimoire.locale === locale.code }"
                :title="locale.name"
                @click.stop="setLocale(locale.code)"
                >{{ locale.code.toUpperCase() }}</span
              >
            </em>
          </li>
          <li v-if="!session.isSpectator" @click="toggleSelfNaming">
            {{ $t("menu.allowSelfNaming") }}
            <em>
              <font-awesome-icon
                :icon="[
                  'fas',
                  session.allowSelfNaming ? 'check-square' : 'square',
                ]"
              />
            </em>
          </li>
          <li @click="toggleStatic">
            {{ $t("menu.disableAnimations") }}
            <em>
              <font-awesome-icon
                :icon="['fas', grimoire.isStatic ? 'check-square' : 'square']"
              />
            </em>
          </li>
          <li @click="toggleUnofficial">
            <small>{{ $t("menu.useUnofficialArt") }}</small>
            <em>
              <font-awesome-icon
                :icon="[
                  'fas',
                  grimoire.isArtUnofficial ? 'check-square' : 'square',
                ]"
              />
            </em>
          </li>
          <li v-if="!edition.isOfficial" @click="imageOptIn">
            <small>{{ $t("menu.showCustomImages") }}</small>
            <em>
              <font-awesome-icon
                :icon="[
                  'fas',
                  grimoire.isImageOptIn ? 'check-square' : 'square',
                ]"
              />
            </em>
          </li>

          <li class="headline">{{ $t("menu.audio") }}</li>
          <li @click="toggleMuted">
            {{ $t("menu.muteSounds") }}
            <em>
              <font-awesome-icon
                :icon="['fas', grimoire.isMuted ? 'volume-mute' : 'volume-up']"
              />
            </em>
          </li>
          <li @click="isNoise = !isNoise">
            {{ $t("voice.noise") }}
            <em>
              <font-awesome-icon
                :icon="isNoise ? 'chevron-down' : 'chevron-right'"
              />
            </em>
          </li>
          <VoiceNoise v-if="isNoise" />
          <template v-if="!isTouch">
            <li @click="isDevices = !isDevices">
              {{ $t("voice.devices") }}
              <em>
                <font-awesome-icon
                  :icon="isDevices ? 'chevron-down' : 'chevron-right'"
                />
              </em>
            </li>
            <VoiceDevices v-if="isDevices" />
          </template>
          <!-- voice chat trouble: receive again, reconnect or report -->
          <li
            v-if="voice.isAvailable && session.sessionId"
            @click="toggleModal('voiceHelp')"
          >
            {{ $t("voice.help.title") }}
            <em><font-awesome-icon icon="exclamation-triangle" /></em>
          </li>

          <li class="headline">{{ $t("menu.help") }}</li>
          <li @click="toggleModal('changelog')">
            {{ $t("menu.whatsNew") }}
            <em><font-awesome-icon icon="newspaper" /></em>
          </li>
          <li @click="toggleModal('gameState')">
            {{ $t("menu.gameStateJson") }}
            <em><font-awesome-icon icon="file-code" /></em>
          </li>
          <li>
            <a href="https://github.com/AlexGettup/townsquare" target="_blank">
              {{ $t("menu.sourceCode") }}
            </a>
            <em>
              <a
                href="https://github.com/AlexGettup/townsquare"
                target="_blank"
              >
                <font-awesome-icon :icon="['fab', 'github']" />
              </a>
            </em>
          </li>
        </template>

        <!-- the tabs sit at the bottom, like the official app -->
        <li class="tabs" :class="tab">
          <font-awesome-icon
            icon="plus"
            :title="$t('menu.game')"
            @click="tab = 'game'"
          />
          <font-awesome-icon
            icon="keyboard"
            :title="$t('menu.shortcuts')"
            @click="tab = 'shortcuts'"
          />
          <font-awesome-icon
            icon="sliders-h"
            :title="$t('menu.settings')"
            @click="tab = 'settings'"
          />
        </li>
      </ul>
    </div>
  </div>
</template>

<script>
import { mapGetters, mapMutations, mapState } from "vuex";
import { LOCALES } from "../i18n";
import closeOnOutsideClick from "../closeOnOutsideClick";
import { isTouchScreen } from "../touch";
import VoiceDevices from "./VoiceDevices";
import VoiceNoise from "./VoiceNoise";
import VoiceButtons from "./VoiceButtons";

export default {
  components: { VoiceDevices, VoiceNoise, VoiceButtons },
  mixins: [
    closeOnOutsideClick({
      isOpen: "grimoire.isMenuOpen",
      inside() {
        // other buttons that toggle the menu must not close it first, or their
        // click would open it again
        return [
          this.$refs.menu,
          ...document.querySelectorAll("[data-menu-toggle]"),
        ];
      },
      close() {
        this.toggleMenu();
      },
    }),
  ],
  computed: {
    // sends the characters in the grimoire again, without drawing new ones:
    // for someone who wasn't really seated when they were dealt. Tor doesn't
    // send characters (no dealing in the roles window either)
    showSendCharacters: function () {
      return !this.npcs.some((npc) => npc.id === "tor");
    },
    // a dead player has used their ghost vote (Ferryman gives them back)
    hasSpentGhostVotes: function () {
      return this.players.some(
        ({ isDead, isVoteless }) => isDead && isVoteless,
      );
    },
    // the pointing vote goes through the private chat, like info cards
    canPoint: function () {
      return (
        !this.session.isSpectator &&
        ((!!this.session.sessionId && this.voice.isAvailable) ||
          this.$store.state.practice.active) &&
        this.players.some(({ id }) => id)
      );
    },
    // the storyteller hasn't started the first night yet: the game tab shows
    // the setup steps. It follows the night count, which a reload restores
    isSetup: function () {
      return (
        !this.session.isSpectator &&
        !this.grimoire.nightCount &&
        !this.session.gameOver
      );
    },
    // the keyboard shortcuts this person can use (App.vue handles them),
    // in the official app's order; on touch screens only those that do
    // something when tapped
    shortcuts: function () {
      const storyteller = !this.session.isSpectator;
      const live = !!this.session.sessionId;
      return [
        { key: " ", label: this.$t("shortcuts.spaceKey"), text: "hand" },
        { key: "c", text: "characters" },
        { key: ".", text: "microphone", hidden: !this.voice.isAvailable },
        {
          key: "1-6",
          label: "1 – 6",
          text: "setup",
          info: true,
          hidden: !this.isSetup,
        },
        { key: "s", text: "dayNight", hidden: !storyteller },
        {
          key: "g",
          text: "endGame",
          hidden: !storyteller || this.isSetup || !!this.session.gameOver,
        },
        { key: "a", text: "addPlayer", hidden: !storyteller },
        { key: "n", text: "nightOrder" },
        { key: "v", text: "voteHistory" },
        { key: "h", text: "host", hidden: live },
        { key: "j", text: "join", hidden: live },
        { key: "q", text: "settings" },
        { key: "escape", label: "Esc", text: "close", info: true },
      ].filter(({ hidden, info }) => !hidden && !(info && this.isTouch));
    },
    ...mapState(["grimoire", "session", "edition", "npcs", "voice"]),
    ...mapState("players", ["players"]),
    ...mapGetters("voice", { canHearVoice: "canHear" }),
  },
  data() {
    return {
      tab: "game",
      // step 1 of the setup unfolds what gathering the players takes
      isGather: false,
      locales: LOCALES,
      isNoise: false,
      isDevices: false,
      // phones choose their microphone and speaker themselves
      isTouch: isTouchScreen(),
    };
  },
  mounted() {
    // the left edge of the buttons, for what sits beside them on phones
    // (the game info, TownInfo.vue)
    this.menuObserver = new ResizeObserver(() => this.measureLeft());
    this.menuObserver.observe(this.$el);
    window.addEventListener("resize", this.measureLeft);
    this.measureLeft();
  },
  beforeDestroy() {
    this.menuObserver.disconnect();
    window.removeEventListener("resize", this.measureLeft);
  },
  methods: {
    measureLeft() {
      let left = window.innerWidth;
      for (const child of this.$el.children) {
        if (child.tagName !== "SPAN") continue;
        const rect = child.getBoundingClientRect();
        if (rect.width) left = Math.min(left, rect.left);
      }
      document.documentElement.style.setProperty("--menu-left", left + "px");
    },
    cycleLocale() {
      const index = this.locales.findIndex(
        ({ code }) => code === this.grimoire.locale,
      );
      this.setLocale(this.locales[(index + 1) % this.locales.length].code);
    },
    hostSession() {
      if (this.session.sessionId) return;
      const sessionId = prompt(
        this.$t("dialogs.hostChannel"),
        Math.round(Math.random() * 10000),
      );
      if (sessionId) {
        this.$store.commit("session/clearVoteHistory");
        this.$store.commit("session/setSpectator", false);
        this.$store.commit("session/setSessionId", sessionId);
        this.copySessionUrl();
      }
    },
    // open the menu on a tab (the session icon at the top opens "session")
    openTab(tab) {
      this.tab = tab;
      if (!this.grimoire.isMenuOpen) this.toggleMenu();
    },
    copySessionCode() {
      navigator.clipboard.writeText(this.session.sessionId);
    },
    copySessionUrl() {
      const url = window.location.href.split("#")[0];
      const link = url + "#" + this.session.sessionId;
      navigator.clipboard.writeText(link);
    },
    distributeRoles() {
      if (this.session.isSpectator) return;
      if (confirm(this.$t("dialogs.distributeRoles"))) {
        this.$store.commit("session/distributeRoles", true);
        setTimeout(
          (() => {
            this.$store.commit("session/distributeRoles", false);
          }).bind(this),
          2000,
        );
      }
    },
    imageOptIn() {
      if (
        this.grimoire.isImageOptIn ||
        confirm(this.$t("dialogs.imageOptIn"))
      ) {
        this.toggleImageOptIn();
      }
    },
    joinSession() {
      if (this.session.sessionId) return this.leaveSession();
      let sessionId = prompt(this.$t("dialogs.joinChannel"));
      if (!sessionId) return;
      if (sessionId.match(/^https?:\/\//i)) {
        sessionId = sessionId.split("#").pop();
      }
      if (sessionId) {
        this.$store.commit("session/clearVoteHistory");
        this.$store.commit("session/setSpectator", true);
        this.$store.commit("toggleGrimoire", false);
        this.$store.commit("session/setSessionId", sessionId);
      }
    },
    leaveSession() {
      if (confirm(this.$t("dialogs.leaveSession"))) {
        this.$store.commit("session/setSpectator", false);
        this.$store.commit("session/setSessionId", "");
      }
    },
    addPlayer() {
      if (this.session.isSpectator) return;
      if (this.players.length >= 20) return;
      const name = prompt(
        this.$t("dialogs.playerName"),
        this.$t("dialogs.defaultPlayerName", { n: this.players.length + 1 }),
      );
      if (name) {
        this.$store.commit("players/add", name);
      }
    },
    returnGhostVotes() {
      if (this.session.isSpectator) return;
      this.players.forEach((player) => {
        if (player.isDead && player.isVoteless) {
          this.$store.commit("players/update", {
            player,
            property: "isVoteless",
            value: false,
          });
        }
      });
    },
    startPointing() {
      if (!this.canPoint || this.session.pointing) return;
      this.$store.dispatch("session/startPointing");
    },
    lowerHands() {
      if (this.session.isSpectator) return;
      this.players.forEach((player) => {
        this.$store.commit("players/update", {
          player,
          property: "handRaised",
          value: false,
        });
      });
    },
    randomizeSeatings() {
      if (this.session.isSpectator) return;
      if (confirm(this.$t("dialogs.randomizeSeats"))) {
        this.$store.dispatch("players/randomize");
      }
    },
    clearPlayers() {
      if (this.session.isSpectator) return;
      if (confirm(this.$t("dialogs.removeAllPlayers"))) {
        // abort vote if in progress
        if (this.session.nomination) {
          this.$store.commit("session/nomination");
        }
        this.$store.commit("players/clear");
        this.$store.commit("setBluff");
      }
    },
    clearRoles() {
      if (confirm(this.$t("dialogs.removeAllRoles"))) {
        this.$store.dispatch("players/clearRoles");
      }
    },
    // the game didn't end after all: players see their own grimoire again
    undoEndGame() {
      this.$store.commit("session/setGameOver", null);
    },
    // same players in the same seats, everything else starts over
    newGame() {
      if (this.session.isSpectator) return;
      if (confirm(this.$t("dialogs.newGame"))) {
        this.$store.dispatch("session/newGame");
        this.lowerHands();
      }
    },
    toggleNight() {
      this.$store.commit("toggleNight");
      if (this.grimoire.isNight) {
        this.$store.commit("session/setMarkedPlayer", -1);
        this.$store.commit("setNightCount", this.grimoire.nightCount + 1);
        if (this.session.dayTimer) {
          this.$store.commit("session/setDayTimer", null);
        }
      }
    },
    // the setup steps, by click or with the number keys like the official app
    setupStep(step) {
      if (!this.isSetup) return;
      switch (step) {
        case 1:
          this.isGather = !this.isGather;
          this.openTab("game");
          break;
        case 2:
          this.toggleModal("edition");
          break;
        case 3:
          this.toggleModal("reference");
          break;
        case 4:
          this.toggleModal("npc");
          break;
        case 5:
          if (this.players.length > 4) this.toggleModal("roles");
          break;
        case 6:
          this.startGame();
          break;
      }
    },
    // step 6: the first night starts, and the game tab shows the game's menu
    startGame() {
      if (this.session.isSpectator || !this.players.length) return;
      if (!this.grimoire.isNight) this.toggleNight();
    },
    toggleSelfNaming() {
      if (this.session.isSpectator) return;
      this.$store.commit(
        "session/setAllowSelfNaming",
        !this.session.allowSelfNaming,
      );
    },
    setVoteWatching() {
      if (this.session.isSpectator) return;
      this.$store.commit(
        "session/setVoteWatchingAllowed",
        !this.session.isVoteWatchingAllowed,
      );

      if (!this.session.isVoteWatchingAllowed) {
        // Disable vote history if votes are hidden
        this.$store.commit("session/setVoteHistoryAllowed", false);
      }
    },
    ...mapMutations([
      "toggleGrimoire",
      "toggleMenu",
      "toggleUnofficial",
      "toggleImageOptIn",
      "toggleMuted",
      "toggleNightOrder",
      "toggleGuidedNight",
      "toggleStatic",
      "setZoom",
      "setLocale",
      "toggleModal",
    ]),
  },
};
</script>

<style scoped lang="scss">
@import "../vars.scss";

// success animation
@keyframes greenToWhite {
  from {
    color: green;
  }
  to {
    color: white;
  }
}

// Controls
#controls {
  position: absolute;
  right: 3px;
  top: 3px;
  text-align: right;
  padding-right: 50px;
  z-index: 75;
  // the open menu goes over the side panels and tabs (the characters tab on
  // the right edge among them)
  &.menu-open {
    z-index: 85;
  }
  // phones: the game info is top left (TownInfo.vue); buttons that don't fit wrap to a
  // second row on the right instead of covering it
  @media (max-width: 767.98px) {
    max-width: calc(100vw - 70px);
    box-sizing: border-box;
  }

  svg {
    filter: drop-shadow(0 0 5px rgba(0, 0, 0, 1));
    &.success {
      animation: greenToWhite 1s normal forwards;
      animation-iteration-count: 1;
    }
  }

  > span {
    display: inline-block;
    cursor: pointer;
    z-index: 5;
    margin-top: 7px;
    margin-left: 10px;
  }

  span.nomlog-summary {
    color: $townsfolk;
  }

  span.session {
    color: $demon;
    &.spectator {
      color: $townsfolk;
    }
    &.reconnecting {
      animation: blink 1s infinite;
    }
    // the storyteller is talking on voice chat
    &.speaking svg {
      color: $voice-speaking;
      filter: drop-shadow(0 0 6px $voice-speaking);
    }
  }

  // character reference sheet, always at hand for players, and the
  // storyteller's day / night switch.
  // Boxed like the menu cog: translucent black background, solid black border
  span.reference,
  span.announce,
  span.night-summary,
  span.day-night {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    vertical-align: top;
    box-sizing: border-box;
    width: 40px;
    height: 40px;
    margin-top: 0;
    font-size: 20px;
    background: rgba(0, 0, 0, 0.5);
    border: 3px solid black;
    border-radius: 10px;
    transition: color 250ms;
    &:hover {
      color: red;
    }
  }
}

@keyframes blink {
  50% {
    opacity: 0.5;
    color: gray;
  }
}

.menu {
  width: 250px;
  transform-origin: 230px 22px;
  transition: transform 500ms cubic-bezier(0.68, -0.55, 0.27, 1.55);
  transform: rotate(-90deg);
  position: absolute;
  right: 0;
  top: 0;
  // the empty area beside the cog must not block the buttons next to it
  // (e.g. the voice chat menu): only the cog and the list take clicks
  pointer-events: none;

  &.open {
    transform: rotate(0deg);
  }

  > svg,
  ul {
    pointer-events: auto;
  }

  > svg {
    cursor: pointer;
    background: rgba(0, 0, 0, 0.5);
    border: 3px solid black;
    width: 40px;
    height: 50px;
    margin-bottom: -8px;
    border-bottom: 0;
    border-radius: 10px 10px 0 0;
    padding: 5px 5px 15px;
  }

  a {
    color: white;
    text-decoration: none;
    &:hover {
      color: red;
    }
  }

  ul {
    display: flex;
    list-style-type: none;
    padding: 0;
    margin: 0;
    flex-direction: column;
    overflow: hidden;
    box-shadow: 0 0 10px black;
    border: 3px solid black;
    border-radius: 10px 0 10px 10px;

    li {
      padding: 2px 5px;
      color: white;
      text-align: left;
      background: rgba(0, 0, 0, 0.7);
      display: flex;
      align-items: center;
      justify-content: space-between;
      min-height: 30px;

      @media (orientation: portrait) {
        font-size: 16px;
      }

      &.tabs {
        display: flex;
        padding: 0;
        svg {
          flex-grow: 1;
          flex-shrink: 0;
          height: 35px;
          border-top: 3px solid black;
          border-right: 3px solid black;
          padding: 5px 0;
          cursor: pointer;
          transition: color 250ms;
          &:hover {
            color: red;
          }
          &:last-child {
            border-right: 0;
          }
        }
        &.game .fa-plus,
        &.shortcuts .fa-keyboard,
        &.settings .fa-sliders-h {
          background: linear-gradient(
            to top,
            $townsfolk 0%,
            rgba(0, 0, 0, 0.5) 100%
          );
        }
      }

      // a keyboard key in a little box (the setup steps, the shortcuts tab)
      .keycap {
        flex-shrink: 0;
        min-width: 1.6em;
        padding: 0 5px;
        text-align: center;
        border: 1px solid rgba(255, 255, 255, 0.6);
        border-radius: 4px;
        font-size: 75%;
        font-weight: bold;
      }
      // keys are no use on touch screens: the steps show their number instead
      @media (hover: none) {
        &.step .keycap {
          display: none;
        }
      }
      &.step svg {
        margin-left: 6px;
        font-size: 70%;
      }
      // the numbered setup steps, each on one line
      &.step > span {
        white-space: nowrap;
      }
      &.step .number {
        display: inline-block;
        width: 1.3em;
        margin-right: 6px;
        text-align: center;
        font-family: PiratesBay, sans-serif;
        color: $townsfolk;
      }
      @media (hover: hover) {
        &.step .number {
          display: none;
        }
      }
      &.step.start {
        color: $townsfolk;
        font-weight: bold;
      }
      &.sub {
        padding-left: 30px;
      }
      &.disabled {
        opacity: 0.4;
        pointer-events: none;
      }

      &:not(.headline):not(.tabs):not(.info):not(.voice-noise):not(
          .voice-devices
        ):hover {
        cursor: pointer;
        color: red;
      }

      em {
        flex-grow: 0;
        font-style: normal;
        margin-left: 10px;
        font-size: 80%;
        &.code {
          font-size: 100%;
          font-weight: bold;
          user-select: text;
        }
        // keyboard shortcuts are no use on touch screens
        @media (hover: none) {
          &.key {
            display: none;
          }
        }
      }

      &.language {
        em span {
          color: white;
          opacity: 0.5;
          margin-left: 6px;
          transition: opacity 250ms;
          &:hover {
            color: red;
            opacity: 1;
          }
          &.active {
            opacity: 1;
            font-weight: bold;
          }
        }
      }
    }

    .headline {
      font-family: PiratesBay, sans-serif;
      letter-spacing: 1px;
      padding: 0 10px;
      text-align: center;
      justify-content: center;
      background: linear-gradient(
        to right,
        $townsfolk 0%,
        rgba(0, 0, 0, 0.5) 20%,
        rgba(0, 0, 0, 0.5) 80%,
        $demon 100%
      );

      @media (orientation: portrait) {
        font-size: 16px;
      }
    }
  }
}
</style>
