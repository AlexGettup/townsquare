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
      @click="openTab('session')"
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
      :title="$t('menu.referenceSheet') + ' [R]'"
    >
      <font-awesome-icon icon="address-card" />
    </span>
    <!-- voice chat: our microphone, beside the cog -->
    <VoiceButtons />
    <div class="menu" ref="menu" :class="{ open: grimoire.isMenuOpen }">
      <font-awesome-icon icon="cog" @click="toggleMenu" />
      <ul>
        <li class="tabs" :class="tab">
          <font-awesome-icon
            icon="book-open"
            :title="$t('menu.grimoire')"
            @click="tab = 'grimoire'"
          />
          <font-awesome-icon
            icon="broadcast-tower"
            :title="$t('menu.liveSession')"
            @click="tab = 'session'"
          />
          <font-awesome-icon
            icon="users"
            v-if="!session.isSpectator"
            :title="$t('menu.players')"
            @click="tab = 'players'"
          />
          <font-awesome-icon
            icon="theater-masks"
            :title="$t('menu.characters')"
            @click="tab = 'characters'"
          />
          <font-awesome-icon
            icon="tools"
            :title="$t('menu.settings')"
            @click="tab = 'settings'"
          />
          <font-awesome-icon
            icon="headset"
            :title="$t('menu.audio')"
            @click="tab = 'audio'"
          />
          <font-awesome-icon
            icon="question"
            :title="$t('menu.help')"
            @click="tab = 'help'"
          />
        </li>

        <template v-if="tab === 'grimoire'">
          <!-- Grimoire -->
          <li class="headline">{{ $t("menu.grimoire") }}</li>
          <li @click="toggleGrimoire" v-if="players.length">
            <template v-if="!grimoire.isPublic">{{ $t("menu.hide") }}</template>
            <template v-if="grimoire.isPublic">{{ $t("menu.show") }}</template>
            <em class="key">[G]</em>
          </li>
          <li @click="toggleNight" v-if="!session.isSpectator">
            <template v-if="!grimoire.isNight">{{
              $t("menu.switchToNight")
            }}</template>
            <template v-if="grimoire.isNight">{{
              $t("menu.switchToDay")
            }}</template>
            <em class="key">[S]</em>
          </li>
          <li
            @click="toggleNightOrder"
            v-if="players.length && !session.isSpectator"
          >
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
          <li
            @click="toggleGuidedNight"
            v-if="players.length && !session.isSpectator"
          >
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
          <template v-if="players.length && !session.isSpectator">
            <li v-if="!session.gameOver" @click="toggleModal('endGame')">
              {{ $t("menu.endGame") }}
            </li>
            <li v-else @click="undoEndGame">
              {{ $t("menu.undoEndGame") }}
            </li>
          </template>
        </template>

        <template v-if="tab === 'settings'">
          <!-- Settings: personal preferences -->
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
          <li @click="toggleUnofficial">
            <small>{{ $t("menu.useUnofficialArt") }}</small>
            <em
              ><font-awesome-icon
                :icon="[
                  'fas',
                  grimoire.isArtUnofficial ? 'check-square' : 'square',
                ]"
            /></em>
          </li>
          <li v-if="!edition.isOfficial" @click="imageOptIn">
            <small>{{ $t("menu.showCustomImages") }}</small>
            <em
              ><font-awesome-icon
                :icon="[
                  'fas',
                  grimoire.isImageOptIn ? 'check-square' : 'square',
                ]"
            /></em>
          </li>
          <li @click="toggleStatic">
            {{ $t("menu.disableAnimations") }}
            <em
              ><font-awesome-icon
                :icon="['fas', grimoire.isStatic ? 'check-square' : 'square']"
            /></em>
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
        </template>

        <template v-if="tab === 'audio'">
          <!-- Audio: the game's sounds and voice chat (muting is top right) -->
          <li class="headline">{{ $t("menu.audio") }}</li>
          <li @click="toggleMuted">
            {{ $t("menu.muteSounds") }}
            <em
              ><font-awesome-icon
                :icon="['fas', grimoire.isMuted ? 'volume-mute' : 'volume-up']"
            /></em>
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
        </template>

        <template v-if="tab === 'session'">
          <!-- Session -->
          <li class="headline" v-if="session.sessionId">
            {{ session.isSpectator ? $t("menu.playing") : $t("menu.hosting") }}
          </li>
          <li class="headline" v-else>{{ $t("menu.liveSession") }}</li>
          <template v-if="!session.sessionId">
            <li @click="hostSession">
              {{ $t("menu.host") }}<em class="key">[H]</em>
            </li>
            <li @click="joinSession">
              {{ $t("menu.join") }}<em class="key">[J]</em>
            </li>
          </template>
          <template v-else>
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
            <li @click="copySessionCode">
              {{ $t("menu.copySessionCode") }}
              <em class="code">{{ session.sessionId }}</em>
            </li>
            <li @click="copySessionUrl">
              {{ $t("menu.copyPlayerLink") }}
              <em><font-awesome-icon icon="copy" /></em>
            </li>
            <li
              v-if="!session.isSpectator && showSendCharacters"
              @click="distributeRoles"
            >
              {{ $t("menu.sendCharacters") }}
              <em><font-awesome-icon icon="seedling" /></em>
            </li>
            <li
              v-if="session.voteHistory.length || !session.isSpectator"
              @click="toggleModal('voteHistory')"
            >
              {{ $t("menu.voteHistory") }}<em class="key">[V]</em>
            </li>
            <li v-if="!session.isSpectator" @click="setVoteWatching">
              {{ $t("menu.secretVote") }}
              <em
                ><font-awesome-icon
                  :icon="[
                    'fas',
                    !session.isVoteWatchingAllowed ? 'check-square' : 'square',
                  ]"
              /></em>
            </li>
            <li @click="leaveSession">
              {{ $t("menu.leaveSession") }}
              <em><font-awesome-icon icon="sign-out-alt" /></em>
            </li>
          </template>
        </template>

        <template v-if="tab === 'players' && !session.isSpectator">
          <!-- Users -->
          <li class="headline">{{ $t("menu.players") }}</li>
          <li @click="addPlayer" v-if="players.length < 20">
            {{ $t("menu.add") }}<em class="key">[A]</em>
          </li>
          <li v-if="!session.isSpectator" @click="toggleSelfNaming">
            {{ $t("menu.allowSelfNaming") }}
            <em
              ><font-awesome-icon
                :icon="[
                  'fas',
                  session.allowSelfNaming ? 'check-square' : 'square',
                ]"
            /></em>
          </li>
          <li @click="lowerHands" v-if="players.length">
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
          <li @click="randomizeSeatings" v-if="players.length > 2">
            {{ $t("menu.randomize") }}
            <em><font-awesome-icon icon="dice" /></em>
          </li>
          <li @click="clearPlayers" v-if="players.length">
            {{ $t("menu.removeAll") }}
            <em><font-awesome-icon icon="trash-alt" /></em>
          </li>
        </template>

        <template v-if="tab === 'characters'">
          <!-- Characters -->
          <li class="headline">{{ $t("menu.characters") }}</li>
          <li v-if="!session.isSpectator" @click="toggleModal('edition')">
            {{ $t("menu.selectEdition") }}
            <em class="key">[E]</em>
          </li>
          <li
            @click="toggleModal('roles')"
            v-if="!session.isSpectator && players.length > 4"
          >
            {{ $t("menu.chooseAndAssign") }}
            <em class="key">[C]</em>
          </li>
          <li v-if="!session.isSpectator" @click="toggleModal('npc')">
            {{ $t("menu.addNpcs") }}
            <em><font-awesome-icon icon="dragon" /></em>
          </li>
          <!-- storyteller: start over with the same players; a player only
            clears the roles in their own grimoire -->
          <template v-if="players.length">
            <li v-if="!session.isSpectator" @click="newGame">
              {{ $t("menu.newGame") }}
              <em><font-awesome-icon icon="trash-alt" /></em>
            </li>
            <li v-else @click="clearRoles">
              {{ $t("menu.clearAll") }}
              <em><font-awesome-icon icon="trash-alt" /></em>
            </li>
          </template>
        </template>

        <template v-if="tab === 'help'">
          <!-- Help -->
          <li class="headline">{{ $t("menu.help") }}</li>
          <!-- the full-screen character sheet; the Characters tab on the
               right edge is the quick one -->
          <li @click="toggleModal('reference')">
            {{ $t("menu.referenceSheet") }}
            <em><font-awesome-icon icon="address-card" /></em>
          </li>
          <li @click="toggleModal('nightOrder')">
            {{ $t("menu.nightOrderSheet") }}
            <em class="key">[N]</em>
          </li>
          <li @click="toggleModal('gameState')">
            {{ $t("menu.gameStateJson") }}
            <em><font-awesome-icon icon="file-code" /></em>
          </li>
          <li @click="toggleModal('changelog')">
            {{ $t("menu.whatsNew") }}
            <em><font-awesome-icon icon="newspaper" /></em>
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
    ...mapState(["grimoire", "session", "edition", "npcs", "voice"]),
    ...mapState("players", ["players"]),
    ...mapGetters("voice", { canHearVoice: "canHear" }),
  },
  data() {
    return {
      tab: "grimoire",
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
  width: 220px;
  transform-origin: 200px 22px;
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
          border-bottom: 3px solid black;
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
        &.grimoire .fa-book-open,
        &.players .fa-users,
        &.settings .fa-tools,
        &.audio .fa-headset,
        &.characters .fa-theater-masks,
        &.session .fa-broadcast-tower,
        &.help .fa-question {
          background: linear-gradient(
            to bottom,
            $townsfolk 0%,
            rgba(0, 0, 0, 0.5) 100%
          );
        }
      }

      &:not(.headline):not(.tabs):not(.voice-noise):not(.voice-devices):hover {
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
