# levimeyers.github.io
Early-stage OST guessing game website

Checklist is currently only for Deltarune (first game on the list). More will be added later
- ~~Navigation sidebar~~
- Settings page:
  - ~~Chapter select~~
  - ~~Unlisted tracks toggle~~
  - ~~Multiple choice modes: track name, motif, location played~~
  - ~~Difficulties (multiple choice only): easy, medium, hard~~
  - ~~Text entry modes: track name, motif~~
- Repeatable game round page using data from settings + song info
  - ~~Prompt: track name, motif, location played~~
  - ~~Multiple choice: 3+ buttons, answer feedback on buttons after clicked~~
  - ~~Text entry: entry box, answer feedback after clicked~~
  - ~~Timing function + points scored~~
  - ~~Next button~~
  - ~~Progress indicator~~
  - ~~Results screen~~
- ~~Song info data collected from wikis -> converted to TSV -> read by JS~~
- Song playback using Bandcamp widget
  - ~~Create iframe using generalized Bandcamp embed code, replace trackid~~
  - ~~Find a way to collect Bandcamp track ids in bulk~~
- ~~Song playback using YouTube widget if not available on Bandcamp~~
- ~~ogg playback from stored files~~
- ~~Switch index.html to game selection page~~

Possible tweaks:
- Slider for round selection
- Average speed displayed in results
- Game settings displayed in results

Extras:
- Switch js to use modules
- Cross-platform multiplayer similar to Kahoot (will probably need to switch hosting service for this)
- Custom track lists/quizzes?
