<template>
  <Modal class="info-card-composer" v-if="playerId" @close="close">
    <h3>{{ $t("cards.title", { name: recipientNames }) }}</h3>

    <!-- what their character does tonight, as in the night order -->
    <p class="night-reminder" v-if="nightReminder">
      <font-awesome-icon icon="moon" />
      <span v-html="nightReminder"></span>
    </p>

    <!-- what they were sent and answered since nightfall (or dawn) -->
    <ul class="history" v-if="history.length">
      <li
        v-for="item in history"
        :key="item.key"
        :class="item.sent ? 'sent' : 'received'"
      >
        <font-awesome-icon :icon="item.sent ? 'paper-plane' : 'reply'" />
        <span>{{ item.text }}</span>
      </li>
    </ul>

    <section>
      <h4>{{ $t("cards.to") }}</h4>
      <ul class="chips">
        <li
          v-for="player in seatedPlayers"
          :key="player.id"
          :class="{ selected: recipients.includes(player.id) }"
          @click="toggle(recipients, player.id)"
        >
          {{ player.name }}
        </li>
      </ul>
    </section>

    <!-- the message so far, line by line, like the official app -->
    <section class="message">
      <h4 :title="$t('cards.buildHint')">{{ $t("cards.message") }}</h4>
      <ol class="lines">
        <li
          v-for="(item, index) in lines"
          :key="index"
          :class="{ current: index === current }"
          :style="{ '--card-color': lookOf(item.phrase).color }"
          @click="current = index"
        >
          <font-awesome-icon :icon="lookOf(item.phrase).icon" />
          <span class="line-text">{{ lineText(item) }}</span>
          <font-awesome-icon
            icon="times-circle"
            class="remove"
            :title="$t('cards.removeLine')"
            @click.stop="removeLine(index)"
          />
        </li>
      </ol>
    </section>

    <section>
      <h4>{{ $t("cards.phrase") }}</h4>
      <ul class="chips phrases">
        <li
          v-for="key in phrases"
          :key="key"
          :class="{ selected: token === key }"
          :style="{ '--card-color': lookOf(key).color }"
          @click="pickPhrase(key)"
        >
          <font-awesome-icon :icon="lookOf(key).icon" />
          {{ $t(`cards.phrases.${key}`) }}
        </li>
      </ul>
      <div class="choices" v-if="token === 'makeChoice'">
        <h4>{{ $t("cards.askToChoose") }}</h4>
        <ul class="chips">
          <li
            v-for="key in choices"
            :key="key"
            :class="{ selected: line.phrase === key }"
            @click="line.phrase = key"
          >
            {{ $t(`cards.choices.${key}`) }}
          </li>
        </ul>
      </div>
      <input
        class="text"
        v-model="text"
        maxlength="300"
        :placeholder="$t('cards.text')"
        @keyup.stop
        @keydown.stop="onKeydown"
      />
    </section>

    <!-- characters and players fold into a bar each, so the whole window
         fits on the screen: the list opens over the rest, one at a time -->
    <section class="dropdown" :class="{ open: open === 'roles' }">
      <div class="dropdown-bar" @click="toggleOpen('roles')">
        <span class="label">{{ $t("cards.characters") }}:</span>
        <span class="value" :class="{ empty: !lineRoleNames }">
          {{ lineRoleNames || $t("cards.none") }}
        </span>
        <font-awesome-icon
          :icon="open === 'roles' ? 'caret-up' : 'caret-down'"
        />
      </div>
      <ul class="tokens" v-if="open === 'roles'">
        <li
          v-for="role in scriptRoles"
          :key="role.id"
          :class="[role.team, { selected: line.roles.includes(role.id) }]"
          @click="toggle(line.roles, role.id)"
        >
          <Token :role="role" />
        </li>
      </ul>
    </section>

    <!-- each with their character and reminders, as in the grimoire, so
         "the Investigator's Minion and Wrong" can be picked without
         closing the window -->
    <section class="dropdown" :class="{ open: open === 'players' }">
      <div class="dropdown-bar" @click="toggleOpen('players')">
        <span class="label">{{ $t("cards.players") }}:</span>
        <span class="value" :class="{ empty: !line.players.length }">
          {{ line.players.join(", ") || $t("cards.none") }}
        </span>
        <font-awesome-icon
          :icon="open === 'players' ? 'caret-up' : 'caret-down'"
        />
      </div>
      <ul class="chips seats" v-if="open === 'players'">
        <li
          v-for="(player, index) in players"
          :key="index"
          :class="{
            selected: line.players.includes(player.name),
            dead: player.isDead,
          }"
          @click="toggle(line.players, player.name)"
        >
          <span class="name">{{ player.name }}</span>
          <span class="seat-role" v-if="player.role && player.role.id">
            {{ localizeRole(player.role).name }}
          </span>
          <span
            v-for="(reminder, n) in player.reminders"
            :key="n"
            class="seat-reminder"
            :class="{ mine: recipientRoles.includes(reminder.role) }"
          >
            {{ reminderLabel(reminder) }}
          </span>
        </li>
      </ul>
    </section>

    <section class="row">
      <div>
        <h4>{{ $t("cards.number") }}</h4>
        <ul class="chips numbers">
          <li
            :class="{ selected: line.number === null }"
            @click="line.number = null"
          >
            {{ $t("cards.none") }}
          </li>
          <li
            v-for="n in 10"
            :key="n"
            :class="{ selected: line.number === n - 1 }"
            @click="line.number = n - 1"
          >
            {{ n - 1 }}
          </li>
        </ul>
      </div>
      <div>
        <h4>{{ $t("cards.answer") }}</h4>
        <ul class="chips">
          <li
            :class="{ selected: line.answer === null }"
            @click="line.answer = null"
          >
            {{ $t("cards.none") }}
          </li>
          <li
            :class="{ selected: line.answer === 'yes' }"
            @click="line.answer = 'yes'"
          >
            {{ $t("cards.yes") }}
          </li>
          <li
            :class="{ selected: line.answer === 'no' }"
            @click="line.answer = 'no'"
          >
            {{ $t("cards.no") }}
          </li>
        </ul>
      </div>
      <!-- "You are: Evil" (Snake Charmer, Fang Gu, Goon) and thumb signals
           (Village Idiot, General) -->
      <div v-if="line.phrase === 'youAre' || line.expect === 'alignment'">
        <h4>{{ $t("cards.alignment") }}</h4>
        <ul class="chips">
          <li
            :class="{ selected: !line.alignment }"
            @click="line.alignment = null"
          >
            {{ $t("cards.none") }}
          </li>
          <li
            v-for="alignment in alignments"
            :key="alignment"
            :class="{ selected: line.alignment === alignment }"
            @click="line.alignment = alignment"
          >
            {{ $t(`modals.role.alignment.${alignment}`) }}
          </li>
        </ul>
      </div>
    </section>

    <div class="button-group">
      <div
        class="button townsfolk"
        :class="{ disabled: isEmpty }"
        @click="send"
      >
        <font-awesome-icon icon="paper-plane" />
        {{ $t("cards.sendButton") }}
      </div>
    </div>
  </Modal>
</template>

<script>
import { mapGetters, mapState } from "vuex";
import Modal from "./Modal";
import Token from "../Token";
import {
  ALIGNMENTS,
  CHOICES,
  MAX_PARTS,
  PHRASES,
  buildCard,
  emptyPart,
  isEmptyPart,
  lookOf,
  partsOf,
  tokenOf,
} from "../../cards";
import { STORYTELLER } from "../../store/modules/voice";
import { defaultCard } from "../../defaultCards";

// "Make a choice" says what to choose: an hour of the night is short
const DEFAULT_CHOICE = "choosePlayer";
// lines of history shown, the latest
const HISTORY_LINES = 8;

/**
 * Storyteller: write an info card for a player (phrase, characters,
 * players, number, yes/no) and send it through the private chat. On top,
 * what their character does tonight and what they were sent and answered,
 * like the official app's "Wake" window.
 */
export default {
  components: { Modal, Token },
  data() {
    return {
      phrases: PHRASES,
      choices: CHOICES,
      alignments: ALIGNMENTS,
      // the list folded out: "roles", "players" or null
      open: null,
      ...this.emptyCard(),
    };
  },
  computed: {
    playerId: function () {
      return this.chat.composingFor;
    },
    // who can get a card: seated players
    seatedPlayers: function () {
      return this.players.filter(({ id }) => id);
    },
    // in seat order, whatever the order they were picked in
    recipientNames: function () {
      return this.seatedPlayers
        .filter(({ id }) => this.recipients.includes(id))
        .map(({ name }) => name)
        .join(", ");
    },
    scriptRoles: function () {
      return [...this.roleMap.values()];
    },
    // the characters of the line being written, by name
    lineRoleNames: function () {
      return this.line.roles
        .map((id) => {
          const role = this.roleMap.get(id) || this.rolesJSONbyId.get(id);
          return role ? this.localizeRole(role).name : id;
        })
        .join(", ");
    },
    // characters of whoever gets the card: their reminders stand out
    recipientRoles: function () {
      return this.seatedPlayers
        .filter(({ id }) => this.recipients.includes(id))
        .map(({ role }) => role && role.id)
        .filter(Boolean);
    },
    // the line being written: tokens, characters, players… go into it
    line: function () {
      return this.lines[this.current] || this.lines[0];
    },
    token: function () {
      return tokenOf(this.line.phrase);
    },
    player: function () {
      return this.players.find(({ id }) => id === this.playerId) || null;
    },
    nightReminder: function () {
      if (!this.grimoire.isNight || !this.player) return null;
      const { role } = this.player;
      if (!role || !role.id) return null;
      const localized = this.localizeRole(role);
      const text =
        this.grimoire.nightCount <= 1
          ? localized.firstNightReminder
          : localized.otherNightReminder;
      if (!text) return null;
      return text
        .replace(/</g, "&lt;")
        .replace(/\*(.*?)\*/g, "<b>$1</b>")
        .replace(/:reminder:/g, "")
        .trim();
    },
    history: function () {
      if (!this.playerId) return [];
      const channel = "dm:" + this.playerId;
      const items = [];
      this.chat.messages.forEach((message) => {
        if (message.channel !== channel || message.at < this.chat.cardsSince)
          return;
        const sent = message.from === STORYTELLER;
        const key = message.id;
        if (!message.card) {
          items.push({ key, sent, text: message.text });
          return;
        }
        items.push({ key, sent, text: this.summary(message.card) });
        if (message.choice) {
          items.push({
            key: key + "-choice",
            sent: false,
            text: this.$t("cards.chosen", {
              players: message.choice.join(", "),
            }),
          });
        } else if (message.seen) {
          items.push({
            key: key + "-seen",
            sent: false,
            text: this.$t("cards.gotIt"),
          });
        }
      });
      return items.slice(-HISTORY_LINES);
    },
    isEmpty: function () {
      return (
        !this.recipients.length ||
        (!this.text.trim() && this.lines.every(isEmptyPart))
      );
    },
    ...mapState(["chat", "grimoire", "bluffs"]),
    ...mapGetters(["localizeRole", "localizeReminder", "rolesJSONbyId"]),
    ...mapState({ roleMap: "roles" }),
    ...mapState("players", ["players"]),
  },
  watch: {
    // a fresh card every time it opens, for the player it was opened on
    playerId() {
      this.reset();
    },
    "chat.composePreset"() {
      this.reset();
    },
  },
  mounted() {
    window.addEventListener("keydown", this.onKeydown);
    window.addEventListener("pointerdown", this.closeDropdown);
  },
  beforeDestroy() {
    window.removeEventListener("keydown", this.onKeydown);
    window.removeEventListener("pointerdown", this.closeDropdown);
  },
  methods: {
    lookOf,
    // "Investigator: Minion"; a written reminder is just its text
    reminderLabel(reminder) {
      const text = this.localizeReminder(reminder);
      const role =
        this.roleMap.get(reminder.role) ||
        this.rolesJSONbyId.get(reminder.role);
      return role ? `${this.localizeRole(role).name}: ${text}` : text;
    },
    /**
     * A token starts a new line, like the official app; on an empty line it
     * goes into that one. Only one line can be a choice: tapping "Make a
     * choice" again goes back to it. Tapping the token of a line with
     * nothing else in it takes it away.
     */
    pickPhrase(key) {
      const phrase = key === "makeChoice" ? DEFAULT_CHOICE : key;
      const line = this.line;
      const hasContent = !isEmptyPart({ ...line, phrase: null });
      if (this.token === key && !hasContent) {
        line.phrase = null;
        return;
      }
      if (key === "makeChoice") {
        const choice = this.lines.findIndex((item) =>
          CHOICES.includes(item.phrase),
        );
        if (choice !== -1) {
          this.current = choice;
          return;
        }
      }
      if (!line.phrase && !hasContent) {
        line.phrase = phrase;
        this.suggest(line);
      } else if (this.lines.length < MAX_PARTS) {
        this.lines.push(emptyPart(phrase));
        this.current = this.lines.length - 1;
        this.suggest(this.line);
      }
    },
    /**
     * A new line comes filled in from the grimoire, like the official app:
     * "This is the Demon" with the Demon's player, "These are your minions"
     * with the Minions, "Not in play" with the Demon's bluffs, "You are" with
     * the recipient's character. Only a suggestion: tapping changes it, and
     * a Lunatic gets made-up minions.
     */
    suggest(line) {
      // to one player, the others; to several (all the Minions), everyone
      const single = this.recipients.length === 1 ? this.recipients[0] : null;
      const ofTeam = (team) =>
        this.players
          .filter(
            ({ id, role }) =>
              role && role.team === team && (!id || id !== single),
          )
          .map(({ name }) => name);
      switch (line.phrase) {
        case "thisIsTheDemon":
          line.players = ofTeam("demon");
          break;
        case "theseAreYourMinions":
          line.players = ofTeam("minion");
          break;
        case "notInPlay":
          line.roles = this.bluffs
            .map((role) => role && role.id)
            .filter(Boolean);
          break;
        case "youAre": {
          if (!single) break;
          const player = this.players.find(({ id }) => id === single);
          if (player && player.role && player.role.id)
            line.roles = [player.role.id];
          break;
        }
      }
    },
    // a fresh card, with the lines that come filled in from the grimoire
    reset() {
      this.open = null;
      Object.assign(this, this.emptyCard());
      this.lines.forEach((line) => {
        if (!line.suggest) return;
        delete line.suggest;
        this.suggest(line);
      });
    },
    toggleOpen(list) {
      this.open = this.open === list ? null : list;
    },
    // a tap outside the open list and its bar folds it back
    closeDropdown(event) {
      if (!this.open) return;
      const dropdown = this.$el.querySelector(".dropdown.open");
      if (dropdown && !dropdown.contains(event.target)) this.open = null;
    },
    removeLine(index) {
      if (this.lines.length === 1) {
        this.lines.splice(0, 1, emptyPart());
      } else {
        this.lines.splice(index, 1);
      }
      this.current = Math.min(this.current, this.lines.length - 1);
    },
    // one line of the message, written out
    lineText(line) {
      if (isEmptyPart(line))
        return line.expect
          ? this.$t(`cards.expect.${line.expect}`)
          : this.$t("cards.emptyLine");
      return this.partText(line);
    },
    partText(part) {
      const items = [];
      if (part.phrase) {
        items.push(this.$t(`cards.phrases.${tokenOf(part.phrase)}`));
        if (tokenOf(part.phrase) !== part.phrase)
          items.push(this.$t(`cards.choices.${part.phrase}`));
      }
      part.roles.forEach((id) => {
        const role = this.roleMap.get(id) || this.rolesJSONbyId.get(id);
        items.push(role ? this.localizeRole(role).name : id);
      });
      items.push(...part.players);
      if (part.number !== null) items.push(String(part.number));
      if (part.answer) items.push(this.$t(`cards.${part.answer}`));
      if (part.alignment)
        items.push(this.$t(`modals.role.alignment.${part.alignment}`));
      return items.join(" · ");
    },
    // one line for the history: the token and what the card shows
    summary(card) {
      const lines = partsOf(card).map((part) => this.partText(part));
      if (card.text) lines.push(`«${card.text}»`);
      return lines.join(" / ");
    },
    emptyCard() {
      // also called from data(), before the computed properties exist
      const { composingFor, composePreset } = this.$store.state.chat;
      // the guided night opens it for several players (maybe filled in)
      const card = (composePreset && composePreset.card) || {};
      const lines = partsOf(card).map((part) => ({
        ...part,
        roles: [...part.roles],
        players: [...part.players],
        alignment: part.alignment || null,
      }));
      return {
        recipients: composePreset
          ? [...composePreset.to]
          : composingFor
            ? [composingFor]
            : [],
        ...(lines.length
          ? { lines, current: 0, text: card.text || "" }
          : this.roleCard(composePreset, composingFor)),
      };
    },
    /**
     * At night, the card their character gets (see defaultCards.js): from
     * the guided night, its step's; from a seat, the player's character.
     */
    roleCard(preset, playerId) {
      const { grimoire, chat } = this.$store.state;
      const { players } = this.$store.state.players;
      const empty = { lines: [emptyPart()], current: 0, text: "" };
      if (!grimoire.isNight || !playerId) return empty;
      const player = players.find(({ id }) => id === playerId);
      const roleId =
        (preset && preset.role) ||
        (player && player.role && player.role.id) ||
        null;
      if (!roleId) return empty;
      // tonight's last card to them was a choice they answered
      const cards = chat.messages.filter(
        (message) =>
          message.channel === "dm:" + playerId &&
          message.at >= chat.cardsSince &&
          message.from === STORYTELLER &&
          message.card,
      );
      const last = cards[cards.length - 1];
      const { roles } = this.$store.state;
      const card = defaultCard(roleId, {
        first: grimoire.nightCount <= 1,
        answered: !!(last && last.choice),
        game: {
          players,
          roleOf: (id) =>
            roles.get(id) || this.$store.getters.rolesJSONbyId.get(id),
        },
      });
      if (!card) return empty;
      // where the storyteller starts: the first line still to fill
      const current = Math.max(
        0,
        card.lines.findIndex(
          (line) => line.expect || CHOICES.includes(line.phrase),
        ),
      );
      const text = card.text ? this.$t(`cards.defaultText.${card.text}`) : "";
      return { lines: card.lines, current, text };
    },
    // Enter sends the card, anywhere in the window
    onKeydown(event) {
      if (!this.playerId || event.key !== "Enter" || event.isComposing) return;
      event.preventDefault();
      this.send();
    },
    toggle(list, value) {
      const index = list.indexOf(value);
      if (index === -1) list.push(value);
      else list.splice(index, 1);
    },
    send() {
      if (this.isEmpty) return;
      // the same card to each one, in their own private chat
      this.seatedPlayers
        .filter(({ id }) => this.recipients.includes(id))
        .forEach(({ id }) => {
          this.$store.dispatch("chat/sendCard", {
            to: id,
            card: buildCard(this.lines, this.text),
          });
        });
      this.close();
    },
    close() {
      this.$store.commit("chat/composeCard", null);
    },
  },
};
</script>

<style scoped lang="scss">
@import "../../vars.scss";

.info-card-composer :deep(.modal) {
  overflow-y: auto;
  overflow-x: hidden;
  width: 900px;
  // with characters and players folded, the whole window fits
  max-height: 92%;
  // darker: on phones the guided night's panel showed through
  background: rgba(0, 0, 0, 0.92);
  // phones: fit the screen, no sideways scroll
  @media (max-width: 767.98px) {
    padding: 10px 12px;
  }
}

h3 {
  margin-bottom: 5px;
}

section {
  margin-bottom: 6px;
  &.row {
    display: flex;
    flex-wrap: wrap;
    gap: 20px;
  }
}

h4 {
  font-family: "Roboto Condensed", sans-serif;
  text-align: left;
  font-size: 80%;
  color: lightgray;
  margin-bottom: 2px;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  li {
    padding: 2px 10px;
    border-radius: 12px;
    border: 2px solid rgba(255, 255, 255, 0.2);
    background: rgba(0, 0, 0, 0.5);
    cursor: pointer;
    font-size: 85%;
    &:hover {
      color: red;
    }
    &.selected {
      border-color: white;
      background: rgba(255, 255, 255, 0.25);
    }
  }
  &.numbers li {
    min-width: 2em;
    text-align: center;
  }
  // players: name, then their character and reminders in small print
  &.seats li {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 1px;
    border-radius: 10px;
    padding: 3px 10px;
    &.dead .name {
      text-decoration: line-through;
    }
    .seat-role,
    .seat-reminder {
      font-size: 80%;
      opacity: 0.75;
    }
    .seat-reminder.mine {
      opacity: 1;
      padding: 0 5px;
      border-radius: 6px;
      background: #c9a227;
      color: black;
    }
  }
}

// each token in its colour, like the card the player gets
.chips.phrases li {
  border-color: var(--card-color);
  svg {
    margin-right: 3px;
  }
  &.selected {
    border-color: white;
    background: var(--card-color);
  }
}

// the message being built: one row per line, the current one highlighted
.message {
  .lines {
    margin: 0;
    padding: 0;
    list-style: none;
    li {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 4px;
      padding: 4px 10px;
      border-radius: 8px;
      border: 2px solid var(--card-color);
      background: rgba(0, 0, 0, 0.5);
      cursor: pointer;
      font-size: 90%;
      &.current {
        border-color: white;
        box-shadow: 0 0 8px var(--card-color);
      }
      .line-text {
        flex: 1;
      }
      .remove {
        opacity: 0.6;
        &:hover {
          opacity: 1;
          color: red;
        }
      }
    }
  }
}

// a bar with what's chosen; the list opens over the window, above it, so it
// never sticks out of the bottom of the window
.dropdown {
  position: relative;
  .dropdown-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 4px 10px;
    border-radius: 8px;
    border: 2px solid rgba(255, 255, 255, 0.25);
    background: rgba(0, 0, 0, 0.5);
    cursor: pointer;
    font-size: 90%;
    text-align: left;
    &:hover {
      border-color: rgba(255, 255, 255, 0.6);
    }
    .label {
      font-family: "Roboto Condensed", sans-serif;
      color: lightgray;
    }
    .value {
      flex: 1;
      &.empty {
        font-style: italic;
        opacity: 0.6;
      }
    }
  }
  &.open .dropdown-bar {
    border-color: white;
  }
  > ul {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 100%;
    z-index: 5;
    margin-bottom: 4px;
    padding: 8px;
    max-height: 260px;
    overflow-y: auto;
    background: #120e18;
    border: 2px solid rgba(255, 255, 255, 0.35);
    border-radius: 10px;
    box-shadow: 0 6px 24px black;
  }
  // smaller than the 60px of before: two rows of a script on a computer
  > .tokens li {
    width: 48px;
  }
}

.choices {
  margin-top: 6px;
  h4 {
    font-size: 85%;
  }
}

.night-reminder {
  margin: 0 0 8px;
  padding: 6px 10px;
  border-left: 3px solid $fabled;
  background: rgba(0, 0, 0, 0.35);
  font-size: 90%;
  svg {
    margin-right: 6px;
    color: $fabled;
  }
}

.history {
  margin: 0 0 8px;
  padding: 0;
  list-style: none;
  font-size: 85%;
  li {
    display: flex;
    gap: 6px;
    align-items: baseline;
    padding: 1px 0;
    &.sent svg {
      color: orange;
    }
    &.received svg {
      color: violet;
    }
  }
}

input.text {
  width: 100%;
  margin-top: 6px;
  padding: 4px 8px;
  border-radius: 6px;
  border: 2px solid black;
  font: inherit;
  font-size: 85%;
  user-select: text;
}

.tokens {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  // room for the zoom of selected tokens, so they don't stick out
  padding: 4px;
  li {
    width: 60px;
    border-radius: 50%;
    cursor: pointer;
    opacity: 0.5;
    transition: all 150ms;
    &.selected {
      opacity: 1;
      transform: scale(1.1);
      box-shadow: 0 0 10px white;
    }
  }
}

.button-group {
  margin-top: 5px;
}
</style>
