// Shared by the server layout (boot script) and the client theme hook.
export const THEME_KEY = "bhangari-theme";

/**
 * Runs in <head> before first paint so the page never flashes the wrong theme.
 * Uses the saved choice, otherwise the device setting.
 */
export const THEME_BOOT_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}var d=document.documentElement;d.classList.toggle("dark",t==="dark");d.style.colorScheme=t}catch(e){}})();`;
