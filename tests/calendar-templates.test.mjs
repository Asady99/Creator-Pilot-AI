import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("../templates/", import.meta.url);
const parse = async file => (await readFile(new URL(file, root), "utf8")).trimEnd().split(/\r?\n/);

test("weekly calendar has three video and seven short-form planning slots", async () => {
  const lines = await parse("weekly-content-calendar.csv");
  assert.equal(lines.length, 11);
  assert.equal(lines.slice(1).filter(line => line.includes(",Video,3 per week,")).length, 3);
  assert.equal(lines.slice(1).filter(line => line.includes(",Short,1 per day,")).length, 7);
});

test("monthly documentary calendar has two 45-minute planning slots", async () => {
  const lines = await parse("monthly-documentary-calendar.csv");
  assert.equal(lines.length, 3);
  assert.equal(lines.slice(1).filter(line => line.includes(",Hybrid documentary,2 per month,45 minutes,")).length, 2);
});

test("templates retain research, fact-check, rights and human approval columns", async () => {
  for (const file of ["weekly-content-calendar.csv", "monthly-documentary-calendar.csv"]) {
    const [header, ...rows] = await parse(file);
    for (const column of ["Research Status","Fact Check Status","Rights Check Status","Human Approval"]) {
      assert.ok(header.includes(column), `${file} missing ${column}`);
    }
    assert.ok(rows.every(row => row.includes(",Required,")), "every publishing row must require human approval");
  }
});

test("workspace dashboard links directly to both planning templates and their instructions", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /templates\/weekly-content-calendar\.csv/);
  assert.match(html, /templates\/monthly-documentary-calendar\.csv/);
  assert.match(html, /templates\/README\.md/);
  assert.match(html, /approval remain required/);
});

test("template guidance warns about spreadsheet formula injection in user-entered content", async () => {
  const readme = await readFile(new URL("../templates/README.md", import.meta.url), "utf8");
  assert.match(readme, /user-entered text as untrusted/i);
  assert.match(readme, /beginning with `=`, `\\+`, `-` or `@`/);
  assert.match(readme, /Review imported cells before sharing/i);
});
