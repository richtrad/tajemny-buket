window.RevaRecepty = (() => {
  "use strict";
  const waterCapacity=1.6, wetThreshold=.46;
  const moisturePercent=amount=>100*amount/waterCapacity;
  const moistureFormat=new Intl.NumberFormat("cs-CZ",{maximumFractionDigits:3});
  const moistureText=amount=>moistureFormat.format(moisturePercent(amount))+" %";
  const wetText=moistureText(wetThreshold);
  const seedBud={days:12,water:.24};
  const seedBudRule="Po "+seedBud.days+" dnech růstu a při vláze alespoň "+moistureText(seedBud.water)+" vyšle nejdelší kořen ze špičky oddenek k povrchu. Takto může u každé zdi založit jeden plodný kmínek.";
  // Each cutting carries one ingredient. Some can come from more than one local object.
  const mutations = {
    grain:{name:"Sladové dozvuky",detail:"Kořen už ochutnal slad. V pořadí vyživení nahradí zralé zrno.",ritual:true,conditions:["grain"]},
    mycelium:{name:"Houbové podtóny",detail:"Podhoubí u kmínku je připravené. Počítá se jako vyživená houba.",ritual:true,conditions:["mycelium"]},
    oak:{name:"Dubové třísloviny",detail:"V pořadí vyživení zastoupí probuzený dub.",ritual:true,conditions:["oak"]},
    sickle:{name:"Zlaté ostří",detail:"Hlavní kořen saje pro révu víc živin. V pořadí vyživení zastoupí srp.",ritual:true,conditions:["sickle"]},
    springstone:{name:"Druidovo požehnání",detail:"Kapka z Druidovy misky se započítá do pořadí vyživení.",ritual:true,conditions:["springstone"]},
    echo:{name:"Ozvěna hlubin",detail:"V pořadí vyživení zastoupí dutý kámen.",ritual:true,conditions:["echo"]},
    heart:{name:"Kamenné srdce",detail:"Překousnuté kořeny se zahojí dvakrát rychleji. V pořadí vyživení zastoupí srdce skály.",ritual:true,conditions:["heart"]},
    crystal:{name:"Krystalová míza",detail:"Dává hroznům minerální chuť a otevírá krystalové kombinace.",conditions:["crystal"],strongSap:true},
    barrel:{name:"Toxická míza",detail:"Ve výhonech se otevřou ústa a kal změní chuť hroznů.",conditions:["toxin","barrelFound"],strongSap:true},
    skull:{name:"Mléčná míza",detail:"Hrozny ponesou mléčnou chuť z kravské lebky.",conditions:["skull"],strongSap:true},
    seed:{name:"Chuť plodnosti",detail:"Jeden kmínek je révě nějak málo. "+seedBudRule+" Vodu dodá trubka, studna či vlhká kapsa v jílu. Stačí také výhoda Kapka do začátku. Hrozny si nesou planost, s kalem dají Jantar ze tmy a u Sametu po dešti přibude jeden hrozen.",conditions:["seed"]},
    lime:{name:"Vápenný buket",detail:"Na nose křída, na patře smetana. Vápník ze starých kostí či z vápenné kapsy dá s mléčnou mízou z lebky Smetanové víno.",conditions:["lime"],sources:["bones","lime"]},
    shell:{name:"Perleťové bublinky",detail:"Mušle pustila perleť, písek si naštěstí nechala. S čistou krystalovou mízou a vláhou nejvýše "+wetText+" dá příměs z lastury Perleťové víno.",conditions:["shell"]},
    dandelion:{name:"Pampeliškový ocas",detail:"Po květu zůstane na jazyku pyl. Řízek si tak do Pampeliškového vína nese první hlávku. U nové zdi ukousni druhou a přidej krystal.",conditions:["dandelionHeads"],tasted:true},
    amphora:{name:"Chuť staletí",detail:"Amfora se rozpadla. Ročník se drží. Zděděný vinný kámen dá při vláze nad "+wetText+" Víno z amfory. Pro oba ochucené archivní recepty odkryj u nové zdi místní amforu.",conditions:["archiveBase"]}
  };
  // The short labels fit in a single column. The descriptions also identify the actor and duration.
  const conditions = {
    houseRelic: {
      icons:["houseRelic"], action:"Kořenem dosáhnout na pohár uvnitř domu", state:"Pohár z ohniště",
      detail:"Kořen musí projít otvorem v domě a dotknout se poháru uvnitř. Jeho chuť si u této zdi uchová i přes zimu."
    },
    coffinRelic: {
      icons:["coffinRelic"], action:"Kořenem dosáhnout na sponu uvnitř otevřené rakve", state:"Jantarová spona",
      detail:"Protáhni kořen otvorem v rakvi až ke sponě. Po prvním dotyku ovlivní všechny další násady u této zdi."
    },
    ritualResult: {
      icons:[], symbol:"⇒", state:"Hotový nebo pokažený obřad",
      detail:"Jakmile letošní pořadí vyživených předmětů vytvoří obřadní víno nebo Sklepní kvas, převezme při násadě přednost i před archivní amforou."
    },
    ritualExtra: {
      icons:[], symbol:"⇒+", state:"Další přísada mimo recept",
      detail:"Další vyživený předmět může dokončené víno zkazit. Znělec lze prodloužit o Srdce skály a získat Srdce noci."
    },
    shell: {
      icons:["shell"], action:"Získat perleť z lastury", state:"Perleť ve slupce",
      detail:"Perleť získáš dotykem kořene s lasturou nebo z řízku s příměsí Perleťové bublinky. Krystal můžeš najít před lasturou i po ní."
    },
    dry: {
      icons:["water"], action:"Při násadě vláha ≤ "+wetText, state:"Vláha ≤ "+wetText,
      detail:"Při nasazování hroznů smí celková vláha dosáhnout nejvýše "+wetText+". Přesně "+wetText+" ještě vyhovuje."
    },
    pearlReady: {
      icons:["shell","water"], state:"Perleť a vláha ≤ "+wetText,
      detail:"Perleť z místní lastury nebo z řízku může při vláze nejvýše "+wetText+" a aktivní krystalové míze změnit Fialovou žílu na Perleťové víno."
    },
    archiveBase: {
      icons:["amphora"], action:"Získat archivní vinný kámen", state:"Archivní vinný kámen",
      detail:"Pro základní Víno z amfory získáš vinný kámen dotykem s místní amforou. Řízek si ho může přinést jako Chuť staletí."
    },
    amphoraFound: {
      icons:["amphora"], action:"Kořenem odkrýt amforu", state:"Odkrytá amfora",
      detail:"Odkryj kořenem zasypanou amforu. U této zdi pak může natrvalo uchovat nový krystal nebo dvojici nových žlutých hlávek."
    },
    archiveFlowerBound: {
      after:"amphoraFound", icons:["toxin","dandelion"], action:"Po amfoře najít sud a pak ukousnout dvě nové žluté pampelišky", state:"Dvě žluté hlávky v amfoře",
      detail:"Nejdřív odkryj amforu. Teprve potom poprvé najdi toxický sud. Po sudu objev dvě různé pampelišky a oběma ukousni žlutý květ. Mohou vykvést v různých ročnících. Pokud obě hlávky naplní amforu dřív než krystal, zůstanou v ní u této zdi."
    },
    archiveOpalBound: {
      after:"amphoraFound", icons:["crystal"], action:"Poprvé objevit nový krystal", state:"Krystal uložený v amfoře",
      detail:"Krystal musíš u stejné zdi poprvé objevit až po odkrytí amfory. Jestli do ní vstoupí jako první, zůstane v ní u této zdi i přes zimu."
    },
    archiveReady: {
      icons:["amphora","water"], state:"Naplněná amfora a vláha > "+wetText,
      detail:"Uchovává-li amfora dvě žluté hlávky nebo krystal a při násadě je vláha vyšší než "+wetText+", přednost má odpovídající archivní víno."
    },
    skull: {
      icons:["skull"], action:"Kořen k lebce", state:"Míza z lebky",
      detail:"První dotyk s lebkou dá révě mléčnou mízu pro všechny další násady u téže zdi. Řízek ji může také zdědit."
    },
    crystal: {
      icons:["crystal"], action:"Kořen ke krystalům", state:"Krystalová míza",
      detail:"První dotyk s krystalovou žílou dá révě minerální mízu pro všechny další násady u téže zdi. Řízek ji může také zdědit."
    },
    toxin: {
      icons:["toxin"], action:"Dotknout se kořenem sudu", state:"Kal v míze",
      detail:"Jakmile se kořen poprvé dotkne sudu, kal se stane trvalou součástí mízy u téhle zdi. Řízek může toxickou mízu také zdědit."
    },
    barrelFound: {
      icons:["toxin"], action:"Probudit na výhonech ústa", state:"Výhony s ústy",
      detail:"Při prvním dotyku kořene se sudem vyrostou na výhonech ústa. Révě zůstanou u této zdi trvale. Ústa může výhon získat také z řízku s probuzenou toxickou mízou."
    },
    dandelionHeads: {
      after:"barrelFound",
      icons:["dandelion"], action:"Výhon pozře dvě různé pampelišky", state:"Dvě pozřené hlávky",
      detail:"Výhon s ústy pozře hlávky dvou různých pampelišek. Mohou pocházet z různých ročníků. Pro Pampeliškové víno může jednu hlávku zastoupit pyl z řízku. Do sklizňového úkolu i do amfory se počítají jen místní hlávky."
    },
    dandelionReady: {
      icons:["dandelion","crystal"], state:"Dvě hlávky a krystalová míza",
      detail:"Réva s ústy má chuť dvou různých pampelišek a působí v ní krystal. Jedna chuť může pocházet z pylu v řízku. Pampeliškové víno má přednost i před Myší šedí."
    },
    egg: {
      after:"barrelFound",
      icons:["egg"], action:"Výhon vysaje vejce", state:"Vysáté vejce",
      detail:"Výhon s ústy se dotkne vejce v hnízdě a vysaje je. Platí letos a příští ročník."
    },
    pigeon: {
      after:"barrelFound",
      icons:["pigeon"], action:"Výhon pozře holuba", state:"Pozřený holub",
      detail:"Výhon s ústy se dotkne holuba na římse a pozře ho. Platí letos a příští ročník."
    },
    trapArmed: {
      after:"barrelFound",
      icons:["shoot","burrow"], action:"Kliknutím dovést nadzemní výhon k noře a nastražit ústa", state:"Ústa nastražená na prahu",
      detail:"Po mutaci klikni na otvor ve spodní řadě zdiva a veď k němu nadzemní výhon. Ústa se nastraží, až se špička výhonu dotkne prahu nory. Pokud jsi noru objevil už dřív, po mutaci se k ní výhonem vrať."
    },
    mouseMeal: {
      after:"trapArmed",
      icons:["liveMouse","burrow"], action:"Myš se vrátí přes nastražený práh", state:"Myš ulovená na nastraženém prahu",
      detail:"Počkej, až se myš zvenčí vrátí přes nastražený práh. Je-li zrovna uvnitř, musí nejdřív vyběhnout a vrátit se. Úlovek ovlivní letošní i příští násadu."
    },
    bones: {
      icons:["bones"], action:"Kořen obroste staré kosti", state:"Staré kosti",
      detail:"Kořen objeví staré kosti. Zůstanou zdrojem vápníku po další ročníky u této zdi."
    },
    lime: {
      icons:["lime"], action:"Výhon naruší vápennou kapsu", state:"Vápno ve zdi",
      detail:"Výhon se dotkne vápenné kapsy ve zdi a uvolní vápník pro další ročníky."
    },
    seed: {
      icons:["seed"], action:"Kořen probudí semeno", state:"Probuzené semeno",
      detail:"Pro recept stačí probudit semeno nebo zdědit Chuť plodnosti. Přímo z nalezeného semene vyrazí první oddenek ihned. "+seedBudRule+" Dny růstu se počítají i v suchu. Připravené očko počká na vodu."
    },
    wet: {
      icons:["water"], action:"Při násadě vláha > "+wetText, state:"Vláha > "+wetText,
      detail:"Při nasazování hroznů musí být vláha vyšší než "+wetText+". Kořen může čerpat vodu z prasklé trubky, ze dna Druidovy studny nebo z vlhké kapsy v jílu."
    },
    boneRich: {
      icons:["bones","nutrition"], action:"Staré kosti a bohatá půda", state:"Kosti a bohatá půda",
      detail:"Kořen obrostl staré kosti a současně platí výživa + 0,2 × mulč > 1,05."
    },
    calcium: {
      icons:["bones","lime"], state:"Vápník v míze",
      detail:"Vápník dodají staré kosti, vápenná kapsa ve zdi nebo řízek s Vápenným buketem."
    },
    prey: {
      icons:["egg","pigeon"], state:"Čerstvá kořist",
      detail:"Výhon s ústy letos nebo loni vysál vejce či pozřel holuba."
    },
    crystalToxin: {
      icons:["crystal","toxin"], state:"Krystal a kal současně",
      detail:"Krystalová míza a kal ze sudu jsou aktivní zároveň."
    },
    strong: {
      icons:["skull","crystal","toxin"], state:"Kterákoli silná míza",
      detail:"Působí alespoň jeden ze tří účinků – lebka, krystaly nebo kal ze sudu."
    }
  };

  // Recipes follow RevaPravidla.profile priority. Each inner group offers alternative actions.
  // Shared with the simulation. One baseline bunch yields six decilitres before rounding.
  const baseFactors = {
    moleVelvet:{weight:1.55,press:1.29,bunches:0},
    agesBouquet:{weight:1.22,press:1.12,bunches:0}, legendWine:{weight:1.65,press:1.34,bunches:0},
    kingsToast:{weight:1.75,press:1.40,bunches:0},
    bloodSickle:{weight:1.75,press:1.35,bunches:0}, twinMoon:{weight:1.60,press:1.55,bunches:0},
    lastSip:{weight:1.90,press:1.30,bunches:-1},
    malt:{weight:1.20,press:1.10,bunches:0}, sunCut:{weight:1.40,press:1.20,bunches:0},
    oakBlood:{weight:1.65,press:1.10,bunches:0},
    moonDew:{weight:1.45,press:1.25,bunches:0}, echoWine:{weight:1.25,press:1.20,bunches:0},
    stillWine:{weight:1.50,press:1.25,bunches:0}, nightHeart:{weight:1.60,press:1.25,bunches:0},
    musty:{weight:.80,press:.80,bunches:0},
    normal: {weight:1, press:1, bunches:0}, large: {weight:1.52, press:1.15, bunches:0},
    wild: {weight:1.05, press:1, bunches:2}, small: {weight:.65, press:.86, bunches:4},
    mineral: {weight:.95, press:1.15, bunches:0}, amber: {weight:.97, press:1.02, bunches:3},
    pearl: {weight:1.50, press:1.22, bunches:-1},
    milk: {weight:1.43, press:1.19, bunches:0}, cream: {weight:1.52, press:1.24, bunches:0},
    opal: {weight:1.68, press:1.38, bunches:-1}, glass: {weight:.83, press:.68, bunches:2},
    curd: {weight:.86, press:.58, bunches:0}, mud: {weight:.65, press:.46, bunches:1},
    bird: {weight:1.43, press:1.20, bunches:1}, grey: {weight:1.20, press:1.10, bunches:0},
    dandelion: {weight:1.30, press:1.18, bunches:0}, amphora: {weight:1.20, press:1.25, bunches:1},
    archiveFlower: {weight:1.44, press:1.25, bunches:1}, archiveOpal: {weight:1.60, press:1.25, bunches:-1}
  };
  function cropFactors(id, {wet=false, seed=false, stone=false, meals=1} = {}) {
    let {weight, press, bunches} = baseFactors[id];
    if (id==="mineral") { if (wet) weight=1.55; if (stone) bunches+=2; }
    if (id==="large" && seed) bunches++;
    if (id==="bird") bunches=Math.min(meals,2);
    return {weight,press,bunches,dl:Math.max(1,Math.round(weight*press*6))};
  }
  const night=["springstone","echo","heart"], dew=["springstone","oak","sickle"];
  // Keep the secret outside the public catalogue and regular recipe solver.
  const moleMath=cropFactors("moleVelvet");
  const moleWine={id:"moleVelvet",name:"Krtkův samet",price:"S",math:moleMath,dl:[moleMath.dl],needs:[],blocks:[],depth:80};
  const wines = [
    // Only varieties available at the same wall (including one inherited ingredient) can lead to these finds.
    {id:"legendWine",name:"Víno z časů dávných legend",price:"S",relic:"coffinRelic",
      from:["normal","wild","large","mineral","small","glass","milk","opal","cream","pearl","amphora"]},
    {id:"agesBouquet",name:"Víno s buketem dávných věků",price:"B",relic:"houseRelic",
      from:["normal","wild","large","small","mineral","glass","milk","cream","curd","amber","amphora"]},
    {id:"kingsToast",name:"Poslední přípitek králů",price:"SS",arms:[{steps:["crystal","coffinRelic"]},{steps:["bones"]}]},
    {id:"bloodSickle",name:"Krvavý srpek",price:"SS",arms:[{steps:["crystal","sickle","heart"]},{steps:["skull","barrel"],unordered:true}]},
    {id:"twinMoon",name:"Dvojí úplněk",price:"SS",arms:[{steps:night},{steps:dew}]},
    {id:"lastSip",name:"Poslední doušek",price:"SS",blends:[["barrel","crystal","skull","heart"],["barrel","skull","crystal","heart"]]},
    {id:"malt",name:"Slad z popela",price:"B",sequence:["grain","mycelium"]},
    {id:"sunCut",name:"Zlatý řez",price:"A",sequence:["oak","sickle"]},
    {id:"oakBlood",name:"Dubová krev",price:"A",sequence:["sickle","oak"]},
    {id:"moonDew",name:"Měsíční rosa",price:"S",sequence:dew},
    {id:"echoWine",name:"Znělec",price:"A",sequence:["springstone","echo"]},
    {id:"stillWine",name:"Tiché víno",price:"B",sequence:["echo","springstone"]},
    {id:"nightHeart",name:"Srdce noci",price:"S",sequence:night},
    {id:"musty",name:"Sklepní kvas",price:"D"},
    {id:"archiveFlower",name:"Pampeliškové archivní víno",price:"S",needs:[["amphoraFound"],["archiveFlowerBound"],["wet"]],blocks:[]},
    {id:"archiveOpal",name:"Opálové archivní víno",price:"A",needs:[["amphoraFound"],["archiveOpalBound"],["wet"]],blocks:[]},
    {id:"dandelion",name:"Pampeliškové víno",price:"S",needs:[["barrelFound"],["dandelionHeads"],["crystal"]],blocks:[]},
    {id:"grey",name:"Myší šeď",price:"B",needs:[["barrelFound"],["trapArmed"],["mouseMeal"]],blocks:[]},
    {id:"mud",name:"Kalná směs",price:"E",needs:[["skull"],["crystal"],["toxin"]],blocks:[]},
    {id:"curd",name:"Sražené mléko",price:"D",needs:[["skull"],["toxin"]],blocks:["crystal"]},
    {id:"glass",name:"Hořké sklo",price:"D",needs:[["crystal"],["toxin"]],blocks:["skull"]},
    {id:"opal",name:"Opálové mléko",price:"S",needs:[["skull"],["crystal"]],blocks:["toxin"]},
    {id:"cream",name:"Smetanové víno",price:"A",needs:[["skull"],["bones","lime"]],blocks:["crystal","toxin"]},
    {id:"milk",name:"Mléčné víno",price:"B",needs:[["skull"]],blocks:["crystal","toxin","calcium"]},
    {id:"bird",name:"Holubí rubín",price:"S",needs:[["barrelFound"],["egg","pigeon"]],blocks:["skull","crystalToxin"]},
    {id:"pearl",name:"Perleťové víno",price:"A",needs:[["shell"],["crystal"],["dry"]],blocks:["wet","toxin","skull","prey"]},
    {id:"mineral",name:"Fialová žíla",price:"B",needs:[["crystal"]],blocks:["skull","toxin","prey","pearlReady"]},
    {id:"amber",name:"Jantar ze tmy",price:"A",needs:[["toxin"],["seed"]],blocks:["skull","crystal","prey"]},
    {id:"small",name:"Drobné jiskry",price:"D",needs:[["toxin"]],blocks:["skull","crystal","prey","seed"]},
    {id:"amphora",name:"Víno z amfory",price:"B",needs:[["archiveBase"],["wet"]],blocks:["strong","prey"]},
    {id:"large",name:"Samet po dešti",price:"B",needs:[["wet"]],blocks:["archiveBase","strong","prey"]},
    {id:"wild",name:"Planý vějíř",price:"C",needs:[["seed","boneRich"]],blocks:["strong","prey","wet"]},
    {id:"normal",name:"Rubín od zdi",price:"C",needs:[],blocks:["strong","prey","wet","seed","boneRich"]}
  ].map((wine,index,all) => {
    const math=cropFactors(wine.id);
    const dl=wine.id==="mineral"?[math.dl,cropFactors(wine.id,{wet:true}).dl]:[math.dl];
    if (wine.relic) return {...wine,math,dl,needs:[[wine.relic]],blocks:[]};
    if (wine.sequence || wine.price==="SS" || wine.id==="musty") return {...wine,math,dl,needs:[],blocks:wine.sequence?["ritualExtra"]:[]};
    const localRelics=all.filter(other=>other.relic && other.from.includes(wine.id)).map(other=>other.relic);
    const blocks = [...wine.blocks,"ritualResult",...localRelics];
    if (wine.id === "archiveFlower" || wine.id === "archiveOpal") return {...wine,blocks,math,dl};
    if (wine.id !== "dandelion") {
      if (wine.id !== "grey") blocks.push("mouseMeal");
      if (!blocks.includes("crystal") && !blocks.includes("strong")) blocks.push("dandelionReady");
    }
    if (!blocks.includes("wet") && !blocks.includes("amphoraFound")) blocks.push("archiveReady");
    return {...wine, blocks, math, dl};
  });

  const iconFiles = {
    houseRelic:"sprites/pod-zemi/houseRelic.png", coffinRelic:"sprites/pod-zemi/coffinRelic.png",
    firstRoot:"odrudy/vetvicka-1.png", secondRoot:"odrudy/vetvicka-2.png",
    glassWine:"sprites/lahve/glass.png", curdWine:"sprites/lahve/curd.png", mudWine:"sprites/lahve/mud.png",
    grain:"sprites/pod-zemi/grain.png", mycelium:"sprites/pod-zemi/mycelium.png",
    oak:"sprites/pod-zemi/oak.png", sickle:"sprites/pod-zemi/sickle.png", springstone:"sprites/pod-zemi/springstone.png",
    echo:"sprites/pod-zemi/echo.png", heart:"sprites/pod-zemi/heart.png",
    amphora:"sprites/pod-zemi/amphora.png", shell:"sprites/pod-zemi/shell.png",
    liveMouse:"sprites/nad-zemi/ziva-mys.png", burrow:"sprites/nad-zemi/nora.png", shoot:"sprites/casti-revy/ocko-jarni.png",
    dandelion:"sprites/nad-zemi/pampeliska-zluty-kvet.png",
    skull:"sprites/pod-zemi/skull.png", crystal:"sprites/pod-zemi/crystal.png", toxin:"sprites/pod-zemi/barrel.png",
    bones:"sprites/pod-zemi/bones.png", lime:"sprites/nad-zemi/lime.png", egg:"sprites/nad-zemi/egg.png",
    pigeon:"sprites/nad-zemi/pigeon.png", seed:"sprites/pod-zemi/seed-klicek.png",
    water:"odrudy/vlaha.png", nutrition:"odrudy/ziviny.png"
  };
  function follows(previous, group) {
    return group.every(key=>previous.includes(conditions[key].after));
  }
  const directions = {
    moleVelvet:["Nech révu získat ústa z toxického sudu nebo z dědictví. Alespoň jeden kořen musí dosáhnout hloubky "+moleWine.depth+" cm.","Klikni do krtčí chodbičky a nech do ní dorůst kořen. Ústa počkají i na další návštěvu. Úlovek vydrží do prvního úspěšného vinobraní téhle odrůdy."],
    agesBouquet:["Na pravém boku zasypaného domu zůstal vchod do síně. Zaveď tudy kořen dovnitř a dotkni se hliněného poháru u ohniště. Kosti v domě révě dodají živiny. Chuť z poháru si uchová pro všechny další násady u této zdi."],
    legendWine:["Na pohřebišti hledej rakev s proraženým čelem u nohou. Zleva protáhni kořen dovnitř až k jantarové sponě. Od tohoto nálezu budou mít další násady u téhle zdi chuť dávných legend."],
    kingsToast:["Na Mohylovém pohřebišti otevři Mízu a vyber větev I. Nejdřív na ní vyživ žílu krystalů. Stejnou větev protáhni zleva do rakve a vyživ jantarovou sponu.","Na větvi II vyživ staré kosti. Můžeš to udělat i dřív. Důležité je, aby krystal a spona dostaly mízu v tomto pořadí a kosti z druhé větve."],
    bloodSickle:["V Druidově studni vyber jednu větev kořene, připoj ji ke krystalu, srpu a Srdci skály a v tomto pořadí je vyživ. Na druhé větvi vyživ kravskou lebku a toxický sud v libovolném pořadí. Mezi větvemi můžeš přepínat po každém kroku."],
    twinMoon:["V Jeskyni ozvěn doveď jednu větev k Druidově misce, dutému kameni a Srdci skály. Jejich vyživením v tomto pořadí vznikne na větvi Srdce noci. Druhou větev napoj na druhou misku, dub a srp. Ta ponese Měsíční rosu. Obě chuti se spojí v jednom hroznu."],
    lastSip:["U Srdce podloží zvol Pokus ve sklepě a začni toxickým sudem. Krystal ti z něj udělá Hořké sklo, lebka Sražené mléko. Přidej zbývající přísadu a získáš Kalnou směs. Teprve tu pošli do Srdce skály. První tři chutě můžeš i samostatně sklidit."],
    malt:["Po odkvětu nech kořen nasát aspoň jedno spadlé zrnko. Jakmile u kmínku vyrostou i houby, slad provoní hrozny.","Pokud nejdřív vyživíš podhoubí, získáš Sklepní kvas."],
    sunCut:["Nejdřív nech dub probudit. Jakmile mu v kořenech začne proudit míza, skliď ji srpem."],
    oakBlood:["Probuď ostří srpu a pak jím nařízni spící dub. Do půdy prosáknou třísloviny. Přímo u rány porostou kořeny do jara o 25 % pomaleji. Čím dál od dubu, tím míň je to znát."],
    moonDew:["Začni Druidovou miskou. Pak vyživ dubový kořen a nakonec srp. Přidat rosu z misky k hotovému Zlatému řezu už je pozdě."],
    echoWine:["Nech kapku rosy z Druidovy misky rozeznít dutý kámen. Tady můžeš skončit se Znělcem. Pokud jako třetí vyživíš Srdce skály, získáš Srdce noci."],
    stillWine:["Začni u dutého kamene a potom vyživ Druidovu misku. Stejné dva předměty v opačném pořadí dají Znělec. Tiché víno je druhým krokem hotové."],
    nightHeart:["První dva kroky už dají Znělec. Ve stejném ročníku pokračuj z dutého kamene přímo k Srdci skály. Srdce musí být třetí."],
    musty:["Sklepní kvas vznikne, když letošní pořadí zabloudí mimo recepty. Zkus třeba nejprve vyživit podhoubí a pak zrno. Zkazit se může i dokončené víno, přidáš-li k němu další přísadu mimo platné pořadí."],
    normal:["Nech révu nasadit základní rubínové hrozny. Urodí se při nízké vláze, dokud v révě nepřevládne některý z ostatních receptů."],
    large:["Doveď kořen k prasklé trubce, k vodě na dně Druidovy studny nebo k vlhké kapse v jílu. Pokud jsi probudil spící semeno nebo řízek zdědil Chuť plodnosti, vyroste jeden hrozen navíc."],
    wild:["Kořenem probuď spící semeno. Stejného výsledku můžeš dosáhnout i bez semene, když objevíš staré kosti a réva má dost výživy."],
    small:["Stačí se kořenem jednou dotknout sudu s toxickým odpadem. Kal v révě zůstane po celý pobyt u zdi a rozdělí násadu mezi množství drobných bobulí."],
    mineral:["Doveď kořen k žíle krystalů. Za sucha dozrají lehčí bobule, voda je zvětší. Nález vrstevnatého kamene přidá dva hrozny."],
    pearl:[
      "Kořenem najdi perleťovou lasturu a krystalovou žílu v libovolném pořadí. Perleť i minerální míza zůstanou révě po celý pobyt u zdi.",
      "Při násadě udrž vláhu nejvýše na "+wetText+". S vyšší vláhou a čistým krystalem dostaneš Fialovou žílu (B). Aktivní kal a krystal dají Hořké sklo (D), míza lebky a krystal Opálové mléko (S). Se všemi třemi účinky vznikne Kalná směs (E).",
      "Přednost mají také splněné recepty na Pampeliškové víno nebo Myší šeď. Vejce i holub pozření letos nebo loni mohou s objeveným sudem dát Holubí rubín. Naplněná amfora může při vláze nad "+wetText+" dát příslušné archivní víno.",
      "Jeden hrozen dá 6 × 1,50 × 1,22 = 10,98 dl, po zaokrouhlení 11 dl (1,1 l). Před zaokrouhlením počtu hroznů se od základní násady odečte jeden. Cenová třída odrůdy je A."
    ],
    amber:["Kořenem probuď spící semeno a dotkni se toxického sudu. Můžeš je objevit v libovolném pořadí, třeba i několik let od sebe. Réva si obě příměsi u téhle zdi podrží."],
    milk:["Dotkni se kořenem pokřivené kravské lebky. Bělavou mízu z čelistí pak réva ponese ve všech dalších násadách u této zdi."],
    cream:["K mléčné míze z lebky přidej vápník. Kořen ho může získat ze starých kostí, případně výhon ze spáry s vápennou omítkou."],
    opal:["Doveď kořen ke kravské lebce a ke krystalové žíle. Od nálezu druhé příměsi se budou v míze potkávat mléko a krystal."],
    glass:["Najdi krystalovou žílu a sud s toxickým odpadem. Kal s minerální mízou dá tvrdé, hořké bobule."],
    curd:["Spoj mléčnou mízu z pokřivené lebky s kalem ze sudu. Bílá šťáva z těchto hroznů se pod lisem srazí."],
    mud:["Najdi kravskou lebku, žílu krystalů a sud s toxickým odpadem. Jakmile má réva v míze všechny tři příměsi, dají dohromady Kalnou směs."],
    bird:["Ústa může řízek zdědit z toxického sudu u předchozí zdi. Výhon s ústy naveď k vejci nebo k holubovi na římse. Do násady se započte kořist z tohoto nebo minulého ročníku."],
    grey:["Probuď ústa místním sudem nebo zděděnou toxickou mízou. Kliknutím na otvor ve zdi doveď výhon k myší noře. Ústa počkají na prahu, až myš poběží domů. Úlovek ovlivní letošní i příští násadu."],
    dandelion:["Výhon s ústy naveď ke dvěma různým pampeliškám. Ukousnout můžeš žlutý květ i bílou hlávku. Pokud řízek zdědil Pampeliškový ocas, stačí ukousnout jednu místní hlávku. Ochutnávky u téže zdi vydrží přes zimu. Při násadě musí působit také krystalová míza."],
    amphora:["Kořenem odkryj zasypanou amforu a do révy přiveď vodu. Ve vláze se rozpustí zbytky starého vína, které ulpěly na vnitřní stěně nádoby.","Pokud si řízek přinesl Chuť staletí, má vinný kámen už v sobě. Stačí, aby při násadě vláha přesáhla "+wetText+". Pomůže i místní vlhká kapsa v jílu."],
    archiveFlower:[
      "Kořenem nejdřív vyhledej zbytky archivního vína v amfoře, aby réva nasála historii. A taky trochu prachu, špíny a hniloby. Víno sice není penicilin, ale plíseň se mu občas taky hodí.",
      "Historickou zatuchlost pak vyvaž moderností z toxického odpadu. A taky trochou radioaktivity.",
      "Teprve po sudu najdi dvě různé pampelišky. Výhony s ústy, které ze zcela zdravých a přírodních důvodů zmutovaly po kontaktu s toxickým sudem, jim ukousni obě zlatavé hlávky.",
      "Sláva, máš archivní pampeliškové víno! A trochu radioaktivity zdarma. (Ale o té zákazníkům neříkej.)"
    ],
    archiveOpal:["Kořenem otevři amforu. Až potom u stejné zdi poprvé najdi dosud neobjevenou krystalovou žílu. Když se do nádoby dostane dřív než obě žluté hlávky, amfora uchová její opálovou chuť i v dalších ročnících."]
  };
  const iconLabels = {
    mole:"Krtek v chodbičce",
    houseRelic:"Pohár z ohniště uvnitř domu",coffinRelic:"Jantarová spona uvnitř rakve",
    firstRoot:"Jedna větev kořene",secondRoot:"Druhá větev kořene",glassWine:"Hořké sklo",curdWine:"Sražené mléko",mudWine:"Kalná směs",
    grain:"Spící zrno", mycelium:"Podhoubí ohniště", oak:"Starý dubový kořen", sickle:"Druidův srp",
    springstone:"Druidova miska", echo:"Dutý kámen", heart:"Srdce skály",
    amphora:"Amfora", shell:"Perleťová lastura", toxin:"Sud s toxickým odpadem", dandelion:"Pampeliška", water:"Vláha", nutrition:"Živiny",
    shoot:"Výhon", burrow:"Myší nora ve zdi", liveMouse:"Myš", skull:"Kravská lebka", crystal:"Žíla krystalů",
    bones:"Staré kosti", lime:"Vápenná kapsa", egg:"Vejce", pigeon:"Holub", seed:"Spící semeno"
  };
  const formulas = {
    moleVelvet:["toxin","+","firstRoot","≥ "+moleWine.depth+" cm","⇒","mole"],
    kingsToast:["(","firstRoot","·","crystal","⇒","coffinRelic",")","+","(","secondRoot","·","bones",")"],
    bloodSickle:["(","firstRoot","·","crystal","⇒","sickle","⇒","heart",")","+","(","secondRoot","·","skull","+","toxin",")"],
    twinMoon:["(","firstRoot","·","springstone","⇒","echo","⇒","heart",")","+","(","secondRoot","·","springstone","⇒","oak","⇒","sickle",")"],
    lastSip:["toxin","⇒","(","glassWine","∨","curdWine",")","⇒","mudWine","⇒","heart"],
    musty:["mycelium","⇒","grain"],
    normal:["shoot"], wild:["seed","∨","(","bones","+","nutrition",")"],
    pearl:["shell","+","crystal","+","(","water","≤",wetText,")"],
    bird:["toxin","⇒","(","egg","∨","pigeon",")"],
    grey:["toxin","⇒","(","shoot","→","burrow",")","⇒","(","liveMouse","→","burrow",")"],
    dandelion:["(","toxin","⇒","(","2","×","dandelion",")",")","+","crystal"],
    archiveFlower:["amphora","⇒","(","(","toxin","⇒","(","2","×","dandelion",")",")","+","water",")"],
    archiveOpal:["amphora","⇒","(","crystal","+","water",")"]
  };
  function formulaTokens(wine) {
    if (wine.sequence) return wine.sequence.flatMap((key,i)=>i?["⇒",key]:[key]);
    if (formulas[wine.id]) return formulas[wine.id];
    const tokens=[];
    for (const group of wine.needs) {
      if (tokens.length) tokens.push("+");
      if (group.length>1) tokens.push("(");
      group.forEach((key,index)=>{
        if (index) tokens.push("∨");
        tokens.push(...conditions[key].icons);
      });
      if (group.length>1) tokens.push(")");
    }
    return tokens;
  }
  function iconURL(path,base) {
    return window.RevaGrafikaStromu?.[path] || new URL(path,base).href;
  }
  const symbols={"?":"neznámá přísada","=":"vzniká takto","⇒":"a potom","→":"k místu","+":"a současně","∨":"nebo","×":"krát","≤":"nejvýše","(":"",")":""};
  function equationText(wine,tokens=formulaTokens(wine)) {
    const spoken=tokens.map(t=>iconLabels[t] ?? symbols[t] ?? t).filter(Boolean).join(" ");
    const precise=wine.id==="normal"?"Výchozí hrozny révy bez zvláštního vlivu.":
      wine.sequence?"Kliknutím vyživ nalezené předměty v tomto pořadí. "+spoken:
      wine.id==="musty"?(tokens.includes("?")?"Chybné pořadí vyživení. Přesný postup dosud neznáš.":"Příklad chybného pořadí vyživení. "+spoken):spoken;
    return wine.name+" vzniká takto. "+precise;
  }
  function equation(wine,assetBaseURL,customIcons={},tokens=formulaTokens(wine)) {
    const formula=document.createElement("span");
    formula.className="wine-equation"; formula.setAttribute("role","img");
    const groups=[formula];
    formula.setAttribute("aria-label",equationText(wine,tokens));
    if (wine.id==="musty" && !tokens.includes("?")) {
      const example=document.createElement("small"); example.className="eq-example"; example.textContent="Např."; formula.append(example);
    }
    function picture(kind,path,label) {
      const frame=document.createElement("span"), img=document.createElement("img");
      frame.className="eq-icon"; frame.dataset.kind=kind; frame.title=label;
      img.alt=""; img.draggable=false; img.src=customIcons[kind] || iconURL(path,assetBaseURL);
      frame.append(img); return frame;
    }
    formula.append(picture("wine","sprites/lahve/"+wine.id+".png",wine.name));
    for (const token of ["=",...tokens]) {
      if (token==="(") {
        const group=document.createElement("span"); group.className="eq-group";
        groups.at(-1).append(group); groups.push(group);
      }
      if (iconFiles[token] || customIcons[token]) {
        const label=wine.id==="archiveFlower" && token==="dandelion"?"Nově objevená žlutá pampeliška":iconLabels[token];
        groups.at(-1).append(picture(token,iconFiles[token],label));
      } else {
        const op=document.createElement("span"); op.className="eq-sign"; op.textContent=token;
        if (symbols[token]) op.title=symbols[token];
        if (token==="?")op.classList.add("eq-unknown");
        groups.at(-1).append(op);
      }
      if (token===")") groups.pop();
    }
    return formula;
  }
  function cropMath(wine) {
    const decimal=v=>v.toFixed(2).replace(".",",");
    const signed=v=>v>0?"+"+v:v<0?"−"+Math.abs(v):"0";
    let weight=decimal(wine.math.weight), bunches=signed(wine.math.bunches);
    if (wine.id==="mineral") { weight+=" / ×"+decimal(cropFactors("mineral",{wet:true}).weight); bunches="0 / +2 s kamenem"; }
    if (wine.id==="large") bunches="0 / +1 se semenem";
    if (wine.id==="bird") bunches="+1 / +2 podle kořisti";
    return ["Hmotnost ×"+weight,"lis ×"+decimal(wine.math.press),"násada "+bunches];
  }
  function cropRequirements(wine) {
    const threshold=wetText;
    let water="Vláha při násadě může být libovolná.";
    if (wine.needs.some(group=>group.includes("wet"))) water="Při nasazování hroznů musí být vláha vyšší než "+threshold+".";
    if (wine.blocks.includes("wet")) water="Při nasazování hroznů smí být vláha nejvýše "+threshold+".";
    if (wine.id==="mineral") water="Do vláhy "+threshold+" platí první hmotnost a výlisnost. Při vyšší vláze platí druhá.";
    const nutrition=wine.id==="wild"?"Pro větev se starými kostmi musí být výživa + 0,2 × mulč vyšší než 1,05.":"";
    return {water,nutrition};
  }
  const feedGuide="Nejprve nálezy odkryj kořenem. Potom každý vyživ kliknutím na už objevený předmět, nejpozději do konce 29. dne. Každé vyživení spotřebuje 0,15 živin. Předmět lze vyživit jednou za ročník. Na jaře začíná pořadí znovu, objevené předměty zůstávají.";
  for (const wine of wines.filter(w=>w.price==="SS")) directions[wine.id].push("Do konce 29. dne pošli připojenému nálezu 0,15 živin. Sklep uchová vybrané kroky i přes zimu. Obřad zdi můžeš kdykoli zvolit pro běžnou sklizeň.");
  for (const wine of wines) {
    const keys=wine.needs.flat();
    const traits=Object.values(mutations).filter(trait=>trait.conditions.some(key=>keys.includes(key)));
    if (traits.length && wine.id!=="grey" && wine.id!=="bird")
      directions[wine.id].push("Řízek může pro tento recept zdědit "+traits.map(trait=>"„"+trait.name+"“").join(" nebo ")+". Každou příměs můžeš v přehledu Réva uspat a znovu probudit.");
  }
  for (const wine of wines.filter(w=>w.sequence || w.id==="musty")) {
    if (wine.sequence) directions[wine.id].unshift("Vyživ postupně "+wine.sequence.map(key=>iconLabels[key]).join(" ⇒ ")+".");
    directions[wine.id].push(wine.id==="malt"
      ?"Každá dávka stojí 0,15 živin. Když zrní a houby nestihnou letošní násadu, na jaře dostanou ještě jeden ročník."
      :feedGuide);
  }
  // Both the game and the text reader consult the same discoveries. A level,
  // ingredient, preview or in-progress mixture alone never counts as a bottle.
  const progressPrefix="reva-potme/uspechy/1/";
  const routes=new Set(["wild/seed","wild/bones","cream/bones","cream/lime"]);
  const wineFlags=new Map(wines.map(w=>[w.id,"wine/"+w.id]));
  function discovered({flags,mice},id) {
    // Derive the shared achievement from the two saved escapes, including older albums.
    if (id==="labFreedom") return flags.includes("labWindow") || flags.includes("labDrain");
    if (id==="labWindow" || id==="labDrain" || id==="labDinner") return flags.includes(id);
    if (id==="mouseCaught") return mice>0 || flags.includes("wine/grey");
    if (id==="dandelionBitten") return flags.includes(id) || flags.includes("wine/dandelion") || flags.includes("wine/archiveFlower");
    if (id==="pigeonEaten" || id==="ivyBitten" || routes.has(id)) return flags.includes(id);
    // Older games recorded the bird, but not the egg.
    if (id==="eggEaten") return flags.includes(id) || (flags.includes("wine/bird") && !flags.includes("pigeonEaten"));
    if (id==="milk" && flags.includes("milk")) return true;
    if (id===moleWine.id) return flags.includes("secretMole");
    return wineFlags.has(id) && flags.includes(wineFlags.get(id));
  }
  // Assemble the player's version before creating any text, icons or accessible labels.
  // The editorial catalogue can explicitly request the unabridged version.
  const relatedWine={moonDew:"sunCut",stillWine:"echoWine",echoWine:"nightHeart",nightHeart:"echoWine"};
  function recipeFor(wine,knows) {
    const {id}=wine;
    if (knows && !knows(id)) return {tokens:null,directions:[]};
    const full={tokens:formulaTokens(wine),directions:directions[id]};
    if (!knows) return full;
    const steps=full.directions;
    if (id==="wild" && !(knows("wild/seed") && knows("wild/bones"))) {
      if (knows("wild/seed")) return {tokens:["seed"],directions:["Kořenem probuď spící semeno.",...steps.slice(1)]};
      if (knows("wild/bones")) return {tokens:["bones","+","nutrition"],directions:["Najdi staré kosti a dopřej révě dost výživy."]};
      // Earlier saves contain the bottle, but no record of the ingredient.
      return {tokens:["?"],directions:["Planý vějíř zraje při nízké vláze."]};
    }
    if (id==="cream" && !(knows("cream/bones") && knows("cream/lime"))) {
      const text="K mléčné míze z lebky přidej vápník.";
      if (knows("cream/bones")) return {tokens:["skull","+","bones"],directions:[text+" Kořen ho získá ze starých kostí.",...steps.slice(1)]};
      if (knows("cream/lime")) return {tokens:["skull","+","lime"],directions:[text+" Výhon ho získá ze spáry s vápennou omítkou.",...steps.slice(1)]};
      return {tokens:["skull","+","?"],directions:[text]};
    }
    if (id==="bird") {
      const egg=knows("eggEaten"), bird=knows("pigeonEaten");
      if (!egg && !bird) return {tokens:null,directions:[]};
      if (!egg || !bird) return {tokens:["toxin","⇒",egg?"egg":"pigeon"],directions:[
        "Ústa získáš z toxického sudu nebo z řízku. Výhon s ústy naveď "+(egg?"k vejci":"k holubovi")+" na římse. Do násady se započte kořist z tohoto nebo minulého ročníku."]};
    }
    if (id==="pearl") {
      const lines=[steps[0]];
      lines.push(["mineral","glass","opal","mud"].every(knows)?steps[1]:"Při násadě udrž vláhu nejvýše na "+wetText+".");
      if (["dandelion","grey","bird","pigeonEaten","eggEaten","archiveOpal","archiveFlower"].every(knows)) lines.push(steps[2]);
      return {...full,directions:lines.concat(steps.slice(3))};
    }
    if (id==="malt" && !knows("musty")) return {...full,directions:[steps[0],steps[1],...steps.slice(3)]};
    if (relatedWine[id] && !knows(relatedWine[id])) return {...full,directions:[steps[0],...steps.slice(2)]};
    if (id==="musty" && !knows("malt")) return {tokens:["?","⇒","?"],directions:[
      "Sklepní kvas vznikne, když letošní pořadí vyživení neodpovídá žádnému receptu.",feedGuide]};
    if (id==="twinMoon" && !["moonDew","nightHeart"].every(knows)) return {...full,directions:[
      "V Jeskyni ozvěn vyživ na jedné větvi postupně Druidovu misku, dutý kámen a Srdce skály. Na druhé vyživ druhou misku, dub a srp.",...steps.slice(1)]};
    if (id==="lastSip" && !["glass","curd","mud"].every(knows)) return {
      tokens:["toxin","⇒","(","crystal","+","skull",")","⇒","heart"],directions:[
      "V Pokusu ve sklepě začni toxickým sudem. Potom vyživ krystal a lebku v libovolném pořadí. Nakonec pošli živiny do Srdce skály.",...steps.slice(1)]};
    return full;
  }
  return {conditions,wines,moleWine,mutations,seedBud,seedBudRule,iconFiles,iconLabels,follows,cropFactors,cropMath,cropRequirements,wetThreshold,waterCapacity,moisturePercent,moistureText,directions,iconURL,equation,equationText,recipeFor,progressPrefix,wineFlags,routes,discovered};
})();
if (typeof module!=="undefined" && module.exports) module.exports=window.RevaRecepty;
