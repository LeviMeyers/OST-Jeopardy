let localPlayer;

// runs on page load (mostly eventListener assignments)
function onLoad() {
    localPlayer = document.querySelector("audio");
    const nextButton = document.querySelector(".game button.next");

    const modeInputs = document.getElementsByTagName("form").item(1)
        .getElementsByTagName("input");
    for (const input of modeInputs) {
        input.addEventListener("click", checkModesCompatible);
    }

    const textAreas = document.getElementsByTagName("textarea");
    for (const input of textAreas) {
        input.addEventListener("input", function() {
            this.style.height = "1em";
            this.style.height = this.scrollHeight - 20 + "px";
        })
        input.addEventListener("keydown", event => {
            if (event.key === "Enter") {
                event.preventDefault();

                if (input.parentElement.id === "gameTextEntry") {
                    input.nextElementSibling.click();
                    input.nextElementSibling.focus();
                }
            }
        })
    }

    document.addEventListener("keydown", event => {
        if (event.key === "Enter" && !(nextButton.hidden)) {
            event.preventDefault();
            nextButton.click();
        }
    });

    document.getElementById("rounds").addEventListener("blur", function() {
        if (this.value < 1) {
            this.value = 1;
        } if (this.value > 999) {
            this.value = 999;
        }
    })

    console.log("DONT LOOK AT THIS!! ITS FOR TESTING!!!!")
}
document.addEventListener("DOMContentLoaded", onLoad);

let youtubeEmbed;
function constructYTEmbed() {
    window.YT.ready(function() {
        youtubeEmbed = new YT.Player("player", {
            height: "10",
            width: "10",
            videoId: "P3CNlbAbKbE",
            playerVars: {
                controls: 0,
                disablekb: 1,
                playsinline: 1,
                enablejsapi: 1,
                origin: "https://levimeyers.github.io"
            },
            events: {
                "onStateChange": onYoutubeEmbedStateChange
            }
        });
    });
}

function onYoutubeEmbedStateChange(event) {
    const currentEmbedControl = document.querySelector(".infoDiv div span");

    // https://developers.google.com/youtube/iframe_api_reference#Events
    if (event.data === 0) {
        playerIconToggle(currentEmbedControl);
    }
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function maintainChecklist(checklistId, currentCheckbox) {
    const checklist = document.getElementById(checklistId)
        .getElementsByTagName("input");

    let checkedItems = 0;

    for (const input of checklist) {
        if (input.checked) {
            checkedItems++;
        }
    }

    if (checkedItems < 1) { // if this is the last checked item in the list
        currentCheckbox.checked = true; // keep it checked
    }
}

function checkModesCompatible() {
    const textEntry = document.querySelector("input[value=textEntry]")
    const location = document.querySelector("input[value=location]")
    const motif = document.querySelector("input[value=motif]")
    const trackName = document.querySelector("input[value=trackName]")
    const difficultyDiv = document.getElementById("diffWrapper");
    const allTracks = document.getElementById("fullTrackToggle");
    const roundSelector = document.getElementById("custRounds");

    if (textEntry.checked) {
        location.disabled = true;

        if (location.checked) {
            trackName.checked = true;
        }
    } else {
        location.disabled = false;
    }

    if (motif.checked || textEntry.checked) {
        difficultyDiv.hidden = true;
    } else {
        difficultyDiv.hidden = false;
    }

    roundSelector.hidden = allTracks.checked;
}

// button: this
// increment: bool = true if increasing number, false if decreasing
// step: number = how much to increment/decrement by
// floor: number = minimum value
// ceiling: number = maximum value
function numController(button, increment, step, floor, ceiling) {
    if (increment) {
        const numberElement = button.previousElementSibling;
        const number = Number(numberElement.value);

        if ((number + step) <= ceiling) {
            modifyNum(numberElement, (number + step));
        }
    } else {
        const numberElement = button.nextElementSibling;
        const number = Number(numberElement.value);

        if ((number - step) >= floor) {
            modifyNum(numberElement, (number - step));
        }
    }
}

function modifyNum(numElement, newValue) {
    numElement.classList.remove("nudgeAnim");
    void numElement.offsetWidth;

    numElement.value = newValue;

    numElement.classList.add("nudgeAnim");
}

async function toggleNameReveal(togglePrompt) {
    const trackHeader = document.querySelector(".infoDiv h1");
    const prompt = document.querySelector(".infoDiv p");

    if (togglePrompt) {
        prompt.hidden = !prompt.hidden;
    }
    await sleep(150);
    trackHeader.hidden = !trackHeader.hidden;
}

function playerIconToggle(customPlayer) {
    const icon = customPlayer.firstElementChild;
    if (icon.classList.contains("fa-play")) {
        icon.classList.replace("fa-play", "fa-pause");
    } else {
        icon.classList.replace("fa-pause", "fa-play");
    }
}

let prevEmbed;

// source: string = "youtube", "bandcamp", "local". any other string will just delete previous embed
// id: string/number = youtube video ID, bandcamp track ID, or ogg name
// game: string = only applicable if calling as ogg. should match a directory under music/
function setEmbedPlayer(source, id, game) {
    const playerDiv = document.querySelector(".infoDiv div");

    prevEmbed = document.querySelector(".infoDiv div *");  // stop + remove previous embed
    if (!(prevEmbed == null)) {
        prevEmbed.remove();
    }
    youtubeEmbed.stopVideo();
    localPlayer.pause();

    const playControl = document.createElement("span"); // construct custom player
    playControl.className = "customPlayer";
    playControl.addEventListener("click", () => playerIconToggle(playControl));
    const controlIcon = document.createElement("i");
    controlIcon.classList.add("fa-solid");
    controlIcon.classList.add("fa-play");
    playControl.appendChild(controlIcon);

    switch(source) {
        case "bandcamp":
            const embed = document.createElement("iframe");
            embed.className = "embedPlayer";
            embed.src = "https://bandcamp.com/EmbeddedPlayer/size=small/bgcol=333333/linkcol=4ec5ec/artwork=none/track=" +
                id + "/transparent=true/";

            playerDiv.appendChild(embed);
            break;

        case "youtube":
            youtubeEmbed.cueVideoById(id);

            playControl.addEventListener("click", () => {
                // https://developers.google.com/youtube/iframe_api_reference#Playback_status
                if (youtubeEmbed.getPlayerState() === 1) {
                    youtubeEmbed.pauseVideo();
                } else {
                    youtubeEmbed.playVideo();
                }
            });

            playerDiv.appendChild(playControl);
            break;

        case "local":
            if (id.includes(".ogg") || id.includes(".mp3") || id.includes(".wav")) {
                localPlayer.src = "music/" + game + "/" + id;
            } else {
                localPlayer.src = "music/" + game + "/" + id + ".ogg";
            }

            playControl.addEventListener("click", () => {
                if (localPlayer.paused) {
                    localPlayer.play();
                } else {
                    localPlayer.pause();
                }
            });

            playerDiv.appendChild(playControl);
            break;
    }
}

async function cooldown(element, cooldownMs) {
    element.disabled = true;
    await sleep(cooldownMs);
    element.disabled = false;
}

// divID: string
// value: string
function addPopupValue(divID, value) {
    const div = document.getElementById(divID);
    const popup = div.appendChild(document.createElement("p"));
    popup.textContent = value;

    setTimeout(async function() {
        popup.hidden = true;
        await sleep(500);
        popup.remove();
    }, 5000);
}

// elements: array/list/whatever of HTML elements
function addKeyInputToList(elements) {
    for (let i = 1; i <= elements.length; i++) {
        const item = elements[i - 1];

        document.addEventListener("keydown", event => {
            if (event.key === "" + i) {
                item.click();
            }
        })
    }
}

// array: array
// index: number = index of item to search around
// radius: number = radius to be searched
function findAdjacents(array, index, radius) {
    let adjacents;
    const itemAtIndex = array[index];

    if (index < radius) { // if item is too close to start of array
        adjacents = array.slice(0, radius * 2 + 1);
    } else if (index > array.length - (radius + 1)) { // if item is too close to end of array
        adjacents = array.slice(array.length - (radius * 2 + 1), array.length);
    } else {
        adjacents = array.slice(index - radius, index + radius + 1);
    }

    adjacents.splice(adjacents.indexOf(itemAtIndex), 1); // remove original item at index
    return adjacents;
}
// returns an array of size radius * 2

function normalizeString(string) {
    let str = string;

    if (str.includes(".ogg")
        || str.includes(".mp3")
        || str.includes(".wav")) {
        str = str.substring(0, string.length - 4);
    }

    str = str.replaceAll("_", " ");

    str = str.split("").filter(char => {
        return /[a-zA-Z0-9 ]/.test(char);
    }).join("");

    return str.toUpperCase();
}

async function transitionStart() {
    const transitionElement = document.getElementById("transition");

    transitionElement.style.display = null;
    await sleep(1);
    transitionElement.style.minWidth = "200vw";
    transitionStarted = true;
    await sleep(1400);
}

async function transitionEnd() {
    const transitionElement = document.getElementById("transition");

    transitionElement.style.transform = "translate(200vw)";
    transitionStarted = false;
    await sleep(1000);

    transitionElement.style.display = "none";
    transitionElement.style.transform = null;
    transitionElement.style.minWidth = null;
}

async function accumNumber(numElement, target) {
    const fastIncrement = 41;
    const slowdownPoint = 200;
    const slopeIntersection = 54; // raise to have smoother easing

    let currentVal = Number(numElement.textContent);
    let distFromTarget = target - currentVal;

    let i = 0;
    while (currentVal < target) {
        if (currentVal < (target - slowdownPoint)) {
            numElement.textContent = currentVal + fastIncrement;
            await sleep(1);

            distFromTarget = target - Number(numElement.textContent);
        } else {
            numElement.textContent = currentVal + 1;
            await sleep(1.1 ** (i -(distFromTarget - slopeIntersection)) + 1);

            i++;
        }

        currentVal = Number(numElement.textContent);
    }
}