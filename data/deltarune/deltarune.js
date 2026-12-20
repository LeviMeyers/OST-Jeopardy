// PAGE-SPECIFIC (deltarune.js) //

let chapters = [1, 2, 3, 4];
let unlistedTracks = false;
let mode = "trackName"; // trackName; location; motif (partially game-dependent)
let isTextEntry = false;
let difficulty = 1; // 0 = easy; 1 = medium; 2 = hard
let rounds = 20;

const chapterToUnlistedNum = new Map([
    [1, 3],
    [2, 5],
    [3, 5],
    [4, 14],
    [5, 7]
])

function collectSettings() {
    chapters = [];
    const chapSelectInputs = document.getElementById("sectionList")
        .getElementsByTagName("input");
    for (const input of chapSelectInputs) {
        if (input.checked) {
            chapters.push(Number(input.parentElement.textContent));
        }
    }

    const ulTracks = document.getElementById("ulTracksToggle");
    unlistedTracks = ulTracks.checked;

    const textEntry = document.querySelector("input[value=textEntry]");
    isTextEntry = textEntry.checked;

    const modeInput = document.querySelector("input[name=quizMode]:checked");
    mode = modeInput.value;

    if (mode !== "motif") {
        const diff = document.querySelector("input[name=difficulty]:checked");
        switch(diff.value) {
            case "easy":
                difficulty = 0;
                break;
            case "medium":
                difficulty = 1;
                break;
            case "hard":
                difficulty = 2;
                break;
        }
    }

    const allTracks = document.getElementById("fullTrackToggle");
    const custRounds = document.getElementById("rounds");

    rounds = allTracks.checked ? null : custRounds.value;
    // if full track list enabled, set rounds to null to be set after tracklist is loaded
}

async function runQuiz() {
    const startButton = document.querySelector(".settings .next");

    collectSettings();
    constructYTEmbed(); // must be called manually HERE OR EARLIER to avoid 50% embed fail rate
    startButton.disabled = true;

    await transitionStart();
    document.querySelector(".settings").style.display = "none";
    document.querySelector(".game").style.display = "flex";

    trackList = [];
    await queueChapters();

    prepareQuiz(mode, isTextEntry, difficulty, rounds);
    let gameRunning = true;
    while (gameRunning) {
        gameRunning = await quizRound("deltarune"); // transitionStart() called by final round
    }

    document.querySelector(".game").style.display = "none";
    document.querySelector(".results").style.display = "flex";
    await transitionEnd();

    await displayResults();
    displayRank("TOBY FOX");

    await resetGame();
    startButton.disabled = false;
}

async function queueChapters() {
    for (let num of chapters) {
        await queueTSV("data/deltarune/dr_chapter" + num + ".tsv");

        if (!unlistedTracks) {
            trackList.splice(-(chapterToUnlistedNum.get(num)), chapterToUnlistedNum.get(num));
        }
    }
}

// add: bool = whether to add or remove keygen class
function keygen(add) {
    const buttons = Array.from(document.querySelectorAll("#answers button.choice"));
    const promptElement = document.getElementById("prompt");

    if (promptElement.textContent === "Where is this track used?") {
        for (const button of buttons) {
            if (button.textContent === "KEYGEN") {
                button.innerHTML = (add) ? "<span class='keygen'>KEYGEN</span>" : "KEYGEN";
                return;
            }
        }
    }
}