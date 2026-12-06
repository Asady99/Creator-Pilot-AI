export const STAGES = Object.freeze(["Idea","Research","Outline","Script","Production","Review","Ready to publish"]);
export const FORMATS = Object.freeze(["Video","Short","Podcast","Article","Series episode"]);
const MAX_PROJECTS = 200;
const MAX_NOTES = 20_000;
export function normalizeProject(input, now = new Date().toISOString()) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new TypeError("Project must be an object");
  const title = String(input.title || "").trim().slice(0,100);
  if (!title) throw new TypeError("Project title is required");
  const format = FORMATS.includes(input.format) ? input.format : "Video";
  const stage = STAGES.includes(input.stage) ? input.stage : "Idea";
  const notes = String(input.notes || "").slice(0,MAX_NOTES);
  const id = typeof input.id === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(input.id) ? input.id : crypto.randomUUID();
  return { id,title,format,stage,notes,createdAt:typeof input.createdAt==="string"?input.createdAt:now,updatedAt:now };
}
export function validateWorkspace(data) {
  if (!data || data.schemaVersion !== 1 || !Array.isArray(data.projects) || data.projects.length > MAX_PROJECTS) throw new TypeError("Invalid workspace backup");
  const ids = new Set();
  const projects = data.projects.map(p=>normalizeProject(p));
  for (const p of projects) { if(ids.has(p.id)) throw new TypeError("Duplicate project id"); ids.add(p.id); }
  return { schemaVersion:1, exportedAt:typeof data.exportedAt==="string"?data.exportedAt:null, projects };
}
export function upsertProject(projects, input, now) {
  const project=normalizeProject(input,now), index=projects.findIndex(p=>p.id===project.id);
  const next=[...projects];
  if(index<0){if(next.length>=MAX_PROJECTS)throw new RangeError("Workspace project limit reached");next.unshift(project);}
  else next[index]=project;
  return next;
}
export function exportWorkspace(projects, now = new Date().toISOString()) {
  return {schemaVersion:1,exportedAt:now,projects:projects.map(p=>({...p}))};
}