import { cp, mkdir, readFile, writeFile } from "node:fs/promises";

const source = new URL("../dist/", import.meta.url);
const output = new URL("../github-pages/", import.meta.url);
await mkdir(output, { recursive: true });
for (const file of ["style.css", "envelope.js", "rsvp.js", "photos", "audio"]) {
  await cp(new URL(file, source), new URL(file, output), { recursive: true });
}
const html = await readFile(new URL("index.html", source), "utf8");
await writeFile(
  new URL("index.html", output),
  html.replace(
    'action="/api/rsvp"',
    'action="https://script.google.com/macros/s/AKfycby4aMUzZ8aDrjv5jiBeweIY9ZPBhSO_GwbIQq-GE4uoh-nWtI_-VOkf-RQlPcerCgh7/exec"',
  ),
);
await writeFile(new URL(".nojekyll", output), "");
