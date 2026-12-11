#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

function finish(output) {
  if (output) process.stdout.write(JSON.stringify(output));
  process.exit(0);
}

function inUnslopProject(file) {
  let dir = path.dirname(path.resolve(file));
  for (;;) {
    for (const name of [".unslop-anything", ".unslopovich"]) {
      try {
        if (fs.statSync(path.join(dir, name)).isDirectory()) return true;
      } catch {}
    }
    const up = path.dirname(dir);
    if (up === dir) return false;
    dir = up;
  }
}

function run() {
  let payload;
  try {
    payload = JSON.parse(fs.readFileSync(0, "utf8"));
  } catch {
    return finish();
  }
  const file = payload && payload.tool_input && payload.tool_input.file_path;
  if (typeof file !== "string" || !file) return finish();
  const { scan, stackForFile } = require("./detect.js");
  if (!stackForFile(file) || !fs.existsSync(file)) return finish();
  if (!process.argv.includes("--always") && !inUnslopProject(file)) return finish();
  let findings;
  try {
    findings = scan([file]).findings;
  } catch {
    return finish();
  }
  if (!findings.length) return finish();
  const name = path.basename(file);
  const shown = findings.slice(0, 10).map((f) => `- line ${f.line}, ${f.rule} (${f.severity}): ${f.message} Fix: ${f.fix}`);
  const more = findings.length > 10 ? `\n(${findings.length - 10} more: run the detector on the file to see them.)` : "";
  const context = `unslop-anything checked ${name} after the edit: ${findings.length} finding${findings.length === 1 ? "" : "s"}.\n${shown.join("\n")}${more}\nEach is a lead, not a verdict: confirm it in context, fix it now, or silence a false positive with an unslop-anything-ignore comment naming the rule.`;
  return finish({ hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext: context } });
}

try {
  run();
} catch {
  finish();
}
