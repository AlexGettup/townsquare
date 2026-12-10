<template>
  <Modal class="avatar-modal" v-if="isDisplayed" @close="close">
    <h3>{{ $t("modals.avatar.title") }}</h3>
    <div class="sections" v-if="sections.length > 1">
      <button
        v-for="item in sections"
        :key="item.id"
        :class="{ active: item.id === section }"
        @click="section = item.id"
      >
        {{ $t(`modals.avatar.sections.${item.id}`) }}
      </button>
    </div>
    <ul class="avatars">
      <li :class="{ selected: !player.avatar }" class="none" @click="pick('')">
        {{ $t("modals.avatar.none") }}
      </li>
      <li
        v-for="id in avatars"
        :key="id"
        :class="{ selected: player.avatar === id }"
        :style="{ backgroundImage: `url(${url(id)})` }"
        @click="pick(id)"
      ></li>
    </ul>
    <p class="credit">{{ $t("modals.avatar.credit") }}</p>
  </Modal>
</template>

<script>
import { mapMutations, mapState } from "vuex";
import Modal from "./Modal";
import { AVATAR_SECTIONS, avatarUrl } from "../../avatars";

/**
 * The picture for a seat: players choose theirs, the storyteller any seat's.
 * A player's choice is remembered on their device for the next games.
 */
export default {
  components: { Modal },
  props: ["playerIndex"],
  data() {
    return {
      // kept while open: the seats can move during the game
      player: null,
      sections: AVATAR_SECTIONS,
      section: AVATAR_SECTIONS.length ? AVATAR_SECTIONS[0].id : "",
    };
  },
  computed: {
    avatars() {
      const shown = this.sections.find(({ id }) => id === this.section);
      return shown ? shown.avatars : [];
    },
    isDisplayed() {
      return !!(this.modals.avatar && this.player);
    },
    ...mapState(["modals", "session"]),
    ...mapState("players", ["players"]),
  },
  watch: {
    "modals.avatar": {
      immediate: true,
      handler(isOpen) {
        this.player = isOpen ? this.players[this.playerIndex] || null : null;
        // open on the section of the picture the seat has
        const current = this.player && this.player.avatar;
        const owner = this.sections.find(({ avatars }) =>
          avatars.includes(current),
        );
        if (owner) this.section = owner.id;
      },
    },
  },
  methods: {
    url: avatarUrl,
    pick(id) {
      this.$store.commit("players/update", {
        player: this.player,
        property: "avatar",
        value: id,
      });
      // your own seat: remembered for the next games
      if (
        this.session.isSpectator &&
        this.player.id === this.session.playerId
      ) {
        try {
          if (id) localStorage.setItem("avatar", id);
          else localStorage.removeItem("avatar");
        } catch (e) {
          // private browsing: chosen for this game only
        }
      }
      this.close();
    },
    close() {
      this.toggleModal("avatar");
    },
    ...mapMutations(["toggleModal"]),
  },
};
</script>

<style scoped lang="scss">
.sections {
  display: flex;
  gap: 6px;
  margin-top: 10px;

  button {
    flex: 1;
    padding: 6px 12px;
    border: 1px solid #555;
    border-radius: 6px;
    background: transparent;
    color: #ccc;
    font: inherit;
    cursor: pointer;

    &.active {
      border-color: #e8b04a;
      background: rgba(232, 176, 74, 0.15);
      color: white;
    }
  }
}

.avatars {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(84px, 1fr));
  @media (orientation: portrait) {
    grid-template-columns: repeat(auto-fill, minmax(68px, 1fr));
  }
  gap: 8px;
  align-content: start;
  width: min(620px, 84vw);
  // the modal is at most 80% of the screen (all of it on phones)
  max-height: calc(80vh - 165px);
  @media (orientation: portrait) {
    max-height: calc(100vh - 220px);
  }
  overflow-y: auto;
  margin: 12px 0 0;
  padding: 4px;
  list-style: none;

  li {
    aspect-ratio: 1;
    border: 3px solid black;
    border-radius: 6px;
    background: #231d33 center / cover no-repeat;
    cursor: pointer;

    &:hover {
      border-color: white;
    }
    &.selected {
      outline: 3px solid #e8b04a;
    }
    &.none {
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      color: #bbb;
      font-size: 85%;
    }
  }
}

.credit {
  // as wide as the grid: a long line would stretch the window
  width: min(620px, 84vw);
  margin: 10px 0 0;
  color: #999;
  font-size: 70%;
}
</style>
