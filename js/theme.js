// Dark mode. Loaded in the page head, so a saved choice applies before anything is drawn.

function setTheme(theme)
{
    // Bootstrap and main.css both read this attribute
    document.documentElement.setAttribute('data-bs-theme', theme);
}

function toggleTheme()
{
    const isDark = document.documentElement.getAttribute('data-bs-theme') === 'dark';
    const theme = isDark ? 'light' : 'dark';

    setTheme(theme);

    try { localStorage.setItem('theme', theme); }
    catch(e) { /* the browser is blocking storage: the choice lasts until the page is reloaded */ }
}

(() => {
    let saved = null;

    try { saved = localStorage.getItem('theme'); }
    catch(e) { /* the browser is blocking storage: start in light mode */ }

    setTheme(saved === 'dark' ? 'dark' : 'light');
})();
