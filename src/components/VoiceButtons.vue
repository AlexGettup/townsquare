<template>
  <span class="voice-buttons" v-if="voice.isAvailable && session.sessionId">
    <!-- our microphone, like the official app: joins voice, then mutes and
         unmutes it -->
    <span
      class="voice-button mic"
      :class="[
        'status-' + voice.status,
        { muted: voice.muted, speaking: !!voice.speaking[selfPeerId] },
      ]"
      @click="onClick"
      :title="title"
    >
      <font-awesome-icon :icon="icon" />
    </span>
  </span>
</template>

<script>
import { mapGetters, mapState } from "vuex";

/**
 * Top right, beside the options cog: our own microphone. Voice trouble is in
 * the menu's Audio tab. The voice panel itself opens from its tab (PanelTabs.vue).
 */
export default {
  computed: {
    icon: function () {
      if (!this.isConnected) return "headset";
      return this.voice.muted ? "microphone-slash" : "microphone";
    },
    title: function () {
      if (!this.isConnected) return this.$t("voice.join");
      return this.$t("voice.muteMicrophone") + " [M]";
    },
    ...mapState(["voice", "session"]),
    ...mapGetters("voice", ["isConnected", "selfPeerId"]),
  },
  methods: {
    onClick() {
      if (this.voice.status === "connecting") return;
      if (this.isConnected) this.$store.dispatch("voice/toggleMute");
      else this.$store.dispatch("voice/join");
    },
  },
};
</script>

<style scoped lang="scss">
@import "../vars.scss";

.voice-buttons {
  display: inline-flex;
  gap: 10px;
  vertical-align: top;
  // inside #controls (Menu.vue), whose spans are spaced for icons
  margin-top: 0 !important;
  cursor: default !important;
}

// boxed like the options cog
.voice-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 40px;
  height: 40px;
  font-size: 20px;
  cursor: pointer;
  background: rgba(0, 0, 0, 0.5);
  border: 3px solid black;
  border-radius: 10px;
  transition:
    color 250ms,
    box-shadow 250ms;

  &:hover {
    color: red;
  }
  &.status-connecting {
    animation: blink 1s infinite;
  }
  &.status-connected {
    color: $voice-speaking;
    &.muted {
      color: $demon;
    }
    &.speaking {
      box-shadow: 0 0 10px 3px $voice-speaking;
    }
  }
  &.status-error {
    color: $demon;
  }
}

@keyframes blink {
  50% {
    opacity: 0.5;
    color: gray;
  }
}
</style>
