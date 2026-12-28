const chapterToUnlistedNum = new Map([
    [1, 3],
    [2, 5],
    [3, 5],
    [4, 14],
    [5, 7]
])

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