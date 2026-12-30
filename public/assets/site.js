// SPDX-License-Identifier: MIT
(() => {
  "use strict";
  document.documentElement.classList.add("js");
  const menu = document.querySelector("#menu");
  const links = document.querySelector("#links");
  function expand(open) {
    links.classList.toggle("open", open);
    menu.setAttribute("aria-expanded", String(open));
    if (open) links.querySelector("a").focus();
  }
  menu.hidden = false;
  menu.addEventListener("click", () => expand(!links.classList.contains("open")));
  links.addEventListener("click", () => expand(false));
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && links.classList.contains("open")) {
      expand(false);
      menu.focus();
    }
  });

  // install tabs (WAI-ARIA tabs pattern)
  const tabs = [...document.querySelectorAll('.tabs [role="tab"]')];
  function select(tab, focus) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute("aria-controls"));
      if (panel) {
        panel.setAttribute("role","tabpanel");
        panel.setAttribute("aria-labelledby",t.id);
        panel.tabIndex = 0;
        panel.hidden = !on;
      }
    });
    if (focus) tab.focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => select(t));
    t.addEventListener("keydown", (e) => {
      let j = null;
      if (e.key === "ArrowRight") j = (i + 1) % tabs.length;
      if (e.key === "ArrowLeft") j = (i - 1 + tabs.length) % tabs.length;
      if (e.key === "Home") j = 0;
      if (e.key === "End") j = tabs.length - 1;
      if (j !== null) { e.preventDefault(); select(tabs[j], true); }
    });
  });
  select(tabs[0]);
  // a Mac visitor lands on the macOS tab
  const plat = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || "";
  if (/mac/i.test(plat)) {
    const mac = document.getElementById("t-mac");
    if (mac) select(mac);
  }

  // copy buttons copy the commands, never the prompt glyphs
  document.querySelectorAll(".copy-code").forEach((btn) => {
    btn.setAttribute("aria-live", "polite");
    btn.addEventListener("click", async () => {
      const code = btn.parentElement.querySelector("code");
      const text = code.textContent.trim();
      const done = (label) => { btn.textContent = label; setTimeout(() => (btn.textContent = "Copy"), 1600); };
      try {
        await navigator.clipboard.writeText(text);
        done("Copied");
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        const sel = getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        done("Selected");
      }
    });
  });

})();

// Each level is a list of ordinary links until its keyboard controls exist.
(() => {
  const bar = document.querySelector(".guide-nav");
  const targets = document.querySelector(".targets");
  if (!bar || !targets) return;

  function enhance(nav, vertical) {
    const links = Array.from(nav.children);
    nav.setAttribute("role","tablist");
    if (vertical) nav.setAttribute("aria-orientation","vertical");
    for (const [i,link] of links.entries()) {
      const panel = document.querySelector(link.hash);
      link.setAttribute("role","tab");
      link.setAttribute("aria-controls",panel.id);
      panel.setAttribute("role","tabpanel");
      panel.setAttribute("aria-labelledby",link.id);
      panel.tabIndex = 0;
      link.addEventListener("keydown", e => {
        const keys = {
          [vertical ? "ArrowDown" : "ArrowRight"]:(i+1)%links.length,
          [vertical ? "ArrowUp" : "ArrowLeft"]:(i+links.length-1)%links.length,
          Home:0, End:links.length-1, " ":i
        };
        if (Object.hasOwn(keys,e.key)) {
          e.preventDefault();
          links[keys[e.key]].click();
        }
      });
    }
    return links;
  }
  const guides = enhance(bar,false);
  const routes = enhance(targets,true);
  function select(group, active) {
    for (const link of group) {
      const on = link === active;
      link.tabIndex = on ? 0 : -1;
      link.setAttribute("aria-selected", String(on));
      document.querySelector(link.hash).hidden = !on;
    }
  }
  function show(hash, navigate=false) {
    const route = routes.find(link => link.hash === hash);
    const guide = guides.find(link => link.hash === (route ? "#install" : hash));
    if (!guide) return;
    select(guides, guide);
    select(routes, route || routes[0]);
    if (navigate) {
      if (location.hash !== hash) history.pushState(null, "", hash);
      (route || guide).focus({preventScroll:true});
    }
    if (navigate && route) route.scrollIntoView({block:"nearest"});
    else bar.scrollIntoView({block:"start"});
  }
  document.addEventListener("click", e => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const link = e.target.closest('a[href^="#"]');
    if (!link || ![...guides,...routes].some(a => a.hash === link.hash)) return;
    e.preventDefault();
    show(link.hash,true);
  });
  select(guides,guides[0]);
  select(routes,routes[0]);
  const sync = () => show(location.hash);
  sync();
  window.addEventListener("hashchange",sync);
  window.addEventListener("load",() => requestAnimationFrame(sync),{once:true});
})();
