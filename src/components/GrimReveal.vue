<template>
  <div class="grim-reveal-banner" :style="position" v-if="isShown">
    <template v-if="isRevealing">
      <h2>{{ $t("grimReveal.title") }}</h2>
      <p>{{ hint }}</p>
      <p class="count">
        {{ $t("grimReveal.count", { count: revealedCount, total }) }}
      </p>
    </template>
    <h2 v-else class="winner" :class="winner">
      {{ $t(`gameOver.${winner}`) }}
    </h2>
  </div>
</template>

<script>
import { mapState } from "vuex";
import { isTouchScreen } from "../touch";
import { isRevealing } from "../store/modules/session";
import { playGatherBell } from "../voice/sounds";

/**
 * The end of the game, in the middle of the town square. First the grim
 * reveal: every token lies face down and the storyteller turns them over one
 * by one ("3 of 9 revealed"). Then "Good wins!" / "Evil wins!", with the town
 * bell, until they deal again or start a new game.
 */
export default {
  data() {
    return {
      isTouch: isTouchScreen(),
      position: {},
    };
  },
  computed: {
    isRevealing() {
      return isRevealing(this.session.gameOver);
    },
    // players get the winner only once every token is turned over
    winner() {
      const { gameOver } = this.session;
      return gameOver && !this.isRevealing ? gameOver.winner : null;
    },
    isShown() {
      return this.isRevealing || !!this.winner;
    },
    total() {
      const { gameOver } = this.session;
      return gameOver && gameOver.players ? gameOver.players.length : 0;
    },
    revealedCount() {
      const { gameOver } = this.session;
      return gameOver && gameOver.revealed ? gameOver.revealed.length : 0;
    },
    hint() {
      if (this.session.isSpectator) return this.$t("grimReveal.playerHint");
      return this.isTouch
        ? this.$t("grimReveal.touchHint")
        : this.$t("grimReveal.mouseHint");
    },
    ...mapState(["grimoire", "session"]),
    ...mapState("players", ["players"]),
  },
  watch: {
    winner(winner, before) {
      if (winner && !before && !this.grimoire.isMuted) playGatherBell();
    },
    isShown(shown) {
      if (shown) this.placeSoon();
    },
    isRevealing: {
      immediate: true,
      handler(revealing) {
        document.documentElement.classList.toggle("grim-reveal", revealing);
        // upright phones: the panels at the bottom go away meanwhile, and
        // the circle moves
        if (this.isShown) this.placeSoon();
      },
    },
  },
  mounted() {
    window.addEventListener("resize", this.place);
    document.addEventListener("pointerdown", this.outsideTap, true);
    this.placeSoon();
  },
  beforeDestroy() {
    clearTimeout(this.placeTimer);
    window.removeEventListener("resize", this.place);
    document.removeEventListener("pointerdown", this.outsideTap, true);
    document.documentElement.classList.remove("grim-reveal");
  },
  methods: {
    // once the page has laid itself out again
    placeSoon() {
      this.$nextTick(this.place);
      clearTimeout(this.placeTimer);
      this.placeTimer = setTimeout(this.place, 700);
    },
    /**
     * In the middle of the circle of tokens; upright phones have no room
     * there during the reveal, so its text goes below the circle.
     */
    place() {
      const circle = document.querySelector("#townsquare .circle");
      if (!circle) return;
      const box = circle.getBoundingClientRect();
      let top = box.top + box.height / 2;
      if (this.isRevealing && window.innerHeight > window.innerWidth) {
        const seats = [...circle.querySelectorAll(".player")];
        const bottom = Math.max(
          box.bottom,
          ...seats.map((seat) => seat.getBoundingClientRect().bottom),
        );
        top = (bottom + window.innerHeight) / 2;
      }
      this.position = {
        left: box.left + box.width / 2 + "px",
        top: top + "px",
      };
    },
    // touch screens: a tap away from the token they look at turns it back
    outsideTap(event) {
      if (this.session.grimPeek < 0) return;
      if (event.target.closest && event.target.closest(".player")) return;
      this.$store.commit("session/setGrimPeek", -1);
    },
  },
};
</script>

<style lang="scss" scoped>
@import "../vars.scss";

.grim-reveal-banner {
  position: fixed;
  z-index: 30;
  transform: translate(-50%, -50%);
  width: min(90vw, 520px);
  text-align: center;
  pointer-events: none;
  color: white;

  h2 {
    margin: 0;
    font-family: PiratesBay, serif;
    font-weight: normal;
    font-size: 34px;
    color: #f1c96b;
    text-shadow: 0 0 12px black;
  }
  p {
    margin: 4px 0 0;
    font-size: 15px;
    color: #ddd;
    text-shadow: 0 0 6px black;
  }
  .count {
    font-size: 13px;
    color: #aaa;
  }

  .winner {
    font-size: 64px;
    line-height: 1;
    animation: winner 900ms ease-out;
    &.good {
      color: lighten($townsfolk, 15%);
      text-shadow:
        0 0 25px rgba(30, 120, 255, 0.9),
        0 0 4px black;
    }
    &.evil {
      color: lighten($demon, 10%);
      text-shadow:
        0 0 25px rgba(255, 0, 0, 0.9),
        0 0 4px black;
    }
  }

  @media (max-width: 500px) {
    h2 {
      font-size: 28px;
    }
    p {
      font-size: 13px;
    }
    .winner {
      font-size: 44px;
    }
  }
}

@keyframes winner {
  0% {
    opacity: 0;
    transform: scale(0.4);
  }
  60% {
    opacity: 1;
    transform: scale(1.15);
  }
  100% {
    transform: scale(1);
  }
}
</style>

<style lang="scss">
/* The grim reveal darkens everything but the tokens. */
html.grim-reveal {
  #app > .backdrop {
    background: black;
    opacity: 0.74;
  }
  .player .avatar,
  .player > .name,
  .player .shroud,
  .player .life,
  ul.info,
  .panel-tabs .side-tabs,
  #controls:not(.menu-open) {
    filter: brightness(0.33) saturate(0.6);
    transition: filter 600ms;
  }
  // the storyteller's marks of the game
  .player .card-status,
  .player .grimoire-status,
  .player .pointed,
  .player .nomination-mark,
  #townsquare > .bluffs {
    display: none;
  }
  // upright screens: the panels' tabs make room for the reveal's text
  .panel-tabs .portrait-dock {
    visibility: hidden;
  }
  // the token the storyteller looks at goes above its neighbours
  #townsquare .circle > li:has(.grim-peek) {
    z-index: 26 !important;
  }
}
</style>
