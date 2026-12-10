<template>
  <aside
    class="character-sheet"
    v-if="roles.size"
    :class="[
      'step-' + step,
      { portrait: isPortrait, 'menu-open': grimoire.isMenuOpen },
    ]"
  >
    <!-- landscape: the tab on the right edge, like the official app; while
         open it sticks to the panel's left edge -->
    <div
      class="sheet-tab"
      role="tab"
      :aria-selected="step ? 'true' : 'false'"
      @click="toggle"
    >
      <span>{{ $t("townSquare.charactersTab") }}</span>
    </div>

    <div class="sheet" v-if="step || isPortrait" @click="expand">
      <header>
        <button
          type="button"
          class="widen"
          @click.stop="widen"
          :title="
            step === 2
              ? $t('townSquare.charactersNarrow')
              : $t('townSquare.charactersWide')
          "
        >
          <font-awesome-icon
            :icon="step === 2 ? 'chevron-right' : 'chevron-left'"
          />
        </button>
        <h3>{{ edition.name || $t("modals.reference.customScript") }}</h3>
      </header>

      <div class="teams">
        <section
          v-for="(teamRoles, team) in rolesGrouped"
          :key="team"
          :class="['team', team]"
        >
          <h4>
            <span>{{ $te(`teams.${team}`) ? $t(`teams.${team}`) : team }}</span>
          </h4>
          <ul>
            <li v-for="role in teamRoles" :key="role.id">
              <span
                class="icon"
                :style="{ backgroundImage: `url(${getImage(role, 0)})` }"
              ></span>
              <span class="names">
                <strong>{{ localizeRole(role).name }}</strong>
                <small v-if="englishName(role)"
                  >({{ englishName(role) }})</small
                >
              </span>
              <span class="ability">{{ localizeRole(role).ability }}</span>
            </li>
          </ul>
        </section>

        <section class="team jinxed" v-if="jinxed.length">
          <h4>
            <span>{{ $t("modals.reference.jinxed") }}</span>
          </h4>
          <ul>
            <li v-for="(jinx, index) in jinxed" :key="index">
              <span class="icons">
                <span
                  class="icon"
                  :style="{
                    backgroundImage: `url(${getImage(jinx.first, 0)})`,
                  }"
                ></span>
                <span
                  class="icon"
                  :style="{
                    backgroundImage: `url(${getImage(jinx.second, 0)})`,
                  }"
                ></span>
              </span>
              <span class="names">
                <strong
                  >{{ localizeRole(jinx.first).name }} &amp;
                  {{ localizeRole(jinx.second).name }}</strong
                >
              </span>
              <span class="ability">{{ jinx.reason }}</span>
            </li>
          </ul>
        </section>

        <section
          class="team bootlegger"
          v-if="edition.bootlegger && edition.bootlegger.length"
        >
          <h4>
            <span>{{ $t("modals.reference.rules") }}</span>
          </h4>
          <ul>
            <li v-for="(rule, index) in edition.bootlegger" :key="index">
              <span class="ability">{{ rule }}</span>
            </li>
          </ul>
        </section>
      </div>
    </div>
  </aside>
</template>

<script>
import { mapGetters, mapState } from "vuex";

const PORTRAIT = "(orientation: portrait)";
const TEAMS = ["townsfolk", "outsider", "minion", "demon", "fabled", "loric"];

/**
 * The script's characters, at hand without covering the town square.
 *
 * Landscape screens: a "Characters" tab on the right edge, like the official
 * app. It opens a narrow panel with each character's icon and name (and the
 * English name in other languages); a tap on the panel widens it to show the
 * abilities, a tap on its arrow narrows it again, and the tab closes it.
 *
 * Upright screens: a "Characters" tab in the strip at the bottom
 * (PanelTabs.vue) shows the whole list, abilities included.
 */
export default {
  data() {
    return { isPortrait: false };
  },
  computed: {
    step: function () {
      return this.isPortrait ? 2 : this.characterSheet;
    },
    rolesGrouped: function () {
      const grouped = {};
      this.roles.forEach((role) => {
        if (role.team === "traveller") return;
        (grouped[role.team] = grouped[role.team] || []).push(role);
      });
      const sorted = {};
      TEAMS.concat(Object.keys(grouped))
        .filter((team) => grouped[team] && !sorted[team])
        .forEach((team) => (sorted[team] = grouped[team]));
      return sorted;
    },
    // [{first, second, reason}], as in the reference sheet
    jinxed: function () {
      const jinxed = [];
      const add = (role, jinxes, isOfficial) => {
        jinxes.forEach((reason, second) => {
          const secondRole = this.roles.get(second);
          if (!secondRole) return;
          jinxed.push({
            first: role,
            second: secondRole,
            reason:
              isOfficial && !role.isCustom && !secondRole.isCustom
                ? this.localizeJinx(role.id, second, reason)
                : reason,
          });
        });
      };
      this.roles.forEach((role) => {
        if (this.jinxes.get(role.id)) add(role, this.jinxes.get(role.id), true);
        if (role.jinxes) add(role, role.jinxes, false);
      });
      return jinxed;
    },
    ...mapGetters(["getImage", "localizeRole", "localizeJinx"]),
    ...mapState([
      "roles",
      "edition",
      "grimoire",
      "jinxes",
      "characterSheet",
      "characterSheetRequest",
    ]),
  },
  watch: {
    // the options menu and the panel share the top right corner: one at a
    // time
    "grimoire.isMenuOpen"(isOpen) {
      if (isOpen && this.characterSheet) {
        this.$store.commit("setCharacterSheet", 0);
      }
    },
    // the menu's button or the R key: open with the abilities, or close
    characterSheetRequest() {
      if (this.isPortrait) return;
      if (!this.characterSheet && this.grimoire.isMenuOpen) {
        this.$store.commit("toggleMenu");
      }
      this.$store.commit("setCharacterSheet", this.characterSheet ? 0 : 2);
    },
  },
  mounted() {
    this.query = window.matchMedia ? window.matchMedia(PORTRAIT) : null;
    this.onTurn = () => {
      this.isPortrait = !!this.query && this.query.matches;
    };
    window.addEventListener("resize", this.onTurn);
    this.onTurn();
  },
  beforeDestroy() {
    window.removeEventListener("resize", this.onTurn);
  },
  methods: {
    englishName(role) {
      const name = this.localizeRole(role).name;
      return role.name && role.name !== name ? role.name : "";
    },
    toggle() {
      if (!this.characterSheet && this.grimoire.isMenuOpen) {
        this.$store.commit("toggleMenu");
      }
      this.$store.commit("setCharacterSheet", this.characterSheet ? 0 : 1);
    },
    expand() {
      if (this.step === 1) this.$store.commit("setCharacterSheet", 2);
    },
    widen() {
      this.$store.commit("setCharacterSheet", this.step === 2 ? 1 : 2);
    },
  },
};
</script>

<style lang="scss">
@import "../vars.scss";

:root {
  --sheet-top: 56px;
  --sheet-narrow: 230px;
  --sheet-wide: min(780px, 100vw - 60px);
  --sheet-band: 34px;
}

@keyframes sheet-in {
  from {
    transform: translateX(100%);
  }
}

.character-sheet {
  // parchment, and darker team colours that read on it
  --parchment: #efe3c4;
  --ink: #2b1d10;
  --c-townsfolk: #1757c2;
  --c-outsider: #0b7a9e;
  --c-minion: #c04f00;
  --c-demon: #a00000;
  --c-fabled: #8a7400;
  --c-loric: #4c7f00;
  --c-jinxed: #8a7400;
  --c-bootlegger: #4c7f00;

  .sheet {
    display: flex;
    flex-direction: column;
    color: var(--ink);
    background: radial-gradient(
        ellipse at 30% 20%,
        rgba(255, 255, 255, 0.35),
        transparent 60%
      ),
      radial-gradient(
        ellipse at 80% 90%,
        rgba(120, 80, 30, 0.22),
        transparent 55%
      ),
      linear-gradient(
        90deg,
        #6e0b0b 0,
        #8c1414 var(--sheet-band),
        transparent 0
      ),
      var(--parchment);
    font-family: "Roboto Condensed", sans-serif;
    cursor: default;
  }

  header {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px 4px calc(var(--sheet-band) + 6px);
    h3 {
      flex: 1;
      min-width: 0;
      margin: 0;
      text-align: center;
      font-family: PiratesBay, sans-serif;
      font-size: 26px;
      font-weight: normal;
      line-height: 1.1;
      color: #8c1414;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      // a flourish on both sides, like the printed sheets
      &:before,
      &:after {
        content: "❦";
        font-size: 60%;
        margin: 0 8px;
        color: #a0703a;
        vertical-align: middle;
      }
    }
  }
  button.widen {
    flex: none;
    width: 28px;
    height: 28px;
    border: 1px solid rgba(43, 29, 16, 0.4);
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.4);
    color: var(--ink);
    cursor: pointer;
    &:hover {
      background: white;
    }
  }

  .teams {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .team {
    display: flex;
    align-items: stretch;
    border-top: 1px solid rgba(0, 0, 0, 0.35);
    &:first-child {
      border-top: 0;
    }
    // the team's name, turned, on the red band
    h4 {
      flex: none;
      width: var(--sheet-band);
      margin: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      span {
        writing-mode: vertical-rl;
        transform: rotate(180deg);
        font-family: PiratesBay, sans-serif;
        font-weight: normal;
        font-size: 20px;
        letter-spacing: 2px;
        text-transform: uppercase;
        color: #f3e6c8;
        white-space: nowrap;
      }
    }
    ul {
      flex: 1;
      min-width: 0;
      margin: 0;
      padding: 4px 8px 4px 4px;
      list-style: none;
    }
    li {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 2px 0;
    }
    @each $team in townsfolk, outsider, minion, demon, fabled, loric, jinxed,
      bootlegger
    {
      &.#{$team} strong {
        color: var(--c-#{$team});
      }
    }
  }

  .icon {
    flex: none;
    width: 40px;
    height: 40px;
    background-size: 125%;
    background-position: center 30%;
    background-repeat: no-repeat;
  }
  .icons {
    flex: none;
    display: flex;
    .icon + .icon {
      margin-left: -14px;
    }
  }
  .names {
    flex: none;
    width: 128px;
    min-width: 0;
    line-height: 1.1;
    strong,
    small {
      display: block;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    strong {
      font-size: 17px;
    }
    small {
      font-size: 14px;
      color: #4a3b2a;
    }
  }
  .ability {
    flex: 1;
    min-width: 0;
    font-size: 15px;
    line-height: 1.2;
    padding-left: 8px;
    border-left: 2px solid rgba(43, 29, 16, 0.35);
  }

  .sheet-tab {
    display: none;
  }
  // the tab would show through the open options menu
  &.menu-open .sheet-tab {
    visibility: hidden;
  }

  /***** landscape: tab and panel on the right edge *****/
  @media (orientation: landscape) {
    .sheet-tab {
      display: flex;
      align-items: center;
      justify-content: center;
      position: fixed;
      right: 0;
      top: calc(var(--sheet-top) + 20px);
      z-index: 81;
      width: var(--side-tabs);
      padding: 16px 0;
      writing-mode: vertical-rl;
      transform: rotate(180deg);
      background: var(--side-bg);
      border: var(--side-border);
      border-left: 0;
      // turned over: this is its left side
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
    }
    .sheet {
      position: fixed;
      right: 0;
      top: var(--sheet-top);
      bottom: 10px;
      z-index: 80;
      width: var(--sheet-narrow);
      max-width: calc(100vw - 50px);
      border: 1px solid rgba(0, 0, 0, 0.6);
      border-right: 0;
      border-radius: 6px 0 0 6px;
      box-shadow: 0 0 20px black;
      animation: sheet-in 200ms ease-out;
    }
    &.step-1 {
      .sheet {
        cursor: pointer;
      }
      header h3 {
        font-size: 20px;
        &:before,
        &:after {
          display: none;
        }
      }
      .ability {
        display: none;
      }
      .names {
        flex: 1;
        width: auto;
      }
      .bootlegger {
        display: none;
      }
    }
    &.step-2 .sheet {
      width: var(--sheet-wide);
    }
    &.step-1 .sheet-tab {
      transform: rotate(180deg)
        translateX(calc(min(var(--sheet-narrow), 100vw - 50px) - 1px));
      color: white;
    }
    &.step-2 .sheet-tab {
      transform: rotate(180deg)
        translateX(calc(min(var(--sheet-wide), 100vw - 50px) - 1px));
      color: white;
    }
  }
  // phones lying down: smaller tab, the panel starts below the top buttons
  @media (orientation: landscape) and (max-height: 500px) {
    .sheet-tab {
      font-size: 15px;
      padding: 10px 0;
      top: 74px;
    }
    .sheet {
      top: 54px;
      bottom: 6px;
    }
    header h3 {
      font-size: 20px;
    }
    .icon {
      width: 32px;
      height: 32px;
    }
    .names strong {
      font-size: 15px;
    }
    .names small {
      font-size: 12px;
    }
    .ability {
      font-size: 13px;
    }
  }

  /***** upright: inside the strip at the bottom (PanelTabs.vue) *****/
  @media (orientation: portrait) {
    .sheet {
      position: fixed;
      left: 0;
      right: 0;
      bottom: calc(var(--dock-bar) + env(safe-area-inset-bottom, 0px));
      height: var(--dock-body);
      z-index: 56;
      border-radius: 10px 10px 0 0;
      overflow: hidden;
    }
    header {
      padding-top: 4px;
      padding-bottom: 2px;
      h3 {
        font-size: 20px;
      }
    }
    button.widen {
      display: none;
    }
    .team h4 span {
      font-size: 15px;
    }
    .icon {
      width: 34px;
      height: 34px;
    }
    .names {
      width: 92px;
      strong {
        font-size: 14px;
      }
      small {
        font-size: 11px;
      }
    }
    .ability {
      font-size: 13px;
      padding-left: 6px;
    }
  }
}
@media (orientation: portrait) {
  html:not(.dock-characters) .character-sheet .sheet,
  html.dock-closed .character-sheet .sheet {
    display: none;
  }
}
</style>
