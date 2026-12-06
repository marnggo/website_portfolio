/**
 * Runs inline in <head>, before React, so the loader's percentage tracks the real download from the first frame:
 * the page's scripts and stylesheets (by their Resource Timing entries), its eager images, the fonts and the
 * window's load event. It drives the counter and the line itself, then sets `window.__loadDone` and fires
 * "load-done" for <Loading> to play the hand-off. Plain ES5 in a string: it must run before any bundle.
 */
export const LOAD_PROGRESS = `(function () {
  if (location.pathname !== "/") return;
  var w = window, shown = 0, start = Date.now();
  try { performance.setResourceTimingBufferSize(1000); } catch (e) {}
  function real() {
    if (Date.now() - start > 10000) return 1; // a hung request must not lock the site behind the loader
    var got = {}, ents = performance.getEntriesByType("resource");
    for (var i = 0; i < ents.length; i++) got[ents[i].name] = 1;
    var els = document.querySelectorAll("script[src]:not([nomodule]), link[rel=stylesheet], img"), total = 2, done = 0;
    for (var j = 0; j < els.length; j++) {
      var el = els[j];
      if (el.tagName === "IMG") {
        if (el.loading === "lazy") continue;
        total++; if (el.complete) done++;
      } else { total++; if (got[el.src || el.href]) done++; }
    }
    if (document.fonts && document.fonts.status === "loaded") done++;
    if (document.readyState === "complete") done++;
    return done / total;
  }
  function tick() {
    var pct = document.querySelector("[data-pct]");
    if (!pct) { if (document.readyState !== "complete") requestAnimationFrame(tick); return; }
    var r = real() * 100;
    // Eased toward the real share and never past it, so it reads smoothly but never claims more than has loaded.
    shown = Math.max(shown, Math.min(r, shown + Math.max(0.6, (r - shown) * 0.12)));
    var v = Math.floor(shown);
    pct.textContent = v + "%";
    var bar = pct.parentNode;
    bar.setAttribute("aria-valuenow", String(v));
    var grow = bar.querySelector("[data-grow]");
    if (grow) grow.style.transform = "scaleX(" + shown / 100 + ")";
    if (shown >= 100) { w.__loadDone = true; w.dispatchEvent(new Event("load-done")); return; }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();`;
