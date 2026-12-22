(() => {
  "use strict";
  const get=id=>document.getElementById(id);
  const form=get("filtry"),query=get("dotaz"),category=get("sekce"),spoilers=get("tajne");
  const list=get("vysledky"),empty=get("prazdno"),pager=get("listovani"),lockedNote=get("zavreno");
  const chapters=get("kapitoly"),download=get("stahnout");
  const fold=s=>s.normalize("NFD").replace(/\p{M}/gu,"").toLocaleLowerCase("cs");
  const spaced=s=>s.replace(/\s+/g," ").trim();
  const categories=new Map(Array.from(category.options,o=>[o.value,o.text]));
  const wineCategory="odrudy-a-vina";
  const paired=()=>category.value===wineCategory;
  const bookGroups=new Set(["udalosti",...Array.from(chapters.querySelectorAll("a"),a=>a.dataset.tab).filter(tab=>tab!==wineCategory)]);
  const inBook=entry=>bookGroups.has(entry.group) || entry.id==="ui-zapisnik" || entry.id==="ui-zapisnik-priroda";
  function inks(node){
    let from=0;
    const marks=[];
    for(const child of node.childNodes){
      const phrase=child.textContent,tone=child.dataset?.ink;
      if(tone)marks.push({from,phrase,tone});
      from+=phrase.length;
    }
    return marks;
  }
  const gate=node=>node.dataset.gate && JSON.parse(node.dataset.gate);
  const alternateRoutes={
    wild:["wild/seed","wild/bones"], bird:["eggEaten","pigeonEaten"], cream:["cream/bones","cream/lime"]
  };
  const fullLabelKnown=(id,knows)=>knows(id) && (!alternateRoutes[id] || alternateRoutes[id].every(knows));
  function visiblePart(p,knows) {
    const gate=p.gate;
    if(!gate) return p.secret?null:p;
    if(typeof gate==="string") return fullLabelKnown(gate,knows)?p:null;
    const {label}=p;
    if(gate.need) return gate.need.every(knows)?p:{label,text:gate.fallback};
    if(gate.destinations) {
      if(!knows(gate.from))return null;
      const lines=p.text.split("\n");
      if(lines.length!==gate.destinations.length)return null;
      const text=lines.filter((_,i)=>fullLabelKnown(gate.destinations[i],knows)).join("\n");
      return text?{label,text}:null;
    }
    const {base,extra}=gate;
    const unlocked=extra.filter(([ids])=>[ids].flat().every(knows));
    if(unlocked.length===extra.length)return p;
    return {label,text:[base,...unlocked.map(([,text])=>text)].filter(Boolean).join(" ")};
  }
  function findWine(id) {
    const r=globalThis.RevaRecepty;
    return r.wines.find(w=>w.id===id) || (r.moleWine.id===id && r.moleWine);
  }
  function visibleParts(row,knows) {
    if(row.gate || row.secret)return [];
    return row.parts.map(p=>visiblePart(p,knows)).filter(Boolean);
  }
  const reader={visibleParts,findWine};
  // The reader has a different origin from the game. Never probe saved campaigns.
  const knows=()=>false;
  spoilers.checked=false;
  const entries=Array.from(document.querySelectorAll("article.entry"),el=>{
    const parts=Array.from(el.querySelectorAll(".passage"),p=>({
      node:p,gate:gate(p),secret:p.hasAttribute("data-secret-part"),
      label:p.querySelector("h3")?.textContent || "",text:p.querySelector("p").textContent,marks:inks(p.querySelector("p"))
    }));
    const indexPart=p=>spaced(p.label+" "+p.text);
    const publicText=parts.filter(p=>!p.secret && !p.gate && !gate(el)).map(indexPart).join(" ");
    const fullText=parts.map(indexPart).join(" ");
    const title=el.dataset.title,group=el.dataset.group,sub=el.querySelector(".entry-meta")?.textContent || "";
    const forms=el.dataset.aliases.split("|").filter(Boolean);
    const base=[title,sub,categories.get(group),...forms].join(" ");
    const heading=el.querySelector(".entry-head h2");
    const coloredTitle=heading.querySelector("[data-ink]")?Array.from(heading.childNodes,node=>node.cloneNode(true)):null;
    const master=el.querySelector(".prose");
    const projected=gate(el) || parts.some(p=>p.gate);
    return {el,id:el.id,title,group,master,projected,gate:gate(el),meta:sub,parts,secret:el.hasAttribute("data-secret"),publicText,fullText,

      plate:el.querySelector(".entry-icon.plate"),
      coloredTitle,titleMarks:inks(heading),name:fold(title),aliases:forms.map(fold),
      visibleIndex:fold(base+" "+publicText),completeIndex:fold(base+" "+fullText),
      originalVisible:fold(base+" "+publicText),originalFull:fold(base+" "+fullText)};
  });
  const terms=entries.filter(e=>e.group==="slovnik").map(row=>{
    const parts=reader.visibleParts(row,knows);
    return [row.title,row.el.dataset.aliases,parts[0].text,parts[1]?.text,row.id.slice("slovnik-".length)];
  });
  const glossary=window.RevaNapovedaPojmu(terms,"tajemny-buket/atlas/texty/videne-pojmy");
  const annotated=new WeakSet();
  const byId=new Map(entries.map(entry=>[entry.id,entry]));

  const varieties=new Map(entries.filter(e=>e.group==="odrudy").map(e=>[e.id.replace("odruda-","vino-"),e]));
  const pairView=document.createElement("article");
  pairView.className="entry wine-pair";
  pairView.hidden=true;
  empty.after(pairView);
  let results=[],current=null,requested=null,words=[];
  const entryCount=n=>n===1?"1 zápis":n+" "+(n>=2 && n<=4?"zápisy":"zápisů");
  const projected=entries.filter(row=>row.projected);
  function project(row){
    const original=row.master;
    let prose=original;
    if(!spoilers.checked){
      prose=original.cloneNode(false);
      for(const p of row.readParts){
        const clone=p.node && !p.secret;
        const copy=clone?p.node.cloneNode(true):document.createElement("div");
        copy.className="passage";
        copy.hidden=false;
        copy.removeAttribute("data-gate");
        if(!clone){
          if(p.label)addText(copy,"h3",p.label);
          if(p.node)copy.append(p.node.querySelector("p").cloneNode(true));else addText(copy,"p",p.text);
        }
        prose.append(copy);
      }
    } else for(const node of original.querySelectorAll("[data-gate]"))node.hidden=false;
    const displayed=row.el.querySelector(".prose");
    if(displayed!==prose)displayed.replaceWith(prose);
    annotated.delete(row.el);
    if(row.group==="slovnik"){
      const term=glossary.list(true).find(t=>t.id===row.id.slice(8));
      term.meaning=(spoilers.checked?row.parts:row.readParts)[0].text;
      const tip=get("gloss-tip-"+term.id)?.querySelector(".gloss-meaning");
      if(tip)tip.textContent=term.meaning;
    }
  }
  function reindex(rows){
    for (const row of rows){
      const text=p=>spaced(p.label+" "+p.text);
      row.readParts=reader.visibleParts(row,knows);
      if(row.projected)project(row);
      row.publicText=row.readParts.map(text).join(" ");
      row.fullText=row.parts.map(text).join(" ");
      row.name=fold(row.title);
      const base=[row.title,row.meta,categories.get(row.group),...row.aliases].join(" ");
      row.visibleIndex=row.originalVisible+" "+fold(base+" "+row.publicText);
      row.completeIndex=row.originalFull+" "+fold(base+" "+row.fullText);
    }
  }
  reindex(entries);
  const lockedRow=row=>!!row && !spoilers.checked && !row.readParts.length;
  function varietyFor(entry){
    const variety=paired() && varieties.get(entry.id);
    return variety && !lockedRow(variety)?variety:null;
  }
  function recipeForEntry(entry){
    if(!["odrudy","vina","recepty"].includes(entry.group))return null;
    const row=byId.get(entry.id.replace(/^(vino|odruda)-/,"recept-"));
    return row && !lockedRow(row)?row:null;
  }
  function records(entry){
    const other=varietyFor(entry);
    return other?[entry,other,recipeForEntry(entry)].filter(Boolean):[entry];
  }
  function syncURL(mode,id) {
    const url=new URL(location.href);
    if (query.value.trim()) url.searchParams.set("q",query.value.trim()); else url.searchParams.delete("q");
    if (category.value) url.searchParams.set("sekce",category.value); else url.searchParams.delete("sekce");
    if(spoilers.checked) url.searchParams.set("tajne","1"); else url.searchParams.delete("tajne");
    url.hash=id || "";
    if (url.href!==location.href) history[mode+"State"](null,"",url);
  }
  function snippet(entry) {
    const text=records(entry).map(row=>spoilers.checked?row.fullText:row.publicText).join(" ");
    const folded=fold(text);
    const hits=words.map(word=>folded.indexOf(word)).filter(index=>index>=0);
    if (!hits.length) return "";
    const start=Math.max(0,Math.min(...hits)-25);
    return (start?"…":"")+text.slice(start,start+92).trim()+(start+92<text.length?"…":"");
  }
  function addText(parent,tag,txt,className) {
    const node=document.createElement(tag);
    node.textContent=txt;
    if (className) node.className=className;
    parent.append(node);
    return node;
  }
  const assetBase=new URL("assetpack/",document.baseURI);
  function equationFor(row){
    const r=window.RevaRecepty,wine=reader.findWine(row.gate);
    const shown=r.recipeFor(wine,spoilers.checked?undefined:knows);
    if(!shown.tokens)return null;
    const icons=wine===r.moleWine?{wine:"grafika/kniha/samet-lahve.png",mole:"grafika/kniha/samet-mole.png"}:{};
    const equation=r.equation(wine,assetBase,icons,shown.tokens);
    equation.setAttribute("data-gloss-skip","");
    const spoken=(spoilers.checked?row.parts:row.readParts)[shown.directions.length];
    if(spoken?.text)equation.setAttribute("aria-label",spoken.text);
    return {equation,steps:shown.directions.length};
  }
  function recipeView(row){
    const section=document.createElement("section");
    section.className="wine-recipe";
    const parts=Array.from(row.el.querySelectorAll(".prose .passage"));
    const {equation,steps:count}=equationFor(row);
    const steps=parts.splice(0,count);
    parts.shift(); // The spoken equation is already on the illustration.
    section.append(equation);
    const heading=addText(section,"div","","recipe-heading");
    heading.setAttribute("data-gloss-skip","");
    addText(heading,"h3","Podrobný recept");
    for(const step of steps)section.append(step.cloneNode(true));
    if(parts.length){
      const details=addText(section,"details","","recipe-figures");
      addText(details,"summary","Podmínky a výtěžnost");
      for(const part of parts)details.append(part.cloneNode(true));
    }
    return section;
  }
  function wineView(wine,variety,recipe){
    // Use the reader's already projected paragraphs. Never copy a hidden recipe.
    const header=wine.el.querySelector(".entry-head").cloneNode(true);
    const kind=header.querySelector(".entry-kind");
    kind.textContent=categories.get(wineCategory);
    kind.setAttribute("data-gloss-skip","");
    const meta=header.querySelector(".entry-meta");
    const detail=variety.el.querySelector(".entry-meta").cloneNode(true);
    if(wine.meta && !variety.meta.endsWith(wine.meta))detail.append(" · ",meta.textContent);
    meta.replaceWith(detail);
    const bottle=header.querySelector("img");
    const grape=variety.el.querySelector(".entry-icon").cloneNode();
    const prose=wine.el.querySelector(".prose").cloneNode(false);
    function illustrated(picture,part,label){
      const note=addText(prose,"div","","wine-note");
      picture.loading="eager";
      note.append(picture,part);
      if(label){
        const heading=document.createElement("h3");
        heading.textContent=label;
        part.prepend(heading);
      }
    }
    const [ripening,...branches]=variety.el.querySelectorAll(".prose .passage");
    illustrated(bottle,wine.el.querySelector(".prose .passage").cloneNode(true),"Popis vína");
    illustrated(grape,ripening.cloneNode(true));
    if(recipe)prose.append(recipeView(recipe));
    // The full catalogue keeps secret and ordinary outcomes in separate fields.
    let previous;
    for(const branch of branches){
      const title=branch.querySelector("h3")?.textContent;
      if(title && title===previous){
        const copy=branch.querySelector("p").cloneNode(true);
        prose.lastElementChild.querySelector("p").append(document.createElement("br"),...copy.childNodes);
      }
      else prose.append(branch.cloneNode(true));
      previous=title;
    }
    const links=wine.el.querySelector(".entry-links").cloneNode(true);
    links.querySelectorAll("a[data-entry]").forEach(link=>link.remove());
    pairView.replaceChildren(header,prose,links);
    annotated.delete(pairView);
    return pairView;
  }
  function setOutput(message,detail,button) {
    empty.querySelector("h2").textContent=message;
    empty.querySelector("p").textContent=detail;
    empty.querySelector("button").textContent=button;
    empty.hidden=false;
  }
  function paintList() {
    const fragment=document.createDocumentFragment();
    for (const entry of results) {
      const link=document.createElement("a");
      const url=new URL(location.href);
      url.hash=entry.id;
      link.href=url.search+url.hash;
      link.dataset.id=entry.id;
      if(entry.plate)link.append(entry.plate.cloneNode());
      const grape=varietyFor(entry)?.el.querySelector(".entry-icon")?.cloneNode();
      if(grape){grape.classList.add("grape");link.append(grape);}
      if (current===entry) link.setAttribute("aria-current","true");
      if (!category.value || category.value==="kniha") addText(link,"small",categories.get(entry.group),"result-kind");
      const heading=addText(link,"span",entry.title || "(bez názvu)","result-title");
      if (entry.coloredTitle) heading.replaceChildren(...entry.coloredTitle.map(node=>node.cloneNode(true)));
      
      if (words.length) {
        const match=snippet(entry);
        if (match) addText(link,"small",match,"result-match");
      }
      fragment.append(link);
    }
    list.replaceChildren(fragment);
    const n=results.length;
    get("pocet").textContent=paired()?n+(n===1?" odrůda":n>=2 && n<=4?" odrůdy":" odrůd"):entryCount(n);
    download.disabled=!results.length;
    for(const tab of chapters.querySelectorAll("a")){
      if(tab.dataset.tab===category.value)tab.setAttribute("aria-current","page");
      else tab.removeAttribute("aria-current");
    }
  }
  function render(request,mode,moveFocus=false) {
    words=fold(query.value.trim()).split(/\s+/).filter(Boolean);
    results=entries.filter(entry=>{
      if (lockedRow(entry)) return false;
      if (paired()){
        if(entry.group!=="vina")return false;
      }else if (category.value==="kniha"?!inBook(entry):category.value && entry.group!==category.value) return false;
      if(!words.length)return true;
      const rows=records(entry);
      return words.every(word=>rows.some(row=>(spoilers.checked?row.completeIndex:row.visibleIndex).includes(word)));
    });
    if (words.length) {
      const phrase=words.join(" ");
      const relevance=entry=>entry.name===phrase?4:entry.name.startsWith(phrase)?3:
        words.every(word=>entry.name.includes(word))?2:entry.aliases.includes(phrase)?1:0;
      results.sort((a,b)=>relevance(b)-relevance(a));
    }
    glossary.hide();
    if(current){
      current.el.hidden=true;
      current.el.querySelector(".standalone-equation")?.remove();
    }
    pairView.hidden=true;
    pairView.replaceChildren();
    const target=byId.get(paired() && request?request.replace(/^(odruda|recept)-/,"vino-"):request);
    const locked=lockedRow(target);
    current=locked?null:(results.includes(target)?target:results[0] || null);
    requested=locked?request:current?.id;
    if (mode) syncURL(mode,requested);
    paintList();
    empty.hidden=true; pager.hidden=true; lockedNote.hidden=true; get("promenne").hidden=true;
    if (!spoilers.checked && (locked || (!current && !words.length && ["recepty","podminky","konce"].includes(category.value)))) {
      setOutput("Utajený zápis","Tady můžeš narazit na recepty a překvapení ze hry.","Odkrýt utajené texty");
    } else if (!current) {
      setOutput("Žádný text neodpovídá","Zkus kratší výraz nebo hledej ve všech kategoriích.","Zrušit filtry");
    } else {
      const variety=varietyFor(current);
      const recipe=recipeForEntry(current);
      const view=variety?wineView(current,variety,recipe):current.el;
      view.hidden=false;
      const cover=view.querySelector(".locked-record");
      if (cover) cover.open=true;
      const secrets=view.querySelectorAll("[data-secret-part]");
      for (const part of secrets) {part.hidden=!spoilers.checked;part.open=spoilers.checked;}
      for(const link of view.querySelectorAll(".entry-links a")){
        link.hidden=!spoilers.checked && (link.dataset.entry ? lockedRow(byId.get(link.dataset.entry)) : false);
      }
      if(variety)view.querySelector(".entry-links").hidden=!view.querySelector(".entry-links a:not([hidden])");
      // Direct links, full-text results and the three original filters use
      // the same discovery-aware artwork for each view.
      if(recipe && !variety){
        const {equation}=equationFor(recipe);
        equation.classList.add("standalone-equation");
        const first=view.querySelector(".prose .passage");
        if(current===recipe)first.before(equation);else first.after(equation);
      }
      
      if (!annotated.has(view)) {
        glossary.mark(view);
        annotated.add(view);
      }
      lockedNote.hidden=!(secrets.length && !spoilers.checked);
      get("promenne").hidden=!/\{[^}]+\}/.test(spoilers.checked?current.fullText:current.publicText);
      const index=results.indexOf(current);
      get("zpet").disabled=index===0;get("dal").disabled=index===results.length-1;
      pager.querySelector("span").textContent=(index+1)+" / "+results.length;
      pager.hidden=results.length<2;
      if (moveFocus) {
        const heading=view.querySelector("h2");
        heading.focus({preventScroll:true});
        if (heading.getBoundingClientRect().top<0) get("cteni").scrollIntoView({block:"start"});
        const active=list.querySelector("[aria-current]");
        if (active && (active.offsetTop<list.scrollTop || active.offsetTop+active.offsetHeight>list.scrollTop+list.clientHeight))
          list.scrollTop=active.offsetTop-list.clientHeight/2+active.offsetHeight/2;
      }
    }
  }
  function readURL() {
    const url=new URL(location.href);
    const requested=url.hash.slice(1);
    const original=url.searchParams.get("sekce") || "";
    const group=original && original!=="kniha" && original!==wineCategory && byId.has(requested)?byId.get(requested).group:original;
    category.value=categories.has(group)?group:"";
    spoilers.checked=url.searchParams.get("tajne")==="1";
    reindex(projected);
    query.value=url.searchParams.get("q") || "";
    render(requested,null);
  }
  function select(entry,changeContext=false) {
    if (!entry) return;
    if (changeContext && !results.includes(entry)) {category.value=entry.group;query.value="";}
    render(entry.id,"push",true);
  }
  function reveal() {
    spoilers.checked=true;
    reindex(projected);
    render(requested,"replace",true);
  }

  for (const entry of entries) entry.el.hidden=true;
  document.documentElement.classList.add("has-library");
  form.hidden=false;get("police").hidden=false;chapters.hidden=false;download.hidden=false;
  chapters.addEventListener("click",event=>{
    const link=event.target.closest("a[data-tab]");
    if(!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)return;
    event.preventDefault();
    category.value=link.dataset.tab;
    query.value="";list.scrollTop=0;render(null,"push");
  });
  download.addEventListener("click",()=>{
    const text=window.RevaExportTextu(results.flatMap(records),categories,spoilers.checked);
    window.RevaStahnoutText("tajemny-buket-"+(category.value || "texty")+(query.value.trim()?"-vyber":"")+".md",text,"text/markdown");
  });
  const legend=get("klic-napovedy");
  legend.hidden=false;
  glossary.mark(legend.querySelector("span"));
  form.addEventListener("submit",event=>{event.preventDefault();if (current) select(current);});
  query.addEventListener("input",()=>{list.scrollTop=0;render(null,"replace");});
  category.addEventListener("change",()=>{list.scrollTop=0;render(null,"push");});
  spoilers.addEventListener("change",()=>{
    reindex(projected);
    render(spoilers.checked?requested:lockedRow(current)?null:current?.id,"replace");
  });
  list.addEventListener("click",event=>{
    const link=event.target.closest("a[data-id]");
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();select(byId.get(link.dataset.id));
  });
  get("cteni").addEventListener("click",event=>{
    const link=event.target.closest(".entry-links a[data-entry]");
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();select(byId.get(link.hash.slice(1)),true);
  });
  lockedNote.querySelector("button").addEventListener("click",reveal);
  empty.querySelector("button").addEventListener("click",()=>{
    if (empty.querySelector("button").textContent==="Odkrýt utajené texty") {reveal();return;}
    query.value="";category.value="";render(null,"push");query.focus();
  });
  get("zpet").addEventListener("click",()=>select(results[results.indexOf(current)-1]));
  get("dal").addEventListener("click",()=>select(results[results.indexOf(current)+1]));
  window.addEventListener("popstate",readURL);
  window.addEventListener("hashchange",readURL);
  readURL();
})();
