let darkMode = localStorage.getItem("dark-mode"); //it will give u an output of "active" or "inactive"

function enableDarkMode() {
    document.body.classList.add("dark-mode");
    localStorage.setItem("dark-mode", "active");
}

function disableDarkMode() {
    document.body.classList.remove("dark-mode");
    localStorage.setItem("dark-mode", "inactive");
}

if (darkMode === "active") {
    enableDarkMode();
}

let themeSwitch = document.querySelector("#theme-switch");
themeSwitch.addEventListener("click", () => {
    darkMode = localStorage.getItem("dark-mode");
    darkMode !== "active" ? enableDarkMode() : disableDarkMode();
});

