<template>
  <ul class="info" :class="{ collapsed }">
    <li
      class="toggle"
      :title="collapsed ? $t('townInfo.expand') : $t('townInfo.collapse')"
      @click="toggle"
    >
      <font-awesome-icon :icon="collapsed ? 'chevron-up' : 'chevron-down'" />
    </li>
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
    <li class="counts" v-if="players.length - teams.traveller < 5">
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
    <li class="counts" v-if="players.length - teams.traveller >= 5">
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
      <span class="break"></span>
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

// upright phones: the box shrunk to the day or night row
const STORAGE_KEY = "townInfoCollapsed";

export default {
  components: { DayPhase, GameOver, ShownGrimoire },
  data() {
    let collapsed = false;
    try {
      collapsed = localStorage.getItem(STORAGE_KEY) === "1";
    } catch (e) {
      // no storage: starts open
    }
    return { collapsed };
  },
  methods: {
    toggle() {
      this.collapsed = !this.collapsed;
      try {
        if (this.collapsed) localStorage.setItem(STORAGE_KEY, "1");
        else localStorage.removeItem(STORAGE_KEY);
      } catch (e) {
        // not remembered
      }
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

  li.toggle,
  li .break {
    display: none;
  }

  // upright phones and tablets: above the strip of panels at the bottom
  // (PanelTabs.vue) or the guided night's sheet (GuidedNight.vue), as
  // small as it goes, in the corner the circle leaves empty
  @media (orientation: portrait) {
    right: 4px;
    bottom: calc(4px + max(var(--dock-space, 0px), var(--bottom-sheet, 0px)));
    max-width: 45vw;
    padding: 3px 6px 4px;
    gap: 0;
    border-radius: 8px;
    font-size: 10px;
    line-height: 1.3;
    transition: bottom 200ms;

    li.edition {
      width: 72px;
      height: 24px;
    }
    li span + span {
      margin-left: 4px;
    }
    li svg {
      margin-right: 1px;
    }
  }
  // phones: no script logo (the Characters tab names the script), and a
  // handle on the top left corner shrinks the box to the day or night row
  // when it covers a seat
  @media (orientation: portrait) and (max-width: 767.98px) {
    li.edition {
      display: none;
    }
    li.toggle {
      display: flex;
      position: absolute;
      top: -9px;
      left: -9px;
      width: 20px;
      height: 20px;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      background: rgba(12, 8, 10, 0.97);
      border: var(--side-border);
      font-size: 9px;
      cursor: pointer;
      svg {
        margin: 0;
      }
      // a bigger area for the finger
      &::after {
        content: "";
        position: absolute;
        inset: -10px;
      }
    }
    &.collapsed li.counts {
      display: none;
    }
    // good (townsfolk, outsiders) and evil (minions, demons) on two lines,
    // for a narrower box
    li .break {
      display: block;
      flex-basis: 100%;
      height: 0;
    }
    li .break + span {
      margin-left: 0;
    }
    // the day or night row (DayPhase.vue) closer together
    li.day-phase {
      gap: 2px 6px;
      margin-top: 1px;
    }
    li.day-phase ::v-deep svg {
      margin-right: 2px !important;
    }
  }
  @media (orientation: portrait) and (min-width: 768px) {
    font-size: 14px;
    li.edition {
      width: 140px;
      height: 50px;
    }
  }
}
</style>
