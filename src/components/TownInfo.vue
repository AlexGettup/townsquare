<template>
  <ul class="info">
    <li
      class="edition"
      :class="['edition-' + edition.id]"
      :style="{
        backgroundImage: `url(${
          edition.logo && grimoire.isImageOptIn
            ? edition.logo
            : require('../assets/editions/' + edition.id + '.webp')
        })`,
      }"
    ></li>
    <li class="few" v-if="players.length - teams.traveller < 5">
      {{ $t("townInfo.addMorePlayers") }}
    </li>
    <li class="counts">
      <span class="meta" v-if="!(edition.isOfficial || edition.hideTitle)">
        {{ edition.name }}
        {{
          edition.author
            ? $t("townInfo.byAuthor", { author: edition.author })
            : ""
        }}
      </span>
      <span>
        {{ players.length }} <font-awesome-icon class="players" icon="users" />
      </span>
      <span>
        {{ teams.alive }}
        <font-awesome-icon class="alive" icon="heartbeat" />
      </span>
      <span>
        {{ teams.votes }} <font-awesome-icon class="votes" icon="vote-yea" />
      </span>
    </li>
    <li class="teams" v-if="players.length - teams.traveller >= 5">
      <span>
        {{ teams.townsfolk }}
        <font-awesome-icon class="townsfolk" icon="user-friends" />
      </span>
      <span>
        {{ teams.outsider }}
        <font-awesome-icon
          class="outsider"
          :icon="teams.outsider > 1 ? 'user-friends' : 'user'"
        />
      </span>
      <span>
        {{ teams.minion }}
        <font-awesome-icon
          class="minion"
          :icon="teams.minion > 1 ? 'user-friends' : 'user'"
        />
      </span>
      <span>
        {{ teams.demon }}
        <font-awesome-icon
          class="demon"
          :icon="teams.demon > 1 ? 'user-friends' : 'user'"
        />
      </span>
      <span v-if="teams.traveller">
        {{ teams.traveller }}
        <font-awesome-icon
          class="traveller"
          :icon="teams.traveller > 1 ? 'user-friends' : 'user'"
        />
      </span>
    </li>
    <DayPhase />
    <GameOver />
    <ShownGrimoire />
  </ul>
</template>

<script>
import gameJSON from "./../counts.json";
import { mapState } from "vuex";
import DayPhase from "./DayPhase";
import GameOver from "./GameOver";
import ShownGrimoire from "./ShownGrimoire";

// upright phones: the box as a strip in the top left corner
const PHONE = "(orientation: portrait) and (max-width: 767.98px)";

export default {
  components: { DayPhase, GameOver, ShownGrimoire },
  mounted() {
    window.addEventListener("resize", this.fit);
    // the room beside the menu buttons changes with how many there are
    const controls = document.getElementById("controls");
    if (controls) {
      this.observer = new ResizeObserver(() => this.fit());
      this.observer.observe(controls);
    }
    this.fit();
    // the text gets wider once its font has loaded
    if (document.fonts) document.fonts.ready.then(() => this.fit());
  },
  updated() {
    this.fit();
  },
  beforeDestroy() {
    window.removeEventListener("resize", this.fit);
    if (this.observer) this.observer.disconnect();
  },
  methods: {
    /**
     * Phones: a box whose lines wrap is as wide as it may be, with room left
     * over on the right; it gets the width of its longest line instead.
     */
    fit() {
      const el = this.$el;
      el.style.width = "";
      if (!window.matchMedia(PHONE).matches) return;
      const style = getComputedStyle(el);
      const box = el.getBoundingClientRect();
      const padLeft =
        parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft);
      const padRight =
        parseFloat(style.borderRightWidth) + parseFloat(style.paddingRight);
      let right = box.left + padLeft;
      el.querySelectorAll("li > *, li.game-over").forEach((node) => {
        const rect = node.getBoundingClientRect();
        if (rect.width) right = Math.max(right, rect.right);
      });
      let width = Math.ceil(right - box.left - padLeft) + 1;
      if (style.boxSizing === "border-box") width += padLeft + padRight;
      el.style.width = width + "px";
    },
  },
  computed: {
    teams: function () {
      const { players } = this.$store.state.players;
      const nonTravellers = this.$store.getters["players/nonTravellers"];
      const alive = players.filter((player) => player.isDead !== true).length;
      return {
        ...gameJSON[nonTravellers - 5],
        traveller: players.length - nonTravellers,
        alive,
        votes:
          alive +
          players.filter(
            (player) => player.isDead === true && player.isVoteless !== true,
          ).length,
      };
    },
    ...mapState(["edition", "grimoire"]),
    ...mapState("players", ["players"]),
  },
};
</script>

<style lang="scss" scoped>
@import "../vars.scss";

// out of the middle of the circle, in the bottom right corner like the
// official app, so the reminders around the seats don't run into it
.info {
  position: fixed;
  right: 10px;
  bottom: 10px;
  z-index: 20;
  display: flex;
  max-width: 40vw;
  padding: 6px 12px 8px;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  background: rgba(12, 8, 10, 0.97);
  border: var(--side-border);
  border-radius: 10px;
  box-shadow: 0 0 10px black;
  font-size: 75%;

  li {
    font-weight: bold;
    filter: drop-shadow(0 0 2px rgba(0, 0, 0, 0.7));
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    text-shadow:
      0 2px 1px black,
      0 -2px 1px black,
      2px 0 1px black,
      -2px 0 1px black;

    span {
      white-space: nowrap;
    }

    .meta {
      text-align: center;
      flex-basis: 100%;
      font-family: PiratesBay, sans-serif;
      font-weight: normal;
    }

    svg {
      margin-right: 10px;
    }

    .players {
      color: #00f700;
    }
    .alive {
      color: #ff4a50;
    }
    .votes {
      color: #fff;
    }
    .townsfolk {
      color: $townsfolk;
    }
    .outsider {
      color: $outsider;
    }
    .minion {
      color: $minion;
    }
    .demon {
      color: $demon;
    }
    .traveller {
      color: $traveller;
    }
  }

  li.edition {
    width: 190px;
    height: 80px;
    max-width: 100%;
    background-position: right center;
    background-repeat: no-repeat;
    background-size: contain;
  }

  // phones lying down: a smaller box
  @media (orientation: landscape) and (max-height: 500px) {
    padding: 4px 8px 6px;
    font-size: 60%;
    li.edition {
      width: 110px;
      height: 44px;
    }
  }

  // upright phones: a strip in the top left corner, beside the menu buttons
  // (their left edge is --menu-left, see Menu.vue), over the empty space
  // above the circle: counters and day on the first line, teams on the second
  @media (orientation: portrait) and (max-width: 767.98px) {
    top: 6px;
    left: 6px;
    right: auto;
    bottom: auto;
    max-width: calc(var(--menu-left, 60vw) - 14px);
    padding: 3px 8px 4px;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-start;
    gap: 1px 8px;
    border-radius: 8px;
    font-size: 11px;
    line-height: 1.3;

    li {
      justify-content: flex-start;
    }
    li.edition {
      display: none;
    }
    li.counts {
      order: 1;
    }
    li.day-phase {
      order: 2;
      gap: 2px 6px;
      margin-top: 0;
    }
    li.day-phase ::v-deep svg {
      margin-right: 2px !important;
    }
    li.teams,
    li.few {
      order: 3;
      flex-basis: 100%;
    }
    li.game-over,
    li.shown-grimoire {
      order: 4;
    }
    li span + span {
      margin-left: 6px;
    }
    li svg {
      margin-right: 2px;
    }
  }
  // small phones with four buttons leave little room: tighter
  @media (orientation: portrait) and (max-width: 379.98px) {
    padding: 3px 6px 4px;
    gap: 1px 6px;
    font-size: 10px;
    li span + span {
      margin-left: 4px;
    }
    li svg {
      margin-right: 1px;
    }
  }
  // upright tablets: the box above the strip of panels at the bottom
  // (PanelTabs.vue) or the guided night's sheet (GuidedNight.vue)
  @media (orientation: portrait) and (min-width: 768px) {
    bottom: calc(10px + max(var(--dock-space, 0px), var(--bottom-sheet, 0px)));
    li.edition {
      width: 140px;
      height: 50px;
    }
  }
}
</style>
