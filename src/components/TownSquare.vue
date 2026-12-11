<template>
  <div
    id="townsquare"
    class="square"
    :class="{
      public: grimoire.isPublic,
      spectator: session.isSpectator,
      vote: session.nomination,
    }"
  >
    <ul class="circle" :class="['size-' + players.length]">
      <Player
        v-for="(player, index) in players"
        :key="index"
        :player="player"
        :is-nominating="nominate === players.indexOf(player)"
        @trigger="handleTrigger(index, $event)"
        :class="{
          from: Math.max(swap, move, nominate) === index,
          swap: swap > -1,
          move: move > -1,
          nominate: nominate > -1,
        }"
      ></Player>
    </ul>

    <div
      class="bluffs"
      v-if="players.length"
      ref="bluffs"
      :class="{ closed: !isBluffsOpen }"
    >
      <h3>
        <span v-if="session.isSpectator && !revealedGrimoire">{{
          $t("townSquare.otherCharacters")
        }}</span>
        <span v-else>{{ $t("townSquare.demonBluffs") }}</span>
        <font-awesome-icon icon="times-circle" @click.stop="toggleBluffs" />
        <font-awesome-icon icon="plus-circle" @click.stop="toggleBluffs" />
      </h3>
      <ul>
        <li
          v-for="index in bluffSize"
          :key="index"
          @click="openRoleModal(index * -1)"
        >
          <Token :role="shownBluffs[index - 1]"></Token>
        </li>
      </ul>
    </div>

    <div
      class="npcs"
      :class="{ closed: !isNpcsOpen }"
      v-if="npcs.length && players.length"
    >
      <h3>
        <span>{{ $t("townSquare.npcs") }}</span>
        <font-awesome-icon icon="times-circle" @click.stop="toggleNpcs" />
        <font-awesome-icon icon="plus-circle" @click.stop="toggleNpcs" />
      </h3>
      <ul>
        <li
          v-for="(role, index) in npcs"
          :key="index"
          :class="{ armed: armedNpc === index }"
          @click="removeNpc(index)"
        >
          <div
            class="night-order first"
            v-if="
              nightOrder.get(role).first &&
              grimoire.isNightOrder &&
              !session.isSpectator
            "
          >
            <em>{{ nightOrder.get(role).first }}</em>
            <span
              class="description"
              :data-night="$t('modals.nightOrder.firstNight')"
              v-if="localizeRole(role).firstNightReminder"
            >
              <span
                v-html="
                  formatNightReminder(localizeRole(role).firstNightReminder)
                "
              />
            </span>
          </div>
          <div
            class="night-order other"
            v-if="
              nightOrder.get(role).other &&
              grimoire.isNightOrder &&
              !session.isSpectator
            "
          >
            <em>{{ nightOrder.get(role).other }}</em>
            <span
              class="description"
              :data-night="$t('modals.nightOrder.otherNights')"
              v-if="localizeRole(role).otherNightReminder"
            >
              <span
                v-html="
                  formatNightReminder(localizeRole(role).otherNightReminder)
                "
              />
            </span>
          </div>
          <Token :role="role"></Token>
        </li>
      </ul>
    </div>

    <ReminderModal :player-index="selectedPlayer"></ReminderModal>
    <NoteModal :player-index="selectedPlayer"></NoteModal>
    <AvatarModal :player-index="selectedPlayer"></AvatarModal>
    <SendCharacterModal :player-index="selectedPlayer"></SendCharacterModal>
    <RoleModal :player-index="selectedPlayer"></RoleModal>
  </div>
</template>

<script>
import { mapGetters, mapState } from "vuex";
import Player from "./Player";
import Token from "./Token";
import ReminderModal from "./modals/ReminderModal";
import NoteModal from "./modals/NoteModal";
import AvatarModal from "./modals/AvatarModal";
import SendCharacterModal from "./modals/SendCharacterModal";
import RoleModal from "./modals/RoleModal";
import { isTouchScreen } from "../touch";
import closeOnOutsideClick from "../closeOnOutsideClick";

export default {
  mixins: [
    // touch screens: tapping outside the NPC tapped once disarms it
    closeOnOutsideClick({
      isOpen: "armedNpc",
      inside() {
        return [this.$el.querySelector(".npcs li.armed")];
      },
      close() {
        this.armedNpc = null;
      },
    }),
  ],
  components: {
    Player,
    Token,
    RoleModal,
    ReminderModal,
    NoteModal,
    AvatarModal,
    SendCharacterModal,
  },
  computed: {
    ...mapGetters({ nightOrder: "players/nightOrder" }),
    ...mapGetters(["localizeRole"]),
    ...mapState(["grimoire", "roles", "session", "bluffs", "npcs"]),
    ...mapState("players", ["players"]),
    // players, once the game is over: the demon's real bluffs
    revealedGrimoire: function () {
      return this.$store.getters["session/revealedGrimoire"];
    },
    shownBluffs: function () {
      const grimoire = this.revealedGrimoire;
      if (!grimoire || !grimoire.bluffs) return this.bluffs;
      return grimoire.bluffs.map(
        (id) =>
          (id &&
            (this.roles.get(id) ||
              this.$store.getters.rolesJSONbyId.get(id))) ||
          {},
      );
    },
  },
  data() {
    return {
      selectedPlayer: 0,
      bluffSize: 3,
      swap: -1,
      move: -1,
      nominate: -1,
      isBluffsOpen: true,
      isNpcsOpen: true,
      // touch screens: the NPC tapped once, showing its ability; a second
      // tap removes it
      armedNpc: null,
    };
  },
  methods: {
    formatNightReminder(text) {
      return text
        .replace(/\*(.*?)\*/g, "<b>$1</b>")
        .replace(/:reminder:/g, '<i class="reminder-token"></i>');
    },
    toggleBluffs() {
      this.isBluffsOpen = !this.isBluffsOpen;
    },
    toggleNpcs() {
      this.isNpcsOpen = !this.isNpcsOpen;
    },
    removeNpc(index) {
      if (this.session.isSpectator) return;
      if (isTouchScreen() && this.armedNpc !== index) {
        this.armedNpc = index;
        return;
      }
      this.armedNpc = null;
      this.$store.commit("setNpcs", { index });
    },
    handleTrigger(playerIndex, [method, params]) {
      if (typeof this[method] === "function") {
        this[method](playerIndex, params);
      }
    },
    claimSeat(playerIndex) {
      if (!this.session.isSpectator) return;
      const player = this.players[playerIndex];
      if (this.session.playerId === player.id && player.connected) {
        this.$store.commit("session/claimSeat", -1);
      } else {
        this.$store.commit("session/claimSeat", playerIndex);
      }
    },
    openReminderModal(playerIndex) {
      this.selectedPlayer = playerIndex;
      this.$store.commit("toggleModal", "reminder");
    },
    openAvatarModal(playerIndex) {
      this.selectedPlayer = playerIndex;
      this.$store.commit("toggleModal", "avatar");
    },
    openNoteModal(playerIndex) {
      this.selectedPlayer = playerIndex;
      this.$store.commit("toggleModal", "note");
    },
    openSendCharacterModal(playerIndex) {
      this.selectedPlayer = playerIndex;
      this.$store.commit("toggleModal", "sendCharacter");
    },
    openRoleModal(playerIndex) {
      const player = this.players[playerIndex];
      if (
        this.session.isSpectator &&
        player &&
        player.role.team === "traveller"
      )
        return;
      this.selectedPlayer = playerIndex;
      this.$store.commit("toggleModal", "role");
    },
    removePlayer(playerIndex) {
      if (this.session.isSpectator || this.session.lockedVote) return;
      if (
        confirm(
          this.$t("dialogs.removePlayer", {
            name: this.players[playerIndex].name,
          }),
        )
      ) {
        const { nomination } = this.session;
        if (nomination) {
          if (nomination.includes(playerIndex)) {
            // abort vote if removed player is either nominator or nominee
            this.$store.commit("session/nomination");
          } else if (
            nomination[0] > playerIndex ||
            nomination[1] > playerIndex
          ) {
            // update nomination array if removed player has lower index
            this.$store.commit("session/setNomination", [
              nomination[0] > playerIndex ? nomination[0] - 1 : nomination[0],
              nomination[1] > playerIndex ? nomination[1] - 1 : nomination[1],
            ]);
          }
        }
        this.$store.commit("players/remove", playerIndex);
      }
    },
    swapPlayer(from, to) {
      if (this.session.isSpectator || this.session.lockedVote) return;
      if (to === undefined) {
        this.cancel();
        this.swap = from;
      } else {
        if (this.session.nomination) {
          // update nomination if one of the involved players is swapped
          const swapTo = this.players.indexOf(to);
          const updatedNomination = this.session.nomination.map((nom) => {
            if (nom === this.swap) return swapTo;
            if (nom === swapTo) return this.swap;
            return nom;
          });
          if (
            this.session.nomination[0] !== updatedNomination[0] ||
            this.session.nomination[1] !== updatedNomination[1]
          ) {
            this.$store.commit("session/setNomination", updatedNomination);
          }
        }
        this.$store.commit("players/swap", [
          this.swap,
          this.players.indexOf(to),
        ]);
        this.cancel();
      }
    },
    movePlayer(from, to) {
      if (this.session.isSpectator || this.session.lockedVote) return;
      if (to === undefined) {
        this.cancel();
        this.move = from;
      } else {
        if (this.session.nomination) {
          // update nomination if it is affected by the move
          const moveTo = this.players.indexOf(to);
          const updatedNomination = this.session.nomination.map((nom) => {
            if (nom === this.move) return moveTo;
            if (nom > this.move && nom <= moveTo) return nom - 1;
            if (nom < this.move && nom >= moveTo) return nom + 1;
            return nom;
          });
          if (
            this.session.nomination[0] !== updatedNomination[0] ||
            this.session.nomination[1] !== updatedNomination[1]
          ) {
            this.$store.commit("session/setNomination", updatedNomination);
          }
        }
        this.$store.commit("players/move", [
          this.move,
          this.players.indexOf(to),
        ]);
        this.cancel();
      }
    },
    nominatePlayer(from, to) {
      if (this.session.isSpectator || this.session.lockedVote) return;
      if (to === undefined) {
        const previousNominate = this.nominate;
        this.cancel();
        if (from !== previousNominate) {
          this.nominate = from;
        }
      } else {
        this.$store.dispatch("session/nominate", [
          this.nominate,
          this.players.indexOf(to),
        ]);
        this.cancel();
      }
    },
    cancel() {
      this.move = -1;
      this.swap = -1;
      this.nominate = -1;
    },
  },
};
</script>

<style lang="scss">
@use "sass:math";
@import "../vars.scss";

#townsquare {
  width: 100%;
  height: 100%;
  padding: 20px;
  display: flex;
  align-items: center;
  align-content: center;
  justify-content: center;
}

.circle {
  padding: 0;
  width: 100%;
  height: 100%;
  list-style: none;
  margin: 0;
  // the tokens are sized from these, see Player.vue: the circle's diameter, and
  // what to leave for a name between them (none: names go on the pictures)
  --name-room: 0px;
  // seats like the official app: the tokens make the inner ring, the
  // pictures and names (Player.vue) go round them, so the circle of tokens
  // takes only part of the room
  --ring: 0.64;
  --circle-size: calc((100vmin - 40px) * var(--ring));
  height: calc(100% * var(--ring));

  @media (orientation: portrait) {
    --ring: 0.66;
    height: calc(100vw * var(--ring));
    --circle-size: calc(100vmin * var(--ring));
  }
  // above the strip of panels (PanelTabs.vue): the whole width, unless
  // the screen is too short for it, leaving room for the menu buttons
  @media (orientation: portrait) {
    .has-dock & {
      --circle-size: calc(
        min(100vw, var(--app-height) - var(--dock-space, 0px) - 50px) *
          var(--ring)
      );
      height: var(--circle-size);
    }
  }

  > li {
    position: absolute;
    left: 50%;
    height: 50%;
    transform-origin: 0 100%;
    pointer-events: none;

    &:hover {
      z-index: 25 !important;
    }
    // a seat's menu goes above everything in the middle (day counter, timer)
    &:has(> .player > .menu) {
      z-index: 27 !important;
    }

    > .player {
      margin-left: -50%;
      width: 100%;
      pointer-events: all;
    }
    > .reminder {
      // as big as usual when the token is bigger (--token-grow), or two
      // reminders a seat would meet in the middle of the circle
      margin-left: calc(-25% / var(--token-grow, 1) - 2.5px);
      width: calc(50% / var(--token-grow, 1));
      padding-bottom: calc(50% / var(--token-grow, 1));
      pointer-events: all;
      // computers: reminders at about 60% of the token, like on phones
      @media (orientation: landscape) {
        margin-left: calc(-27% / var(--token-grow, 1) - 2.5px);
        width: calc(54% / var(--token-grow, 1));
        padding-bottom: calc(54% / var(--token-grow, 1));
      }
    }
  }
}

@mixin on-circle($item-count) {
  $angle: math.div(360, $item-count);
  $rot: 0;

  // rotation and tooltip placement
  @for $i from 1 through $item-count {
    &:nth-child(#{$i}) {
      transform: rotate($rot * 1deg);
      @if $i - 1 <= math.div($item-count, 2) {
        // first half of players
        z-index: $item-count - $i + 1;
        // open menu on the left
        .player > .menu {
          left: auto;
          right: 110%;
          margin-right: 15px;
          &:before {
            border-left-color: black;
            border-right-color: transparent;
            right: auto;
            left: 100%;
          }
        }
        .player .overlay svg.hand.fa-hand-paper {
          transform: scaleX(-100%);
        }
        .player.hand-raised .overlay svg.hand.fa-hand-paper {
          transform: scaleX(-100%) rotateZ(45deg) translateY(-35%);
        }
        .fold-enter-active,
        .fold-leave-active {
          transform-origin: right center;
        }
        .fold-enter,
        .fold-leave-to {
          transform: perspective(200px) rotateY(-90deg);
        }
        // show ability tooltip on the left
        .ability {
          right: 120%;
          left: auto;
          &:before {
            border-right-color: transparent;
            border-left-color: black;
            right: auto;
            left: 100%;
          }
        }
        // small screens: no room on the right, so "other nights" opens
        // to the left too
        @media screen and (max-width: 991.98px) {
          .night-order.other .description {
            left: auto;
            right: 120%;
            &:after {
              right: auto;
              left: 100%;
              margin-right: 0;
              margin-left: 3px;
              border-right-color: transparent;
              border-left-color: $demon;
            }
          }
        }
      } @else {
        // second half of players
        z-index: $i - 1;
        // small screens: no room on the left, so "first night" opens to
        // the right too
        @media screen and (max-width: 991.98px) {
          .night-order.first .description {
            right: auto;
            left: 120%;
            &:after {
              left: auto;
              right: 100%;
              margin-left: 0;
              margin-right: 3px;
              border-left-color: transparent;
              border-right-color: $townsfolk;
            }
          }
        }
      }

      > * {
        transform: rotate($rot * -1deg);
      }

      // top half of the circle: the menu opens downwards, so it never goes
      // off the top of the screen
      @if $rot < 90 or $rot > 270 {
        .player > .menu {
          bottom: auto;
          top: -5px;
          &:before {
            bottom: auto;
            top: 5px;
          }
          @media screen and (max-width: 767.98px) {
            top: 0;
            &:before {
              top: 0;
            }
          }
        }
      }

      // the seat's picture goes outwards from the token, its name on the
      // picture's outer side: above it in the top half, below it otherwise
      > .player {
        --out-x: #{math.sin($rot * 1deg)};
        --out-y: #{-1 * math.cos($rot * 1deg)};
        @if $rot < 90 or $rot > 270 {
          --name-side: -1;
          --name-shift: calc(-100% + 6px);
        }
      }

      // animation cascade
      .life,
      .token,
      .shroud,
      .night-order,
      .seat {
        animation-delay: ($i - 1) * 50ms;
        transition-delay: ($i - 1) * 50ms;
      }

      // move reminders closer to the sides of the circle; on top and bottom
      // seats the first reminder touches its token
      $q: math.div($item-count, 4);
      $x: $i - 1;
      @if $x < $q or ($x >= math.div($item-count, 2) and $x < $q * 3) {
        .player {
          margin-bottom: -10% + 10% * (1 - math.div($x % $q, $q));
        }
      } @else {
        .player {
          margin-bottom: -10% + 10% * math.div($x % $q, $q);
        }
      }
    }
    $rot: $rot + $angle;
  }
}

@for $i from 1 through 20 {
  .circle.size-#{$i} > li {
    @include on-circle($item-count: $i);
  }
}

// 5 to 8 players: bigger tokens (Player.vue), growing inwards, as far as two
// reminders a seat still don't meet in the middle (measured on 1920x1080,
// 1366x768, iPhone SE, iPhone 13, iPhone 14 Pro Max and Pixel 7)
.circle {
  &.size-5,
  &.size-6,
  &.size-7,
  &.size-8 {
    --token-max: 0.22;
    // how much bigger than usual (0.19, see Player.vue)
    --token-grow: calc(0.22 / 0.19);
  }
}

// many players: smaller tokens, and smaller pictures round them, so the circle
// of tokens can take more of the room
.circle {
  &.size-11,
  &.size-12 {
    --ring: 0.66;
  }
  &.size-13,
  &.size-14 {
    --ring: 0.7;
  }
  &.size-15,
  &.size-16,
  &.size-17 {
    --ring: 0.74;
  }
  &.size-18,
  &.size-19,
  &.size-20 {
    --ring: 0.78;
  }
}

/***** Demon bluffs / NPCs *******/
#townsquare > .bluffs,
#townsquare > .npcs {
  position: absolute;
  &.bluffs {
    bottom: 10px;
    left: 10px;
  }
  // top right, below the menu (the top left corner is for voice chat)
  &.npcs {
    top: 55px;
    right: 10px;
    transform-origin: top right;
  }
  background: rgba(0, 0, 0, 0.5);
  border-radius: 10px;
  border: 3px solid black;
  filter: drop-shadow(0 4px 6px rgba(0, 0, 0, 0.5));
  transform-origin: bottom left;
  transform: scale(1);
  opacity: 1;
  transition: all 200ms ease-in-out;
  z-index: 50;

  > svg {
    position: absolute;
    top: 10px;
    right: 10px;
    cursor: pointer;
    &:hover {
      color: red;
    }
  }
  h3 {
    margin: 5px 1vh 0;
    display: flex;
    align-items: center;
    align-content: center;
    justify-content: center;
    span {
      flex-grow: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    svg {
      cursor: pointer;
      flex-grow: 0;
      &.fa-times-circle {
        margin-left: 1vh;
      }
      &.fa-plus-circle {
        margin-left: 1vh;
        display: none;
      }
      &:hover path {
        fill: url(#demon);
        stroke-width: 30px;
        stroke: white;
      }
    }
  }
  ul {
    display: flex;
    align-items: center;
    justify-content: center;
    li {
      width: 14vh;
      height: 14vh;
      margin: 0 0.5%;
      display: inline-block;
      transition: all 250ms;
    }

    @media (orientation: portrait) {
      li {
        width: 16vw;
        height: 16vw;
      }
    }
  }
  &.closed {
    svg.fa-times-circle {
      display: none;
    }
    svg.fa-plus-circle {
      display: block;
    }
    ul li {
      width: 0;
      height: 0;
      .night-order {
        opacity: 0;
      }
      .token {
        border-width: 0;
      }
    }
  }
}

// upright screens: the bluffs and NPCs fill the strip at the bottom, the one
// whose tab is chosen (PanelTabs.vue)
@media (orientation: portrait) {
  .has-dock #townsquare > .bluffs,
  .has-dock #townsquare > .npcs {
    position: fixed;
    left: 0;
    right: 0;
    top: auto;
    bottom: calc(var(--dock-bar) + env(safe-area-inset-bottom, 0px));
    height: var(--dock-body);
    z-index: 56;
    display: flex;
    align-items: center;
    justify-content: center;
    background: none;
    border: 0;
    border-radius: 0;
    filter: none;
    transform: none;
    h3 {
      display: none;
    }
    ul {
      width: 100%;
      flex-direction: row;
      li {
        // as big as the strip allows, three in a row
        width: min(28vw, var(--dock-body) - 30px);
        height: min(28vw, var(--dock-body) - 30px);
        margin: 0 1.5%;
      }
    }
    // the panel's own "close" doesn't apply here: the tab folds the strip
    &.closed ul li {
      width: min(28vw, var(--dock-body) - 30px);
      height: min(28vw, var(--dock-body) - 30px);
      .night-order {
        opacity: 1;
      }
      .token {
        border-width: 3px;
      }
    }
  }
  // the ability of a token pointed at or tapped: across the screen, just
  // above the strip, where it isn't cut off at the edges
  .has-dock #townsquare > .bluffs ul li .token .ability,
  .has-dock #townsquare > .npcs ul li .token .ability {
    position: fixed;
    left: 10px;
    right: 10px;
    top: auto;
    bottom: calc(
      var(--dock-bar) + var(--dock-body) + env(safe-area-inset-bottom, 0px) +
        6px
    );
    width: auto;
    font-size: 15px;
    background: rgba(0, 0, 0, 0.9);
    &:before {
      display: none;
    }
  }
  .has-dock:not(.dock-bluffs) #townsquare > .bluffs,
  .has-dock:not(.dock-npcs) #townsquare > .npcs,
  .has-dock.dock-closed #townsquare > .bluffs,
  .has-dock.dock-closed #townsquare > .npcs {
    display: none;
  }
}

// landscape screens: a panel out of their tab on the left edge
// (PanelTabs.vue), only while that tab is open
@media (orientation: landscape) {
  .has-side #townsquare > .bluffs,
  .has-side #townsquare > .npcs {
    @include side-panel;
    z-index: 79;
    opacity: 1;
    h3 {
      margin: 0 0 8px;
      justify-content: flex-start;
      svg {
        display: none !important;
      }
    }
    ul {
      flex-wrap: wrap;
      justify-content: flex-start;
      gap: 1vh;
      li {
        margin: 0;
      }
    }
    // the panel's own "close" doesn't apply here: the tab closes it
    &.closed ul li {
      width: 14vh;
      height: 14vh;
      .night-order {
        opacity: 1;
      }
      .token {
        border-width: 3px;
      }
    }
  }
  // against the left edge: the tooltips open to the right
  .has-side #townsquare > .npcs ul li .token .ability {
    left: 120%;
    right: auto;
    &:before {
      border-left-color: transparent;
      border-right-color: black;
      left: auto;
      right: 100%;
    }
  }
  .has-side #townsquare > .npcs .night-order.first .description {
    left: 120%;
    right: auto;
    &:after {
      display: none;
    }
  }
  // pointing at a token: its ability tooltip goes over the side tabs
  .has-side #townsquare > .bluffs:hover,
  .has-side #townsquare > .npcs:hover {
    z-index: 81;
  }
  .has-side:not(.side-bluffs) #townsquare > .bluffs,
  .has-side:not(.side-npcs) #townsquare > .npcs {
    display: none;
  }
}

#townsquare.public > .bluffs {
  opacity: 0;
  transform: scale(0.1);
}

// the NPC panel sits on the right edge: show the ability tooltip on the left
.npcs ul li .token .ability {
  right: 120%;
  left: auto;
  &:before {
    border-right-color: transparent;
    border-left-color: black;
    right: auto;
    left: 100%;
  }
}

.npcs ul li .token:before {
  content: " ";
  opacity: 0;
  transition: opacity 250ms;
  background-image: url("../assets/x.webp");
  z-index: 2;
}

/**** Night reminders ****/
.night-order {
  position: absolute;
  width: 100%;
  cursor: pointer;
  opacity: 1;
  transition: opacity 200ms;
  display: flex;
  top: 0;
  align-items: center;
  pointer-events: none;

  &:after {
    content: " ";
    display: block;
    padding-top: 100%;
  }

  #townsquare.public & {
    opacity: 0;
    pointer-events: none;
  }

  &:hover ~ .token .ability {
    opacity: 0;
  }

  .description {
    display: flex;
    position: absolute;
    padding: 5px 10px 5px 30px;
    width: 350px;
    z-index: 25;
    font-size: 70%;
    background: rgba(0, 0, 0, 0.5);
    border-radius: 10px;
    border: 3px solid black;
    filter: drop-shadow(0 4px 6px rgba(0, 0, 0, 0.5));
    text-align: left;
    align-items: center;
    opacity: 0;
    transition: opacity 200ms ease-in-out;

    i.reminder-token {
      display: inline-block;
      vertical-align: middle;
      height: 20px;
      width: 20px;
      border: 1px solid white;
      border-radius: 50%;
      top: -2px;
      background: url("../assets/reminder.webp") no-repeat 50%;
      background-size: 100%;
    }

    &:before {
      transform: rotate(-90deg);
      transform-origin: center top;
      left: -98px;
      top: 50%;
      font-size: 100%;
      position: absolute;
      font-weight: bold;
      text-align: center;
      width: 200px;
    }

    &:after {
      content: " ";
      border: 10px solid transparent;
      width: 0;
      height: 0;
      position: absolute;
    }
  }

  &.first .description {
    right: 120%;
    background: linear-gradient(
      to right,
      $townsfolk 0%,
      rgba(0, 0, 0, 0.5) 20%
    );
    &:before {
      content: attr(data-night);
    }
    &:after {
      border-left-color: $townsfolk;
      margin-left: 3px;
      left: 100%;
    }
  }

  &.other .description {
    left: 120%;
    background: linear-gradient(to right, $demon 0%, rgba(0, 0, 0, 0.5) 20%);
    &:before {
      content: attr(data-night);
    }
    &:after {
      right: 100%;
      margin-right: 3px;
      border-right-color: $demon;
    }
  }

  em {
    font-style: normal;
    position: absolute;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    border: 3px solid black;
    filter: drop-shadow(0 0 6px rgba(0, 0, 0, 0.5));
    font-weight: bold;
    opacity: 1;
    pointer-events: all;
    transition: opacity 200ms;
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 3;
  }

  &.first em {
    left: -10%;
    background: linear-gradient(180deg, rgba(0, 0, 0, 1) 0%, $townsfolk 100%);
  }

  &.other em {
    right: -10%;
    background: linear-gradient(180deg, rgba(0, 0, 0, 1) 0%, $demon 100%);
  }

  em:hover + .description,
  .description.shown {
    opacity: 1;
  }

  // adjustment for npcs: they sit on the right edge, so the "other nights"
  // description opens to the left
  .npcs &.other {
    .description {
      left: auto;
      right: 40px;
      &:after {
        right: auto;
        left: 100%;
        margin-right: 0;
        margin-left: 3px;
        border-right-color: transparent;
        border-left-color: $demon;
      }
    }
  }
}

#townsquare:not(.spectator) .npcs ul li:hover .token:before {
  opacity: 1;
}
// touch screens: tapped once, the ability and the cross show; only a second
// tap removes it
@media (hover: none) {
  #townsquare:not(.spectator) .npcs ul li:not(.armed) .token:before {
    opacity: 0;
  }
  .npcs ul li.armed .token .ability {
    opacity: 1;
  }
}
</style>
