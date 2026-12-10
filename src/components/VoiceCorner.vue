<template>
  <div class="voice-corner" v-if="voice.isAvailable && session.sessionId">
    <VoicePanel />
  </div>
</template>

<script>
import { mapState } from "vuex";
import VoicePanel from "./VoicePanel";

/**
 * The voice panel. Its panel is fixed on the screen (on the left edge or in
 * the bottom strip); the microphone button is top right (VoiceButtons.vue).
 */
export default {
  components: { VoicePanel },
  computed: {
    ...mapState(["voice", "session"]),
  },
};
</script>

<style scoped lang="scss">
.voice-corner {
  position: absolute;
  left: 0;
  top: 0;
  z-index: 76;
}
</style>
