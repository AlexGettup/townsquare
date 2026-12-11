<template>
  <div
    id="app"
    @keyup="keyup"
    @keyup.space="space"
    tabindex="-1"
    :class="{
      night: grimoire.isNight,
      static: grimoire.isStatic,
      picking: isPicking,
    }"
    :style="{
      backgroundImage:
        edition.background && grimoire.isImageOptIn
          ? `url('${edition.background}')`
          : '',
    }"
  >
    <div class="backdrop"></div>
    <transition name="blur">
      <Intro v-if="!players.length"></Intro>
      <TownInfo v-if="players.length && !session.nomination"></TownInfo>
      <Vote v-if="session.nomination" ref="vote"></Vote>
    </transition>
    <TownSquare></TownSquare>
    <VotePanel v-if="session.nomination" />
    <Menu ref="menu"></Menu>
    <EditionModal />
    <NpcModal />
    <RolesModal />
    <ReferenceModal />
    <NightOrderModal />
    <VoteHistoryModal />
    <DiaryModal />
    <AnnounceModal />
    <VoiceHelpModal />
    <NightSummaryModal />
    <AnnouncementBanner />
    <GameStateModal />
    <ChangelogModal />
    <Gradients />
    <VoiceCorner />
    <VoicePrompts />
    <AlertNotices />
    <ChatPanel v-if="players.length" />
    <PanelTabs />
    <CharacterSheet v-if="players.length" />
    <InfoCardModal />
    <ChoosePlayers />
    <GuidedNight />
    <PointingPanel />
    <InfoCardComposer />
    <GrimoireEditor />
    <EndGameModal />
    <PracticeBadge />
    <PracticeInbox />
  </div>
</template>

<script>
import { mapGetters, mapState } from "vuex";
import TownSquare from "./components/TownSquare";
import TownInfo from "./components/TownInfo";
import Menu from "./components/Menu";
import RolesModal from "./components/modals/RolesModal";
import EditionModal from "./components/modals/EditionModal";
import Intro from "./components/Intro";
import ReferenceModal from "./components/modals/ReferenceModal";
import Vote from "./components/Vote";
import VotePanel from "./components/VotePanel";
import Gradients from "./components/Gradients";
import NightOrderModal from "./components/modals/NightOrderModal";
import NpcModal from "@/components/modals/NpcModal";
import VoteHistoryModal from "@/components/modals/VoteHistoryModal";
import DiaryModal from "@/components/modals/DiaryModal";
import AnnounceModal from "@/components/modals/AnnounceModal";
import VoiceHelpModal from "@/components/modals/VoiceHelpModal";
import NightSummaryModal from "@/components/modals/NightSummaryModal";
import AnnouncementBanner from "@/components/AnnouncementBanner";
import GameStateModal from "@/components/modals/GameStateModal";
import ChangelogModal from "@/components/modals/ChangelogModal";
import VoiceCorner from "@/components/VoiceCorner";
import VoicePrompts from "@/components/VoicePrompts";
import AlertNotices from "@/components/AlertNotices";
import ChatPanel from "@/components/ChatPanel";
import PanelTabs from "@/components/PanelTabs";
import CharacterSheet from "@/components/CharacterSheet";
import InfoCardModal from "@/components/modals/InfoCardModal";
import InfoCardComposer from "@/components/modals/InfoCardComposer";
import GrimoireEditor from "@/components/modals/GrimoireEditor";
import EndGameModal from "@/components/modals/EndGameModal";
import PracticeBadge from "@/components/PracticeBadge";
import PracticeInbox from "@/components/modals/PracticeInbox";
import GuidedNight from "@/components/GuidedNight";
import PointingPanel from "@/components/PointingPanel";
import ChoosePlayers from "@/components/ChoosePlayers";

export default {
  components: {
    VoiceCorner,
    VoicePrompts,
    AlertNotices,
    ChatPanel,
    PanelTabs,
    CharacterSheet,
    InfoCardModal,
    InfoCardComposer,
    GrimoireEditor,
    EndGameModal,
    PracticeBadge,
    PracticeInbox,
    GuidedNight,
    PointingPanel,
    ChoosePlayers,
    GameStateModal,
    ChangelogModal,
    VoteHistoryModal,
    DiaryModal,
    AnnounceModal,
    VoiceHelpModal,
    NightSummaryModal,
    AnnouncementBanner,
    NpcModal,
    NightOrderModal,
    Vote,
    VotePanel,
    ReferenceModal,
    Intro,
    TownInfo,
    TownSquare,
    Menu,
    EditionModal,
    RolesModal,
    Gradients,
  },
  computed: {
    ...mapState(["edition", "grimoire", "session"]),
    ...mapState("players", ["players"]),
    ...mapGetters("chat", ["isPicking"]),
  },
  methods: {
    keyup({ key, ctrlKey, metaKey }) {
      if (ctrlKey || metaKey) return;
      switch (key.toLocaleLowerCase()) {
        case "g":
          // ends the game (the "Grim Reveal" of the official app, later)
          if (
            !this.session.isSpectator &&
            this.grimoire.nightCount &&
            !this.session.gameOver
          ) {
            this.$store.commit("toggleModal", "endGame");
          }
          break;
        case "a":
          this.$refs.menu.addPlayer();
          break;
        case "h":
          this.$refs.menu.hostSession();
          break;
        case "j":
          this.$refs.menu.joinSession();
          break;
        case "c":
        case "r":
          // the character sheet (C like the official app; R as before)
          this.$store.commit("requestCharacterSheet");
          break;
        case "q":
          // the menu's settings, like the official app
          this.$refs.menu.openTab("settings");
          break;
        case "n":
          this.$store.commit("toggleModal", "nightOrder");
          break;
        case "e":
          if (this.session.isSpectator) return;
          this.$store.commit("toggleModal", "edition");
          break;
        case "v":
          if (this.session.voteHistory.length || !this.session.isSpectator) {
            this.$store.commit("toggleModal", "voteHistory");
          }
          break;
        case "s":
          if (this.session.isSpectator) return;
          this.$refs.menu.toggleNight();
          break;
        case "1":
        case "2":
        case "3":
        case "4":
        case "5":
        case "6":
          // the setup steps in the menu, like the official app
          this.$refs.menu.setupStep(Number(key));
          break;
        case ".":
          // mute / unmute the voice chat microphone, like the official app
          if (this.$store.getters["voice/isConnected"]) {
            this.$store.dispatch("voice/toggleMute");
          }
          break;
        case "escape":
          this.$store.commit("toggleModal");
          break;
        case "arrowup":
          if (this.session.nomination) {
            this.$refs.vote.vote(true);
          }
          break;
        case "arrowdown":
          if (this.session.nomination) {
            this.$refs.vote.vote(false);
          }
          break;
      }
    },
    // a shortcut from the menu's shortcuts tab, tapped instead of typed
    runShortcut(key) {
      if (key === " ") this.space();
      else this.keyup({ key });
    },
    space() {
      // during a nomination the space bar votes, like the official app
      if (this.session.nomination && this.$refs.vote) {
        this.$refs.vote.vote(!this.$refs.vote.currentVote);
        return;
      }
      const player = this.players.find((p) => p.id === this.session.playerId);
      if (
        !player ||
        (this.session.isSpectator && player.id !== this.session.playerId)
      )
        return;
      this.$store.commit("players/update", {
        player,
        property: "handRaised",
        value: !player.handRaised,
      });
    },
  },
};
</script>

<style lang="scss">
@import "vars";

@font-face {
  font-family: "Papyrus";
  src: url("assets/fonts/papyrus.eot"); /* IE9*/
  src:
    url("assets/fonts/papyrus.eot?#iefix") format("embedded-opentype"),
    /* IE6-IE8 */ url("assets/fonts/papyrus.woff2") format("woff2"),
    /* chrome firefox */ url("assets/fonts/papyrus.woff") format("woff"),
    /* chrome firefox */ url("assets/fonts/papyrus.ttf") format("truetype"),
    /* chrome firefox opera Safari, Android, iOS 4.2+*/
      url("assets/fonts/papyrus.svg#PapyrusW01") format("svg"); /* iOS 4.1- */
}

@font-face {
  font-family: PiratesBay;
  src: url("assets/fonts/piratesbay.ttf");
  font-display: swap;
}

html,
body {
  font-size: 1.2em;
  line-height: 1.4;
  background: url("assets/background.webp") center center;
  background-size: cover;
  color: white;
  height: 100%;
  font-family: "Roboto Condensed", sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  padding: 0;
  margin: 0;
  overflow: hidden;
}

@import "media";

* {
  box-sizing: border-box;
  position: relative;
  user-select: none;
}

a {
  color: $townsfolk;
  &:hover {
    color: $demon;
  }
}

h1,
h2,
h3,
h4,
h5 {
  margin: 0;
  text-align: center;
  font-family: PiratesBay, sans-serif;
  letter-spacing: 1px;
  font-weight: normal;
}

ul {
  list-style-type: none;
  margin: 0;
  padding: 0;
}

#app {
  height: 100%;
  background-position: center center;
  background-size: cover;
  display: flex;
  align-items: center;
  align-content: center;
  justify-content: center;

  // upright phones: the town square and what's in its middle (edition logo,
  // counters, the vote) centred in the room above a bottom sheet (the guided
  // night, see GuidedNight.vue), as far as the space at the top allows
  // upright screens: and above the strip of panels at the bottom (see
  // PanelTabs.vue), whichever takes more room
  @media (orientation: portrait) {
    box-sizing: border-box;
    padding-bottom: var(--dock-space, 0px);
    transition: padding-bottom 200ms;
  }
  // with the strip, the circle starts below the menu buttons
  @media (orientation: portrait) {
    .has-dock & {
      padding-top: 48px;
    }
  }
  @media (orientation: portrait) and (max-width: 767.98px) {
    padding-bottom: max(
      var(--dock-space, 0px),
      min(var(--bottom-sheet, 0px), max(0px, 100vh - 100vw - 100px))
    );
  }

  // disable all animations
  &.static *,
  &.static *:after,
  &.static *:before {
    transition: none !important;
    animation: none !important;
  }
}

.blur-enter-active,
.blur-leave-active {
  transition: all 250ms;
  filter: blur(0);
}
.blur-enter,
.blur-leave-to {
  opacity: 0;
  filter: blur(20px);
}

// Buttons
.button-group {
  display: flex;
  align-items: center;
  justify-content: center;
  align-content: center;
  .button {
    margin: 5px 0;
    border-radius: 0;
    &:first-child {
      border-top-left-radius: 15px;
      border-bottom-left-radius: 15px;
    }
    &:last-child {
      border-top-right-radius: 15px;
      border-bottom-right-radius: 15px;
    }
  }
}
.button {
  padding: 0;
  border: solid 0.125em transparent;
  border-radius: 15px;
  box-shadow:
    inset 0 1px 1px #9c9c9c,
    0 0 10px #000;
  background:
    radial-gradient(at 0 -15%, rgba(#fff, 0.07) 70%, rgba(#fff, 0) 71%) 0 0/ 80%
      90% no-repeat content-box,
    linear-gradient(#4e4e4e, #040404) content-box,
    linear-gradient(#292929, #010101) border-box;
  color: white;
  font-weight: bold;
  text-shadow: 1px 1px rgba(0, 0, 0, 0.5);
  line-height: 170%;
  margin: 5px auto;
  cursor: pointer;
  transition: all 200ms;
  white-space: nowrap;
  &:hover {
    color: red;
  }
  &.disabled {
    color: gray;
    cursor: default;
    opacity: 0.75;
  }
  &:before,
  &:after {
    content: " ";
    display: inline-block;
    width: 10px;
    height: 10px;
  }
  &.townsfolk {
    background:
      radial-gradient(
          at 0 -15%,
          rgba(255, 255, 255, 0.07) 70%,
          rgba(255, 255, 255, 0) 71%
        )
        0 0/80% 90% no-repeat content-box,
      linear-gradient(#0031ad, rgba(5, 0, 0, 0.22)) content-box,
      linear-gradient(#292929, #001142) border-box;
    box-shadow:
      inset 0 1px 1px #002c9c,
      0 0 10px #000;
    &:hover:not(.disabled) {
      color: #008cf7;
    }
  }
  &.demon {
    background:
      radial-gradient(
          at 0 -15%,
          rgba(255, 255, 255, 0.07) 70%,
          rgba(255, 255, 255, 0) 71%
        )
        0 0/80% 90% no-repeat content-box,
      linear-gradient(#ad0000, rgba(5, 0, 0, 0.22)) content-box,
      linear-gradient(#292929, #420000) border-box;
    box-shadow:
      inset 0 1px 1px #9c0000,
      0 0 10px #000;
  }
}

/* Night phase backdrop */
#app > .backdrop {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  top: 0;
  pointer-events: none;
  // night: the violet mist fades in over the daytime velvet
  background: url("assets/background-night.webp") center center;
  background-size: cover;
  opacity: 0;
  transition: opacity 1s ease-in-out;
  &:after {
    content: " ";
    display: block;
    width: 100%;
    height: 100%;
    // still on purpose: moving them made the whole app redraw on every frame,
    // and everything slower at night
    background: url("assets/clouds.webp") repeat;
    background-size: 2000px auto;
    opacity: 0.15;
  }
}

#app.night > .backdrop {
  opacity: 1;
}
</style>
