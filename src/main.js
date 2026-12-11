import Vue from "vue";
import App from "./App";
import store from "./store";
import i18n from "./i18n";
import { library } from "@fortawesome/fontawesome-svg-core";
import { fas } from "@fortawesome/free-solid-svg-icons";
import { fab } from "@fortawesome/free-brands-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";

const faIcons = [
  "AddressCard",
  "Bed",
  "Beer",
  "Bell",
  "BalanceScale",
  "Bullhorn",
  "Book",
  "BookOpen",
  "DoorOpen",
  "BookDead",
  "BroadcastTower",
  "CaretDown",
  "CaretUp",
  "Chair",
  "Check",
  "CheckCircle",
  "CheckSquare",
  "ChevronLeft",
  "ChevronUp",
  "ChevronDown",
  "HourglassHalf",
  "HourglassStart",
  "ChevronRight",
  "CloudMoon",
  "Cog",
  "Copy",
  "Clipboard",
  "ClipboardList",
  "Clock",
  "Church",
  "CommentDots",
  "Comments",
  "Cross",
  "Crosshairs",
  "Dice",
  "Dragon",
  "EllipsisH",
  "ExchangeAlt",
  "Eye",
  "Robot",
  "Envelope",
  "ExclamationTriangle",
  "EyeSlash",
  "FileCode",
  "FileUpload",
  "Fire",
  "HandPaper",
  "Lock",
  "Gavel",
  "HandPointRight",
  "HandPointer",
  "HandPointUp",
  "Headset",
  "Heartbeat",
  "Link",
  "Microphone",
  "Moon",
  "MicrophoneSlash",
  "MinusCircle",
  "Newspaper",
  "PeopleArrows",
  "PlusCircle",
  "Question",
  "Random",
  "RedoAlt",
  "Reply",
  "PaperPlane",
  "Search",
  "Keyboard",
  "Plus",
  "SlidersH",
  "SearchMinus",
  "SearchPlus",
  "Seedling",
  "SignLanguage",
  "SignOutAlt",
  "Skull",
  "Square",
  "Sun",
  "TheaterMasks",
  "ThumbsUp",
  "Times",
  "TimesCircle",
  "Tools",
  "StickyNote",
  "TrashAlt",
  "Undo",
  "Ghost",
  "Image",
  "User",
  "UserGraduate",
  "UserEdit",
  "UserPlus",
  "UserFriends",
  "UserTag",
  "Users",
  "VenusMars",
  "VolumeUp",
  "VolumeMute",
  "VoteYea",
  "WindowMaximize",
  "WindowMinimize",
  "YinYang",
];
const fabIcons = ["Github"];
library.add(
  ...faIcons.map((i) => fas["fa" + i]),
  ...fabIcons.map((i) => fab["fa" + i]),
);
Vue.component("font-awesome-icon", FontAwesomeIcon);
Vue.config.productionTip = false;

// the store owns the chosen language; keep vue-i18n and <html lang> in sync
store.watch(
  (state) => state.grimoire.locale,
  (locale) => {
    i18n.locale = locale;
    document.documentElement.lang = locale;
  },
  { immediate: true },
);

new Vue({
  render: (h) => h(App),
  store,
  i18n,
}).$mount("#app");

// installable app (home screen icon, full screen); the service worker
// caches nothing, see public/sw.js
if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register(process.env.BASE_URL + "sw.js")
      .catch(() => {});
  });
}
