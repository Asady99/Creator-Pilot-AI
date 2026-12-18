import { exportWorkspace, normalizeProject, upsertProject, validateWorkspace } from "./src/workspace.mjs";
import { readWorkspace, writeWorkspace } from "./src/storage.mjs";

const $=id=>document.getElementById(id);
let storage=null,storageAccessError=null;
try{storage=window.localStorage}catch(error){storageAccessError=error}
const loadResult=storage?readWorkspace(storage):{ok:false,projects:[],empty:false,error:storageAccessError?.message||"Browser storage is unavailable"};
let projects=loadResult.projects,editingId=null;
function setStorageStatus(message,isError=false){const node=$("storageStatus");node.textContent=message;node.dataset.state=isError?"error":"ok"}
function persist(nextProjects){
  const result=writeWorkspace(storage,nextProjects);
  if(!result.ok){setStorageStatus("Could not save this change: "+result.error+". Your current workspace remains unchanged.",true);return false}
  projects=nextProjects;setStorageStatus("Saved in this browser. Export a backup to keep a separate copy.");render();return true;
}
function esc(v){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function render(){
  $("projectCount").textContent=projects.length+" projects";
  $("projects").innerHTML=projects.length?projects.map(p=>'<article class="project-card" data-id="'+esc(p.id)+'" tabindex="0" role="button" aria-label="Edit '+esc(p.title)+'"><h3>'+esc(p.title)+'</h3><div class="project-meta">'+esc(p.format.toUpperCase())+' · '+esc(p.stage.toUpperCase())+'</div><p>'+esc(p.notes.slice(0,180))+'</p></article>').join(""):'<div class="empty">No projects yet. Start with an idea, outline or script draft.</div>';
  document.querySelectorAll(".project-card").forEach(card=>{const open=()=>edit(card.dataset.id);card.addEventListener("click",open);card.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();open()}})});
}
function showEditor(show){$("editor").hidden=!show;if(show)$("editor").scrollIntoView({behavior:"smooth",block:"start"})}
function edit(id=null){
  editingId=id;const p=projects.find(x=>x.id===id);$("editorTitle").textContent=p?"Edit project":"New project";
  $("title").value=p?.title||"";$("format").value=p?.format||"Video";$("stage").value=p?.stage||"Idea";$("notes").value=p?.notes||"";$("deleteProject").hidden=!p;showEditor(true);
}
$("newProject").addEventListener("click",()=>edit());
$("closeEditor").addEventListener("click",()=>showEditor(false));
$("projectForm").addEventListener("submit",e=>{e.preventDefault();try{const next=upsertProject(projects,{id:editingId||undefined,title:$("title").value,format:$("format").value,stage:$("stage").value,notes:$("notes").value,createdAt:projects.find(p=>p.id===editingId)?.createdAt});if(persist(next))showEditor(false)}catch(error){alert(error.message)}});
$("deleteProject").addEventListener("click",()=>{if(!editingId||!confirm("Delete this project from this browser?"))return;if(persist(projects.filter(p=>p.id!==editingId)))showEditor(false)});
function downloadWorkspaceBackup(){const blob=new Blob([JSON.stringify(exportWorkspace(projects),null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="creator-palette-workspace.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60_000)}
$("exportAll").addEventListener("click",downloadWorkspaceBackup);
$("importFile").addEventListener("change",async e=>{const file=e.target.files?.[0];if(!file)return;try{const data=validateWorkspace(JSON.parse(await file.text()));if(!confirm("Replace this browser workspace with "+data.projects.length+" imported projects? A backup of the current workspace will be downloaded first."))return;downloadWorkspaceBackup();if(persist(data.projects))showEditor(false)}catch(error){alert("Import failed: "+error.message)}finally{e.target.value=""}});
if(!loadResult.ok){setStorageStatus("Saved workspace could not be read ("+loadResult.error+"). Existing browser data has not been changed. Import a known-good backup to recover; do not create a blank replacement.",true);$("newProject").disabled=true;$("exportAll").disabled=true;$("projectForm").querySelectorAll("input,select,textarea,button").forEach(control=>control.disabled=true)}else{setStorageStatus(loadResult.empty?"No saved workspace yet. Create your first project; it will be stored only in this browser.":"Workspace loaded from this browser. Export a backup to keep a separate copy.")}
render();
