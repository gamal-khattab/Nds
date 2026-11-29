export const themeStorageKey = "nds-theme";

/** Runs before first paint so the stored or system theme never flashes. */
export const themeScript = `(function(){var t=null;try{t=localStorage.getItem("${themeStorageKey}")}catch(e){}if(t!=="dark"&&t!=="light")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t})()`;
