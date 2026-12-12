# Release Notes

Versions follow [Semantic Versioning](https://semver.org): a new feature bumps the minor
version (3.1.0), fixes only bump the patch version (3.0.1). Version 3.0.0 is the first
release of this fork; older versions belong to the original project.

### Version 3.62.0

- Avatars: a dead player's picture is darker and has the shroud as a ribbon on its top corner, so deaths show on black and white pictures too
- Avatars: 7 pictures removed from Museums, 2 pictures removed from Animals
- Avatars: 8 new pictures in Museums

### Version 3.61.0

- Info cards: the window to send info at night is smaller and fits most screens without scrolling. Characters and players fold into a bar each that says what is chosen; tapping it opens the list over the window, and a tap anywhere else folds it back. The hint under the message moved to its title
- Avatars: new section "People" with 3 pictures
- Avatars: 2 pictures moved to People, 1 picture moved to Museums
- Avatars: 8 new pictures in Museums

### Version 3.60.0

- End of the game: the Grim Reveal. After choosing who won, the screen darkens and every character token turns face down for everyone. The storyteller turns them over one by one: on computers, pointing at a token shows it to them alone and a click reveals it to everyone; on phones, the first tap shows it to them alone and a second tap reveals it. Travellers stay face up with both colours until the storyteller reveals their alignment. Once every token is up, "Good wins!" or "Evil wins!" appears in the middle with the bell, along with the reminders and the demon's bluffs. Players who reload meanwhile see the tokens revealed so far, and "Back to the game" cancels it at any moment

### Version 3.59.0

- Hosting: the app moves to https://townsquare.alexgettup.workers.dev, served by the same Cloudflare Worker as the live session, voice and text chat (one address, deployed together). The old GitHub Pages address shows a "We've moved" page that sends you to the new one, keeping a game's link. Settings saved in the browser (names, avatars, preferences) don't carry over to the new address
- Top buttons: the moon / sun button (day and night) and the character card button are gone. The storyteller switches between day and night from the menu or with the S key, and the Characters tab on the right edge (or the R key) opens the characters
- Menu: three tabs like the official app, at the bottom of the menu. "Game" changes with the moment: before the first night the storyteller follows numbered steps (gather players, select edition, read the rules, add NPCs, choose and assign, start the game), with keys 1 to 6; once the game starts it shows the day / night switch, votes and "End game", with the switches last. "Shortcuts" lists every key and each row can be tapped, phones included. "Settings" holds the preferences, audio and help, with shorter names
- Shortcuts like the official app: space also votes during a nomination, C opens the character sheet, "." mutes the microphone (was M), G ends the game, Q opens the settings. Hiding the grimoire, hosting, joining and leaving a session have no key anymore
- Players can always change their name: the "Allow self-naming" setting is gone
- "Game state (JSON)" is now "Export game", for the storyteller only, and "New game" shows only after the game has ended

### Version 3.58.0

- Grimoire: on phones too, games of 5 to 8 players show bigger character tokens (22% of the circle instead of 19%), like on computers. Pictures, names and reminders keep their size and place
- Grimoire: a seat's reminders touch each other and their token, without the gaps between them

### Version 3.57.0

- Grimoire: on computers, games of 5 to 8 players show bigger character tokens (22% of the circle instead of 19%). They grow inwards, so pictures, names and reminders keep their size and place; phones and games of 9 or more players stay as they were

### Version 3.56.0

- Avatars: the picker has two sections, "Animals" (79 photos: cats, dogs and other animals, many of them funny or gothic) and "Museums" (39 works from The Met, the Rijksmuseum, the Cleveland Museum of Art and Spanish collections, with devils, fools, monks, skulls and caricatures), all public domain. Pictures chosen in an earlier version are gone, so players pick again
- Avatars: 23 more animals (owls, goats, a lion, a bear, monkeys, koalas, red pandas...) and 13 more museum faces (portraits by Vermeer, Rembrandt and El Greco, among others), each showing one face from the front
- Releases: there is no `develop` branch any more. Changes go through a pull request into `main`, and merging it publishes nothing; a release is a pull request that bumps the version, and merging it deploys the Worker and the app, tags the version and publishes a GitHub Release with its `CHANGELOG.md` entry as the notes

### Version 3.55.0

- Characters: opening the options menu closes the Characters panel and hides its tab, which used to show over the menu (and on phones lying down the panel starts below the top buttons)
- Menu: the full-screen character reference is back in the Help tab, above the night order sheet
- Town square: each seat has a square picture on the outer side of the circle, like botc.app, with the name on it, and the character tokens sit closer together around the centre. Players choose their picture from their seat's menu ("Choose avatar"), and the storyteller can set any seat's; the choice syncs to everyone and is remembered on that device for the next games. The picker has two sections: "Cats", 34 cat photos from Wikimedia Commons, and "Met", 16 painted portraits from The Met, all public domain. On phones the circle sits higher so names aren't covered
- Upright phones: the game info (players, alive, votes, day and timer on one line, teams on the other) leaves the middle of the circle for a strip in the top left corner, beside the menu buttons, without the script logo. The practice game's badge moves to the bottom right corner, above the bottom strip, and its options open upwards

### Version 3.54.0

- Characters: a "Characters" tab on the right edge, like the official app, replaces the full-screen character reference. It opens a narrow parchment panel with each character's icon and name (with the English name in Spanish), grouped by team; a tap widens it to show the abilities and the jinxes under the script's title. On upright phones it's a tab in the bottom strip. The card button and the R key open and close it

### Version 3.53.0

- Background: a plain violet velvet by day that fades into a violet mist at night (with the clouds, softer), replacing the old town image; the menu's "Background image" option is gone
- Town square: in the top half of the circle the names sit above the tokens, on the outer side like botc.app, so reminders stay next to their token instead of beyond the name. On computers reminders are bigger again (about 60% of a token, like on phones), and with up to 12 players the character tokens are back to their size before 3.48.0

### Version 3.52.0

- Text chat: messages that come in with its tab closed show the number on the Text tab again (it stayed at zero after joining a game), and the browser tab's title says "New message" while the game is in the background
- Phones: the reminder list scrolls up to its first row again; with many reminders the top rows were cut off under the title
- Practice game: votes go at half a second per hand when the practice starts (+/− still change it); when it ends, the previous speed comes back

### Version 3.51.0

- Menu: a new Audio tab (headphones icon) gathers "Mute sounds", background noise, microphone and speaker, and "Voice chat problems" (receive again, reconnect, report). The Settings tab keeps the rest
- The voice problems button beside the microphone is gone: it's in the Audio tab and at the bottom of the voice panel

### Version 3.50.0

- Voice chat, closer to the official app: your microphone button moves to the top right, beside the options cog (with the voice problems button next to it). Tapping it joins voice, then mutes and unmutes you; it glows green while you're heard
- The voice panel is now "Chats", like the official app: the private conversations come first (yours on top, your name in yellow), only with names, then the places in purple (Town Square, Tavern, Church, Graveyard) with who is in each in small print. Tapping a place takes you there, tapping a name shows their volume, "Invite to talk" and, for the Storyteller, "Mute their microphone". "Voice chat problems?" and "Leave voice chat" are at the bottom
- Phones upright: the voice panel is a "Voice" tab in the bottom strip, next to Text, instead of a sheet from the top left corner
- A player's microphone off shows before their name on the seat, like the official app
- The player menu has a volume slider for that player while you're both in voice

### Version 3.49.0

- Side tabs (computers): pointing at a bluff or NPC token shows its ability over the tabs, which no longer cover its first words
- Touch screens: removing an NPC or Loric takes two taps. The first shows what the character does (on upright phones, across the screen above the strip); a second tap on the same one removes it
- Phones lying down: a smaller game info box in the bottom right corner
- Practice game: the badge in the top left is folded. A cog opens a list with Random nomination, Automatic and Personalities (a check marks the ones on, and a dot on the cog while it's folded); a press outside closes it. On phones the badge shows only the icon and the cog, and "Leave practice" moves to the end of the list

### Version 3.48.0

- Computers: the game info (script, players, alive, votes, teams, day and timer) moves from the middle of the circle to a box in the bottom right corner, like the official app, so the reminders no longer run into it. Tokens and reminders are a bit smaller by default (the zoom in the menu still changes them)
- Side tabs (computers): the panels slide out from the left edge, like a drawer, instead of dropping from above

### Version 3.47.0

- Side tabs (computers): each panel opens at its own tab's height and the other tabs stay where they are, like the official app. The text chat is more compact, with its conversations back as tabs in one row that scrolls sideways with the mouse wheel instead of a drop-down
- Guided night (computers): the character's reminder text gets more room before it scrolls

### Version 3.46.0

- Computers (and any screen lying down): voice chat, text chat, demon bluffs and NPCs move into tabs on the left edge, like the official app. Tapping a tab slides its panel out over the town square, one at a time; tapping it again closes it. The text chat picks the conversation from a drop-down instead of a row of buttons. Joining the voice chat on a computer opens its panel
- Phones upright: the strip at the bottom keeps its place with the new look (dark tabs hanging below the panel); the chat tab is now called "Text"
- The app no longer stays blank in browsers without the audio worklets voice chat needs (Firefox on a page without https): the noise suppression library loads only when voice starts

### Version 3.45.0

- Info cards: a new "Choose 3 players" choice in the card composer, next to 1 and 2 players. The Worker accepts 3 seats in the answer. The practice Po answers 3 on the card when charged, and the Al-Hadikhia's default card asks for 3
- Practice game: the made-up players follow more of their characters' rules. The Zealot votes for every nomination with 5 or more alive; the Banshee with her ability nominates up to twice per day; nobody nominates while a Bishop is alive; a player made mad by the Harpy says it at dawn, and players made mad sometimes break madness; the Pixie says they are their Townsfolk; the Demon answers the Barber's swap; the Kazali chooses which players are which Minions; the Al-Hadikhia's and Harlot's targets choose; the Fisherman asks for advice, the Amnesiac guesses what their ability is about, the Puzzlemaster guesses who is drunk and the Wizard makes one wish
- Practice game fixes: the Summoner and Engineer choose a Demon (the Engineer also a Minion), and Loric characters are no longer offered; the Ogre doesn't learn their alignment from their token; the Alchemist stays good with a Minion's ability; the Golem nominates once per game; the Dreamer doesn't choose Travellers; after the Hatter dies the evil choose a character of their own type; a Boffin card doesn't change the player's character
- `ROADMAP.md`: "Voice and text chat together" and "Verify identities" moved to "Not planned", in line with the decisions in force; "Next steps" no longer mentions an old release (nothing changes in the app)
- Info cards come filled in at night for 39 more characters: the base editions' Travellers (Bureaucrat, Thief, Apprentice, Harlot, Bone Collector), the Scarlet Woman ("You are" with the Demon in play) and the experimental characters that wake themselves. Choices (Preacher, Lleech, Fearmonger, Harpy, Ojo…), "Use your ability?" plus a choice (Huntsman, Nightwatchman, Bone Collector, Engineer), players to point at, filled in from the KNOW reminders (Steward, Knight, Noble, Bounty Hunter, Balloonist), a good or evil line for thumb signals (Village Idiot, General, Cult Leader), and text to finish for what has no token (the Shugenja's direction, the Yaggababble's and Mezepheles' secret word). Characters that don't wake, announcements, the Spy and cards to other players stay by hand

### Version 3.44.0

- Practice game: on the last day (3 alive) every made-up player nominates once nominations open, unless the only one left to nominate is themselves, and the dead spend their ghost vote. Each good player picks at random whom they think is the Demon and nominates and votes for that player; the evil nominate and vote for anyone who isn't a teammate they know. With the Mayor alive they still hold back as before
- Storyteller: the roles window has a single button to deal the characters, which sends them to the players; "Mock assignment" (dealing them only in the grimoire) is gone. With the Gardener or Tor, dealing in the grimoire only stays as before
- Removed `docs/practice-wiki-audit.md`, the list of pending improvements to the practice players' decisions: they stay simple and mostly random (nothing changes in the app)

### Version 3.43.0

- Info cards come filled in at night with what the character gets by default, from the official wiki's "How to Run" (Trouble Brewing, Bad Moon Rising and Sects & Violets), from the guided night and from a seat: the Imp gets "Choose a player", the Fortune Teller "Choose 2 players" and, once they answered, a yes/no line; the Empath a line waiting for a number. The Gambler, Cerenovus and Pit-Hag get two cards: a player, then a character. Where the storyteller already marked the answer with the character's reminders it is filled in too (Washerwoman, Librarian, Investigator, Grandmother, Evil Twin, Undertaker, Flowergirl, Town Crier, Juggler); numbers worked out from the grimoire are not. Everything can still be changed before sending
- Practice game: the made-up players are much simpler, since the practice is for getting used to running a game, not for playing against clever players. They no longer say anything at dawn (no claims, no night info, no suspicions, no bluffs): they only speak to use a day ability (the Slayer, Gossip, Juggler, Savant, Artist, Moonchild, Klutz) or when made mad by the Cerenovus. Nominations and votes are nearly random, and the evil nominate and vote more often. At night they choose at random within their ability's rules, and the evil leave alone the teammates they know; character tricks stay (the Imp passing the Demon on, the Po charging up, the Vigormortis, the No Dashii, the Pit-Hag). A few abilities still change how they act: with the Vortox they push for an execution every day, with 3 alive and the Mayor alive they hold back, the Virgin gets nominated now and then, and a Saint about to be executed nominates someone else. Personalities now only say how often a player nominates and votes (Normal, Quiet, Hothead, Follower), and conviction is gone

### Version 3.42.0

- Practice game: the evil made-up players now make up info for every info character of Trouble Brewing, Bad Moon Rising and Sects & Violets they can bluff, not only 6: also the Undertaker, Grandmother, Chambermaid, Clockmaker, Dreamer, Mathematician, Flowergirl, Town Crier, Oracle and Seamstress. It fits their bluff and their team: a Grandmother or a Dreamer covers a teammate with the character they claimed, an Undertaker calls yesterday's executed good player a Minion, a Flowergirl says "no" when their Demon voted, a bold Mathematician says abilities went wrong. A Seamstress tells it only once
- Practice game: the good made-up players may now think they are poisoned or drunk, and count their own info for less. It depends on the script (a Poisoner, a No Dashii, the Vortox…), on their info going against what others told, and on a believed Mathematician. The careful ones (Veteran, Strategist) doubt most, the Novice and the Trusting hardly at all. When they doubt enough they say so ("Careful: I may be poisoned or drunk")
- Practice game: a Dreamer's info counts for the player they chose: showing the character that player claimed makes them a little more trusted, two others make them doubted. A Seamstress's "yes" with someone trusted vouches for the other. Info about the players they chose (Chambermaid, Dreamer, Seamstress) is said with their names ("Ana, Carl: 1")
- Practice game: the Demon and the Minions now go for the characters that hurt them most once someone claims one and the town believes it: a Fortune Teller or an Empath first, then an Undertaker, a Savant, a Monk, a Slayer… The thinking ones (Strategist, Veteran) do it most, the Novice hardly. The Demon leaves a claimed Ravenkeeper or Sage alone (they learn something when they die). Whoever already told everything on the first night (Washerwoman, Chef…) is no special target
- Practice game: knowing it, a good made-up player with one of those characters keeps it to themselves on the first day more often, the more they think it through. And "I'd rather not say what I am yet" now counts from the first day: the distrustful ones (Veteran, Strategist) doubt them a little, as they already did from the second day with anyone who never said what they are

### Version 3.41.0

- Practice game: the "Personalities" button's hint also explains the conviction
- `docs/practice-wiki-audit.md`: audit of the practice game's made-up players against the official wiki (Trouble Brewing, Bad Moon Rising, Sects & Violets), in Spanish, updated to 3.40.0 (nothing changes in the app)
- Practice game: the made-up players now use more of what the cards tell them. "Good" or "Evil" on a line ("Carl: Evil") makes them doubt or trust that player; the Chef's number, the Clockmaker's, the Oracle's and the Flowergirl's and Town Crier's yes or no (about who voted and nominated the day before) move their doubts a little; a believed Mathematician saying some abilities went wrong makes everyone's info count a little less. Numbers are hints, never proof
- Practice game: each made-up player also gets a conviction at random when the practice starts, next to their personality: how much the others believe what they say (claims and info). A bare "I suspect X" now counts a little, only from a very convincing player and mostly on the Trusting and the Novices, like a strong voice at a real table. Whoever listens still weighs it with their own personality. With "Personalities" on, it shows under the name (for example "Veteran" and "Very convincing" on two lines)
- Practice game: the Empath's numbers now really count for the neighbours they had that night. Who died during the night counts, even if marked at dawn; who is executed by day doesn't change what an earlier number meant
- Practice game: in long, chatty games the made-up players no longer forget their first-night cards ("These are your minions", the bluffs). When the chat reaches its 500 messages, the oldest talk goes first and the cards stay
- Practice game code: one list of how many seats each card asks for (it was written in three places), shared helpers for "pick one at random" and "the one they doubt / trust most", and a few repeated blocks merged. Nothing changes in the app: a test run of the practice players' decisions on 300 random games gives exactly the same answers before and after

### Version 3.40.0

- Practice game: each made-up player gets a personality at random when the practice starts (Normal, Trusting, Liar, Strategist, Novice, Veteran, Hothead, Quiet). It changes how much they believe others, how they lie, how soon they nominate and how they vote. A new "Personalities" switch in the blue box shows each one's personality under their name (off at the start)
- Practice game: the made-up players now listen to what others say in the town square (claims and info), believing it more or less depending on their personality and how much they doubt whoever says it. The evil make up info for their bluff ("I'm the Empath, I got a 1", "Ana or Carlos is the Chef" covering a teammate), two players claiming the same character makes the whole town suspicious, the Washerwoman, Librarian and Investigator check what they saw against what each one claimed, a Fortune Teller who thinks it through checks the players they doubt, a thinking Demon leaves a claimed Soldier alone, and some test a claimed Virgin by nominating her. Some good players keep their character to themselves on the first day
- Practice game: the Empath's numbers count only for the neighbours they had that night, and the same number night after night no longer adds up without limit
- Practice game: the evil choose by what the town has said in public, not by what each good player thinks in private

### Version 3.39.0

- Practice game, Sects & Violets: the made-up players choose at night by what they think of the others. The Snake Charmer and the Dreamer go for whoever they doubt most; the Seamstress checks one player they trust against one they doubt. The No Dashii doesn't kill their poisoned neighbours, the Vigormortis now and then kills one of their Minions, the Fang Gu jumps to someone who claimed an Outsider (more often when the town doubts them). The Cerenovus and the Pit-Hag choose a player and a character: one on the card, the other in the private chat (the Pit-Hag mostly an Outsider nobody claimed; from night 3, now and then makes one of their Minions a Demon). By day the Juggler makes their guesses on day 1, the Savant asks for their 2 things in the private chat each day, the Artist asks once "is X the Demon?" (a yes or no card answers it), the Klutz chooses in public whoever they trust most when they learn they died, a player made mad by the Cerenovus claims that character the next day, and the Mutant never says they are an Outsider. With the Vortox on the script and nobody about to die, they nominate and vote much sooner on the last call (no execution loses the game). The Dreamer, the Sage and the Seamstress use what they learn (a "no" from the Seamstress makes them doubt both), and an evil player shown a good one (the Evil Twin's twin) pushes for them

### Version 3.38.0

- Storyteller on phones and tablets held upright: the guided night uses the whole height of its "Night" tab. The character's text is no longer cut after three lines (it takes the room left and scrolls when longer), and the buttons are a little bigger. Landscape screens and computers don't change
- Practice game, Bad Moon Rising: the made-up players choose at night by what they think of the others. The Exorcist, Sailor and Chambermaid go for whoever they doubt most; the Innkeeper (and the Monk, the Tea Lady) protect whoever they trust most; the evil kill whoever the town trusts, and the Devil's Advocate protects the teammate the town doubts most. The Gambler bets on someone they believe and writes the guess in the chat (the character that player claimed), or on the Demon when quite sure. The Po now and then chooses no-one, and the next night chooses 3 (one on the card, the other two in the chat). The Professor brings back a dead player they believe was a Townsfolk, and the Courtier names a Demon or a Minion of the script. By day the Gossip sometimes makes a public statement ("X is the Demon"), the Moonchild chooses someone in public when they learn they died, and a player shown alone as good (the Grandmother's grandchild) is trusted
- Practice game, guided night: only "Send info" and "Next" are left, in one row. "Wake" did nothing there (the made-up players don't listen to voice), so "Sleep and next" is now just "Next", and "Skip" did the same as "Next". Real games don't change

### Version 3.37.0

- Character selection, with the Drunk on the script: the Townsfolk and Outsider counters also accept one Outsider fewer and one Townsfolk more (one of the Townsfolk will secretly be the Drunk), and say so on hover. The Drunk's token still never goes in the bag. A counter showing a range ("5–6") now fits on two lines inside its circle
- Practice game by day, with "Automatic" on: a made-up player about to die whose death loses the game for their team (the Demon, the Saint, or a good player with 3 alive) nominates at once, if they haven't yet today, whoever the town doubts most, to tie or beat their vote. The Saint says what they are ("I'm the Saint! Execute me and we lose"), a good player with 3 alive that 2 would be left; the Demon only says it isn't them. They raise their hand in every later vote, and so do the evil who know they're the Demon and the good who believe the one about to die (a claimed Saint, anyone with 3 alive)
- Practice game: with 4 alive the good hold back and only nominate or vote when very sure, as with a claimed Mayor at 3 (a wrong execution leaves 3, the Demon kills and the evil win)
- Storyteller on phones and tablets held upright: the guided night is one more tab ("Night") in the strip at the bottom, next to Chat and Bluffs, instead of a panel covering it. It opens by itself when night falls, and at day the strip goes back to the tab it showed before. Its tab is a little taller so the buttons stay in view. Landscape screens and computers don't change

### Version 3.36.0

- Practice game, Trouble Brewing: the made-up Butler only raises their hand if their master does; the good leave a claimed Saint alone (the evil push for them); with 3 alive and a claimed Mayor the good only nominate or vote when very sure; a Spy shown the grimoire knows the whole evil team and bluffs a character that isn't in play
- `ROADMAP.md`: the practice game is a simulator, not an exam (under "Not planned")
- Practice game by day, with "Automatic" on: at dawn some made-up players say in the town square what they are and what they learned at night ("I'm the Fortune Teller. What I know: Ana, Carlos: Yes"); the evil ones claim one of the characters "not in play" they were given, or else make one up. When the storyteller announces that nominations are open (and on the second and last call) the most convinced one nominates, saying why, then the next one after each vote, while someone is sure enough: fewer once someone is about to die. They nominate and vote from what they learned at night and what others claimed (someone claiming their own character), with a morning hunch; the evil protect the teammates they know of, push on good players the town already doubts, and now and then vote or nominate a teammate to look good. The Slayer shoots in the chat when sure (or at random from day 3) and the storyteller resolves it. What they think is forgotten when the page reloads
- Practice game: votes follow what each made-up player thinks instead of a coin toss, also without "Automatic"
- Practice game: the made-up players choose as their character would, knowing only what a real player would know: their own character and alignment (or the last "You are" card), and their evil teammates only once a card showed them. The Poisoner and the Demon go for someone not on their side as far as they know (a Minion who hasn't met the Demon may poison them), the Monk and the Butler never choose themselves, the Butler mostly keeps their master, the Imp sometimes kills themselves to pass the Demon on, the Philosopher names a good character, once-per-game abilities get used more as the nights go by. Other scripts follow the ability's text ("not yourself", "a dead player", "different to last night"). It applies to automatic players and to "Let Ana decide" (formerly "At random"), and "All at random" is now "Let them all decide"
- Practice game: "Automatic" is on from the start; switch it off to answer for the made-up players yourself
- Practice game on phones: the blue box at the top left (Leave, Random nomination, Automatic) is only as wide as its text, one option per line, instead of stretching towards the menu buttons. Computers don't change

### Version 3.35.0

- Phones and tablets held upright: the demon bluffs, NPCs and text chat leave the seats and share a strip at the bottom, one at a time, with tabs (Chat, Bluffs, NPCs). Tapping the open tab folds the strip and the town square grows. New chat messages show as a number on the Chat tab. Landscape screens and computers don't change
- `CLAUDE.md` with the conventions agreed with the owner, for Claude Code sessions and project threads (nothing changes in the app)

### Version 3.34.0

- Character selection: the counters follow what the chosen characters (and the Fabled and Loric in play) change in the bag, from the official wiki: the Baron's +2 Outsiders, the Godfather's -1 or +1, no Minions with the Kazali or the Lord of Typhon, no Demon with the Summoner, no evil with the Atheist, any count with Legion… A counter that doesn't fit is underlined in red, only as a warning
- Character selection: copies only where the rules allow them, without the "allow duplicates" box: the Village Idiot (up to 3), Legion, and good characters with the Pope or the Atheist
- Character selection: the Huntsman and the Choirboy offer to add the Damsel and the King
- Character selection: one note per character under the buttons, with its setup text and what to do, instead of one generic warning. The Drunk and the Marionette still stay out of the bag, and their notes say what to put instead
- Phones: the reminder window scrolls, so the last reminders and the search can be reached in big games
- Deploys tag each release by themselves (`vx.y.z`) on the commit they published

### Version 3.33.0

- Games sync through our own server (the Cloudflare Worker that already runs voice and text chat) instead of the original project's server (`clocktower.live`), so the app keeps working if that one goes away. Nothing changes for players. Everyone in a game needs this version: reload the page if a game doesn't connect
- `VUE_APP_LIVE_SERVER` in `.env` picks the server games sync through (`own` or `original`) without losing voice and text chat
- Deploys: every push to `main` deploys the voice server first (on Node 22, which `wrangler` needs) and then the app, and the app isn't published if the voice server it needs isn't there (needs the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets, see `voice-server/README.md`)
- Vote overlay: a traveller's exile says "X proposes to exile Y" and that everyone votes without spending ghost votes, instead of looking like a nomination

### Version 3.32.0

- Storyteller: "Send their character" (seat menu, under "More") gives one player a new character and Good or Evil (Snake Charmer, Pit-Hag, Barber, Fang Gu, Goon…). Their token changes here and on their device, they get a "You are" card with the alignment, what they noted on other seats stays, and it survives reloads. Nobody else gets anything
- Info cards: a "You are" line can say Good or Evil
- Storyteller's night summary (clipboard button next to the bullhorn, by day, and at the end of the guided night): what was sent and answered each night, player by player in seat order, with the grimoire shown; players who got nothing last. Arrows go to earlier nights
- Guided night with the Toymaker: minion and demon info with fewer than 7 players, the Toymaker's reminder as a step, and a warning on the Demon's step when it carries "Final Night: No Attack"
- The voice server keeps the alignment on cards (deployed with this version)

### Version 3.31.0

- Voice chat problems button (warning sign, right of the voice button): "I can't hear someone" receives everyone's audio again without leaving, "Reconnect voice chat" leaves and comes back in the same place (also after a voice error), and a free text report. Each one sends the voice server logs what that device sees (connection, who it receives and how many packets), never any audio. Replaces the "can't hear" option inside the voice panel
- Players hear exactly whoever the voice server allows, instead of working it out on their own device: a player who got the day or night wrong (as when nobody heard anybody, even after moving to the tavern) no longer silences everyone

### Version 3.30.1

- Voice chat notices when someone's audio stops arriving (both ends thought it was flowing, as when nobody heard anybody until everyone moved to the tavern) and receives them again by itself after 12 seconds. Someone who stays silent (a locked phone) is retried less and less often, up to every 2 minutes. Each case goes to the voice server logs as "silent-track"

### Version 3.30.0

- Storyteller: "New game" (Characters tab, replaces "Remove all") starts over with the same players in the same seats: roles, reminders, bluffs, deaths, votes, the day count, the timer and the end of the game are cleared, and players clear their role, reminders and diary. The chat stays
- When the day timer runs out, "Time's up" is announced like the Storyteller's announcements (top of the screen, bell, chat, diary); it replaces the chime at zero, which also played when the timer was stopped
- Announcements: "Second call for nominations" and "Last call for nominations" replace "nominations closed", "a few minutes left" and "night is about to fall"
- Phones: the top-left panel (practice, Storyteller) no longer covers the bullhorn button

### Version 3.29.0

- Storyteller announcements: a bullhorn button opens the usual announcements (everyone to the town square, nominations open or closed, a few minutes left, night is about to fall) or a free text. Players see it at the top of the screen for 8 seconds with one soft bell, and it stays in the chat and the diary
- Voice chat keeps going through dropped connections: someone whose connection drops keeps their place for 30 seconds (still heard, same conversation) and nobody notices if they come back in time
- Voice chat recovers by itself when the audio connection fails, instead of leaving it; it also checks the connection when a phone comes back from the background or the network comes back
- The voice server logs dropped connections, audio errors and what clients report, to find what goes wrong in a game (needs the voice server deployed)

### Version 3.28.2

- Upright phones with the guided night open: the edition logo, the counters and the vote move up with the seats, which they didn't in 3.28.1

### Version 3.28.1

- The vote overlay showed two majorities in executions (the living's and the exile's): now only the one that applies, with the "to tie" line below it when someone is already on the block
- Upright phones: the town square moves up into the free space above the guided night panel, which covered the bottom seats

### Version 3.28.0

- Game diary for players (book button, top right): what the Storyteller told you and what you answered, deaths, the grimoire shown to you, and each day's nominations with who voted, night by night and day by day, newest first. Kept on the device for each game, so it survives a reload
- Each day in the diary sums up who is on the block, how many votes tie and how many execute someone else. It replaces the vote table button for players
- The vote panel tells dead players whether voting yes spends their ghost vote: not in exiles, nor with two votes; once they vote yes, the warning stands out
- Storyteller: "Change character" moved under "More" in the player menu

### Version 3.27.0

- Ghost votes are spent by themselves: when a vote goes all the way round and the Storyteller closes it, dead players who raised their hand lose their ghost vote. Not in exiles, nor for a Banshee with her ability; a vote reset or closed halfway spends nothing
- The ghost vote icon no longer takes clicks: taking it away or giving it back by hand is under "More" in a dead player's menu. A double tap in the public grimoire only kills or revives
- Shorter player menu: the Storyteller keeps what each phase uses most (wake or nominate, send info, kill, change character, add reminder); show the grimoire, alignment, note and "view as" go under "More", next to "Seat". On their own seat, players find pronouns, rename and leaving the seat under "My seat"
- Practice game: dead made-up players raise their hand half as often when it costs them their ghost vote

### Version 3.26.0

- Practice game: "Automatic" next to the practice badge makes the made-up players answer by themselves, a second or two later (seats, a character, yes or no to using their ability, closing cards and the grimoire)
- Practice game: "View as Ana" in a made-up player's seat menu shows the game as her device would (only her character, her cards and her private chat), and the Storyteller answers from there as she would. "Back to the grimoire" puts the grimoire back as it was, also after a reload
- Info card window: under "Players", each player's character and reminders, with those of the recipient's character highlighted (the Investigator's "Minion" and "Wrong")
- Votes: when an earlier execution vote today reached the majority, a new vote shows how many votes tie it and how many beat it ("3 to tie with Ana, 4 to execute"). Vote history entries now record the day
- Picking an edition opens the character selection straight away (with five players or more)
- Practice game: the chat no longer stays disconnected after switching who you are

### Version 3.25.0

- Info cards fill themselves: "This is the Demon", "These are your minions", "These characters are not in play" and "You are" come with the players or characters from the grimoire, as a suggestion the Storyteller can change before sending
- Quick answers on info cards, like the official app: players answer with one tap (Got it, Yes, No, players, characters or a few words). The answer goes to the Storyteller's private chat and the card counts as answered
- Show the grimoire edited: before showing it to a player (Spy, Widow) the Storyteller can change characters, remove reminders and change the bluffs in the copy sent, without touching the real grimoire
- Secret vote (Organ Grinder): only the Storyteller sees the hands, the count and the history. Turned on by itself when an Organ Grinder is seated, or with "Secret vote" before the vote starts
- Pointing vote (Boomdandy, Fiddler): every player points at a player on the town square, in secret until the Storyteller reveals who pointed at whom
- Vote value from reminders: the Bureaucrat's, Thief's and Banshee's reminders set that player's vote value by themselves
- "Give back ghost votes" in the Players menu (Ferryman)
- Voice chat: the seats of the people who can't hear you right now are dimmed. At night players see everyone dimmed, and the Storyteller sees lit only the players they woke
- Practice game: "Random nomination" makes a made-up player nominate another, and "At random" / "All at random" answer cards for the made-up players (seats, a character, yes or no)

### Version 3.24.0

- Guided night for the Storyteller: at nightfall a panel steps through tonight's night order, only the characters in play with their players (dead ones skipped unless their ability is about dying), and the current seat glows on the town square. Each step: wake, open the info card window for those players, see their answers as they come, then sleep and next. Top right on computers, a bottom sheet on phones; it folds, hides for the night, and can be turned off in Menu > Grimoire
- Info cards built line by line, like the official app: each info token tapped starts a new line, and the characters, players or number picked next go into it, so one card can say "These are your minions: Ana, Belén" and "These characters are not in play: …". Up to 6 lines, at most one of them a choice
- Info cards: character tokens are really centred now (also in the practice game's "What Ana sees")

### Version 3.23.1

- Info cards: character tokens and player names are centred again (they were pushed to the right, also in the practice game's "What Ana sees")
- First screen: removed the line about preparing a game without connecting from the menu, which read as if the practice game was there

### Version 3.23.0

- Practice game: "Practice" on the first screen sets up a game with made-up players, for the Storyteller to rehearse alone. Info cards and the grimoire sent to them show up as "What Ana sees", and the Storyteller answers for them (seats chosen, a reply in the private chat), with the usual sent, seen and answered marks on the seats. In votes they raise hands at random. "Practice · Leave" in the top left corner ends it; creating or joining a real game ends it too
- Info cards like the official app: only the game's eight info tokens, each with its own colour and icon. "Make a choice" says what to choose: 1 player, 2 players or a character. "You learn" is gone
- The info card window shows what the player's character does tonight (from the night order) and what they were sent and answered since nightfall
- Audio settings moved to Menu > Settings > Audio: background noise and, on computers, microphone and speaker. The voice panel keeps mute and leave
- Computers: a seat's "add reminder" button no longer covers the day timer

### Version 3.22.0

- Background noise in voice chat, like Discord: noise suppression removes fans, keyboards and similar noise, and a voice gate sends silence while you aren't talking. Both are on by default, in the voice panel under "Background noise". Sensitivity is automatic; untick it to set the threshold by hand on a live level meter. Settings are saved on the device. It favours letting some noise through over cutting a soft voice. Browsers that can't run the noise suppression (possibly Firefox) keep only the voice gate

### Version 3.21.0

- Show the grimoire (Spy, Widow): at night, "Show the grimoire" in a seated player's menu sends only that player the grimoire as it is now: real characters, reminders and the Demon's bluffs, on their town square. It goes away when they close it or day comes, and nobody else gets anything. A book on their seat tells the Storyteller it was sent (grey) and that they closed it (gold)

### Version 3.20.0

- End of game: "End the game" in the Storyteller's menu (Grimoire tab) asks who won, Good or Evil. Everyone sees "Good wins!" or "Evil wins!" in the middle of the town square with the town bell, it turns to day, the vote and the timer stop, and voice brings everyone back to the plaza
- Players then see the whole grimoire: everyone's real character (the Drunk shows as the Drunk), the reminders and the Demon's bluffs. Nothing of it reaches players before the end. It survives reloads, "Back to the game" undoes it, and dealing again or a new game clears it
- Info cards: a "To" row in the card window sends the same card to several players at once, each in their own private chat
- Touch screens: tapping the night order number next to a token shows its text; tapping again or anywhere else hides it. The "First Night" / "Other Nights" labels now follow the language

### Version 3.19.0

- Day and night counter in the middle of the town square: "Setting up", "Night 1", "Day 1", "Night 2"… It goes up each time the Storyteller switches to night, and everyone sees it. The Storyteller can correct it by clicking it
- Day timer: the Storyteller starts it from the hourglass next to the counter and chooses the minutes. Everyone sees the same countdown; it turns orange in the last 30 seconds, and at zero plays a sound (unless muted) and shows "Time's up!" for 15 seconds. Clicking it stops it, and nightfall stops it too. It survives reloads

### Version 3.18.0

- Notes per player: "Add note" in the player menu opens a box to write what you know or suspect. A small mark on the name shows who has a note; hovering it shows the note, and clicking or tapping it opens it. Notes are only on your device, per game session, never sent to anyone. They survive a reload, follow a player who changes name or seat, and are dropped after 12 hours
- Computers: choose the microphone and speaker in the voice panel ("Microphone and speaker"). The microphone changes mid-call without reconnecting; an unplugged one falls back to the default, with a notice. Choices are saved on the device. The game's sounds use the chosen speaker too
- Touch screens: the player panel shows the character's ability, and the tooltip that stayed over other seats after a tap is gone
- Touch screens: the bottom panels close with a small x in the top right corner, which stays in place when the panel scrolls
- Touch screens: no "+" button on the seats; reminders are added from the player menu

### Version 3.17.0

- On computers, one click on the top of a token no longer kills: one click anywhere on the token opens the player menu and a double click toggles death, same as on touch screens. The menu entry stays, and the shroud no longer shows on hover
- Token size now depends on the number of players and the screen, and follows rotating and resizing. Up to 12 players neither tokens nor names touch on the screen sizes measured; with more, names may touch on small screens
- Trash button in the character selector to clear the selection; its buttons wrap on phones instead of running off the screen
- The version label left the corner (it stays in What's New) and the chat sits lower
- Less lag: the night clouds no longer move, and adding a reminder has shorter animations that redraw much less. Windows open and close faster too

### Version 3.16.0

- The Storyteller reloading the page or losing the connection no longer empties the seats: players stay seated without claiming them again
- A reload also keeps the night (before, it turned to day for everyone), who is awake, the vote under way (it comes back paused, to be resumed), the vote history, the player marked for execution, the session settings, the dealt characters and the card ticks. A game saved more than 12 hours ago counts as a new one
- A Storyteller coming back while the server still has their old connection retries instead of being thrown out of the game
- "Send characters" is always in the Storyteller's menu, except with Tor in play, for someone who wasn't seated when dealing

### Version 3.15.0

- "Choose a player" and "Choose 2 players" cards are answered on the town square: the player taps the seats and confirms in a small box outside the circle. They can pick themselves and dead players
- The Storyteller gets the names in the private chat, a mark on the token, a chime and an unread count
- The card closes when the server confirms the answer, and says so if it didn't arrive. A vote pauses the choice, and a reminder stays on screen while it is unanswered
- While choosing, the chat and side panels hide on upright screens and those under 1200 px wide, so that they don't cover the seats
- The voice server has to be deployed with this version

### Version 3.14.0

- When the characters are really dealt (from the roles window or the menu, not a mock assignment), each seated player gets an info card in their private chat with the Storyteller: "You are" and their character. Dealing again sends everyone a new card, even with the same character, and earlier ones are struck through
- Volume per person: tapping a name in the voice panel shows a slider from 0 to 200%, saved on the device. Other than 100% it plays through Web Audio, which also works on iPhones
- Menus close on a click or tap outside them: player menu, settings, and the voice panel on touch screens. On computers the voice panel stays open, and it opens on joining voice
- On phones, the private conversations going on are listed in small print below the voice button during the day; tapping the list opens the panel

### Version 3.13.0

- One voice panel instead of a menu opening over the conversations panel: your own controls on top and, below, the places (plaza, private conversations, rooms) with the people in each, so nobody is listed twice
- Tapping a name in the panel offers the invitation to talk; at night it is one list, where the storyteller wakes people up and puts them back to sleep
- A side panel on computers, opening when you join voice; the bottom panel on touch screens, opening only when asked
- Fixed people who joined voice not being heard by those already there, sometimes for over a minute: a client now joins the room once its microphone is sending, and failed attempts to receive someone are retried on a timer

### Version 3.12.3

- Fixed on-screen notices blocking the menu of the seats below them, so "Claim seat" only closed the menu; notices no longer catch clicks, and any click dismisses them
- Fixed claiming a seat taking up to 30 seconds to take effect when the player connected before the Storyteller created the game
- Fixed the player count being one too high after claiming a seat

### Version 3.12.2

- Fixed "Join a game" doing nothing, even after a reload, once a session with no game was saved (a wrong code, or joining before the game was created); "Create a game" had the same problem
- Fixed replacing a session clearing the new one as well
- After joining a session with no game yet, the first screen says it's waiting for the Storyteller and shows the code; "You're in!" only appears when the seats arrive, and the chat stays hidden until then

### Version 3.12.1

- Fixed the logo and the "Community Created Content" badge being cut off on the first screen on laptops; the buttons now fit side by side there, and the screen scrolls on very short windows

### Version 3.12.0

- New first screen with two buttons, each saying what comes next: "Create a game (Storyteller)" and "Join a game (Player)"
- Creating a game asks how many players there are (up to 20), creates the seats ("Player 1", "Player 2"…, "Jugador 1"… in Spanish), hosts the session and copies the players' link
- Joining asks for the session code or the link, and a notice explains how to claim a seat

### Version 3.11.0

- Vote value per player, set by the storyteller in the "Seat" submenu: x1, x2 (Banshee), x3 (Bureaucrat) or -1 (Thief). Replaces the "Voting Twice" session switch and "Has Two Votes" entry
- Banshee (x2) is public: the player's vote panel offers "Yes", "Yes x2" and "No", with an explanation
- Bureaucrat (x3) and Thief (-1) stay with the storyteller: a mark on the token, counted in the circle and the vote history (the Thief's target listed as "-Name"), and back to x1 when night starts

### Version 3.10.0

- "Your vote" panel for players at the bottom of the screen during a nomination: the question ("Execute Ana?", or "Exile" for travellers), big Yes / No buttons that light up with the current choice, the vote shown in words, how many seats the clock hand is from you, when your vote is locked, and why you can't vote (no seat, disconnected, ghost vote already used); dead players are told that voting yes uses their ghost vote. The Hand UP / Hand DOWN buttons in the middle of the circle are gone
- Alerts for players: a notice, a sound (unless muted), vibration on phones and a mark in the tab title (while in the background) when the storyteller wakes you up at night; info cards also mark the tab title

### Version 3.9.0

- Touch screens: the player menu opens as a panel at the bottom of the screen, with the player's name and character on top, bigger rows that are easier to tap, and the "Seat" submenu as a second page; a double tap on a token still toggles death without pressing anything in the panel
- Touch screens: the add reminder and change character windows no longer open the keyboard (the search box is rarely needed)

### Version 3.8.0

- Nomination marks: after a nomination, the nominator gets a blue pointing hand in the bottom left corner of their token and the nominee a red gavel in the bottom right; they are cleared when night or day starts
- Touch screens: one tap anywhere on a token opens the player menu, and the storyteller toggles death with a double tap (the shroud was easy to hit by mistake)
- Reorganized player menu: for the storyteller, the actions each phase uses most come first (night: wake up and send info; day: nominate and invite), with new "Mark as Dead / Revive" and "Add Reminder" entries, the alignment showing its current value, and the seat setup (rename, pronouns, two votes, move, swap, empty seat, remove) in a "Seat" submenu
- Players: "Claim seat" comes first on an empty seat, reminders can be added from the menu, and the disabled "Seat Occupied" entry is gone

### Version 3.7.0

- "What's New" in the menu: the changes of each version, in English or Spanish
- New Settings tab in the menu with the personal preferences (zoom, background, art, animations, sounds, language); the Grimoire tab keeps the game
- Storyteller: a sun/moon button next to the reference sheet switches between day and night
- The session tab shows the session code with a button to copy it; the session icon at the top opens this tab instead of offering to leave
- Mock assignment (deal characters in the grimoire without sending them) is always available in the roles window; the setting is gone from the menu
- Menu tabs show their name on hover; keyboard shortcuts are hidden on touch screens
- Removed the unofficial Discord link
- Fixed the chat of a room or conversation also showing the messages of the plaza
- Fixed the character name of a seated player moving up and down
- Fixed an error when cancelling the Join Session dialog

### Version 3.6.2

- Fixed info cards not opening again when clicked in the chat
- The chat shows what each info card says (text, characters, players, number, yes/no), not only its phrase

### Version 3.6.1

- Fixed the info card windows being wider than the screen on phones (they could be scrolled sideways)

### Version 3.6.0

- Info cards: the storyteller can send a player what they learn (a phrase such as "You are" or "This is the Demon", text, characters, players, a number or yes/no) from the player menu; it pops up on the player's screen and stays in the private chat
- Choice cards ("Choose a player", "Choose 2 players", "Choose a character"): the player answers in the private chat
- The storyteller sees on each token whether the player has seen the last info card (envelope until seen, then a thumbs up)
- Enter sends the info card
- Fixed nobody being able to join the voice chat (the voice server crashed when joining)
- Fixed the player menu going off the top of the screen for players at the top of the circle
- Fixed the info card being covered by the window buttons
- Fixed a chat connection error in the console when joining a session

### Version 3.5.0

- The screen stays on during a live session, so phones don't lock in the middle of a game
- The app can be installed on the home screen (phones and tablets) and opens without the browser bar
- Added the project roadmap (ROADMAP.md)

### Version 3.4.0

- The text chat is open by default
- On phones the chat is compact (the last few lines) and grows while typing

### Version 3.3.1

- Fixed players losing their seat and missing their character after switching apps on a phone: the seat is restored automatically when they come back, and the storyteller sends them the character they were dealt

### Version 3.3.0

- Moved the voice chat button and the conversations panel to the top left corner; the NPC panel moves to the top right, below the menu
- Fixed NPC ability and night order tooltips opening off screen
- Fixed night order descriptions going off screen on phones

### Version 3.2.0

- Voice chat: the voice server now decides whose audio each player receives, so nobody can listen to a private conversation or to other players at night by tweaking their browser; it also uses much less data (requires deploying the voice server together with the app)
- Only one player menu stays open: clicking elsewhere (the empty square or another player) closes it

### Version 3.1.0

- Clicking a character token now opens the player menu, with a new "Change Character" entry (the shroud on top of the token still toggles death)

### Version 3.0.0

- Added Spanish: language selector in the Grimoire menu, translated interface and translated
  game content (characters, reminders, night order and jinxes, from the official translations)
- Added a reference sheet button next to the menu
- Added voice chat for live sessions, without Discord (Cloudflare Realtime)
  - Voice menu with join, mute (`M` key) and leave, and a ring around whoever is talking
  - Night: players are isolated; the storyteller wakes them up one by one or talks to everyone
  - Day: private conversations by invitation or by asking to join, open rooms (Tavern,
    Church, Graveyard) and "Call Everyone to the Square" with a bell
- Added text chat following the same rules as voice, plus a private channel between each
  player and the storyteller (the only one open at night); works without a microphone
- Changed the page title to "BotC / Town Square" and "BotC / Grimoire"
- Removed Google Analytics
- Deployed to GitHub Pages; project links now point to AlexGettup/townsquare

### Version 2.22.8

- Fixed errors when only the firstNight list is provided in the JSON
- Improved consistency of night order overlay when only one of the firstNight and otherNight lists are provided in the JSON

### Version 2.22.7

- Updated Magician/Legion and Mathematician jinxes

### Version 2.22.6

- Made Organ Grinder secret vote timed instead of instantaneous
- Added question marks on unknown votes for players during Organ Grinder secret vote
- Made Organ Grinder not revealed to be in play until the vote starts
- Added message during Organ Grinder secret vote to inform players that the vote is secret
- Fixed ST clicking players after a vote to change their vote sometimes not working
- Fixed ST clicking a Banshee player after a vote not being able to remove both votes (would previously just toggle between 1 and 2 votes)
- Made hand raise button in player menu hidden while a nomination is active, as the hand is hidden regardless and this could easily be confused with the player's voting hand

### Version 2.22.5

- Added Tor to first night order

### Version 2.22.4

- Updated character data to match Gardener and Bootlegger changes

### Version 2.22.3

- Fixed Game State Modal not opening with custom scripts selected
- Fixed loading scripts sequentially with the same homebrew character(s) in them causing an error
- Fixed custom reminders behaving like regular reminders on the grimoire

### Version 2.22.2

- Added Knaves and God of Ug
- Made the app default to the "Grimoire" view instead of the "Town Square" view when first opened
- Implemented official "generic" character icons
- Fixed Bootlegger not automatically being added when a homebrew NPC is the only homebrew on script
- Fixed empty bluffs not being saved to state when all players are cleared
- Fixed NPCs showing on the intro screen

### Version 2.22.1

- Made the Drunk, Marionette, and Lil' Monsta tokens able to be selected again, so that the randomiser may still "choose" these characters, but instead made the bag unable to be sent until these characters are deselected

### Version 2.22.0

- Migrated to official character art as default (with explicit permission from TPI), with an option to still use the unofficial art if desired
- Changed all night reminder texts to the official night reminder texts
- Added the official "Community Created Content" logo to the main page
- Made the "Clear All" characters button (if used by the ST) also clear characters for all players
- Made receiving a character as a player also clear all characters
- Made the Drunk, Marionette, and Lil' Monsta tokens unable to be selected when building a bag
- Added more "popular custom scripts" from the community
- Added support for the "background" property from the script meta

### Version 2.21.7

- Added Ventriloquist
- Added small warning for STs on the voting screen to inform them if there are some unoccupied seats

### Version 2.21.6

- Added Pope

### Version 2.21.5

- Added support for hand-raising (with explicit permission from TPI) using the space bar and from the player menu - the ST may force lower all player hands from the Players tab
- Moved the "Allow Self-Naming" setting from the Session tab to the Players tab

### Version 2.21.4

- Added Hindu
- Fixed Tor appearing at the top of the night order on base-3 scripts

### Version 2.21.3

- Fixed roles received sound effect not muting when sound effects were muted

### Version 2.21.2

- Added Zenomancer
- Added sound effect for players when roles are received

### Version 2.21.1

- Fixed custom reminders
- Changed custom reminders to use the default fabled icon instead
- Fixed night order modal not displaying with NPCs in play
- Fixed overlapping keys in edition modal

### Version 2.21.0

- Added the Loric character type, including the Big Wig and Tor
- Changed the character type of Bootlegger, Gardener and Storm Catcher to Loric
- Converted all logic using the term "Fabled" in the backend to "NPC"
- Moved Fabled & Loric into the main nightsheet.json
- Made characters automatically send to players when they are distributed, unless there is a Gardener or Tor in play
- Added a "Mock Assignments" feature that can be enabled from the help tab, allowing STs to preview their selected tokens on the grimoire, if they find that helps them verify the setup
- Added Minion & Demon info icons locally due to changes in the icon repository
- Made it so a Djinn automatically enters play if a script is loaded with jinxes on it
- Made it so a Bootlegger automatically enters play if a script is loaded with a Bootlegger rule or homebrew characters on it
- Made NPCs clear when a new script is loaded
- Made NPCS not clear when other characters are cleared
- Adjusted night order logic so the firstNight and otherNight lists from the script meta can include NPCs
- Made the night order token overlay hidden for players - the night order list can still be accessed with the 'n' key
- Fixed Damsel first-night reminder text
- Set self-naming to be allowed by default
- Added default player name if one is not specified
- Removed Secret Vote and Voting Twice options from the Vote History screen - they are still accessible in the menu
- Fixed all players getting kicked from their seats when the ST clears all characters
- Fixed player names not turning red on hover for players/spectators
- Fixed Discord link to the Unofficial Discord
- Added recommended Travellers for Catfishing

### Version 2.20.9

- Updated jinxes and night order to match official changes

### Version 2.20.8

- Added more vote time per player intervals (0.5s --> 0.1s)

### Version 2.20.7

- Added Wraith and Cacklejack

### Version 2.20.6

- Added Deus ex Fiasco and Princess

### Version 2.20.5

- Added setup leaf to Hermit
- Fixed Widow's firstNightReminder to no longer reference a non-existent night card

### Version 2.20.4

- Added Hermit

### Version 2.20.3

- Corrected Atheist, Fearmonger, Lord of Typhon, Beggar, Fibbin, Bone Collector, Pit-Hag, Scarlet Woman, & Voudon ability texts to match the official app and existing/upcoming physical tokens
- Changed Town Square view to hide the alignment of Travellers
- Added the ability to hide a custom script's title and author following the recent change to the official [JSON Schema](https://github.com/ThePandemoniumInstitute/botc-release/blob/main/script-schema.json)
- Added support for custom Bootlegger rules, following the recent change to the official [JSON Schema](https://github.com/ThePandemoniumInstitute/botc-release/blob/main/script-schema.json)
- Disabled the ability to add death shrouds during the night phase to avoid accidental shrouding - players can still be publicly killed during the night by flipping the tokens with 'G'
- Renamed "Remove All" characters to "Clear All" to disambiguate this menu option with "Remove All" players

### Version 2.20.2

- Corrected Fool & Bishop ability texts to match the official app and physical game
- Added missing "About To Die" reminder for the Organ Grinder

### Version 2.20.1

- Reverted change to hide name and author of script if a custom logo is being used
- Renamed remaining options that were still labelled "vote watching"

### Version 2.20.0

- Added opposing alignment functionality for both official and homebrew characters (with explicit permission from TPI)
- Added menu option for changing a players' alignment - this functionality is only client side and will never be shown to players, even for travellers
- Reduced player menu font size slightly to accommodate more options
- Added button in the player role modal to choose from regular, good, or evil aligned characters - this button can be toggled with the control key from the search bar
- Changed token glow to be based on alignment instead of character type
- Disabled ability to select all in-app text (except for the game state JSON)
- Fixed role modal not resetting when exited using escape key
- Moved self-naming, voting twice, and vote watching functionality from settings tab to hosting tab to simplify the menu
- Fixed voting twice to automatically disable all players' abilities to vote twice when the global option is disabled
- Renamed "vote watching" to "secret vote" to make its purpose more clear
- Added ability to cancel nomination before launching it by re-opening the player menu
- Fixed bluffs sometimes assigning to the wrong token
- Converted all app images to WEBP format
- Removed unused edition character type icons
- Changed behaviour of name and author of script to hide if a custom logo is being used
- Added search bar to reminder modal
- Fixed reminder tokens being slightly off-center
- Fixed fabled with duplicate reminders showing multiple copies in the reminder modal
- Removed Laissez un Faire from edition JSON, as it isn't an official script
- Replaced popular custom scripts list with more relevant scripts (includes LuF), and added a mention to botcscripts.com
- Removed dot-points from minion info and demon info descriptions
- Added JSON-driven night order support following the official [JSON Schema](https://github.com/ThePandemoniumInstitute/botc-release/blob/main/script-schema.json), including curated night order for base-3 scripts (if this is used, fabled and off-script travellers that act at night will always act after dusk)
- Fixed off-script travellers not appearing in night order modal
- Added custom jinx support for homebrew characters, once again following the official [JSON Schema](https://github.com/ThePandemoniumInstitute/botc-release/blob/main/script-schema.json)
- Updated Organ Grinder and Vizier ability texts
- Corrected Widow and Lil' Monsta ability texts to match the official app and upcoming physical tokens
- Removed Riot from night order, as it was not added in any official tools

### Version 2.19.1

- Added Wizard
- Fixed character setup warning overlapping with character tokens on large scripts in fullscreen mode

### Version 2.19.0

- Added Xaan
- Updated jinx list to include reordered list, new Leviathan/Riot jinxes, and removed Alchemist/Vizier jinx
- Updated Alchemist, Riot, and Al-Hadikhia ability texts
- Updated Cannibal & Lycanthrope reminder tokens
- Change "traveler" to "traveller" internally, and added continuing support for old scripts that use "traveler"

### Version 2.18.5

- Always display pronouns when set

### Version 2.18.4

- Add Gnome
- Update Boomdandy, Lycanthrope, Snitch, Nightwatchman, Damsel, King, Vizier, Plague Doctor, Farmer, and Ahsaahir abilities, as well as Kazali/Soldier and Kazali/Goon jinxes
- Add new Cannibal/Poppy Grower jinx
- Remove Organ Grinder/Lil' Monsta and Lycanthrope/Gambler jinxes
- Fix blue gradient for Settings menu tab

---

### Version 2.18.3

- Fix homebrew character reminders (again)
- Fix homebrew character icons in night order and character sheet
- Update the image clone scripts to use rimraf and copyfiles

---

### Version 2.18.2

- Fix homebrew characters with multiple alignment-shifted images failing to display character icons on reminders
- Update Acrobat and Organ Grinder

---

### Version 2.18.1

- Fix players being able to vote while not connected to their seat
- Hosting a new Session now clears all reserved seats
- Added a ToolTip to the seat icon to clarify the reserved/connected state

---

### Version 2.18.0

- Players that lose connection to their active session have their seats reserved in case they reconnect
- Reserved seats cannot be claimed by another player and have their chair icon display as red
- If a player reconnects they can claim their reserved seat using the "Claim seat" button as if it were an unclaimed seat
- The Storyteller can manually empty a reserved seat with the "Empty seat" button as if it were a claimed seat
- Players manually vacating a seat using the "Vacate seat" or "Leave Session" buttons do not reserve the seat they vacated

---

### Version 2.17.1

- updated fabled json to include Bootlegger, Ferryman, and Gardener
- fixed inconsistency with official app and physical game where characters with multiple of the same reminder would only show one leaf
- fixed icon spacing in the night order modal
- added dusk and dawn to night order sheet for Vizier and Leviathan night order positions to make sense
- fixed minion & demon info positions in night order to reference the nightsheet.json
- fixed scrolling in character menus for large scripts (this only works when the modals are maximised)

---

### Version 2.17.0

- cleaned up character JSON to create consistent reminder tokens and ability texts
- updated nightsheet.json as per latest updates
- update the build to pull images from https://github.com/tomozbot/botc-icons
- added Boffin role
- removed full stop after night order reminders

---

### Version 2.16.4

- fixed minor spelling mistakes in code documentation
- fixed Banshee votes being shown as the singular form "2 vote" during a nomination if no other players voted

---

### Version 2.16.3

- adjusted the Add Fabled and Choose & Assign windows to be more mobile friendly

---

### Version 2.16.2

- fixed issue regarding the grimoire being clipped on mobile devices ([#11](https://github.com/nicholas-eden/townsquare/issues/11))
- fixed issue with demon head image in center being clipped on mobile devices
- increased text sizes on mobile devices
- adjusted windows on mobile to be more mobile friendly

---

### Version 2.16.1

Updated character night order to be consistent with script tool

---

### Version 2.16.0

- Add ability to use json from clipboard to upload script (by @alexanderfletcher)

---

### Version 2.15.4

- fixed flickering of add reminder token
- added redirect to Chinese version

---

### Version 2.15.3

- add Huntsman/Damsel, Noble, Al-Hadikhia, Golem, Fearmonger, Puzzlemaster, Alchemist, Engineer, Riot, Psychopath, Atheist, Nightwatchman to list of available characters
- fixed game state JSON not handling custom Fabled correctly

---

### Version 2.15.2

- added mobile web application support
- show correct number of leaves on roles with global reminders
- fixed a bug with traveler list showing up when assigning demon bluffs
- fixed a bug with homebrew scripts that contained negative night order positions

---

### Version 2.15.1

- fix Mephit not showing up on scripts, futureproof Mephit name change
- add Boomdandy to list of available characters

---

### Version 2.15.0

- clean up transparent portions of icons
- add Magician & LLeech to list of available characters

---

### Version 2.14.0

- added Farmer to list of available characters

---

### Version 2.13.0

- fix players being moved or removed during nomination
- add vue linter
- use "Exile" rather than "Banishment" for exiles
- added global animation toggle for better performance
- added record vote history toggle to session menu, and clear vote history button
- add support for custom Fabled characters
- show Jinxed interactions on character reference list
- add 'marked for execution' indicator

---

### Version 2.12.0

- tweak reference sheet to better fit screen in single column layout
- add warning icon overlay for setup roles on character assignment modal
- added Heretic and Marionette plus King/Choirboy and the Gangster to list of available characters

---

### Version 2.11.0

- new design for character reference sheet
- automatically switch to grimoire view when joining a session through a link
- fixed demon bluffs showing on public town square
- fixed a bug that prevented connecting to a session when previously being connected and joining through a link

---

### Version 2.10.0

- added [nomination log indicator](https://fontawesome.com/icons/book-dead). When a nomination log [v] is available, the number of currently visible entries is displayed. Clicking the indicator can reveal/hide the nomination log.
- fix issue where a player and storyteller updating the same players pronouns at around the same time causes an infinite loop disconnecting the session.
- fix bug with shifting roles when the storyteller deletes a player
- added Poppygrower to list of available characters

---

### Version 2.9.1

- fix gamestate JSON not showing (custom) roles and failing to load states with custom scripts properly
- fix gamestate not stripping out special characters from role.id on load
- made character assignment modal a bit prettier
- got rid of the extra pixels on the Soldier icon
- fixed lengthy live session channel names not being correctly cut off
- hide player names in night order / character reference popup when town square is public
- fix (pre-)vote calculation being off by one if the nominee votes

---

### Version 2.9.0

- added support for assigning pronouns to players and display of the pronouns in a tooltip on the player name.
- added button to modals that allows the user to maximize them
- added Mephit and Snitch to roles.json

---

### Version 2.8.0

- added hands-off live session support for homebrew / custom characters again!
- added custom image opt-in that will prevent any (potentially malicious / harmful) images from loading until a player manually allows them to

---

## Version 2.7.0

- added support for assigning duplicate characters to more than one player (like Legion)
- further live session bandwidth optimizations
- sessions can now be joined by pasting the whole link into the popup (thanks @davotronic5000)
- fabled night order bug fixed
- added Legion to list of available characters (thanks @eddgabriel)
- added support for mp4/webm video backgrounds
- added tooltips to night order popup

---

## Version 2.6.0

- night mode can be toggeled with [S] now (thanks @davotronic5000)
- night order shows which players are dead

---

## Version 2.5.0

- all travelers from the base editions are now optionally available (thanks @davotronic5000)
- night order shows player names near roles now

---

## Version 2.4.0

- added spoiler role (Pixie!)
- fixed bug with ST sending out roles that are not part of the current edition / script (ie. travelers or base set roles)
- better Lycanthrope icon (thanks @AWConant)

---

## Version 2.3.1

- better vote history design and added timestamps
- adjusted player menu styling on smaller screens
- improved CONTRIBUTING.md description of hosting your own copy

---

## Version 2.3.0

- added spoiler role (Lycanthrope!)
- fixed copy to clipboard in Firefox
- fixed non-countdown votes still playing countdown sound for a split second

---

## Version 2.2.1

- clearing players / roles now also clears Fabled
- fix list of locked votes showing unlocked votes sometimes

---

## Version 2.2.0

- added [V] hotkey to open nomination history (thanks @lilserf)
- updated roles according to official Wiki changes
- adjusted roles night order

---

## Version 2.1.1

- show vote results at the end of a vote
- fixed global reminders not showing up anymore when the associated role is assigned to a player
- adjusted backend metrics

---

## Version 2.1.0

- reduced countdown volume by 10db
- added a mute toggle to the Grimoire menu (currently only silences the countdown)
- pressing [J] while in a session will now leave the session
- always show reminder add button when on a mobile device that doesn't support hovering
- removed screenshot feature as it is no longer useful

---

## Version 2.0.4

- fix bug with live sessions that contain travelers from a different set
- fix server channel cleanup

---

## Version 2.0.3

- load roles that belong to different editions (like travelers) from gamestate
- close session when missing custom roles and open edition modal
- added a few more metrics

---

## Version 2.0.2

- fix nomination history type not detecting travelers
- fix live session domain whitelist
- fix build path
- fix changelog version numbering

---

## Version 2.0.1

- clearing the nomination history as the Storyteller clears it for the players too
- vote buttons should work in all situations correctly now
- fixed some minor styling and live session issues

---

## Version 2.0.0

- The project is now available under its own domain: [clocktower.live](https://clocktower.live)
- Added a feature that allows a live session Storyteller to automatically (and safely) distribute assigned
  characters to all players that have claimed a seat, eliminating the need to manually tell every player their role
- Visible "night phase" that can be toggled by the Storyteller
- Voting history added with nomination and vote results
- Optional, audible voting countdown added (featuring an actual clock tower bell!)
- Fabled show up on the Night Order sheet and affect Grimoire night order counters
- Current game state can now be easily exported and imported in the form of a JSON text code
- Voting can be paused and sped up / slowed down in 0.5 second increments by the Storyteller
- Voting terminology changed to "Hand UP" / "Hand DOWN" and iconography updated
- Added meta-data support for custom scripts, that currently supports `name`, `author` and a custom `logo` through a
  `_meta` role (note that a customized logo will not be synced to players in a live session)
- Players can no longer claim seats that are already occupied and only the Storyteller can vacate seats of other players
  (players can still vacate their own seat)
- Characters selected in the bluff window now also show up in the list of reminder tokens
- Homebrew scripts / custom characters no longer automatically load in live sessions, for 2 reasons:
  - the players in a live session have no control over the script that the storyteller loads,
    so a malicious storyteller could load a custom script that contains harmful / inappropriate images
  - some homebrew scripts are quite big JSON files and synching these through the live session
    server can cause traffic / performance issue easily
  - this change may be reverted in the future when I figure out a way to sync custom characters safely and without
    such a big impact on performance constraints
- Buggy (spamming) live session connections will now be terminated on the server side and display an error message
- Balloonist reminder tokens adjusted
- Live session URLs shortened
- Deus Ex Fiasco and Stormcatcher Fabled added / updated
- Custom Reminder text looks better when there is a lot of text
- added a README for the backend server
