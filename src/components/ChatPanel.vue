<template>
  <div
    class="chat"
    v-if="(voice.isAvailable && session.sessionId) || practice.active"
    :class="{ closed: !chat.isOpen }"
  >
    <h3 @click="!chat.isOpen && setOpen(true)">
      <font-awesome-icon icon="comment-dots" class="title-icon" />
      <span>{{ $t("chat.title") }}</span>
      <em class="badge" v-if="!chat.isOpen && totalUnread">{{
        totalUnread
      }}</em>
      <template v-if="chat.isOpen">
        <font-awesome-icon
          v-if="isStoryteller"
          icon="trash-alt"
          :title="$t('chat.clear')"
          @click.stop="clear"
        />
        <font-awesome-icon icon="times-circle" @click.stop="setOpen(false)" />
      </template>
      <font-awesome-icon v-else icon="plus-circle" />
    </h3>

    <template v-if="chat.isOpen">
      <!-- landscape side panel (PanelTabs.vue): the conversations in a
           drop-down, like the official app -->
      <div class="side-bar">
        <div class="channels" ref="channels">
          <a class="current" @click="isChannelsOpen = !isChannelsOpen">
            <font-awesome-icon
              icon="users"
              :style="{ color: currentTab.color || null }"
            />
            <span>{{ currentTab.label }}</span>
            <em class="badge" v-if="otherUnread">{{ otherUnread }}</em>
            <font-awesome-icon icon="caret-down" />
          </a>
          <ul v-if="isChannelsOpen">
            <li
              v-for="tab in tabs"
              :key="tab.id"
              :class="{ active: tab.id === chat.tab }"
              :style="{ borderLeftColor: tab.color }"
              @click="pickChannel(tab.id)"
            >
              <span>{{ tab.label }}</span>
              <em class="badge" v-if="chat.unread[tab.id]">{{
                chat.unread[tab.id]
              }}</em>
            </li>
          </ul>
        </div>
        <font-awesome-icon
          v-if="isStoryteller"
          icon="trash-alt"
          class="clear"
          :title="$t('chat.clear')"
          @click.stop="clear"
        />
      </div>

      <ul class="tabs">
        <li
          v-for="tab in tabs"
          :key="tab.id"
          :class="{ active: tab.id === chat.tab }"
          :style="{ borderColor: tab.color }"
          :title="tab.label"
          @click="setTab(tab.id)"
        >
          <span>{{ tab.label }}</span>
          <em class="badge" v-if="chat.unread[tab.id]">{{
            chat.unread[tab.id]
          }}</em>
        </li>
      </ul>

      <div class="messages" ref="messages">
        <p v-if="!messages.length" class="empty">{{ $t("chat.empty") }}</p>
        <p
          v-for="message in messages"
          :key="message.id"
          :class="{
            mine: message.from === selfPeerId && !message.announce,
            replaced: isRoleCard(message) && message !== currentRoleCard,
            announce: !!message.announce,
          }"
        >
          <small class="time">{{ time(message.at) }}</small>
          <template v-if="message.announce">
            <font-awesome-icon icon="bullhorn" />
            <b>{{ announceLine(message.announce) }}</b>
          </template>
          <b v-else>{{ peerName(message.from) }}:</b>
          <a
            v-if="message.card"
            class="card-link"
            @click="$store.commit('chat/showCard', message)"
          >
            <font-awesome-icon icon="address-card" />
            {{ cardSummary(message.card) }}
          </a>
          <span v-if="message.card" class="card-details">{{
            cardDetails(message.card)
          }}</span>
          <b v-if="message.choice" class="card-choice">
            {{ $t("cards.chosen", { players: message.choice.join(", ") }) }}
          </b>
          {{ message.text }}
        </p>
      </div>

      <p class="notice" v-if="isLocked || chat.error === 'night'">
        {{ $t("chat.nightLocked") }}
      </p>
      <p class="notice" v-else-if="!isConnected">
        {{ $t("chat.connecting") }}
      </p>
      <form v-if="!isLocked" class="input" @submit.prevent="send">
        <input
          v-model="text"
          maxlength="500"
          :placeholder="$t('chat.placeholder')"
          @keyup.stop
          @keydown.stop
        />
        <button type="submit" :title="$t('chat.send')">
          <font-awesome-icon icon="paper-plane" />
        </button>
      </form>
    </template>
  </div>
</template>

<script>
import { mapGetters, mapState } from "vuex";
import peerNames from "../voice/peerNames";
import closeOnOutsideClick from "../closeOnOutsideClick";
import { PLACE_TAB, isRoleCard } from "../store/modules/chat";
import { STORYTELLER } from "../store/modules/voice";
import { partsOf } from "../cards";
import { announcementText } from "../announcements";

/**
 * Text chat panel (bottom right): what is said around us, and the private
 * channel(s) with the storyteller.
 */
export default {
  mixins: [
    peerNames,
    closeOnOutsideClick({
      isOpen: "isChannelsOpen",
      inside() {
        return [this.$refs.channels];
      },
      close() {
        this.isChannelsOpen = false;
      },
    }),
  ],
  data() {
    return {
      text: "",
      isChannelsOpen: false,
    };
  },
  computed: {
    tabs: function () {
      const here = this.voice.location;
      return [
        {
          id: PLACE_TAB,
          label: this.placeName(here) || this.$t("voice.places.plaza"),
          color: this.placeColor(here),
        },
        ...this.privateTabs.map((id) => {
          const peerId = id.slice("dm:".length);
          return {
            id,
            label: this.isStoryteller
              ? this.peerName(peerId)
              : this.$t("voice.storyteller"),
            color: null,
          };
        }),
      ];
    },
    currentTab: function () {
      return this.tabs.find(({ id }) => id === this.chat.tab) || this.tabs[0];
    },
    // unread messages in the conversations not showing
    otherUnread: function () {
      return this.tabs
        .filter(({ id }) => id !== this.chat.tab)
        .reduce((sum, { id }) => sum + (this.chat.unread[id] || 0), 0);
    },
    messages: function () {
      return this.messagesOf(this.chat.tab);
    },
    currentRoleCard: function () {
      return this.messages.filter(isRoleCard).pop();
    },
    isStoryteller: function () {
      return this.selfPeerId === STORYTELLER;
    },
    // at night players can only write to the storyteller
    isLocked: function () {
      return (
        !this.isStoryteller &&
        this.grimoire.isNight &&
        this.chat.tab === PLACE_TAB
      );
    },
    ...mapState(["chat", "voice", "session", "grimoire", "practice"]),
    ...mapGetters("chat", [
      "isConnected",
      "messagesOf",
      "privateTabs",
      "totalUnread",
    ]),
  },
  watch: {
    messages() {
      this.scrollToBottom();
    },
    "chat.isOpen"() {
      this.scrollToBottom();
    },
  },
  methods: {
    announceLine(announce) {
      return announcementText(announce, (key) => this.$t(key));
    },
    setOpen(isOpen) {
      this.$store.commit("chat/setOpen", isOpen);
    },
    setTab(tab) {
      this.$store.commit("chat/setTab", tab);
    },
    pickChannel(tab) {
      this.setTab(tab);
      this.isChannelsOpen = false;
    },

    send() {
      this.$store.dispatch("chat/send", this.text);
      this.text = "";
    },
    clear() {
      if (confirm(this.$t("chat.clearConfirm"))) {
        this.$store.dispatch("chat/clear");
      }
    },
    isRoleCard,
    // the first line's phrase (the link to open the card)
    cardSummary(card) {
      const [first] = partsOf(card);
      if (first && first.phrase)
        return this.$t(`cards.phrases.${first.phrase}`);
      return this.$t("cards.card");
    },
    // what the card says, written out: each line's characters, players,
    // number…, the next lines with their phrase, then the text
    cardDetails(card) {
      const roleName = (id) => {
        const role =
          this.$store.state.roles.get(id) ||
          this.$store.getters.rolesJSONbyId.get(id) ||
          this.$store.state.otherTravellers.get(id);
        return role ? this.$store.getters.localizeRole(role).name : id;
      };
      const lines = partsOf(card).map((part, index) => {
        const items = [];
        if (part.roles.length) items.push(part.roles.map(roleName).join(", "));
        if (part.players.length) items.push(part.players.join(", "));
        if (part.number !== null) items.push(String(part.number));
        if (part.answer) items.push(this.$t(`cards.${part.answer}`));
        if (part.alignment)
          items.push(this.$t(`modals.role.alignment.${part.alignment}`));
        const content = items.join(" · ");
        if (index === 0 || !part.phrase) return content;
        const phrase = this.$t(`cards.phrases.${part.phrase}`);
        return content ? `${phrase}: ${content}` : phrase;
      });
      if (card.text) lines.push(card.text);
      const details = lines.filter(Boolean);
      return details.length ? "— " + details.join(" · ") : "";
    },
    time(at) {
      return new Date(at).toLocaleTimeString(this.grimoire.locale, {
        hour: "2-digit",
        minute: "2-digit",
      });
    },
    scrollToBottom() {
      this.$nextTick(() => {
        const list = this.$refs.messages;
        if (list) list.scrollTop = list.scrollHeight;
      });
    },
  },
};
</script>

<style scoped lang="scss">
@import "../vars.scss";

// same look as the conversations / demon bluffs panels
.chat {
  position: absolute;
  right: 10px;
  bottom: 10px;
  width: 340px;
  max-width: calc(100vw - 20px);
  display: flex;
  flex-direction: column;
  background: rgba(0, 0, 0, 0.6);
  border-radius: 10px;
  border: 3px solid black;
  filter: drop-shadow(0 4px 6px rgba(0, 0, 0, 0.5));
  z-index: 60;

  &.closed {
    width: auto;
    h3 {
      cursor: pointer;
    }
  }

  h3 {
    margin: 5px 1vh;
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 110%;
    span {
      flex-grow: 1;
      text-align: left;
    }
    svg:not(.title-icon) {
      cursor: pointer;
      &:hover {
        color: red;
      }
    }
  }
}

.badge {
  font-style: normal;
  font-family: "Roboto Condensed", sans-serif;
  font-size: 70%;
  line-height: 1.6;
  min-width: 1.6em;
  padding: 0 4px;
  text-align: center;
  border-radius: 1em;
  background: $demon;
  color: white;
}

.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 0 6px 4px;
  font-size: 80%;
  li {
    display: flex;
    align-items: center;
    gap: 4px;
    max-width: 150px;
    padding: 1px 8px;
    border-radius: 10px;
    border: 2px solid rgba(255, 255, 255, 0.2);
    background: rgba(0, 0, 0, 0.5);
    cursor: pointer;
    span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    &:hover {
      color: red;
    }
    &.active {
      background: rgba(255, 255, 255, 0.2);
      border-color: white;
    }
  }
}

.messages {
  height: 35vh;
  overflow-y: auto;
  margin: 0 6px;
  padding: 4px 6px;
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.5);
  font-size: 85%;
  user-select: text;
  * {
    user-select: text;
  }
  p {
    margin: 0 0 3px;
    overflow-wrap: anywhere;
    &.mine b {
      color: $townsfolk;
    }
    // the storyteller's announcements to the town
    &.announce {
      color: #ffd88a;
      svg {
        margin-right: 4px;
      }
    }
    &.empty {
      color: gray;
      text-align: center;
      margin-top: 1em;
    }
  }
  .time {
    color: gray;
    margin-right: 4px;
  }
  .card-link {
    cursor: pointer;
    color: $outsider;
    &:hover {
      color: red;
    }
  }
  .card-details {
    user-select: text;
  }
  // an earlier "You are": a newer one replaced it
  .replaced {
    opacity: 0.5;
    .card-link,
    .card-details {
      text-decoration: line-through;
    }
  }
}

// phones: a compact panel showing the last few lines, so it doesn't cover
// the town square; it grows while typing
@media screen and (max-width: 767.98px), screen and (max-height: 500px) {
  .chat {
    width: 220px;
    background: rgba(0, 0, 0, 0.45);
    h3 {
      margin: 2px 6px;
      font-size: 90%;
    }
  }
  .messages {
    height: 5.2em;
    font-size: 75%;
    margin: 0 4px;
    padding: 2px 4px;
    background: rgba(0, 0, 0, 0.3);
    transition: height 200ms;
  }
  .chat:focus-within .messages {
    height: 30vh;
  }
  .tabs {
    font-size: 65%;
    padding: 0 4px 2px;
  }
  .input {
    margin: 3px 4px 4px;
    input {
      font-size: 75%;
      padding: 1px 6px;
    }
    button {
      padding: 0 8px;
    }
  }
}

// upright screens: the strip at the bottom, while its tab is chosen
// (PanelTabs.vue): its tabs in one row that scrolls sideways, the messages
// filling the rest
@media (orientation: portrait) {
  .has-dock .chat {
    position: fixed;
    left: 0;
    right: 0;
    bottom: calc(var(--dock-bar) + env(safe-area-inset-bottom, 0px));
    width: auto;
    max-width: none;
    height: var(--dock-body);
    padding: 6px max(6px, env(safe-area-inset-right, 0px)) 0
      max(6px, env(safe-area-inset-left, 0px));
    background: none;
    border: 0;
    border-radius: 0;
    filter: none;
  }
  .has-dock:not(.dock-chat) .chat,
  .has-dock.dock-closed .chat {
    display: none;
  }
  // only the storyteller's "clear", at the end of the tabs' row
  .has-dock .chat h3 {
    position: absolute;
    top: 6px;
    right: max(8px, env(safe-area-inset-right, 0px));
    margin: 0;
    z-index: 1;
    > :not(.fa-trash-alt) {
      display: none;
    }
  }
  .has-dock .tabs {
    flex-wrap: nowrap;
    overflow-x: auto;
    scrollbar-width: none;
    padding: 0 30px 6px 0;
    font-size: 95%;
    li {
      flex-shrink: 0;
    }
  }
  .has-dock .messages,
  .has-dock .chat:focus-within .messages {
    flex: 1 1 0;
    min-height: 0;
    height: auto;
    margin: 0;
    font-size: 85%;
    background: rgba(0, 0, 0, 0.3);
  }
  .has-dock .input {
    margin: 6px 0;
    input {
      font-size: 16px; // smaller zooms the page on iPhones
      padding: 4px 8px;
    }
  }
}

// the conversations' drop-down: only in the landscape side panel
.side-bar {
  display: none;
}

// landscape screens: a panel out of the "Text" tab on the left edge
// (PanelTabs.vue), only while that tab is open
@media (orientation: landscape) {
  .has-side .chat {
    @include side-panel;
    padding-right: 10px;
    z-index: 79;
    h3,
    .tabs {
      display: none;
    }
  }
  .has-side:not(.side-chat) .chat {
    display: none;
  }
  .has-side .side-bar {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 14px;
    padding: 0 4px 8px;
    margin-bottom: 6px;
    border-bottom: var(--side-border);
    font-family: PiratesBay, sans-serif;
    letter-spacing: 1px;
    .clear {
      cursor: pointer;
      &:hover {
        color: red;
      }
    }
  }
  .channels {
    .current {
      display: flex;
      align-items: center;
      gap: 6px;
      color: #ffd88a;
      cursor: pointer;
      span {
        max-width: 260px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      &:hover {
        color: red;
      }
    }
    ul {
      position: absolute;
      right: 0;
      top: calc(100% + 4px);
      z-index: 2;
      min-width: 200px;
      max-height: 50vh;
      overflow-y: auto;
      background: rgba(0, 0, 0, 0.95);
      border: var(--side-border);
      border-radius: 6px;
      box-shadow: 0 0 10px black;
      li {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 4px 10px;
        border-left: 4px solid transparent;
        cursor: pointer;
        &:hover {
          color: red;
        }
        &.active {
          background: rgba(255, 255, 255, 0.15);
        }
      }
    }
  }
  .has-side .messages,
  .has-side .chat:focus-within .messages {
    height: 40vh;
    margin: 0;
    font-size: 85%;
    background: none;
  }
  .has-side .input {
    margin: 8px 0 0;
    input {
      font-size: 85%;
      padding: 4px 8px;
    }
    button {
      padding: 0 12px;
    }
  }
}

.notice {
  margin: 4px 8px 0;
  font-size: 80%;
  color: lightgray;
}

.input {
  display: flex;
  gap: 6px;
  margin: 6px;
  input {
    flex-grow: 1;
    min-width: 0;
    padding: 4px 8px;
    border-radius: 6px;
    border: 2px solid black;
    background: rgba(255, 255, 255, 0.9);
    font: inherit;
    font-size: 85%;
    user-select: text;
  }
  button {
    border: 0;
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.15);
    color: white;
    cursor: pointer;
    padding: 0 10px;
    &:hover {
      color: red;
    }
  }
}
</style>
