function themeSelection(theme) {
                                                  
                                                 
    if (typeof theme !== "string") {
        theme = document.querySelector('input[name="theme"]:checked')?.id || "dark-theme";
    }

                                       
    const radio = document.getElementById(theme);
    if (radio) {
        radio.checked = true;
    }

                                                   
    document.querySelectorAll('link[id$="-theme-styles"]').forEach(link => {
        link.disabled = link.id !== theme + "-styles";
    });
}

                                                   
themeSelection("dark-theme");