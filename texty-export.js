// Reader provides plain text without glossary popovers.
(function(){
  "use strict";
  function markdown(rows,groups,includeSecrets=false){
    const sections=new Map();
    const reader=typeof module!=="undefined" && module.exports?require("./texty-cteni.js"):window.RevaCteni;
    for(const entry of rows){
      const parts=includeSecrets?entry.parts:entry.readParts || reader.visibleParts(entry);
      if(!parts.length)continue;
      if(!sections.has(entry.group))sections.set(entry.group,[]);
      sections.get(entry.group).push({...entry,parts});
    }
    const lines=["# Tajemný buket · Herní texty","",includeSecrets?"Včetně utajených zápisů.":"Bez utajených zápisů.",""];
    for(const [id,title] of groups){
      if(!sections.has(id))continue;
      lines.push("## "+title,"");
      for(const row of sections.get(id)){
        lines.push("<!-- "+row.id+" -->","### "+row.title+(row.secret?" · Utajený zápis":""),"");
        if(row.meta)lines.push(row.meta,"");
        for(const p of row.parts){
          const label=[p.label,p.secret?"Utajená pasáž":""].filter(Boolean).join(" · ");
          if(label)lines.push("#### "+label,"");
          lines.push(p.text.replace(/\r?\n/g,"  \n"),"");
        }
      }
    }
    return lines.join("\n");
  }
  if(typeof module!=="undefined" && module.exports)module.exports=markdown;
  else {
    window.RevaExportTextu=markdown;
    window.RevaStahnoutText=(name,content,type)=>{
      const url=URL.createObjectURL(new Blob([content],{type:type+";charset=utf-8"}));
      const link=document.createElement("a");
      link.href=url;link.download=name;
      document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
    };
  }
})();
