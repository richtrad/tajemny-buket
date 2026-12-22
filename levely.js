(() => {
  "use strict";
  const gallery=document.querySelector(".wall-gallery");
  const layout=document.querySelector(".plan-layout");
  const pages=Array.from(layout.querySelectorAll(".wall-spread"));
  const overview=document.getElementById("tabulka");
  const viewer=document.querySelector(".map-viewer");
  let currentPage=null;
  let shownAddress="";
  const maskSelection=new Set(["wood","seam","blocked"]);

  function focusAt(element,focus,block="start") {
    if (focus) {
      if (!element.matches("a, button, summary, [tabindex]")) element.tabIndex=-1;
      element.focus({preventScroll:true});
    }
    element.scrollIntoView({block});
  }

  function showTrait(panel,type) {
    const select=panel.querySelector("select");
    if (!select) return;
    const options=Array.from(select.options);
    const option=options.find(item=>item.value===type) || options.find(item=>item.defaultSelected) || options[0];
    select.value=option.value;
    for (const result of panel.querySelectorAll("[data-choice]")) result.hidden=result.dataset.choice!==option.value;
  }

  function paintMasks(panel) {
    const level=Number(panel.closest(".wall-spread").dataset.level);
    const surface=window.RevaPovrch.get(level);
    const canvas=panel.querySelector("canvas"), ctx=canvas.getContext("2d");
    const colors={wood:[255,190,75,224],seam:[95,232,222,225],blocked:[225,99,145,112]};
    for (const input of panel.querySelectorAll("[data-mask]")) input.checked=maskSelection.has(input.dataset.mask);
    const pixels=ctx.createImageData(surface.width,surface.height);
    for (let y=0;y<surface.height;y++) for (let x=0;x<surface.width;x++) {
      const kind=surface.at(x,y);
      if (!maskSelection.has(kind)) continue;
      const offset=4*(y*surface.width+x);
      pixels.data.set(colors[kind],offset);
      if (kind==="blocked" && (x+y)%7<2) pixels.data[offset+3]=192;
    }
    ctx.putImageData(pixels,0,0);
  }

  function showLocation(focus=false) {
    const address=new URL(location.href);
    const target=document.getElementById(address.hash.slice(1));
    currentPage=target?.closest(".wall-spread") || null;
    gallery.hidden=!!currentPage;
    layout.hidden=!currentPage;
    for (const page of pages) page.hidden=page!==currentPage;
    shownAddress=address.href;

    if (!currentPage) {
      if (target===overview) {
        overview.open=true;
        focusAt(overview.querySelector("summary"),focus);
      } else if (target?.matches(".wall-card")) {
        focusAt(target.querySelector(".wall-card-cover"),focus,"center");
      } else if (target?.matches(".gallery-chapter")) {
        focusAt(target.querySelector("h2"),focus);
      } else if (focus || target===gallery) {
        focusAt(document.querySelector("main h1"),focus);
      }
      return;
    }

    const type=address.searchParams.get("primes");
    const inherited=currentPage.querySelector('[data-panel="inherit"]');
    const valid=type && Array.from(inherited.querySelectorAll("option")).some(option=>option.value===type);
    let panel=target.closest("[data-panel]") || currentPage.querySelector('[data-panel="map"]');
    // Older links address the wine section with the cutting in the query string.
    if (valid && (target===currentPage || target.id==="vina-"+currentPage.dataset.level)) panel=inherited;
    for (const section of currentPage.querySelectorAll("[data-panel]")) section.hidden=section!==panel;
    const wallLink=panel.dataset.panel==="masks"?"#masky-":"#zed-";
    for (const link of currentPage.querySelectorAll("[data-neighbor]")) link.href=wallLink+link.dataset.neighbor;
    for (const link of layout.querySelectorAll("[data-wall-link]")) {
      link.href=wallLink+link.dataset.wallLink;
      if (link.dataset.wallLink===currentPage.dataset.level) link.setAttribute("aria-current","location");
      else link.removeAttribute("aria-current");
    }
    for (const link of currentPage.querySelectorAll("[data-tab]")) {
      if (link.dataset.tab===panel.dataset.panel) link.setAttribute("aria-current","page");
      else link.removeAttribute("aria-current");
    }
    if (panel===inherited) showTrait(inherited,type);
    if (panel.dataset.panel==="masks") paintMasks(panel);

    const example=target.closest(".field-example");
    if (target.matches("details.secret-wine,details.transfer")) target.open=true;
    if (target.matches("details.optional-harvest")) {
      target.open=true;
      focusAt(target.querySelector("summary"),focus);
    } else if (example) {
      example.querySelector("details").open=true;
      focusAt(target,focus);
    } else {
      if (focus) currentPage.querySelector(".wall-heading h2").focus({preventScroll:true});
      currentPage.scrollIntoView({block:"start"});
    }
  }

  function markFind(number) {
    if (!currentPage) return;
    const row=Array.from(currentPage.querySelectorAll(".find-row")).find(item=>item.dataset.pin===number);
    const selected=row?.getAttribute("aria-pressed")==="false" ? number : null;
    for (const area of [currentPage,viewer]) {
      for (const pin of area.querySelectorAll("[data-pin]")) pin.setAttribute("aria-pressed",String(pin.dataset.pin===selected));
      area.querySelector("[data-map-label]").textContent=selected?number+". "+row.dataset.label:"Celá odkrytá mapa";
    }
  }

  document.addEventListener("toggle",event=>{
    if (!event.target.matches("details.minor-finds")) return;
    const panel=event.target.closest("[data-panel]");
    for (const pin of panel.querySelectorAll("[data-minor]")) pin.hidden=!event.target.open;
  },true);

  function enlarge(figure) {
    const stage=figure.querySelector(".map-stage").cloneNode(true);
    const image=stage.querySelector("img");
    stage.querySelector("a").replaceWith(image);
    viewer.querySelector(".enlarged-map").replaceChildren(stage);
    viewer.querySelector("h2").textContent=currentPage.querySelector(".wall-heading h2").textContent;
    viewer.querySelector("[data-map-label]").textContent=figure.querySelector("[data-map-label]").textContent;
    const width=Number(image.getAttribute("width"));
    viewer.style.setProperty("--map-ratio",width/Number(image.getAttribute("height")));
    viewer.style.setProperty("--native-width",width+"px");
    viewer.showModal();
  }

  document.addEventListener("change",event=>{
    const select=event.target;
    if (select.matches("[data-mask]")) {
      if (select.checked) maskSelection.add(select.dataset.mask);
      else maskSelection.delete(select.dataset.mask);
      paintMasks(select.closest("[data-panel]"));
      return;
    }
    if (!select.matches(".trait-select select")) return;
    const address=new URL(location.href);
    address.hash="dedictvi-"+currentPage.dataset.level;
    address.searchParams.set("primes",select.value);
    history.replaceState(null,"",address);
    shownAddress=address.href;
    showTrait(select.closest("[data-panel]"),select.value);
  });

  document.addEventListener("click",event=>{
    if (event.defaultPrevented || event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const pin=event.target.closest("button[data-pin]");
    if (pin) {markFind(pin.dataset.pin);return;}
    const zoom=event.target.closest("[data-enlarge]");
    if (zoom) {
      event.preventDefault();
      enlarge(zoom.closest("figure"));
      return;
    }
    const link=event.target.closest('a[href^="#"]');
    if (!link) return;
    event.preventDefault();
    const address=new URL(link.href);
    address.searchParams.delete("primes");
    if (address.href!==location.href) history.pushState(null,"",address);
    showLocation(true);
  });
  function onNavigation() {
    if (location.href!==shownAddress) showLocation(true);
  }
  window.addEventListener("hashchange",onNavigation);
  window.addEventListener("popstate",onNavigation);
  viewer.addEventListener("click",event=>{
    if (event.target!==viewer) return;
    const bounds=viewer.getBoundingClientRect();
    if (event.clientX<bounds.left || event.clientX>bounds.right || event.clientY<bounds.top || event.clientY>bounds.bottom) viewer.close();
  });
  showLocation();
  // Keep the title and tabs in view after the browser jumps to a linked section.
  if(currentPage) window.addEventListener("load",()=>requestAnimationFrame(()=>{
    if(currentPage && !document.querySelector(".field-example:target,.optional-harvest:target"))
      currentPage.scrollIntoView({block:"start"});
  }),{once:true});
})();
