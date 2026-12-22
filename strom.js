(() => {
  "use strict";
  const {conditions,wines,iconFiles,iconLabels,iconURL,equation,cropMath,cropRequirements,recipeFor,moleWine} = window.RevaRecepty;
  const byId = new Map(wines.map(w=>[w.id,w]));
  const pack = new URL("assetpack/",document.baseURI);
    const stages = [
    {label:"Výchozí odrůda", nodes:[["normal",3,[]]]},
    {label:"První proměny", nodes:[
      ["large",1,["normal"]], ["wild",2,["normal"]], ["small",3,["normal"]],
      ["agesBouquet",4,["normal"]], ["mineral",5,["normal"]], ["legendWine",7,["normal"]], ["milk",8,["normal"]]]},
    {label:"Kombinace", nodes:[
      ["amphora",1,["large"]], ["amber",2,["wild","small"]], ["bird",3,["small"]], ["grey",4,["small"]],
      ["glass",5,["small","mineral"]], ["curd",6,["small","milk"]], ["opal",7,["mineral","milk"]], ["cream",8,["milk"]]]},
    {label:"Složené recepty", nodes:[
      ["archiveFlower",1,["amphora"]], ["archiveOpal",2,["amphora"]], ["dandelion",4,["glass"]], ["pearl",5,["mineral"]], ["mud",7,["glass","curd","opal"]]]},
    {label:"Obřadní vína", nodes:[
      ["malt",1,[]], ["sunCut",2,[]], ["oakBlood",3,[]], ["moonDew",4,[]], ["echoWine",5,[]], ["nightHeart",6,["echoWine"]], ["stillWine",7,[]], ["musty",8,[]]]},
    {label:"Sklepní odrůdy SS",nodes:[["bloodSickle",2,["mineral","curd"]],["twinMoon",4,["moonDew","nightHeart"]],["kingsToast",6,["legendWine","mineral"]],["lastSip",7,["mud"]]]}
  ];
  const captions = {kingsToast:"Spona a kosti na dvou větvích",bloodSickle:"Srp a dvě větve",twinMoon:"Dvě měsíční odrůdy",lastSip:"Kalná směs v hlubině",normal:"Základní hrozny", large:"Vláha", wild:"Semeno / kosti s výživou", small:"Kal",
    mineral:"Krystaly", pearl:"Lastura, krystal a sucho", milk:"Lebka", amber:"Kal a semeno", bird:"Vejce nebo holub", grey:"Myš na nastraženém prahu", glass:"Krystaly a kal",
    curd:"Lebka a kal", opal:"Lebka a krystaly", cream:"Lebka a vápník", mud:"Lebka, krystaly a kal",
    agesBouquet:"Pohár uvnitř domu", legendWine:"Spona uvnitř rakve",
    dandelion:"Dvě pampelišky a krystaly", amphora:"Voda a archivní vinný kámen",
    archiveFlower:"Amfora a dvě žluté hlávky", archiveOpal:"Amfora s krystalem", musty:"Pokažený obřad"};
  const shortFinds={grain:"zrno",mycelium:"podhoubí",oak:"dub",sickle:"srp",springstone:"miska",echo:"kámen",heart:"srdce"};
  for (const wine of wines.filter(w=>w.sequence)) {
    const route=wine.sequence.map(key=>shortFinds[key]).join(" ⇒ ");
    captions[wine.id]=route.charAt(0).toUpperCase()+route.slice(1);
  }
  const wetLimit=window.RevaRecepty.moistureText(window.RevaRecepty.wetThreshold);
  const events = {wet:"vzestup vláhy nad "+wetLimit, dry:"pokles vláhy na "+wetLimit+" nebo méně", shell:"objevení perleťové lastury", seed:"probuzení semene", bones:"staré kosti", rich:"bohatá půda",
    lime:"vápno ve zdi", skull:"míza z lebky", crystal:"krystalová míza", toxin:"dotyk se sudem (kal a ústa)", prey:"vysáté vejce nebo pozřený holub",
    trapArmed:"nadzemní výhon po kliknutí dorostl k noře", mouseMeal:"návrat myši přes nastražený práh nory",
    dandelionHeads:"druhá pampeliška (jednu může zastoupit pyl z řízku)", amphoraFound:"odkrytí zasypané amfory",
    archiveBase:"probuzení archivního vinného kamene v řízku",
    houseRelic:"kořen se uvnitř domu dotkl poháru",coffinRelic:"kořen se v rakvi dotkl jantarové spony",
    archiveFlowerBound:"druhá nová žlutá hlávka po odkrytí amfory a následném objevu sudu",
    archiveOpalBound:"první objev krystalu po odkrytí prázdné amfory"};
  const routeHint = "Najetím na název se ukáže cesta a nový vliv.";

  // Positive facts from each pair of recipes and the new event give the candidate world state.
  // Low moisture is the absence of the wet flag. Drying can remove that flag again.
  function possibleChanges() {
    const paths = new Map(wines.map(w => [w.id, new Map()]));
    const flags = Object.fromEntries(Object.keys(events).map((event,index)=>[event,1<<index]));
    const requires = {
      barrelFound:["toxin"], prey:["barrelFound"], trapArmed:["barrelFound"], mouseMeal:["trapArmed"],
      dandelionHeads:["barrelFound"], archiveFlowerBound:["amphoraFound","dandelionHeads"], archiveOpalBound:["amphoraFound"],
      amphoraFound:["archiveBase"], boneRich:["bones","rich"], egg:["prey"], pigeon:["prey"]
    };
    function facts(key) {
      if (key==="dry") return 0;
      if (!flags[key] && !requires[key]) throw new Error("Neznámá podmínka odrůdy: "+key);
      return (requires[key] || []).reduce((mask,parent)=>mask|facts(parent),flags[key] || 0);
    }
    const implied=Object.keys(requires).filter(key=>flags[key]).map(key=>[flags[key],facts(key)]);
    function withPrerequisites(mask) {
      for (const [flag,all] of implied) if (mask&flag) mask|=all;
      return mask;
    }
    const recipes=wines.filter(w=>w.price!=="SS" && !w.sequence && w.id!=="musty").map(wine=>{
      let choices=[0];
      for (const group of wine.needs) {
        choices=[...new Set(choices.flatMap(before=>group.map(key=>before|facts(key))))];
      }
      return {id:wine.id,choices,excludes:wine.blocks.includes("wet")?flags.wet:0};
    });
    const known=new Map();
    function variety(mask) {
      if (!known.has(mask)) known.set(mask,recipes.find(r=>!(mask&r.excludes) && r.choices.some(need=>(mask&need)===need)).id);
      return known.get(mask);
    }
    const bound=flags.archiveFlowerBound|flags.archiveOpalBound;
    const transitions=Object.keys(events).flatMap(event=>{
      if (event==="dry") return [{event,before:flags.wet,grants:0,blocked:0,removes:flags.wet}];
      const flag=flags[event];
      let before=facts(event)&~flag, grants=flag, blocked=flag;
      if (event==="houseRelic" || event==="coffinRelic") blocked|=flags.houseRelic|flags.coffinRelic;
      if (event==="amphoraFound") { before=0; grants|=flags.archiveBase; }
      if (event==="archiveFlowerBound" || event==="archiveOpalBound") blocked|=bound;
      if (event==="archiveOpalBound") {
        // Only a crystal first discovered after the amphora can go into it.
        blocked|=flags.crystal;
        grants|=flags.crystal;
      }
      if (event==="archiveFlowerBound") {
        before=flags.amphoraFound|flags.toxin;
        grants|=flags.dandelionHeads;
      }
      return [{event,before,grants,blocked}];
    });
    for (const from of recipes) for (const to of recipes) {
      if (from===to) continue;
      const targetWine=byId.get(to.id);
      if (targetWine.relic && !targetWine.from.includes(from.id)) continue;
      const reasons=new Set();
      for (const t of transitions) for (const source of from.choices) for (const target of to.choices) {
        const before=withPrerequisites(source|t.before|(target&~t.grants)), after=(before&~(t.removes||0))|t.grants;
        if ((before&t.blocked) || (after&bound)===bound) continue;
        if (variety(before)===from.id && variety(after)===to.id) reasons.add(events[t.event]);
      }
      if (reasons.size) paths.get(from.id).set(to.id,reasons);
    }
    const ordered=wines.filter(w=>w.sequence), changeable=recipes.filter(w=>!byId.get(w.id).relic);
    for (const to of ordered) {
      const earlier=ordered.find(w=>w.sequence.length===to.sequence.length-1 && w.sequence.every((key,i)=>key===to.sequence[i]));
      const origins=earlier?[earlier]:changeable;
      const steps=to.sequence.map(key=>iconLabels[key]).join(" ⇒ ");
      for (const from of origins) paths.get(from.id).set(to.id,new Set([steps]));
    }
    for (const from of [...changeable,...ordered]) paths.get(from.id).set("musty",new Set(["chybný krok nebo přebytečná přísada"]));
    for (const [id,,parents] of stages.at(-1).nodes) {
      for (const from of parents) paths.get(from).set(id,new Set([captions[id]]));
    }
    return paths;
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function picture(src, className) {
    const img = el("img", className);
    img.src = src; img.alt = ""; img.draggable = false;
    return img;
  }

    function blockerIcons(key) {
    const c=conditions[key], chip=el("span","tree-condition");
    chip.title=c.detail;
    chip.setAttribute("role","img"); chip.setAttribute("aria-label",c.state || c.action);
    if (c.symbol) chip.append(el("span","tree-symbol-condition",c.state));
    for (const kind of c.icons) chip.append(picture(iconURL(iconFiles[kind],pack)));
    return chip;
  }

  function cropNumbers(wine,knows) {
    const section=el("section","tree-numbers");
    section.setAttribute("aria-label","Přesná čísla");
    const {water,nutrition}=cropRequirements(wine);
    section.append(el("p","tree-water",water));
    const metrics=el("p","tree-metrics");
    cropMath(wine).forEach((value,i)=>{
      if (i) metrics.append(document.createTextNode(" · "));
      metrics.append(el("span",null,value));
    });
    metrics.append("."); section.append(metrics);
    if (nutrition && (!knows || knows("wild/bones"))) section.append(el("p",null,nutrition));
    const yieldText=el("p","tree-final-yield","Jeden sklizený hrozen dá po zaokrouhlení ");
    yieldText.append(el("strong",null,wine.dl.join(" / ")+" dl"),".");
    section.append(yieldText);
    return section;
  }



  const changes=possibleChanges();
  byId.set(moleWine.id,moleWine);
  captions[moleWine.id]="Ústa v chodbičce";
  const secretArt={wine:"grafika/kniha/samet-lahve.png",mole:"grafika/kniha/samet-mole.png"};
  const q=s=>document.querySelector(s);
  const map=q(".tree-map"),canvas=q(".tree-lines"),rail=map.parentElement;
  const peek=q("#peek"),detail=q("#recept"),jump=q("#jump"),secret=q("#secret");
  const nodes=new Map(),origins=new Map();
  const guides={bloodSickle:"Krvavy-srpek",twinMoon:"Dvoji-uplnek",kingsToast:"Miza-SS",lastSip:"Miza-SS"};
  let current="normal",hover=null,edges=[];
  const image=(kind,id)=>picture(id===moleWine.id?"grafika/kniha/samet-"+kind+".png":"assetpack/sprites/"+kind+"/"+id+".png");
  const link=(href,text,style)=>{const a=el("a",style,text); a.href=href;return a;};
  function renderGraph(){
    map.replaceChildren(canvas);
    jump.replaceChildren();
    origins.clear();nodes.clear();edges=[];
    const sorted=wines.slice();
    if(secret.checked) sorted.push(moleWine);
    jump.add(new Option("Vybrat odrůdu ("+sorted.length+")",""));
    for (const w of sorted.sort((a,b)=>a.name.localeCompare(b.name,"cs")))jump.add(new Option(w.name,w.id));
    stages.forEach((stage,col)=>{
      const label=el("div","tree-heading",stage.label);
      label.style.gridArea="1 / "+(col+1);
      map.append(label);
      const defs=stage.nodes.slice();
      if(col===3 && secret.checked)defs.push([moleWine.id,6,["small"]]);
      defs.sort((a,b)=>a[1]-b[1]);
      for (let [id,row,from] of defs){
        const wine=byId.get(id);
        const b=el("button","tree-node");
        b.type="button";b.dataset.wine=id;b.dataset.grade=wine.price;
        b.title=wine.name+" · "+captions[id];
        b.setAttribute("aria-label",wine.name+", třída "+wine.price);
        b.setAttribute("aria-controls","peek recept");
        b.style.gridColumn=col+1;b.style.gridRow=row+1;
        b.append(image("hrozny",id),el("span","node-name",wine.name));
        b.addEventListener("click",()=>current===id?goRecipe():select(id,"push",false));
        map.append(b);
        nodes.set(id,b);
        if(!from.length && id!=="normal")from=["normal"];
        origins.set(id,from);
        for(const parent of from)edges.push({from:parent,to:id});
      }
    });
  }
  function ancestry(id,set=new Set()){
    for(const parent of origins.get(id)||[]) if(!set.has(parent)){set.add(parent);ancestry(parent,set);}
    return set;
  }
  function draw(){
    const frame=canvas.getBoundingClientRect();
    if(!frame.width)return;
    const dpr=window.devicePixelRatio || 1;
    canvas.width=Math.round(frame.width*dpr);canvas.height=Math.round(frame.height*dpr);
    const ctx=canvas.getContext("2d");ctx.scale(dpr,dpr);
    const boxes=new Map([...nodes].map(([key,b])=>[key,b.getBoundingClientRect()]));
    const prev=ancestry(current);
    const rank=e=>e.to===hover && e.from===current ? 3 : prev.has(e.from) && (e.to===current || prev.has(e.to))?2:e.from===current?1:0;
    ctx.lineJoin="round";
    for(const e of [...edges].sort((a,b)=>rank(a)-rank(b))){
      const a=boxes.get(e.from),b=boxes.get(e.to);
      const x=a.right-frame.left,y=a.top+a.height/2-frame.top,ex=b.left-frame.left,ey=b.top+b.height/2-frame.top;
      const r=rank(e),color=["#705c72","#85dcb0","#fbaac7","#baffd2"][r];
      ctx.strokeStyle=color;ctx.lineWidth=r?2.45:1.55;ctx.beginPath();ctx.moveTo(x,y);
      const span=Number(nodes.get(e.to).style.gridColumn)-Number(nodes.get(e.from).style.gridColumn);
      if(span===0){
        ctx.bezierCurveTo(x+23,y,x+23,ey,b.right-frame.left,ey);
      }else if(span>1){
        const high=e.from==="normal";
        const lane=e.to==="bloodSickle"?2:e.to==="kingsToast"?1:0;
        const ry=high?8:frame.height-7-lane*5;
        const tx=x+10+lane*3,ux=ex-8-lane*4;
        ctx.lineTo(tx,y);ctx.lineTo(tx,ry);ctx.lineTo(ux,ry);ctx.lineTo(ux,ey);ctx.lineTo(ex,ey);
      }else{
        const gap=(ex-x)*.57;
        ctx.bezierCurveTo(x+gap,y,ex-gap,ey,ex,ey);
      }
      ctx.stroke();
      for(const [xx,yy] of [[x,y],[span===0?b.right-frame.left:ex,ey]]){
        ctx.fillStyle=color;ctx.beginPath();ctx.arc(xx,yy,r?3:2.4,0,Math.PI*2);ctx.fill();
      }
    }
  }

  function goRecipe(){
    detail.focus({preventScroll:true});
    detail.scrollIntoView({block:"start"});
  }
  function plate(w){
    return equation(w,pack,w.id===moleWine.id?secretArt:{},recipeFor(w).tokens);
  }
  function headings(w){
    const id=w.id;
    const identity=el("div","headline");
    identity.append(image("lahve",id),el("strong",null,w.name),el("b","grade",w.price));
    const action=link("#recept","Celý recept ↓","open-recipe");
    peek.dataset.grade=w.price;
    peek.replaceChildren(identity,plate(w),action);
  }
  function sites(id){
    const section=el("div","locations");
    const walls=window.BuketZdi;
    for(const inherited of [false,true]){
      const matches=walls.filter(site=>inherited?site.inherit[id]:site.wines.includes(id));
      if(!matches.length)continue;
      const links=el("div","site-list");
      for(const s of matches){
        const trait=s.inherit[id];
        const query=inherited && trait!=="vice"?"?primes="+encodeURIComponent(trait):"";
        const panel=id===moleWine.id?"tajne":!inherited?"vina":trait==="vice"?"vice":"dedictvi";
        const url=query+"#"+panel+"-"+s.id;
        links.append(link("levely.html"+url,s.n+". "+s.name));
      }
      if(inherited){
        const additional=el("details");
        additional.append(el("summary",null,"Další zdi s dědictvím"),links);
        section.append(additional);
      }else section.append(el("h3",null,"Kde víno vypěstovat"),links);
      if(!inherited && matches.some(s=>s.n===19) && id!=="normal"){
        section.append(el("small",null,"Na Pálavě se výsadba řídí tím, co už jsi objevila."));
      }
    }
    return section;
  }
  function present(w){
    const id=w.id;
    headings(w);
    const identity=el("div","about"),recipe=el("div","recipe"),aside=el("div","aside");
    detail.dataset.grade=w.price;
    const title=el("h2",null,w.name);title.id="wine";
    const line=el("div","portrait");
    const head=el("div");
    head.append(title,el("b","grade",w.price),el("strong","yield",w.dl.join(" / ")+" dl na hrozen"));
    line.append(image("lahve",id),head);
    const story=link("texty.html?sekce=odrudy-a-vina"+(id===moleWine.id?"&tajne=1":"")+"#vino-"+id,"Odrůda v herních textech ↗","read-link");
    identity.append(line,el("p","tasting",window.RevaPopisy[id]),story);
    recipe.append(el("h3",null,"Recept"),plate(w));
    for(const p of recipeFor(w).directions)recipe.append(el("p",null,p));
    if(guides[id]){
      const gif=el("details","guide");
      const summary=el("summary",null,guides[id]==="Miza-SS"?"Ukázka Mízy pro 12. a 16. zeď":"Jak vést obě větve kořene");
      const file="navody/"+guides[id]+".gif";
      const shot=el("img");
      shot.alt="Animovaný návod pro "+w.name;
      gif.append(summary,shot,link(file,"Otevřít GIF v plné velikosti ↗"));
      gif.addEventListener("toggle",()=>{if(gif.open)shot.src=file;else shot.removeAttribute("src");});
      recipe.append(gif);
    }
    const numbers=el("details");
    numbers.append(el("summary",null,"Podmínky a výtěžnost"),cropNumbers(w));
    recipe.append(numbers);
    if(w.blocks.length){
      const cover=el("details","blocks");
      cover.append(el("summary",null,"Co recept přebije"));
      for(const key of w.blocks){
        const c=conditions[key],row=el("div","constraint");
        row.append(blockerIcons(key),el("span",null,c.detail||c.action||c.state));
        cover.append(row);
      }
      recipe.append(cover);
    }
    aside.append(sites(id));
    const outcomes=new Map(changes.get(id));
    if(id==="small" && secret.checked)outcomes.set(moleWine.id,["krtek v chodbičce"]);
    if(outcomes.size){
      const next=el("details","next");next.append(el("summary",null,"Další proměny"));
      for (const [to,causes] of outcomes){
        const a=link("?strom="+to+"#recept","","outcome");
        a.append(image("hrozny",to),el("span",null,byId.get(to).name),el("small",null,[...causes].join(" / ")));
        a.addEventListener("click",e=>{
          if(e.button||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
          e.preventDefault();select(to,"push",true,"#recept");goRecipe();
        });
        next.append(a);
      }
      aside.append(next);
    }
    aside.append(link("#strom","↑ Zpět na strom","back"));
    detail.replaceChildren(identity,recipe,aside);
  }
  function select(id,mode="",pan=true,hash=""){
    if(!nodes.has(id))id="normal";
    current=id;
    const prev=ancestry(id);
    for(const [key,b] of nodes){
      b.setAttribute("aria-pressed",String(key===id));
      b.classList.toggle("before",prev.has(key));
      b.classList.toggle("after",origins.get(key).includes(id));
    }
    jump.value=id;
    const w=byId.get(id);
    present(w);draw();
    document.title=w.name+" · Strom odrůd · Tajemný buket";
    if(mode){
      const url=new URL(location.href);
      url.searchParams.set("strom",id);
      if(secret.checked && id!==moleWine.id)url.searchParams.set("tajne","1");
      else url.searchParams.delete("tajne");
      url.hash=hash;
      history[mode+"State"](null,"",url);
    }
    const node=nodes.get(id),b=node.getBoundingClientRect(),r=rail.getBoundingClientRect();
    if(pan && (b.left<r.left+4 || b.right>r.right-4))rail.scrollLeft=node.offsetLeft+node.offsetWidth/2-rail.clientWidth/2;
  }
  function loadUrl(){
    const u=new URL(location.href),id=u.searchParams.get("strom")||"normal";
    secret.checked=id===moleWine.id || u.searchParams.get("tajne")==="1";
    renderGraph();select(id);
    if(u.hash==="#recept")requestAnimationFrame(goRecipe);
  }
  secret.addEventListener("change",()=>{renderGraph();select(current,"replace");});
  jump.addEventListener("change",()=>select(jump.value,"push"));
  window.addEventListener("popstate",loadUrl);
  const pan=q(".mobile-pan");
  for(const [i,b] of [...pan.children].entries())if(b.tagName==="BUTTON")b.addEventListener("click",()=>rail.scrollBy({left:(i-1)*rail.clientWidth*.8}));
  function arrows(){
    pan.hidden=rail.scrollWidth<=rail.clientWidth+1;
    pan.firstElementChild.disabled=rail.scrollLeft<2;
    pan.lastElementChild.disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2;
  }
  rail.addEventListener("scroll",arrows);
  map.addEventListener("pointerover",e=>{hover=e.target.closest("[data-wine]")?.dataset.wine;draw();});
  map.addEventListener("pointerleave",()=>{hover=null;draw();});
  map.addEventListener("keydown",event=>{
    const b=event.target.closest("[data-wine]");
    if(!b || !["ArrowUp","ArrowLeft","ArrowRight","ArrowDown","Home","End"].includes(event.key))return;
    event.preventDefault();
    const x=+b.style.gridColumn, y=+b.style.gridRow;
    const dx={ArrowLeft:-1,ArrowRight:1}[event.key]||0,dy={ArrowUp:-1,ArrowDown:1}[event.key]||0;
    const candidates=[...nodes.values()].filter(t=>+t.style.gridColumn===x+dx && (!dy || (+t.style.gridRow-y)*dy>0));
    candidates.sort((a,b)=>Math.abs(+a.style.gridRow-y)-Math.abs(+b.style.gridRow-y));
    const target=event.key==="Home"?nodes.get("normal"):event.key==="End"?nodes.get("kingsToast"):candidates[0];
    if(target){select(target.dataset.wine,"replace");target.focus({preventScroll:true});}
  });
  q(".tree-intro").id="strom";
  loadUrl();
  new ResizeObserver(()=>{arrows();draw();}).observe(rail);
  new ResizeObserver(draw).observe(map);
  document.fonts.ready.then(draw);
})();
