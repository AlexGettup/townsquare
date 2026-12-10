<template>
  <li class="voice-options" @click.stop="">
    <ul>
      <VoiceVolume :peer-id="person.peerId" />
      <li
        v-if="canInvite"
        class="action option"
        @click="$emit('invite', person)"
      >
        <span>
          <font-awesome-icon icon="user-plus" />
          {{ $t("voice.invite") }}
        </span>
      </li>
      <li v-if="canMute" class="action option" @click="$emit('mute', person)">
        <span>
          <font-awesome-icon icon="microphone-slash" />
          {{ $t("voice.mutePlayer") }}
        </span>
      </li>
    </ul>
  </li>
</template>

<script>
import VoiceVolume from "./VoiceVolume";

/**
 * The options of the person tapped in the voice panel: their volume, inviting
 * them to talk and, for the storyteller, muting them.
 */
export default {
  components: { VoiceVolume },
  props: {
    person: { type: Object, required: true },
    canInvite: { type: Boolean, default: false },
    canMute: { type: Boolean, default: false },
  },
};
</script>

<style scoped lang="scss">
@import "../vars.scss";

.voice-options {
  display: block !important;
  padding: 0 0 4px 12px !important;
  ul {
    margin: 0;
    padding: 0;
    list-style-type: none;
  }
  li {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 28px;
  }
  .option {
    font-size: 90%;
    color: $outsider;
    cursor: pointer;
    &:hover {
      color: red;
    }
  }
}
</style>
