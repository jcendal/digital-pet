<div align="center">
  <img src="https://raw.githubusercontent.com/jcendal/digital-pet/main/assets/branding/logo.png" alt="Web Digital Pet logo" width="160" style="image-rendering: pixelated">
  <h1>Web Digital Pet</h1>
  <p>Raise a Digimon, explore the Digital World, and challenge your friends.</p>
</div>

Hatch an egg and grow your own browser companion, or view the partner you raised
with Cursor or OpenCode on your computer. Discover **650 Digimon**, keep your
collection in the Digidex, and revisit past generations in History.

<div align="center">
  <img src="assets/screenshots/partner-desktop.jpg" alt="Companion and evolution progress" width="70%">
  <p>
    <img src="assets/screenshots/digidex.jpg" alt="Digidex collection" width="31%">
    <img src="assets/screenshots/history.jpg" alt="Current and past companions" width="31%">
  </p>
</div>

The screenshots show an example computer save. A new browser companion starts
as an egg.

## Quick start

To run the app on your computer, install **Node.js 24.11.0 or newer**, then run
these commands from this repository:

```sh
npm ci
npm run web
```

Open [http://localhost:4173](http://localhost:4173). In **Options → Your Save**,
choose **This Browser** to raise a new companion or **Computer Save** to view your
Cursor/OpenCode partner.

Your phone's `localhost` is not your computer. Access from another device requires
a hosted copy of the app.

## Care and growth

The web game uses XP. Stage goals are 100, 140, 220, 360, 480, 600, 720 and
840 XP. Elapsed time can supply up to **20%** of a stage, including time away.
It stops at 99%. The action that fills the bar determines how evolution starts.
Care and adventure rewards can evolve a companion immediately. If a form needs
more victories or specific care, the bar waits. Surplus XP carries forward.
A companion without a normal evolution earns mastery levels.

| Action | What happens |
| --- | --- |
| Tap the egg | Gain 1 XP toward hatching. |
| Pet your companion | Hearts and a happy reaction. A sleeping companion wakes with bolts and an angry or sad reaction. |
| Collect food | Food appears after one hour. Tap it for 3 XP. |
| Clean a pile | Gain 3 XP. Two or more piles make your companion sad. |

Piles appear 2 hours after hatching, then another 8 hours later, then 16 hours later.
Food and hygiene timers continue while the app is closed. Eggs have no food or
piles. Care actions wait during battles and evolution.

## Adventures

Open **Adventure** to preview a route and select a regional boss. Starting a trip
starts a **two-hour cooldown** for that companion. The timer continues in reserve.
A route has 5, 7 or 9 decisions according to region difficulty. At a fork, compare
win chances and XP at stake. The first fighter to land three hits wins.

| Choice | Effect |
| --- | --- |
| Rival | Harder fights pay more. Defeat can cost XP. The trip cannot take more than 12 XP from your starting balance. |
| Data | Gain the displayed XP immediately. |
| Shelter | Protect against the next defeat on this trip. |
| Booster | Multiply victory XP by 1.5 for the next two fights. |
| Boss | Win the regional star. A recommended training guardian awards XP only. |

Evolution keeps the route and subsequent fights use the new form. Pause at a
choice to rest or switch partners. Resume interrupted battles from their saved
shots. Retreat keeps earned progress and the cooldown. Recruiting a defeated
opponent ends the trip and records the former companion in History.

## Explore the Digital World

Open **Map** in the bottom navigation, or select the location name above your
companion. Touch a region on the pixel island, then choose a location to travel there;
the location name appears above the map. All twenty places are available, including
**Dragon Eye Lake**, where your journey begins. Travel works offline and remembers
your destination. A small star marks regions where you have defeated a boss.

For the habitat guide, open **Map → Regions**. Browse the ten regions,
inspect their inhabitants, and choose **Travel Here**.

Each place has its own pixel landscape. The habitat guide marks Digimon you have
raised; visiting a region does not unlock its inhabitants in the Dex. Use the arrow
below the first five cards to see more.

<div align="center">
  <img src="assets/screenshots/regions.jpg" alt="Region selector" width="70%">
  <p>
    <img src="assets/screenshots/regions-mobile.jpg" alt="Regions on a phone" width="31%">
    <img src="assets/screenshots/habitat-guide-mobile.jpg" alt="Regional inhabitants" width="31%">
  </p>
  <img src="assets/screenshots/partner-region.jpg" alt="Companion exploring a new landscape" width="70%">
</div>

## Player battles

Open **Social → Arena** with both players online. Challenge a connected friend,
or share a six-digit battle code. The recipient accepts once. Both players watch
the agreed battle in their companion viewers. Eggs and unavailable companions
cannot enter.

Wins award up to **10 XP** according to difficulty, capped at **20 XP in a
rolling 24 hours** across the team. Draws and defeats grant no XP. A Social win
that fills the bar triggers an evolution duel. A loss in that duel leaves 90%
of the bar and retains surplus XP. A draw keeps the bar full until you retry.
A reserve companion waits to become principal
before playing its duel.

Keep both apps connected until the battle begins. Once saved, an interrupted
battle can continue when you return or reload. Battle codes change when you reload.

## Options

Open **More → Options** to choose your language and theme. Open **Team** to
create a new egg, switch your principal companion or browse the Dex and History.

<div align="center">
  <img src="assets/screenshots/options.jpg" alt="Options in the local computer viewer" width="70%">
</div>

The interface supports **English, Korean, Spanish, and Galician**. Your first visit
uses your browser's language; **Options → Language** remembers your own choice.

**Moving Landscape** controls the scrolling scenery. **Music** switches the
8-bit soundtrack on or off: *Butter-Fly* in the world and *Brave Heart* in battles.
Music starts with your first interaction and also works offline. Safari may pause
briefly between repetitions. See the [soundtrack credits](assets/music/README.md).

## Your saves

Hosted browser play saves automatically on this device. Clearing site data
removes this save. Use **Options → Save & backups** to download a file, import
one, or save a manual cloud copy with your account. Restore a previous save
to undo a replacement. A stable route is included and resumes paused. Finish
pending battles, celebrations and recruitment decisions before making a copy.

Web files use version 5. Earlier versions migrate on this device. A legacy
adventure or evolution can finish with its original rules before conversion.
The local computer viewer still supports separate Cursor and OpenCode saves.

## Transfer a browser save

Keep both devices **open and online** and use the same account for pairing.

<div align="center">
  <img src="assets/screenshots/device-transfer.jpg" alt="Pair devices and request a save" width="70%">
</div>

1. On device B, open **Options → Pair Devices** and copy its code.
2. On device A, enter B's code and select **Request**.
3. On B, choose **Send Save & Pair** to approve.
4. On A, review the preview and choose **Replace Save & Pair** or **Keep Mine**.
5. Use **Restore Previous Save** on A if you want to undo the import.

Both devices then remember each other. Choose **Sync** to bring the paired device's
current save here again; the other app must remain open. **Forget Device** removes
the pairing.

<div align="center">
  <img src="assets/screenshots/manual-sync.jpg" alt="Sync with a paired device" width="70%">
</div>

Sync replaces the receiving save and keeps a backup. It does not merge progress
or run automatically; each device can continue growing separately afterward.

## Install the app

1. Open Digital Pet and let the first load finish.
2. Choose **Install app** when your browser offers it. In Safari, use the browser's
   Share menu and choose **Add to Home Screen**.
3. Launch the app from its new icon.

Browser saves and music work offline. Player battles and device transfers need
an internet connection.

## Privacy and help

Local play keeps saves on your device and does not require an account. When online
services are enabled, Continue with Google identifies you through Amazon Cognito
for social features, battles, device transfers and manual cloud copies. Live
connections use AWS WebSockets. Google does not store your progress; only copies
you explicitly request are uploaded to private AWS S3 storage.

Report problems or suggest features in [GitHub Issues](https://github.com/jcendal/digital-pet/issues).
For development setup, see [CONTRIBUTING.md](../../CONTRIBUTING.md).

## Credits and license

Maintained by [Jorge Cendal](https://github.com/jcendal), with
[Sergio Bugallo](https://github.com/sbugallo) as original author and contributor.

Licensed under [Apache 2.0](../../LICENSE). Sprite credits are in the
[root README](../../README.md#maintainer-and-credits).
