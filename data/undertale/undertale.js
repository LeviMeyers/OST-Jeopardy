function utAnniversaryTracks() {
    const anniversaryTracks = document.getElementById("anniversaryTracksToggle");

    if (anniversaryTracks.checked) {
        sections = ["anniversary"];
    }
}

// activate: bool
function mysteryman(activate) {
    if (chosenTrack.trackName === "Gaster's Theme" && activate) {
        document.querySelector(".game").style.filter = "grayscale(1)";
    } else {
        document.querySelector(".game").style.filter = "grayscale(0)";
    }
}