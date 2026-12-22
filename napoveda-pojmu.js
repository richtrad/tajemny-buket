window.RevaNapovedaPojmu = function(entries, storageKey) {
  "use strict";
  const terms = new Map(), tips = new Map(), readings = new Map();
  for (const [name, forms, meaning, hint, stableId] of entries) {
    const id = stableId || name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replaceAll(" ", "-");
    const entry = {id, name, meaning, hint};
    if (typeof meaning==="function") Object.defineProperty(entry,"meaning",{get:meaning,enumerable:true});
    for (const form of [name, ...forms.split("|").filter(Boolean)]) terms.set(form.toLocaleLowerCase("cs"), entry);
  }
  const alphabet = [...new Set(terms.values())].sort((a, b) => a.name.localeCompare(b.name, "cs"));
  const changes = new EventTarget();
  const alternatives = [...terms.keys()].sort((a, b) => b.length - a.length)
    .map(form => form.replaceAll(" ", "\\s+"));
  const pattern = new RegExp("(?<![\\p{L}\\p{M}\\p{N}_])(?:" + alternatives.join("|") + ")(?![\\p{L}\\p{M}\\p{N}_])", "giu");
  const skip = "h1, h2, h3, h4, h5, h6, [role=heading], .wall-target, button, a, select, option, input, textarea, summary, canvas, svg, kbd, script, style, [aria-hidden=true], [role=tooltip], [data-gloss], [data-gloss-skip]";
  let seen = new Set();
  function savedEntries(raw) {
    try {
      const ids = JSON.parse(raw || "[]");
      return new Set(Array.isArray(ids) ? ids : []);
    } catch {
      return new Set();
    }
  }
  try { if (storageKey) seen = savedEntries(localStorage.getItem(storageKey)); } catch {}

  function saveSeen() {
    if (!storageKey) return;
    try {
      const saved = savedEntries(localStorage.getItem(storageKey));
      for (const id of saved) seen.add(id);
      if (seen.size > saved.size) localStorage.setItem(storageKey, JSON.stringify([...seen]));
    } catch {}
  }
  function discover(word) {
    const id = word.dataset.gloss;
    if (seen.has(id) || word.closest("[data-gloss-sample]")) return false;
    seen.add(id);
    word.classList.add("gloss-first");
    setTimeout(() => word.classList.remove("gloss-first"), 900);
    return true;
  }
  function publishDiscoveries() {
    saveSeen();
    changes.dispatchEvent(new Event("change"));
  }

  function currentDialog() {
    return document.activeElement?.closest("dialog[open]") || [...document.querySelectorAll("dialog[open]")].at(-1) || null;
  }
  const visibility = new IntersectionObserver(entries => {
    const dialog = currentDialog();
    let changed = false;
    for (const {target, intersectionRect} of entries) {
      const id = target.dataset.gloss;
      if (!target.isConnected || seen.has(id) || target.closest("[data-gloss-sample]")) { visibility.unobserve(target); continue; }
      if (!intersectionRect.width || !intersectionRect.height || target.closest("dialog") !== dialog) continue;
      if (discover(target)) changed = true;
      visibility.unobserve(target);
    }
    if (changed) publishDiscoveries();
  });
  window.addEventListener("storage", event => {
    if (!storageKey || event.key !== storageKey || !event.newValue) return;
    try {
      const previous = seen.size, incoming = savedEntries(event.newValue);
      for (const id of incoming) seen.add(id);
      if (seen.size > incoming.size) saveSeen();
      if (seen.size > previous) changes.dispatchEvent(new Event("change"));
    } catch {}
  });

  const trigger = "[data-gloss], button[data-reading-tip]";
  let anchor = null, tip = null, pinned = false, leaveTimer, frame = 0;
  const tipSize = new ResizeObserver(position);
  function hide() {
    clearTimeout(leaveTimer);
    tipSize.disconnect();
    pinned = false;
    anchor?.setAttribute("aria-expanded", "false");
    if (tip) {
      if (tip.hidePopover && tip.matches(":popover-open")) tip.hidePopover();
      tip.hidden = true;
    }
    anchor = tip = null;
  }
  function refreshReading() {
    const reading = readings.get(anchor?.dataset.gloss);
    if (!reading) return;
    let line = tip.querySelector(".gloss-reading");
    if (!line) {
      line = document.createElement("span");
      line.className = "gloss-reading";
      tip.firstElementChild.after(line);
    }
    renderReading(line, (reading.preview || reading.read)());
  }
  function renderReading(line, value) {
    if (typeof value === "string") {
      if (line.textContent !== value) line.textContent = value;
      return;
    }
    if (!line.firstElementChild) {
      const metrics = document.createElement("span");
      metrics.className = "gloss-metrics";
      for (const [label] of value.metrics) {
        const cell = document.createElement("span");
        cell.append(label, document.createElement("b"));
        metrics.append(cell);
      }
      const note = document.createElement("span");
      note.className = "gloss-comparison";
      line.append(document.createElement("span"), metrics, note, document.createElement("span"));
    }
    const [summary, metrics, note, details] = line.children;
    if (summary.textContent !== value.summary) summary.textContent = value.summary;
    value.metrics.forEach(([, amount], index) => {
      const number = metrics.children[index].lastElementChild;
      if (number.textContent === amount) return;
      number.textContent = amount;
      number.classList.toggle("loss", amount.startsWith("−"));
    });
    if (note.textContent !== value.note) note.textContent = value.note;
    if (details.textContent !== value.details) details.textContent = value.details;
  }
  function position() {
    if (!anchor) return;
    if (!anchor.isConnected || !anchor.getClientRects().length || anchor.closest("dialog") !== currentDialog()) { hide(); return; }
    const word = anchor.getBoundingClientRect();
    if (anchor.dataset.readingTip) {
      // Keep the % accessible even when the arithmetic needs its own scroll area.
      const room = Math.max(word.top, innerHeight - word.bottom) - 14;
      tip.style.maxHeight = Math.floor(Math.max(100,room)) + "px";
    }
    const box = tip.getBoundingClientRect();
    const left = Math.min(innerWidth - box.width - 8, word.left + (word.width - box.width) / 2);
    const top = word.top - box.height - 5;
    tip.style.left = Math.round(Math.max(8, left)) + "px";
    tip.style.top = Math.round(top >= 8 ? top : Math.max(8, Math.min(innerHeight - box.height - 8, word.bottom + 5))) + "px";
  }
  function show(word) {
    if (!word || word.classList.contains("gloss-pending") || word.closest("dialog") !== currentDialog()) return false;
    // Calculation buttons share hover, pinning and dismissal, but aren't dictionary entries.
    const calculation = word.dataset.readingTip;
    if (!calculation && discover(word)) publishDiscoveries();
    if (word === anchor) return true;
    hide();
    tip = calculation ? document.getElementById(calculation) : tips.get(word.dataset.gloss);
    if (!tip) return false;
    anchor = word;
    if (!calculation) {
      const reading = readings.get(word.dataset.gloss);
      tip.querySelector(".gloss-meaning").hidden = !!reading && !reading.preview && !!word.closest("[data-gloss-reading-only]");
      const host = word.closest("dialog") || document.body;
      if (tip.parentElement !== host) host.append(tip);
    }
    word.setAttribute("aria-expanded", "true");
    refreshReading();
    tip.hidden = false;
    tip.showPopover?.();
    if (calculation) tip.scrollTop = 0;
    position();
    tipSize.observe(tip);
    return true;
  }
  function toggle(word) {
    if (pinned && word === anchor) hide();
    else if (show(word)) pinned = true;
  }
  function leave() {
    clearTimeout(leaveTimer);
    leaveTimer = setTimeout(() => {
      if (!pinned && !anchor?.matches(":hover, :focus") && !tip?.matches(":hover, :focus-within")) hide();
    }, 240);
  }
  function release(word) {
    word.classList.remove("gloss-pending");
    word.tabIndex = 0;
    if (!seen.has(word.dataset.gloss)) visibility.observe(word);
  }
  function refreshScreen() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const dialog = currentDialog();
      if (anchor && (!anchor.isConnected || anchor.closest("dialog") !== dialog)) hide();
      visibility.disconnect();
      for (const word of (dialog || document).querySelectorAll("[data-gloss]:not(.gloss-pending)")) {
        if (word.closest("dialog") === dialog && !seen.has(word.dataset.gloss)) visibility.observe(word);
      }
    });
  }
  // The hover card and the full glossary entry use the same source of data.
  function detailButton(entry) {
    const reading = readings.get(entry.id);
    if (!reading?.open) return null;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "gloss-percent";
    button.title = "Slovník · " + entry.name + " a výpočty";
    button.setAttribute("aria-label", button.title);
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-controls", "glossaryEntry");
    button.addEventListener("click", () => {
      const source = tip?.contains(button) ? anchor : button;
      hide();
      const line = document.createElement("div");
      line.className = "gloss-reading";
      renderReading(line, reading.read());
      reading.open(entry, line, source);
    });
    return button;
  }
  function wordNode(match, entry, pending) {
    const {id, name, meaning, hint} = entry;
    if (!tips.has(id)) {
      const bubble = document.createElement("div");
      const action = detailButton(entry);
      bubble.id = "gloss-tip-" + id;
      bubble.setAttribute("role", action ? "dialog" : "tooltip");
      if (action) bubble.setAttribute("aria-label", name);
      bubble.setAttribute("popover", "manual");
      bubble.className = "gloss-hint";
      bubble.hidden = true;
      const heading = document.createElement("strong");
      heading.textContent = name;
      const definition = document.createElement("span");
      definition.className = "gloss-meaning";
      definition.textContent = action ? hint : meaning;
      bubble.append(heading, definition);
      if (action) bubble.append(action);
      document.body.append(bubble);
      tips.set(id, bubble);
    }
    const word = document.createElement("span");
    word.className = "gloss-term";
    word.dataset.gloss = id;
    word.setAttribute("role", "button");
    word.setAttribute("aria-expanded", "false");
    word.setAttribute("aria-controls", tips.get(id).id);
    if (readings.get(id)?.open) word.setAttribute("aria-haspopup", "dialog");
    else word.setAttribute("aria-describedby", tips.get(id).id);
    word.textContent = match;
    if (pending) word.classList.add("gloss-pending");
    else release(word);
    return word;
  }
  function mark(root, pending = false, accept = null) {
    if (!root) return;
    if (anchor && !anchor.isConnected) hide();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [], emphasis = [], linked = new Map();
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.data.trim() || node.parentElement.closest(skip)) continue;
      const story = node.parentElement.closest(".vine-story");
      const scope = story || node.parentElement.closest(".reva-game p");
      if (scope && !linked.has(scope)) {
        linked.set(scope, new Set([...scope.querySelectorAll("[data-gloss]")].map(word => word.dataset.gloss)));
      }
      // Give a highlighted term first choice without rearranging the prose.
      const priority = story && node.parentElement.closest("strong, em");
      (priority ? emphasis : nodes).push({node, scope});
    }
    for (const {node, scope} of emphasis.concat(nodes)) {
      const used = linked.get(scope);
      const pieces = [];
      let offset = 0;
      for (const match of node.data.matchAll(pattern)) {
        const key = match[0].toLocaleLowerCase("cs").replace(/\s+/gu, " ");
        const entry = terms.get(key);
        if (used?.has(entry.id) || (accept && !accept(entry.id))) continue;
        used?.add(entry.id);
        pieces.push(node.data.slice(offset, match.index), wordNode(match[0], entry, pending));
        offset = match.index + match[0].length;
      }
      if (pieces.length) node.replaceWith(...pieces, node.data.slice(offset));
    }
  }
  // Each inflected form belongs to the same entry. Keep a single hint per
  // paragraph and never repeat that entry elsewhere on the same card.
  function markProse(paragraphs) {
    const linked = new Set();
    for (const paragraph of paragraphs) {
      const existing = paragraph.querySelector("[data-gloss]");
      if (existing) {
        linked.add(existing.dataset.gloss);
        continue;
      }
      let available = true;
      mark(paragraph, false, id => {
        if (!available || linked.has(id)) return false;
        linked.add(id);
        available = false;
        return true;
      });
    }
  }
  function setText(element, text) {
    if (element.dataset.glossText === text) return;
    element.textContent = text;
    element.dataset.glossText = text;
    mark(element);
  }

  // Opening a dialog under a stationary mouse must not cover the new content.
  document.addEventListener("pointermove", event => {
    if (pinned || event.target === anchor) return;
    const word = event.target.closest?.(trigger);
    if (word) show(word);
  });
  document.addEventListener("pointerover", event => {
    if (tip?.contains(event.target)) clearTimeout(leaveTimer);
  });
  document.addEventListener("pointerout", event => {
    if (anchor?.contains(event.target) || tip?.contains(event.target)) leave();
  });
  document.addEventListener("focusin", event => {
    const word = event.target.closest(trigger);
    if (word) show(word);
    else if (pinned && !tip.contains(event.target)) hide();
  });
  document.addEventListener("focusout", event => {
    if (event.target === anchor || tip?.contains(event.target)) leave();
  });
  document.addEventListener("click", event => {
    const word = event.target.closest?.(trigger);
    if (word) toggle(word);
    else if (pinned && !tip.contains(event.target)) hide();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && tip) {
      event.preventDefault();
      if (tip.contains(event.target)) anchor.focus({preventScroll:true});
      hide();
      return;
    }
    if (event.key === "Tab" && tip) {
      const action = tip.querySelector(".gloss-percent");
      if (action && event.target === anchor && !event.shiftKey) {
        event.preventDefault();
        action.focus({preventScroll:true});
        return;
      }
      if (action && event.target === action) {
        anchor.focus({preventScroll:true});
        if (event.shiftKey) event.preventDefault();
        else hide();
        return;
      }
    }
    const word = event.target.closest?.("[data-gloss]");
    if (word && (event.key === "Enter" || event.key === " ") && !event.isComposing && !event.ctrlKey && !event.altKey && !event.metaKey) {
      event.preventDefault();
      if (!event.repeat) toggle(word);
    }
  }, true);
  document.addEventListener("toggle", event => {
    if (event.target.matches("dialog, details")) refreshScreen();
  }, true);
  document.addEventListener("close", event => { if (event.target.matches("dialog")) refreshScreen(); }, true);
  document.addEventListener("scroll", position, true);
  window.addEventListener("resize", position);

  return {
    mark, markProse, release, setText, refreshScreen, hide, refreshReading, changes, detailButton,
    list(all = false) { return all ? alphabet : alphabet.filter(entry => seen.has(entry.id)); },
    // The named link in a find is an explicit visit to this single entry.
    visit(id) {
      if (!seen.has(id) && alphabet.some(entry => entry.id === id)) {
        seen.add(id);
        publishDiscoveries();
      }
    },
    setReading(id, read, options = {}) { readings.set(id, {read, ...options}); }
  };
};
