import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";

const assets = {
  "/": ["index.html", "text/html; charset=utf-8"],
  "/style.css": ["style.css", "text/css; charset=utf-8"],
  "/envelope.js": ["envelope.js", "text/javascript; charset=utf-8"],
  "/rsvp.js": ["rsvp.js", "text/javascript; charset=utf-8"],
  "/audio/vesna.mp3": ["audio/vesna.mp3", "audio/mpeg"],
};
for (const file of await readdir(new URL("../dist/photos/", import.meta.url))) {
  if (file.endsWith(".jpg")) assets["/photos/" + file] = ["photos/" + file, "image/jpeg"];
  if (file === "calla-lilies.png") assets["/photos/" + file] = ["photos/" + file, "image/png"];
}
const entries = await Promise.all(Object.entries(assets).map(async ([path, [file, type]]) => {
  const content = await readFile(new URL("../dist/" + file, import.meta.url));
  return [path, { type, body: content.toString("base64") }];
}));
const worker = await readFile(new URL("index.mjs", import.meta.url), "utf8");
const output = new URL("../dist/server/", import.meta.url);
await mkdir(output, { recursive: true });
await writeFile(new URL("index.js", output), "const assets = " +
  JSON.stringify(Object.fromEntries(entries)) + ";\n" + worker);
