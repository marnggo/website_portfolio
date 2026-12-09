/**
 * Runs inline in <head>, before React, so the loader's percentage tracks the real download from the first frame:
 * the page's scripts and stylesheets (by their Resource Timing entries), its eager images, the fonts and the
 * window's load event. It draws the loader's line across the hero's horizon as the share grows, with the count riding
 * its tip, then sets `window.__loadDone` and fires "load-done" for <Loading> to play the hand-off. Plain ES5 in a
 * string: it must run before any bundle.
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
    var pct = document.querySelector("[data-pct]"), bar = document.querySelector("[data-bar]");
    if (!pct || !bar) { if (document.readyState !== "complete") requestAnimationFrame(tick); return; }
    var box = pct.parentNode, root = box.parentNode;
    // Sit on the hero's own horizon, which moves once its statement is fitted, so the hand-off has no jump.
    var hz = document.querySelector(".ph-hero > svg");
    if (hz) { var r = hz.getBoundingClientRect(), y = r.top + r.height / 2 + "px"; bar.style.top = y; box.style.top = y; }
    // Eased toward the real share and never past it: quick when everything is cached, never ahead of the download.
    var t = real() * 100;
    shown = Math.max(shown, Math.min(t, shown + Math.max(0.5, (t - shown) * 0.15)));
    var v = Math.floor(shown);
    pct.textContent = String(v);
    bar.style.scale = shown / 100 + " 1";
    box.style.left = "min(calc(" + shown + "% + 10px), calc(100% - 3em))";
    root.setAttribute("aria-valuenow", String(v));
    if (shown >= 100) { w.__loadDone = true; w.dispatchEvent(new Event("load-done")); return; }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();`;
