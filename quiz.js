// trackList must be accessible by other modules
let trackList = [];
let trackListCopy = [];
let chosenTrackIndex;
let chosenTrack; // the track in question to the player
let chosenAttribute;
let correctButton;
// should be module-side variables for isTextEntry, mode, difficulty, and rounds
// use prepareQuiz parameters to set these

let normalizedAnswer;

let transitionStarted = false;

let initTime

let questionCorrect = false;
let points = 0;
let correctAnswers = 0;
let accuracy;

let totalRounds;
let currentRound = 1;

let targetedTrack; // the track currently being operated on; only used by certain functions
let targetedAttribute;

function prepareQuiz(mode, textEntry, difficulty, customRounds) {
    const progressElement = document.getElementById("progress");
    points = 0;
    correctAnswers = 0;

    trackList = removeZeroAttributeTracks(trackList, mode);

    trackListCopy = trackList.slice();

    if (customRounds === null || customRounds > trackList.length) {
        totalRounds = trackList.length;
    } else {
        totalRounds = customRounds;
    }
    progressElement.innerHTML = progressElement.innerHTML.replace("XX", totalRounds)

    setPrompt();

    if (isTextEntry) {
        document.getElementById("answers").style.display = "none";
        document.getElementById("gameTextEntry").style.display = "flex";
    } else {
        document.getElementById("answers").style.display = "flex";
        document.getElementById("gameTextEntry").style.display = "none";
    }

    if (!isTextEntry && difficulty === 2) { // if hard multiple choice, add extra button to list
        const extraButton = document.createElement("button");
        extraButton.classList.add("choice");
        document.getElementById("answers").appendChild(extraButton);
    }
}

// filePath: string = must be a tsv file
async function queueTSV(filePath) {
    const data = await d3.tsv(filePath, (row => { // https://d3js.org/d3-fetch#dsv
        return {
            trackName: row.trackName,
            altNames: row.altNames.split("/").filter(function(n) {
                return n !== "";
            }),
            location: row.location.split("/").filter(function(l) {
                return l !== "";  // remove empty string array elements
            }),
            motif: row.motifs.split("/").filter(function(m) {
                return m !== "";
            }),
            bandcampID: +row.bandcampID,
            youtubeURL: row.youtubeURL,
        }
    }))

    data.forEach((track) => {
        for (const item of track.altNames) {
            track.altNames[track.altNames.indexOf(item)] = normalizeString(item);
        }
    })

    data.forEach((row) => {
        trackList.push(row);
    })

    console.log("successfully queued from file path: " + filePath);
}

// game: string
async function quizRound(game) {
    updateProgress();

    chosenTrackIndex = Math.floor(Math.random() * trackList.length);
    chosenTrack = trackList[chosenTrackIndex];
    questionCorrect = false;

    if (!isTextEntry) {
        populateMultipleChoice();
    }
    trackList.splice(chosenTrackIndex, 1);

    // game optional functions section
    try { keygen(true); } catch (error) {}
    try { mysteryman(false); } catch (error) {}

    if (chosenTrack.bandcampID !== 0) {
        setEmbedPlayer("bandcamp", chosenTrack.bandcampID);
    } else if (chosenTrack.youtubeURL !== "") {
        setEmbedPlayer("youtube", chosenTrack.youtubeURL);
    } else {
        setEmbedPlayer("local", chosenTrack.trackName, game);
    }

    if (transitionStarted) {
        await transitionEnd();
    }
    initTime = Date.now();

    if (isTextEntry) {
        await resolveTextEntryRound();
    } else {
        await resolveMultChoiceRound();
    }
    tallyPoints(questionCorrect);
    await resetRound();

    currentRound++;
    return currentRound <= totalRounds;
}

function populateMultipleChoice() {
    const buttons = Array.from(document.querySelectorAll("#answers button.choice"));
    addKeyInputToList(buttons);

    let trackListPull = structuredClone(trackList); // deep copy tracklist to avoid permanent mutation
    let chosenTrackIndexPull = chosenTrackIndex;

    // if track list is small enough to cause trivial track comparisons, switch references to an untouched copy.
    // use an earlier benchmark for motif mode because rmTargetTrackAttributesFromElse can erase many
    // songs at once under certain conditions & leave trackListPull virtually empty
    if (trackList.length < Math.floor(trackListCopy.length * 0.20)
        || (mode === "motif" && trackList.length <= 15)) {
        trackListPull = structuredClone(trackListCopy);
        chosenTrackIndexPull = trackListPull.indexOf(chosenTrack);
        console.log("trackListPull switched to copy at benchmark:", trackList.length);
    }

    if (mode !== "trackName") {
        chosenAttribute =
            (mode === "location") ? // ternary operator for location/motif
                chosenTrack.location[Math.floor(Math.random() * chosenTrack.location.length)] :
                chosenTrack.motif[Math.floor(Math.random() * chosenTrack.motif.length)];

        // to avoid matchups containing any of the current track's attributes
        targetedTrack = chosenTrack;
        rmTargetTrackAttributesFromElse(trackListPull);
        trackListPull = removeZeroAttributeTracks(trackListPull, mode);
    }

    // give a random button the correct answer and remove it from the available buttons list
    correctButton = buttons[Math.floor(Math.random() * buttons.length)];
    if (mode === "trackName") {
        correctButton.textContent = chosenTrack.trackName;
    } else {
        correctButton.textContent = chosenAttribute;
    }
    buttons.splice(buttons.indexOf(correctButton), 1);

    console.log("trackListPull:");
    console.log(trackListPull);
    let wrongChoices = generateWrongChoices(trackListPull, chosenTrackIndexPull);

    while (buttons.length > 0) {
        // choose a random wrong track and delete it from the list
        const randWrong = wrongChoices.splice(Math.floor(Math.random() * wrongChoices.length), 1)[0];
        if (mode !== "trackName") {
            trackListPull.splice(trackListPull.indexOf(randWrong), 1);
            // incorrect choice must also be deleted from trackListPull since attribute modes use it for
            // advanced searching

            targetedTrack = randWrong;
            rmTargetTrackAttributesFromElse(trackListPull);
            trackListPull = removeZeroAttributeTracks(trackListPull, mode);

            // regenerate wrongChoices to account for deleted empty tracks
            wrongChoices = generateWrongChoices(trackListPull, chosenTrackIndexPull);
        }

        // give a random button the answer belonging to the wrong track and delete it from the buttons list
        if (mode === "trackName") {
            buttons.splice(Math.floor(Math.random() * buttons.length), 1)[0].textContent =
                randWrong.trackName;
        } else {
            buttons.splice(Math.floor(Math.random() * buttons.length), 1)[0].textContent =
                (mode === "location") ? // ternary operator for location/motif
                    randWrong.location[Math.floor(Math.random() * randWrong.location.length)] :
                    randWrong.motif[Math.floor(Math.random() * randWrong.motif.length)];
        }
    }
}

// if embed player click event detection ever implemented, remember to remove focus from the element (blur()?)

function resolveMultChoiceRound() {
    const buttons = Array.from(document.querySelectorAll("#answers button.choice"));

    return new Promise((resolve) => {
        async function clickDetector() { // what to do once button is clicked
            buttons.forEach((but) => {
                but.removeEventListener("click", clickDetector); // remove event listeners to avoid inception
                but.disabled = true;
            })

            try { keygen(false); } catch (error) {}
            if (this !== correctButton) {
                this.style.color = "var(--soft-red)";
            } else {
                questionCorrect = true;
            }

            correctButton.style.border = "solid 3px var(--accent-green-dark)";
            correctButton.style.color = "var(--accent-green-dark)";

            document.querySelector(".infoDiv h1").textContent = chosenTrack.trackName;
            await toggleNameReveal(true);

            resolve();
        }

        buttons.forEach((button) => {
            button.addEventListener("click", clickDetector);
        })
    })
}

function resolveTextEntryRound() {
    const textArea = document.querySelector("#gameTextEntry textArea");
    const submitButton = document.querySelector("#gameTextEntry button");

    return new Promise((resolve) => {
        async function clickDetector() {
            submitButton.removeEventListener("click", clickDetector);

            submitButton.hidden = true;
            textArea.disabled = true;

            normalizedAnswer = normalizeString(textArea.value);

            if (mode === "trackName") {
                if (normalizedAnswer === normalizeString(chosenTrack.trackName)) {
                    questionCorrect = true;
                } else if (chosenTrack.altNames.includes(normalizedAnswer)){ // altNames should already be normalized
                    questionCorrect = true;
                }
            } else if (mode === "motif") {
                let normalizedMotifs = [];
                chosenTrack.motif.forEach((str) => {
                    normalizedMotifs.push(normalizeString(str));
                })

                if (normalizedMotifs.includes(normalizedAnswer)) {
                    questionCorrect = true;
                }
            }

            if (questionCorrect) {
                textArea.style.border = "solid 3px var(--accent-green-dark)";
                textArea.style.color = "var(--accent-green-dark)";
            } else {
                textArea.style.color = "var(--soft-red)";

                if (mode === "motif") {
                    setTimeout(displayTextFeedback, 150); // display feedback AFTER name has been revealed
                }
            }

            document.querySelector(".infoDiv h1").textContent = chosenTrack.trackName;
            await toggleNameReveal(mode !== "motif" || questionCorrect);

            resolve();
        }

        submitButton.addEventListener("click", clickDetector);
    })
}

async function resetRound() {
    const nextButton = document.querySelector(".game button.next");
    const buttons = Array.from(document.querySelectorAll("#answers button.choice"));
    const textArea = document.querySelector("#gameTextEntry textarea")

    await sleep(1000);
    nextButton.hidden = false;

    return new Promise((resolve) => {
        async function clickDetector() {
            nextButton.removeEventListener("click", clickDetector);
            nextButton.hidden = true;

            if (currentRound < totalRounds) {
                await toggleNameReveal(mode !== "motif" || !isTextEntry || questionCorrect);
            } else {
                await transitionStart();
                setEmbedPlayer();
            }

            document.querySelector(".infoDiv h1").textContent = "";
            if (mode === "motif" && isTextEntry) {
                setPrompt("Enter a motif used by this song:");
                document.getElementById("prompt").attributeStyleMap.clear();
            }
            textArea.value = "";
            textArea.attributeStyleMap.clear();
            textArea.disabled = false;

            buttons.forEach((button) => {
                button.disabled = false;
                button.attributeStyleMap.clear();
            })
            document.querySelector("#gameTextEntry button").hidden = false;

            resolve();
        }

        nextButton.addEventListener("click", clickDetector);
    })
}

async function displayResults() {
    const pointsElement = document.getElementById("points");
    const accuracyElement = document.getElementById("accuracy");

    accuracy = Math.round(100 * (correctAnswers / totalRounds));

    await accumNumber(pointsElement, points);
    await accumNumber(accuracyElement, accuracy);
}

async function resetGame() {
    const returnButton = document.querySelector(".results button.next");
    const rankElement = document.getElementById("rank");

    await sleep(2000);
    returnButton.hidden = false;

    return new Promise((resolve) => {
        async function clickDetector() {
            returnButton.removeEventListener("click", clickDetector);

            await transitionStart();
            document.querySelector(".results").style.display = "none";

            returnButton.hidden = true;

            currentRound = 1;
            await toggleNameReveal();
            document.getElementById("points").textContent = "0";
            document.getElementById("accuracy").textContent = "0";
            rankElement.textContent = "Z";
            rankElement.hidden = true;

            document.querySelector(".settings").style.display = "flex";
            await transitionEnd();

            resolve();
        }

        returnButton.addEventListener("click", clickDetector);
    })
}

// maps difficulties (0/1/2) to default points awarded on correct answer
const difficultyToPoints = new Map([
    [0, 75],
    [1, 100],
    [2, 125]
])

// correct: boolean = questionCorrect
function tallyPoints(correct) {
    const ms = Date.now() - initTime;
    let perfectMs;
    let timeBonusMs;
    let pts = 0;

    switch (mode) {
        case "trackName":
            perfectMs = 3000;
            timeBonusMs = 10000;
            break;
        case "location":
            perfectMs = 5000;
            timeBonusMs = 12000;
            break;
        case "motif":
            perfectMs = 5000;
            timeBonusMs = 20000;
            difficulty = 2;
            break;
    }
    if (isTextEntry) {
        perfectMs += (Math.round((normalizedAnswer.length / 5)) * 1000); // add 1 second for every 5 characters
    }

    if (correct) {
        correctAnswers++;

        if (isTextEntry) {
            pts = 250;
        } else {
            pts = difficultyToPoints.get(difficulty);
        }

        if (ms <= 0 ) {
            pts = 0;
        }
        else if (ms <= perfectMs) {
            pts += 100;
        } else if (ms < (perfectMs + timeBonusMs)) {
            pts += Math.round((100 - ((ms - perfectMs) / (timeBonusMs / 100))));
        }
    }

    points += pts;
    if (pts > 0) {
        addPopupValue("pointDisplay", "+" + pts + " POINTS");
    }
}

function displayRank(impossibleRank) {
    const rankElement = document.getElementById("rank");
    let rankTitle;

    rankTitle = calculateRank(impossibleRank);

    rankElement.previousElementSibling.textContent = rankTitle;
    rankElement.textContent = rankTitle;
    rankElement.classList.add(rankTitle.replace(" ", "") + "-rank");
    rankElement.hidden = false;
}

function calculateRank(impossibleRank) {
    const maxPointsPossible = isTextEntry ? 350 * totalRounds :
        (difficultyToPoints.get(difficulty) + 100) * totalRounds;
    const perfectPercentage = 100 * (points / maxPointsPossible);
    console.log(perfectPercentage);

    if (isTextEntry) {
        if (perfectPercentage >= 95 && totalRounds >= 30) {
            return impossibleRank ?? "IMPOSSIBLE";
        } else if (perfectPercentage >= 70 && accuracy >= 100 && totalRounds >= 30) {
            return "P";
        } else if (perfectPercentage >= 80 && totalRounds >= 30) {
            return "S";
        } else if (perfectPercentage >= 75 || accuracy >= 75) {
            return "A";
        } else if (perfectPercentage >= 60 || accuracy >= 50) {
            return "B";
        } else if (accuracy >= 35) {
            return "C";
        } else if (accuracy > 10) {
            return "Z";
        } else {
            return "LARPER";
        }
    } else {
        if (perfectPercentage > 98 && totalRounds >= 30) {
            return impossibleRank ?? "IMPOSSIBLE";
        } else if (perfectPercentage >= 80 && accuracy >= 100 && totalRounds >= 30) {
            return "P";
        } else if (perfectPercentage >= 90 && totalRounds >= 20) {
            return "S";
        } else if (perfectPercentage >= 85 || accuracy >= 90) {
            return "A";
        } else if (perfectPercentage >= 70) {
            return "B";
        } else if (accuracy >= 60) {
            return "C";
        } else if (accuracy > 40) {
            return "Z";
        } else {
            return "LARPER";
        }
    }
}

function generateWrongChoices(trackArray, correctIndex) {
    if (difficulty === 0) { // choose completely random tracks
        const wrongArray = [];

        while (wrongArray.length < 2) {
            const randSong = trackArray[Math.floor(Math.random() * trackArray.length)];
            if (!wrongArray.includes(randSong) && chosenTrack.trackName !== randSong.trackName) {
                wrongArray.push(randSong);
            }
        }

        return wrongArray;
    } else { // choose random tracks in a 2-track radius around the correct one
        return findAdjacents(trackArray, correctIndex, 3);
    }
}

function rmTargetTrackAttributesFromElse(trackArray) {
    switch (mode) {
        case "location":
            for (let location of targetedTrack.location) {
                targetedAttribute = location;
                trackArray.forEach(removeTargetedAttribute);
            }
            break;
        case "motif":
            for (let motif of targetedTrack.motif) {
                targetedAttribute = motif;
                trackArray.forEach(removeTargetedAttribute);
            }
            break;
        default:
            break;
    }
}

// .forEach() function
function removeTargetedAttribute(track) {
    switch (mode) {
        case "location":
            if (track.location.includes(targetedAttribute)) {
                track.location.splice(track.location.indexOf(targetedAttribute), 1);
            }
            break;
        case "motif":
            if (track.motif.includes(targetedAttribute)) {
                track.motif.splice(track.motif.indexOf(targetedAttribute), 1);
            }
            break;
        default:
            break;
    }
}

// trackArray: array = the array to be operated on, filled with objects containing attributes identical to the parameter
// attribute: string = the object attribute type to be cleaned for repeats (location/motif)
function removeZeroAttributeTracks(trackArray, attributeType) {
    switch (attributeType) {
        case "location":
            return trackArray.filter(function(track) {
                return track.location.length > 0;
            })
        case "motif":
            return trackArray.filter(function(track) {
                return track.motif.length > 0;
            })
        default:
            return trackArray;
    }
}

function displayTextFeedback() {
    const promptElement = document.getElementById("prompt");
    promptElement.textContent = "Correct answers: ";
    promptElement.style.color = "white";

    for (let i = 0; i < chosenTrack.motif.length; i++) {
        const ans = document.createElement("span");
        ans.textContent = chosenTrack.motif[i];
        ans.style.color = "var(--accent-green)";
        promptElement.appendChild(ans);

        if (i < chosenTrack.motif.length - 1) {
            promptElement.innerHTML = promptElement.innerHTML + ", ";
        }
    }
}

function setPrompt(forcePrompt) {
    const promptElement = document.getElementById("prompt");

    if (forcePrompt) {
        promptElement.textContent = forcePrompt;
    } else {
        switch (mode) {
            case "trackName":
                promptElement.textContent = "What is the name of this track?";
                break;
            case "location":
                promptElement.textContent = "Where is this track used?"
                break;
            case "motif":
                promptElement.textContent = isTextEntry ? "Enter a motif used by this song:" : "Which motif does this song use?"
                break;
        }
    }
}

function updateProgress() {
    const progressElement = document.getElementById("progress");
    const currRoundElement = progressElement.firstElementChild

    currRoundElement.textContent = String(currentRound);
}