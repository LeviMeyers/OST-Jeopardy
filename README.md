# OST Jeopardy
OST Jeopardy is a web-based quiz game that tests your knowledge of
different (video game) soundtracks.

This is a personal project that I thought would be fun to play, so I
taught myself HTML, CSS, and Javascript in order to develop it. As such,
it is **0% vibe-coded**. AI was used sparingly to debug and understand
tough concepts, but no code was copy-pasted and the frontend is entirely
handwritten.

#### !! I DO NOT MAKE ANY MONEY FROM THIS SITE !!

### Current soundtracks:
- DELTARUNE
### Planned soundtracks:
- UNDERTALE
- Hollow Knight
- ULTRAKILL
- Deepwoken
### Known bugs:
- YouTube embed fails to construct properly after returning from results screen; refresh required
- Multiple choice will very rarely populate with two of the same answer. High priority to fix
- PATCHED BUT ON WATCHLIST: Motif + multiple choice will very rarely break entirely towards the end of the game. This is an extremely niche edge case dependent on specific RNG

At least for now, OST Jeopardy is a static site that loads song data and embed
links from TSV files stored in this repository. An audio sample from a random song is
provided using either Bandcamp or YouTube embed API and players are quizzed on an
aspect of the song like name, location played, or musical leitmotif. Javascript
arrays and async functions are used heavily for organization and timing.

Currently working on:
- Completing DELTARUNE implementation
- Implementing UNDERTALE

<br>

Most song info is sourced directly from these websites
with minor tweaks:
- [Deltarune Wiki ](https://deltarune.wiki/)

Many thanks to the dedicated wiki editors who make quality documentation
available for public use. Without them, this project would be extremely
tedious, if not infeasible.
