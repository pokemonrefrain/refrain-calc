function themeSelection(theme) {
    // If called by clicking a theme radio button,
    // use whichever theme is currently selected.
    if (typeof theme !== "string") {
        theme = document.querySelector('input[name="theme"]:checked')?.id || "dark-theme";
    }

    // Select the correct radio button.
    const radio = document.getElementById(theme);
    if (radio) {
        radio.checked = true;
    }

    // Disable every theme except the selected one.
    document.querySelectorAll('link[id$="-theme-styles"]').forEach(link => {
        link.disabled = link.id !== theme + "-styles";
    });
}

// ALWAYS start with Dark Mode when the page opens.
themeSelection("dark-theme");