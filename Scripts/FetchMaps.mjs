// Responsibility: downloads the 1/16-scale terrain of selected OpenFront maps and writes the bundled preview map data.
// Usage: node Scripts/FetchMaps.mjs
import { mkdir, writeFile } from "node:fs/promises";

const RAW = "https://raw.githubusercontent.com/openfrontio/OpenFrontIO/main/resources/maps";
const OUT = new URL("../Src/Data/Maps/", import.meta.url);
const MAP_IDS = ["achiran", "europe", "britannia", "japan"];

await mkdir(OUT, { recursive: true });
const index = [];
for (const id of MAP_IDS) {
  const manifest = await (await fetch(`${RAW}/${id}/manifest.json`)).json();
  const bin = Buffer.from(await (await fetch(`${RAW}/${id}/map16x.bin`)).arrayBuffer());
  const { width, height } = manifest.map16x;
  if (bin.length !== width * height) throw new Error(`${id}: unexpected map16x size ${bin.length}`);
  const ratio = manifest.map.width / width;
  const spawns = manifest.nations.map((n) => ({
    name: n.name,
    x: Math.round(n.coordinates[0] / ratio),
    y: Math.round(n.coordinates[1] / ratio),
  }));
  const fileName = id[0].toUpperCase() + id.slice(1);
  await writeFile(new URL(`${fileName}.bin`, OUT), bin);
  index.push({ id, name: manifest.name, file: `${fileName}.bin`, width, height, spawns });
  console.log(id, width, height, spawns.length);
}
await writeFile(new URL("Index.json", OUT), JSON.stringify(index, null, 1) + "\n");
