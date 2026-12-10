<template>
  <div class="voice-panel">
    <ul
      v-if="isShown"
      class="menu"
      ref="menu"
      :class="inSide ? 'side' : 'dock'"
    >
      <li class="headline">{{ $t("voice.chats") }}</li>

      <template v-if="!isConnected">
        <li class="error" v-if="voice.status === 'error'">
          <small>{{ errorMessage }}</small>
        </li>
        <li v-if="voice.status === 'connecting'" class="disabled">
          {{ $t("voice.connecting") }}
        </li>
        <li v-else class="action" @click="join">
          {{ $t("voice.join") }}
          <em><font-awesome-icon icon="headset" /></em>
        </li>
      </template>

      <!-- Night: one list, where the storyteller wakes people up -->
      <template v-else-if="grimoire.isNight">
        <li class="subhead">{{ $t("voice.night") }}</li>
        <template v-if="isStoryteller">
          <li class="action" @click="toggleBroadcast">
            {{ $t("voice.broadcast") }}
            <em>
              <font-awesome-icon
                :icon="['fas', voice.broadcast ? 'check-square' : 'square']"
              />
            </em>
          </li>
          <li class="hint">
            <small>{{ $t("voice.wakeHint") }}</small>
          </li>
        </template>
        <li v-else class="night-status" :class="{ awake: canHearHost }">
          <font-awesome-icon :icon="nightStatus.icon" />
          <small>{{ $t(nightStatus.key) }}</small>
        </li>
        <template v-for="person in everyone">
          <li
            :key="person.peerId"
            class="person"
            :class="[personClass(person), { hasOptions: hasOptions(person) }]"
            :title="wakeTitle(person)"
            @click="onNightTap(person)"
          >
            <span class="name">
              <font-awesome-icon
                v-if="canWake(person)"
                :icon="person.awake ? 'eye' : 'bed'"
                class="night-state"
              />
              <font-awesome-icon
                v-if="person.muted"
                icon="microphone-slash"
                class="muted-icon"
              />
              {{ person.name }}
            </span>
            <!-- storyteller: a tap here mutes them (a tap on the name wakes) -->
            <em
              v-if="canMute(person)"
              class="mutable"
              :title="$t('voice.mutePlayer')"
              @click.stop="mute(person)"
            >
              <font-awesome-icon icon="microphone" />
            </em>
          </li>
          <template v-if="optionsFor === person.peerId">
            <VoiceVolume
              v-if="hasOptions(person)"
              :key="person.peerId + '-volume'"
              :peer-id="person.peerId"
            />
            <li
              v-if="canMute(person)"
              :key="person.peerId + '-mute'"
              class="action option"
              @click="mute(person)"
            >
              <span>
                <font-awesome-icon icon="microphone-slash" />
                {{ $t("voice.mutePlayer") }}
              </span>
            </li>
          </template>
        </template>
      </template>

      <!-- Day, like the official app: the private conversations (ours
           first), then the places -->
      <template v-else>
        <template v-for="group in groups">
          <li
            :key="group.location"
            class="group"
            :class="{ mine: group.isMine }"
          >
            <span class="names">
              <template v-for="(person, i) in group.people">
                <span
                  :key="person.peerId"
                  class="who"
                  :class="personClass(person)"
                  @click="toggleOptions(person)"
                  ><font-awesome-icon
                    v-if="person.muted"
                    icon="microphone-slash"
                    class="muted-icon"
                  />{{ person.name }}</span
                ><template v-if="i < group.people.length - 1">, </template>
              </template>
            </span>
            <span class="actions">
              <a v-if="group.isMine" @click="moveTo('plaza')">
                {{ $t("voice.leaveConversation") }}
              </a>
              <a v-else-if="isStoryteller" @click="moveTo(group.location)">
                {{ $t("voice.enter") }}
              </a>
              <template v-else-if="voice.requesting === group.location">
                <small>{{ $t("voice.requested") }}</small>
                <a @click="cancelRequest">{{ $t("voice.cancel") }}</a>
              </template>
              <a v-else @click="requestToJoin(group.location)">
                {{ $t("voice.askToJoin") }}
              </a>
            </span>
          </li>
          <VoiceOptions
            v-if="optionsIn(group.people)"
            :key="group.location + '-options'"
            :person="optionsIn(group.people)"
            :can-invite="canInvite(optionsIn(group.people))"
            :can-mute="canMute(optionsIn(group.people))"
            @invite="invite"
            @mute="mute"
          />
        </template>
        <li class="separator" v-if="groups.length"></li>

        <template v-for="place in places">
          <li
            :key="place.location"
            class="place"
            :class="{ mine: place.isMine }"
            @click="moveTo(place.location)"
          >
            <span class="place-name">{{ place.name }}</span>
            <small v-if="place.isMine">{{ $t("voice.here") }}</small>
          </li>
          <li
            v-if="place.people.length"
            :key="place.location + '-people'"
            class="people"
          >
            <span>
              <template v-for="(person, i) in place.people">
                <span
                  :key="person.peerId"
                  class="who"
                  :class="personClass(person)"
                  @click="toggleOptions(person)"
                  ><font-awesome-icon
                    v-if="person.muted"
                    icon="microphone-slash"
                    class="muted-icon"
                  />{{ person.name }}</span
                ><template v-if="i < place.people.length - 1">, </template>
              </template>
            </span>
          </li>
          <VoiceOptions
            v-if="optionsIn(place.people)"
            :key="place.location + '-options'"
            :person="optionsIn(place.people)"
            :can-invite="canInvite(optionsIn(place.people))"
            :can-mute="canMute(optionsIn(place.people))"
            @invite="invite"
            @mute="mute"
          />
        </template>
        <li class="action" v-if="isStoryteller" @click="gather">
          {{ $t("voice.gather") }}
          <em><font-awesome-icon icon="bell" /></em>
        </li>
      </template>

      <li class="footer" v-if="isConnected">
        <a @click="toggleModal('voiceHelp')">{{ $t("voice.help.short") }}</a>
        <a @click="leave">
          {{ $t("voice.leave") }}
          <font-awesome-icon icon="sign-out-alt" />
        </a>
      </li>
    </ul>
  </div>
</template>

<script>
import { mapGetters, mapState } from "vuex";
import VoiceVolume from "./VoiceVolume";
import VoiceOptions from "./VoiceOptions";
import peerNames from "../voice/peerNames";
import {
  FIXED_ROOMS,
  PLAZA,
  STORYTELLER,
  isConversation,
} from "../store/modules/voice";

/**
 * The voice panel, like the official app's "Chats": the private
 * conversations (ours first, our name in yellow), then the places in purple,
 * each with the people in it. Tapping a name shows its options (volume,
 * invite, and for the storyteller mute). At night, one list where the
 * storyteller wakes people up and puts them back to sleep.
 *
 * Our microphone is top right (VoiceButtons.vue). The panel opens from the
 * "Voice" tab: on the left edge in landscape, in the bottom strip upright
 * (PanelTabs.vue).
 */
export default {
  components: { VoiceVolume, VoiceOptions },
  mixins: [peerNames],
  data() {
    return {
      // the person whose options are showing
      optionsFor: null,
    };
  },
  computed: {
    // landscape: the panel opens from the "Voice" tab on the left edge;
    // upright, the strip at the bottom shows it while its tab is chosen
    inSide: function () {
      return this.sideTab !== null;
    },
    isShown: function () {
      return this.inSide ? this.sideTab === "voice" : true;
    },
    errorMessage: function () {
      const key = `voice.errors.${this.voice.error}`;
      return this.$te(key) ? this.$t(key) : this.$t("voice.errors.generic");
    },
    canHearHost: function () {
      return this.canHear(STORYTELLER);
    },
    nightStatus: function () {
      if (this.night.broadcast) {
        return { icon: "bullhorn", key: "voice.storytellerBroadcasting" };
      }
      return this.canHearHost
        ? { icon: "eye", key: "voice.youAreAwake" }
        : { icon: "bed", key: "voice.youAreAsleep" };
    },
    everyone: function () {
      return this.peopleIn(Object.values(this.voicePlaces).flat());
    },
    // the private conversations, ours first
    groups: function () {
      const groups = this.conversations.map(({ location, members }) => ({
        location,
        isMine: location === this.voice.location,
        people: this.peopleIn(members),
      }));
      return [
        ...groups.filter(({ isMine }) => isMine),
        ...groups.filter(({ isMine }) => !isMine),
      ];
    },
    // the plaza and the rooms
    places: function () {
      return [PLAZA, ...FIXED_ROOMS].map((location) => ({
        location,
        isMine: location === this.voice.location,
        name: this.$t(`voice.places.${location}`),
        people: this.peopleIn(this.voicePlaces[location] || []),
      }));
    },
    ...mapState(["voice", "grimoire", "sideTab"]),
    ...mapGetters("voice", [
      "isConnected",
      "isStoryteller",
      "isAwake",
      "night",
      "canHear",
      "showSpeaking",
    ]),
    ...mapGetters({ voicePlaces: "voice/places" }),
  },
  methods: {
    /** The people given, in seat order, with what the list shows of each. */
    peopleIn(peerIds) {
      return [...peerIds].sort(this.bySeat).map((peerId) => {
        const isSelf = peerId === this.selfPeerId;
        return {
          peerId,
          isSelf,
          name: this.peerName(peerId),
          muted: isSelf ? this.voice.muted : this.voice.peers[peerId].muted,
          awake: !isSelf && this.isAwake(peerId),
          // at night players don't see who is talking unless they hear them
          speaking: !!this.voice.speaking[peerId] && this.showSpeaking(peerId),
        };
      });
    },
    personClass({ speaking, muted, awake, isSelf, ...person }) {
      return {
        speaking,
        muted,
        awake,
        self: isSelf,
        wakeable: this.canWake({ isSelf, ...person }),
        hasOptions: this.hasOptions({ isSelf, ...person }),
      };
    },
    // the person of these whose options are showing
    optionsIn(people) {
      return (
        people.find(
          (person) =>
            person.peerId === this.optionsFor && this.hasOptions(person),
        ) || null
      );
    },
    join() {
      this.$store.dispatch("voice/join");
    },
    leave() {
      this.$store.dispatch("voice/leave");
    },
    toggleModal(name) {
      this.$store.commit("toggleModal", name);
    },
    canMute({ isSelf, muted }) {
      return this.isStoryteller && !isSelf && !muted;
    },
    mute(person) {
      if (this.canMute(person)) {
        this.optionsFor = null;
        this.$store.dispatch("voice/mutePeer", person.peerId);
      }
    },
    // storyteller at night: wake players up / put them back to sleep
    canWake({ isSelf, peerId }) {
      return (
        this.isStoryteller &&
        this.grimoire.isNight &&
        !isSelf &&
        peerId !== STORYTELLER
      );
    },
    wake(person) {
      if (this.canWake(person)) {
        this.$store.dispatch("voice/toggleAwake", person.peerId);
      }
    },
    wakeTitle(person) {
      if (!this.canWake(person)) return "";
      return person.awake
        ? this.$t("voice.putToSleep")
        : this.$t("voice.wakeUp");
    },
    toggleBroadcast() {
      this.$store.dispatch("voice/toggleBroadcast");
    },
    gather() {
      this.$store.dispatch("voice/gather", { sound: true });
    },
    // day: anyone but ourselves and whoever already is in our conversation
    canInvite({ isSelf, peerId }) {
      if (isSelf || this.grimoire.isNight) return false;
      return !(
        isConversation(this.voice.location) &&
        this.locationOf(peerId) === this.voice.location
      );
    },
    locationOf(peerId) {
      return this.$store.getters["voice/locationOf"](peerId);
    },
    // tapping a name opens its options: the volume of anyone but ourselves. At
    // night, the storyteller's tap wakes people up instead
    hasOptions(person) {
      return !person.isSelf && !this.canWake(person);
    },
    toggleOptions(person) {
      if (!this.hasOptions(person)) return;
      this.optionsFor =
        this.optionsFor === person.peerId ? null : person.peerId;
    },
    onNightTap(person) {
      if (this.canWake(person)) this.wake(person);
      else this.toggleOptions(person);
    },
    invite({ peerId }) {
      this.optionsFor = null;
      this.$store.dispatch("voice/invite", peerId);
    },
    moveTo(location) {
      if (location === this.voice.location) return;
      // a private conversation: only the storyteller walks in
      if (isConversation(location) && !this.isStoryteller) return;
      this.$store.dispatch("voice/moveTo", location);
    },
    requestToJoin(location) {
      this.$store.dispatch("voice/requestToJoin", location);
    },
    cancelRequest() {
      this.$store.dispatch("voice/cancelRequest");
    },
  },
};
</script>

<style scoped lang="scss">
@import "../vars.scss";

// like the official app
$self: #f5c542;
$place: #b39cf5;

.voice-panel {
  position: relative;
  text-align: left;
}

.menu.side {
  @include side-panel;
  overflow-y: auto;
  scrollbar-width: thin;
  list-style-type: none;
}

// upright screens: the strip at the bottom, while its tab is chosen
// (PanelTabs.vue)
.menu.dock {
  position: fixed;
  left: 0;
  right: 0;
  bottom: calc(var(--dock-bar) + env(safe-area-inset-bottom, 0px));
  height: var(--dock-body);
  margin: 0;
  padding: 6px max(12px, env(safe-area-inset-right, 0px)) 6px
    max(12px, env(safe-area-inset-left, 0px));
  box-sizing: border-box;
  overflow-y: auto;
  list-style-type: none;
  background: var(--side-bg);
}
.has-dock:not(.dock-voice) .menu.dock,
.has-dock.dock-closed .menu.dock {
  display: none;
}

.menu li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-height: 28px;
  padding: 2px 0;
  color: white;

  &.action:hover {
    cursor: pointer;
    color: red;
  }

  &.disabled,
  &.hint {
    color: gray;
    cursor: default;
  }

  &.error {
    color: $demon;
  }

  em {
    flex-shrink: 0;
    font-style: normal;
    font-size: 80%;
  }

  &.headline {
    font-size: 120%;
    font-weight: bold;
  }

  &.subhead {
    color: gray;
    font-size: 90%;
  }

  &.night-status {
    justify-content: flex-start;
    gap: 8px;
    color: gray;
    &.awake {
      color: white;
    }
  }

  // a private conversation: only names, like the official app
  &.group {
    align-items: baseline;
    &.mine {
      font-weight: bold;
    }
  }

  &.separator {
    min-height: 0;
    margin: 4px 0;
    padding: 0;
    border-top: 1px dashed rgba(255, 255, 255, 0.4);
  }

  // the plaza and the rooms, in purple
  &.place {
    margin-top: 2px;
    padding: 2px 8px;
    color: $place;
    background: rgba(255, 255, 255, 0.04);
    border-radius: 6px;
    cursor: pointer;
    &:hover {
      color: white;
    }
    &.mine {
      cursor: default;
      background: rgba(179, 156, 245, 0.2);
      color: white;
    }
    small {
      color: gray;
      font-size: 75%;
    }
  }

  // who is in a place, small, below it
  &.people {
    min-height: 0;
    padding: 0 8px 2px 16px;
    font-size: 80%;
    color: gray;
  }

  .names {
    min-width: 0;
  }

  .actions {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 6px;
    font-size: 80%;
    font-weight: normal;
    small {
      color: gray;
    }
  }

  a {
    cursor: pointer;
    color: $outsider;
    &:hover {
      color: red;
    }
  }

  &.person {
    cursor: default;
    .name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    &.self .name {
      color: $self;
    }
    &.speaking .name {
      color: $voice-speaking;
    }
    em.mutable {
      // easy to hit with a finger
      padding: 6px;
      margin: -6px;
      cursor: pointer;
      &:hover {
        color: red;
      }
    }
    &.wakeable,
    &.hasOptions {
      cursor: pointer;
      &:hover {
        color: red;
      }
    }
    .night-state {
      margin-right: 4px;
      opacity: 0.5;
    }
    &.awake .night-state {
      opacity: 1;
      color: $fabled;
    }
  }

  &.option {
    padding-left: 12px;
    font-size: 90%;
    color: $outsider;
    cursor: pointer;
    &:hover {
      color: red;
    }
  }

  &.footer {
    flex-wrap: wrap;
    margin-top: 6px;
    padding-top: 6px;
    border-top: 1px solid rgba(255, 255, 255, 0.18);
    font-size: 80%;
    a {
      color: #ccc;
    }
  }
}

// a name in a list
.who {
  white-space: nowrap;
  &.self {
    color: $self;
  }
  &.speaking {
    color: $voice-speaking;
  }
  &.hasOptions {
    cursor: pointer;
    &:hover {
      color: red;
    }
  }
}

.muted-icon {
  margin-right: 3px;
  font-size: 80%;
  color: $demon;
}
</style>
