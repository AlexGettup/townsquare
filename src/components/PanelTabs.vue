<template>
  <nav class="panel-tabs" v-if="players.length">
    <!-- landscape: tabs on the left edge, like the official app; the open
         one sticks to its panel's right edge -->
    <ul class="side-tabs" v-if="sideTabs.length" role="tablist">
      <li
        v-for="tab in sideTabs"
        :key="tab.id"
        role="tab"
        :aria-selected="tab.id === sideCurrent ? 'true' : 'false'"
        :class="{ open: tab.id === sideCurrent }"
        @click="selectSide(tab.id)"
      >
        <span>{{ tab.label }}</span>
        <em class="badge" v-if="tab.badge">{{ tab.badge }}</em>
      </li>
    </ul>

    <!-- upright: tabs at the bottom, below the strip they open -->
    <div class="portrait-dock" v-if="tabs.length" :class="{ closed: !isOpen }">
      <ul class="dock-tabs" role="tablist">
        <li
          v-for="tab in tabs"
          :key="tab.id"
          role="tab"
          :aria-selected="isOpen && tab.id === current ? 'true' : 'false'"
          :class="{ active: isOpen && tab.id === current }"
          @click="select(tab.id)"
        >
          <span>{{ tab.label }}</span>
          <em class="badge" v-if="tab.badge">{{ tab.badge }}</em>
        </li>
      </ul>
    </div>
  </nav>
</template>

<script>
import { mapGetters, mapState } from "vuex";
import { isTouchScreen } from "../touch";
import { isRevealing } from "../store/modules/session";

const STORAGE_KEY = "portraitDock";
const PORTRAIT = "(orientation: portrait)";
// landscape: each side tab's panel, in its own component
const PANELS = {
  voice: ".voice-corner .menu.side",
  chat: ".chat",
  bluffs: "#townsquare > .bluffs",
  npcs: "#townsquare > .npcs",
};

/**
 * The tabs that open the side panels: voice and text chat, demon bluffs, NPCs
 * and, for the storyteller on upright screens, the guided night.
 *
 * Landscape screens: vertical tabs on the left edge, as in the official app.
 * One panel at a time slides out over the town square; tapping its tab again
 * closes it. The open tab is in the store (sideTab), so the voice panel can
 * follow it.
 *
 * Upright screens: the panels share a strip at the bottom, one at a time,
 * picked with tabs below it. Tapping the open tab folds the strip and the
 * town square grows.
 *
 * The panels keep their own components: the classes this sets on <html>
 * (has-side, side-<tab>; has-dock, dock-<tab>, dock-closed) place them, see
 * the styles in TownSquare.vue, ChatPanel.vue, VoicePanel.vue and
 * GuidedNight.vue.
 */
export default {
  data() {
    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch (e) {
      // starts on the first tab, open
    }
    return {
      chosen: saved.tab || "chat",
      isOpen: saved.isOpen !== false,
      isPortrait: false,
      // the side tab open before turning the screen upright
      sideBeforeTurn: "",
    };
  },
  computed: {
    hasChat: function () {
      return (
        (this.voice.isAvailable && this.session.sessionId) ||
        this.practice.active
      );
    },
    chatTab: function () {
      return {
        id: "chat",
        badge: this.chat.isOpen ? 0 : this.totalUnread,
      };
    },
    // the storyteller hiding the grimoire hides the bluffs too, and so does
    // the grim reveal until every token is turned over
    bluffsTab: function () {
      if (this.grimoire.isPublic || isRevealing(this.session.gameOver)) {
        return null;
      }
      return {
        id: "bluffs",
        label:
          this.session.isSpectator && !this.revealedGrimoire
            ? this.$t("townSquare.otherCharacters")
            : this.$t("townSquare.demonBluffsShort"),
      };
    },
    npcsTab: function () {
      if (!this.npcs.length) return null;
      return { id: "npcs", label: this.$t("townSquare.npcs") };
    },
    // upright screens
    tabs: function () {
      if (!this.players.length) return [];
      const tabs = [];
      // storyteller: the guided night, first while it's on
      if (this.isGuidedNightShown) {
        tabs.push({ id: "night", label: this.$t("guidedNight.tab") });
      }
      if (this.voice.isAvailable && this.session.sessionId) {
        tabs.push({ id: "voice", label: this.$t("townSquare.voiceTab") });
      }
      if (this.hasChat) {
        tabs.push({ ...this.chatTab, label: this.$t("townSquare.textTab") });
      }
      if (this.bluffsTab) tabs.push(this.bluffsTab);
      if (this.npcsTab) tabs.push(this.npcsTab);
      if (this.roles.size) {
        tabs.push({
          id: "characters",
          label: this.$t("townSquare.charactersTab"),
        });
      }
      return tabs;
    },
    // landscape screens
    sideTabs: function () {
      if (!this.players.length) return [];
      const tabs = [];
      if (this.voice.isAvailable && this.session.sessionId) {
        tabs.push({ id: "voice", label: this.$t("townSquare.voiceTab") });
      }
      if (this.hasChat) {
        tabs.push({ ...this.chatTab, label: this.$t("townSquare.textTab") });
      }
      if (this.bluffsTab) tabs.push(this.bluffsTab);
      if (this.npcsTab) tabs.push(this.npcsTab);
      return tabs;
    },
    // the tab chosen, or the first one when that one isn't there
    current: function () {
      const ids = this.tabs.map(({ id }) => id);
      return ids.includes(this.chosen) ? this.chosen : ids[0] || "";
    },
    // the side tab open, "" for none
    sideCurrent: function () {
      const open = this.sideTab || "";
      return this.sideTabs.some(({ id }) => id === open) ? open : "";
    },
    // set on <html>: which panel shows, and where
    appClasses: function () {
      const classes = [];
      if (this.tabs.length) {
        classes.push(
          "has-dock",
          "dock-" + this.current,
          // the grim reveal closes the panels meanwhile (see GrimReveal)
          ...(this.isOpen && !isRevealing(this.session.gameOver)
            ? []
            : ["dock-closed"]),
        );
      }
      if (this.sideTabs.length) {
        classes.push("has-side");
        if (this.sideCurrent) classes.push("side-" + this.sideCurrent);
      }
      return classes;
    },
    // the chat panel is open only while its tab is showing
    isChatShown: function () {
      if (this.isPortrait) return this.isOpen && this.current === "chat";
      return this.sideCurrent === "chat";
    },
    revealedGrimoire: function () {
      return this.$store.getters["session/revealedGrimoire"];
    },
    ...mapState([
      "chat",
      "voice",
      "session",
      "grimoire",
      "practice",
      "npcs",
      "isGuidedNightShown",
      "sideTab",
      "roles",
      "characterSheetRequest",
    ]),
    ...mapState("players", ["players"]),
    ...mapGetters("chat", ["totalUnread"]),
    ...mapGetters("voice", ["isConnected"]),
  },
  watch: {
    appClasses: {
      handler(classes, previous) {
        // on <html>: Vue rewrites #app's own classes when it updates them
        const root = document.documentElement;
        (previous || []).forEach((name) => root.classList.remove(name));
        classes.forEach((name) => root.classList.add(name));
        this.$nextTick(() => this.reportHeight());
      },
      immediate: true,
    },
    // how many NPCs fit in a row of their side panel
    "npcs.length": {
      handler(count) {
        document.documentElement.style.setProperty(
          "--side-npcs",
          Math.max(1, Math.min(count, 3)),
        );
      },
      immediate: true,
    },
    sideCurrent() {
      this.$nextTick(() => this.placePanel());
    },
    isChatShown() {
      this.syncChat();
    },
    // upright: the menu's button or the R key opens the characters tab, or
    // folds the strip when it's showing
    characterSheetRequest() {
      if (this.isPortrait) {
        if (this.current === "characters" && this.isOpen) {
          this.isOpen = false;
          this.save();
        } else {
          this.select("characters");
        }
      }
    },
    // the chat shows up when joining a game: closed until its tab opens
    hasChat() {
      this.syncChat();
    },
    // night falls with the guided night on: its tab opens, and at day the
    // strip goes back to the tab it showed before
    isGuidedNightShown(isShown) {
      if (isShown) {
        if (this.chosen !== "night") this.beforeNight = this.chosen;
        this.chosen = "night";
        this.isOpen = true;
      } else if (this.chosen === "night") {
        this.chosen = this.beforeNight || "chat";
      }
      this.save();
    },
    isPortrait(isPortrait) {
      if (isPortrait) {
        this.sideBeforeTurn = this.sideCurrent;
        this.$store.commit("setSideTab", null);
      } else {
        this.$store.commit("setSideTab", this.sideBeforeTurn);
      }
      this.syncChat();
    },
    // on a computer, joining the voice chat opens its panel
    isConnected(isConnected) {
      if (isConnected && !this.isPortrait && !isTouchScreen()) {
        this.$store.commit("setSideTab", "voice");
      }
    },
  },
  mounted() {
    this.query = window.matchMedia ? window.matchMedia(PORTRAIT) : null;
    this.onTurn = () => {
      this.isPortrait = !!this.query && this.query.matches;
      this.$nextTick(() => {
        this.reportHeight();
        this.placePanel();
      });
    };
    if (this.query) {
      this.query.addEventListener
        ? this.query.addEventListener("change", this.onTurn)
        : this.query.addListener(this.onTurn);
    }
    window.addEventListener("resize", this.onTurn);
    this.onTurn();
    // the open panel changes height (people joining the voice chat…)
    this.panelObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => this.placePanel())
        : null;
    // landscape from the start: the side tabs, all closed
    if (!this.isPortrait) this.$store.commit("setSideTab", "");
    this.syncChat();
  },
  updated() {
    this.reportHeight();
  },
  beforeDestroy() {
    if (this.query) {
      this.query.removeEventListener
        ? this.query.removeEventListener("change", this.onTurn)
        : this.query.removeListener(this.onTurn);
    }
    window.removeEventListener("resize", this.onTurn);
    if (this.panelObserver) this.panelObserver.disconnect();
    this.appClasses.forEach((name) =>
      document.documentElement.classList.remove(name),
    );
    document.documentElement.style.setProperty("--dock-space", "0px");
  },
  methods: {
    select(tab) {
      if (tab === this.current) {
        this.isOpen = !this.isOpen;
      } else {
        this.chosen = tab;
        this.isOpen = true;
      }
      this.save();
    },
    selectSide(tab) {
      this.$store.commit("toggleSideTab", tab);
    },
    save() {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ tab: this.chosen, isOpen: this.isOpen }),
        );
      } catch (e) {
        // only remembered until the page reloads
      }
    },
    syncChat() {
      if (!this.hasChat) return;
      if (this.chat.isOpen !== this.isChatShown) {
        this.$store.commit("chat/setOpen", this.isChatShown);
      }
    },
    // landscape: the open panel starts at its tab's height, like the
    // official app, moved up as needed to fit on the screen
    placePanel() {
      const root = document.documentElement;
      if (this.panelObserver) this.panelObserver.disconnect();
      const tab =
        this.$el && this.$el.querySelector
          ? this.$el.querySelector(".side-tabs li.open")
          : null;
      const panel =
        this.sideCurrent && document.querySelector(PANELS[this.sideCurrent]);
      if (this.isPortrait || !tab || !panel) {
        root.style.removeProperty("--side-panel-top");
        return;
      }
      const top = Math.max(
        10,
        Math.min(
          tab.getBoundingClientRect().top - 12,
          window.innerHeight - panel.offsetHeight - 10,
        ),
      );
      root.style.setProperty("--side-panel-top", Math.round(top) + "px");
      if (this.panelObserver) this.panelObserver.observe(panel);
    },
    // the room the strip takes at the bottom (0 in landscape, where it's
    // hidden): the town square is laid out above it (App.vue)
    reportHeight() {
      const dock =
        this.$el && this.$el.querySelector
          ? this.$el.querySelector(".portrait-dock")
          : null;
      const height = this.isPortrait && dock ? dock.offsetHeight : 0;
      document.documentElement.style.setProperty("--dock-space", height + "px");
    },
  },
};
</script>

<style lang="scss">
@import "../vars.scss";

:root {
  // the screen's visible height (on phones 100vh includes what the browser's
  // bars cover)
  --app-height: 100vh;
  @supports (height: 100dvh) {
    --app-height: 100dvh;
  }
  // the tabs, and the panel above them: what's left below a full-width
  // circle and the menu buttons, between 150 and 300 pixels
  --dock-bar: 42px;
  --dock-body: clamp(150px, var(--app-height) - 100vw - 90px, 300px);

  // landscape side panels: where they start, the room the tabs on the left
  // edge take, and each panel's width
  --side-top: max(70px, 16vh);
  --side-tabs: 42px;
  --side-w: 340px;
  --side-bg: rgba(12, 8, 10, 0.94);
  --side-border: 1px solid rgba(255, 255, 255, 0.18);
}
html.side-chat {
  --side-w: min(420px, 100vw - 90px);
}
html.side-bluffs {
  --side-w: calc(3 * 15vh + var(--side-tabs) + 30px);
}
html.side-npcs {
  --side-w: calc(var(--side-npcs, 3) * 15vh + var(--side-tabs) + 30px);
}
// the guided night needs its buttons in view: a bit more room, the circle
// shrinks a little
html.dock-night {
  --dock-body: clamp(210px, var(--app-height) - 100vw - 90px, 300px);
}

/***** landscape: tabs on the left edge *****/
@keyframes side-tab-out {
  from {
    transform: none;
  }
}
@keyframes side-panel-in {
  from {
    transform: translateX(-100%);
  }
  to {
    transform: none;
  }
}

.side-tabs {
  display: none;
}
@media (orientation: landscape) {
  .side-tabs {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 10px;
    position: fixed;
    left: 0;
    top: 0;
    bottom: 0;
    z-index: 80;
    pointer-events: none;

    li {
      pointer-events: auto;
      writing-mode: vertical-rl;
      width: var(--side-tabs);
      padding: 16px 0;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      background: var(--side-bg);
      border: var(--side-border);
      border-left: 0;
      border-radius: 0 10px 10px 0;
      box-shadow: 0 0 10px black;
      font-family: PiratesBay, sans-serif;
      font-size: 20px;
      letter-spacing: 2px;
      text-transform: uppercase;
      white-space: nowrap;
      color: #ddd;
      cursor: pointer;
      &:hover {
        color: white;
        text-shadow: 0 0 6px $townsfolk;
      }

      // the open one: on its panel's right edge, at its own height
      &.open {
        transform: translateX(calc(min(var(--side-w), 100vw - 50px) - 1px));
        animation: side-tab-out 200ms ease-out;
        color: white;
        box-shadow: 6px 0 10px rgba(0, 0, 0, 0.6);
      }
    }

    .badge {
      writing-mode: horizontal-tb;
      font-family: "Roboto Condensed", sans-serif;
      letter-spacing: 0;
      font-style: normal;
      font-size: 13px;
      line-height: 1.6;
      min-width: 1.6em;
      padding: 0 4px;
      text-align: center;
      border-radius: 1em;
      background: $demon;
      color: white;
    }
  }
}
// short screens (phones lying down): smaller tabs
@media (orientation: landscape) and (max-height: 500px) {
  :root {
    --side-tabs: 32px;
    --side-top: 50px;
  }
  .side-tabs {
    gap: 6px;
    li {
      font-size: 15px;
      padding: 10px 0;
    }
  }
}

/***** upright: tabs at the bottom *****/
.portrait-dock {
  display: none;

  @media (orientation: portrait) {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 55;
    height: calc(
      var(--dock-bar) + var(--dock-body) + env(safe-area-inset-bottom, 0px)
    );
    background: var(--side-bg);
    border-top: var(--side-border);
    border-radius: 10px 10px 0 0;
    box-shadow: 0 0 20px black;

    &.closed {
      height: calc(var(--dock-bar) + env(safe-area-inset-bottom, 0px));
      background: none;
      border-top: 0;
      box-shadow: none;
    }
  }
}

// like the side tabs, lying down: hanging below the panel, the open one part
// of it
.dock-tabs {
  display: flex;
  gap: 6px;
  height: var(--dock-bar);
  margin-bottom: env(safe-area-inset-bottom, 0px);
  padding: 0 max(6px, env(safe-area-inset-right, 0px)) 4px
    max(6px, env(safe-area-inset-left, 0px));

  li {
    flex: 1 1 0;
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    padding: 0 4px;
    background: rgba(0, 0, 0, 0.75);
    border: var(--side-border);
    border-radius: 0 0 10px 10px;
    box-shadow: 0 4px 8px black;
    font-family: PiratesBay, sans-serif;
    font-size: 16px;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: #ccc;
    cursor: pointer;
    span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    &.active {
      background: var(--side-bg);
      border-top-color: transparent;
      margin-top: -1px;
      color: white;
      box-shadow: none;
    }
  }

  .badge {
    font-family: "Roboto Condensed", sans-serif;
    letter-spacing: 0;
    font-style: normal;
    font-size: 75%;
    line-height: 1.6;
    min-width: 1.6em;
    padding: 0 4px;
    text-align: center;
    border-radius: 1em;
    background: $demon;
    color: white;
  }
}
</style>
