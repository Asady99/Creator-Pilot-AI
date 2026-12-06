import { exportWorkspace, normalizeProject, upsertProject, validateWorkspace } from "./src/workspace.mjs";
const KEY="creator-palette-workspace-v1";
const $=id=>document.getElementById(id);
let projects=load(),editingId=null;
function load(){try{const raw=localStorage.getItem(KEY);return raw?validateWorkspace(JSON.parse(raw)).projects:[]}catch{return[]}}
function save(){localStorage.setItem(KEY,JSON.stringify(exportWorkspace(projects)));render()}
function esc(v){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function render(){$("projectCount").textContent=projects.length+" projects";$("projects").innerHTML=projects.length?projects.map(p=>'<article class="project-card" data-id="'+esc(p.id)+'" tabindex="0" role="button" aria-label="Edit '+esc(p.title)+'"><h3>'+esc(p.title)+'</h3><div class="project-meta">'+esc(p.format.toUpperCase())+' · '+esc(p.stage.toUpperCase())+'</div><p>'+esc(p.notes.slice(0,180))+'</p></article>').join(""):'<div class="empty">No projects yet. Start with an idea, outline or script draft.</div>';document.querySelectorAll(".project-card").forEach(card=>{const open=()=>edit(card.dataset.id);card.addEventListener("click",open);card.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();open()}})})}
function showEditor(show){$("editor").hidden=!show;if(show)$("editor").scrollIntoView({behavior:"smooth",block:"start"})}
function edit(id=null){editingId=id;const p=projects.find(x=>x.id===id);$("editorTitle").textContent=p?"Edit project":"New project";$("title").value=p?.title||"";$("format").value=p?.format||"Video";$("stage").value=p?.stage||"Idea";$("notes").value=p?.notes||"";$("deleteProject").hidden=!p;showEditor(true)}
$("newProject").addEventListener("click",()=>edit());
$("closeEditor").addEventListener("click",()=>showEditor(false));
$("projectForm").addEventListener("submit",e=>{e.preventDefault();try{projects=upsertProject(projects,{id:editingId||undefined,title:$("title").value,format:$("format").value,stage:$("stage").value,notes:$("notes").value,createdAt:projects.find(p=>p.id===editingId)?.createdAt});save();showEditor(false)}catch(error){alert(error.message)}});
$("deleteProject").addEventListener("click",()=>{if(!editingId||!confirm("Delete this project from this browser?"))return;projects=projects.filter(p=>p.id!==editingId);save();showEditor(false)});
$("exportAll").addEventListener("click",()=>{const blob=new Blob([JSON.stringify(exportWorkspace(projects),null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="creator-palette-workspace.json";a.click();URL.revokeObjectURL(url)});
$("importFile").addEventListener("change",async e=>{const file=e.target.files?.[0];if(!file)return;try{const data=validateWorkspace(JSON.parse(await file.text()));if(!confirm("Replace this browser workspace with "+data.projects.length+" imported projects?"))return;projects=data.projects;save()}catch(error){alert("Import failed: "+error.message)}finally{e.target.value=""}});
render();