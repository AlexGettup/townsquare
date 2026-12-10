<template>
  <div class="practice-badge" v-if="practice.active && players.length">
    <span class="head">
      <font-awesome-icon icon="user-graduate" />
      <span class="label">{{ $t("practice.badge") }}</span>
      <span class="viewing" v-if="viewing">
        <font-awesome-icon icon="theater-masks" />
        {{ $t("practice.viewing", { name: viewing.name }) }}
      </span>
      <!-- the rarely used options, folded under a cog -->
      <span
        class="toggle"
        v-else
        ref="toggle"
        :class="{ open }"
        :title="$t('practice.options')"
        @click="open = !open"
      >
        <font-awesome-icon icon="cog" />
        <font-awesome-icon :icon="open ? 'caret-up' : 'caret-down'" />
        <i
          class="dot"
          v-if="!open && (practice.auto || practice.showPersonalities)"
        ></i>
      </span>
      <!-- computers: always at hand; phones: inside the cog's list -->
      <span class="leave" v-if="!viewing" @click="leave">
        {{ $t("practice.leave") }}
      </span>
    </span>
    <span
      class="back"
      v-if="viewing"
      @click="$store.dispatch('practice/leaveView')"
    >
      {{ $t("practice.backToGrimoire") }}
    </span>
    <ul class="options" v-if="open && !viewing" ref="options">
      <!-- by day: a made-up player nominates another, at random -->
      <li
        v-if="canNominate"
        :title="$t('practice.nominateHint')"
        @click="$store.dispatch('practice/randomNomination')"
      >
        <font-awesome-icon icon="dice" />
        {{ $t("practice.nominate") }}
      </li>
      <!-- the made-up players answer cards and choices by themselves -->
      <li
        :class="{ on: practice.auto }"
        :title="$t('practice.autoHint')"
        @click="$store.commit('practice/setAuto', !practice.auto)"
      >
        <font-awesome-icon icon="robot" />
        {{ $t("practice.auto") }}
        <font-awesome-icon class="check" icon="check" v-if="practice.auto" />
      </li>
      <!-- each made-up player's personality, under their name -->
      <li
        :class="{ on: practice.showPersonalities }"
        :title="$t('practice.personalitiesHint')"
        @click="
          $store.commit(
            'practice/setShowPersonalities',
            !practice.showPersonalities,
          )
        "
      >
        <font-awesome-icon icon="theater-masks" />
        {{ $t("practice.showPersonalities") }}
        <font-awesome-icon
          class="check"
          icon="check"
          v-if="practice.showPersonalities"
        />
      </li>
      <li class="leave phone-only" @click="leave">
        <font-awesome-icon icon="door-open" />
        {{ $t("practice.leaveFull") }}
      </li>
    </ul>
  </div>
</template>

<script>
import { mapGetters, mapState } from "vuex";

/**
 * Top left corner during a practice game (where voice goes in a live one):
 * says it's practice, leaves it, and a cog folds its rarely used options
 * (random nomination, automatic players, personalities; leaving on phones).
 */
export default {
  data() {
    return { open: false };
  },
  computed: {
    ...mapState(["practice"]),
    ...mapState("players", ["players"]),
    ...mapGetters("practice", ["canNominate"]),
    // the made-up player the storyteller is viewing the game as
    viewing() {
      const { viewAs } = this.practice;
      return (viewAs && this.players.find(({ id }) => id === viewAs)) || null;
    },
  },
  mounted() {
    document.addEventListener("pointerdown", this.clickOutside, true);
  },
  beforeDestroy() {
    document.removeEventListener("pointerdown", this.clickOutside, true);
  },
  methods: {
    // a press anywhere outside the cog and its list folds it back
    clickOutside({ target }) {
      if (!this.open) return;
      const { toggle, options } = this.$refs;
      if (toggle && toggle.contains(target)) return;
      if (options && options.contains(target)) return;
      this.open = false;
    },
    leave() {
      this.open = false;
      if (confirm(this.$t("practice.leaveConfirm"))) {
        this.$store.dispatch("practice/stop");
      }
    },
  },
};
</script>

<style scoped lang="scss">
@import "../vars.scss";

.practice-badge {
  position: absolute;
  left: 10px;
  top: 8px;
  z-index: 76;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  // the menu buttons are on the right: below them on narrow phones
  // (four for the storyteller: announcements, day / night, reference, menu)
  max-width: calc(100% - 225px);
  padding: 4px 12px;
  background: rgba(0, 0, 0, 0.6);
  border: 2px solid $townsfolk;
  border-radius: 16px;
  font-size: 90%;

  .head {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }

  // phones: just the icon and the cog
  @media (max-width: 767.98px) {
    flex-direction: column;
    align-items: flex-start;
    gap: 3px;
    width: max-content;
    padding: 4px 10px;

    .head > .label,
    .head > .leave {
      display: none;
    }
  }

  // upright phones: bottom right, above the strip of panels (PanelTabs.vue)
  // or the guided night's sheet (GuidedNight.vue), as the game info takes
  // the top left corner (TownInfo.vue); its list opens upwards
  @media (orientation: portrait) and (max-width: 767.98px) {
    top: auto;
    left: auto;
    right: 6px;
    bottom: calc(6px + max(var(--dock-space, 0px), var(--bottom-sheet, 0px)));
    position: fixed;
    align-items: flex-end;

    // stronger than the rule below
    .options.options {
      top: auto;
      bottom: calc(100% + 4px);
      left: auto;
      right: -2px;
    }
  }

  @media (min-width: 768px) {
    .phone-only {
      display: none !important;
    }
  }

  .head > .leave {
    cursor: pointer;
    text-decoration: underline;
    opacity: 0.85;
    &:hover {
      color: red;
    }
  }

  .toggle,
  .back {
    position: relative;
    cursor: pointer;
    padding: 1px 10px;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.12);
    white-space: nowrap;
    &:hover {
      color: $townsfolk;
    }
  }

  .toggle {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    &.open {
      background: $townsfolk;
      color: white;
    }
  }

  // something is switched on while the list is folded
  .dot {
    position: absolute;
    top: -1px;
    right: -1px;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: $townsfolk;
    box-shadow: 0 0 0 1px black;
  }

  // drops below the badge without moving anything around it
  .options {
    position: absolute;
    top: calc(100% + 4px);
    left: -2px;
    margin: 0;
    padding: 4px;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 180px;
    background: rgba(0, 0, 0, 0.85);
    border: 2px solid $townsfolk;
    border-radius: 10px;

    li {
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      padding: 5px 10px;
      border-radius: 6px;
      white-space: nowrap;
      &:hover {
        background: rgba(255, 255, 255, 0.12);
      }
      &.on {
        color: $townsfolk;
        font-weight: bold;
      }
      .check {
        margin-left: auto;
      }
      &.leave {
        margin-top: 2px;
        border-top: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 0 0 6px 6px;
        opacity: 0.85;
        &:hover {
          color: red;
        }
      }
    }
  }
}
</style>
