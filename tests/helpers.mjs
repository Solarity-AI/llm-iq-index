import { readFileSync } from "node:fs";
import vm from "node:vm";
/** Runs data.js in a sandbox (as the browser does) and returns its globals. */
export function loadData() {
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(readFileSync(new URL("../data.js", import.meta.url), "utf8") + "\n;globalThis.__out={M,META,rows,iqFor,topModels,rel};", ctx);
  return ctx.__out;
}
/** Runs data.js and then render.js in one sandbox, as both pages do, and returns the shared renderer. */
export function loadRenderer() {
  const ctx = {};
  vm.createContext(ctx);
  const src = ["../data.js", "../render.js"].map(f => readFileSync(new URL(f, import.meta.url), "utf8")).join("\n;");
  vm.runInContext(src + "\n;globalThis.__out={rows,META,math,calcBlock,evidence,modelHref,modelRows,slugOf,esc};", ctx);
  return ctx.__out;
}
