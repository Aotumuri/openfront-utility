// Responsibility: loads bundled OpenFront map terrain and prepares cached preview layers (terrain, rival fill, player mask, borders).
import index from "@/Data/Maps/Index.json";
import { colorTerrain, findBorder, growTerritories, isLand } from "@/Core/MapTerritory";

/** A spawn point of a nation on a bundled map. */
interface MapSpawn {
  name: string;
  x: number;
  y: number;
}

/** Catalogue entry of one bundled map. */
export interface GameMapInfo {
  id: string;
  name: string;
  file: string;
  width: number;
  height: number;
  spawns: MapSpawn[];
}

/** How much land the player owns in the map preview. */
export type TerritorySize = "small" | "medium" | "all";

/** Canvas layers of one map, all at map resolution (one pixel per tile). */
export interface GameMapLayers {
  info: GameMapInfo;
  size: TerritorySize;
  terrain: HTMLCanvasElement;
  rivals: HTMLCanvasElement;
  playerMask: HTMLCanvasElement;
  borders: HTMLCanvasElement;
  /** Centre of the player's territory in tiles. */
  focus: { x: number; y: number };
}

/** Bundled maps, in display order. */
export const GAME_MAPS: GameMapInfo[] = index as GameMapInfo[];

/** Spawn the player starts on, per map id; the first spawn is used when absent. */
const HOME_SPAWN: Record<string, string> = { achiran: "Inishmann", europe: "Germany", britannia: "Norfolk", japan: "Kanto" };
const RIVAL_COUNT = 5;
/** Tiles per territory for the sizes that leave room for rivals. */
const TERRITORY_BUDGETS = { small: 500, medium: 3500 };
const RIVAL_COLORS = ["#b3413f", "#3f6fb3", "#3fa38a", "#9a55b3", "#c98a2e"];

const urls = import.meta.glob("../Data/Maps/*.bin", { query: "?url", import: "default", eager: true }) as Record<string, string>;
const terrainCache = new Map<string, Promise<Uint8Array>>();
const layerCache = new Map<string, Promise<GameMapLayers>>();

function makeCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function paintMask(layer: HTMLCanvasElement, mask: (i: number) => boolean, rgba: [number, number, number, number]): void {
  const ctx = layer.getContext("2d")!;
  const image = ctx.createImageData(layer.width, layer.height);
  for (let i = 0; i < layer.width * layer.height; i++) if (mask(i)) image.data.set(rgba, i * 4);
  ctx.putImageData(image, 0, 0);
}

function buildLayers(info: GameMapInfo, terrain: Uint8Array, size: TerritorySize): GameMapLayers {
  const { width, height } = info;
  const home = info.spawns.find((s) => s.name === HOME_SPAWN[info.id]) ?? info.spawns[0];
  const rivals = (size === "all" ? [] : info.spawns)
    .filter((s) => s !== home)
    .sort((a, b) => Math.hypot(a.x - home.x, a.y - home.y) - Math.hypot(b.x - home.x, b.y - home.y))
    .slice(0, RIVAL_COUNT);
  // Owner 1 is the player, 2.. are rivals; one shared budget keeps their sizes comparable.
  const owner = size === "all" ? Uint8Array.from(terrain, (b) => (isLand(b) ? 1 : 0)) : growTerritories(terrain, width, height, [home, ...rivals], TERRITORY_BUDGETS[size]);

  const terrainLayer = makeCanvas(width, height);
  terrainLayer.getContext("2d")!.putImageData(new ImageData(colorTerrain(terrain), width, height), 0, 0);

  const rivalLayer = makeCanvas(width, height);
  const rivalCtx = rivalLayer.getContext("2d")!;
  rivalCtx.globalAlpha = 0.7;
  rivals.forEach((_, k) => {
    const layer = makeCanvas(width, height);
    const hex = RIVAL_COLORS[k % RIVAL_COLORS.length];
    paintMask(layer, (i) => owner[i] === k + 2, [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16), 255]);
    rivalCtx.drawImage(layer, 0, 0);
  });

  const playerMask = makeCanvas(width, height);
  paintMask(playerMask, (i) => owner[i] === 1, [0, 0, 0, 255]);

  const borders = makeCanvas(width, height);
  const borderCtx = borders.getContext("2d")!;
  for (let id = 2; id < 2 + rivals.length; id++) {
    const edge = findBorder(owner, width, height, id);
    const layer = makeCanvas(width, height);
    paintMask(layer, (i) => edge[i] === 1, [0, 0, 0, 90]);
    borderCtx.drawImage(layer, 0, 0);
  }
  const playerEdge = findBorder(owner, width, height, 1);
  const playerBorder = makeCanvas(width, height);
  paintMask(playerBorder, (i) => playerEdge[i] === 1, [255, 255, 255, 230]);
  borderCtx.drawImage(playerBorder, 0, 0);

  let sumX = 0;
  let sumY = 0;
  let count = 0;
  for (let i = 0; i < owner.length; i++) {
    if (owner[i] !== 1) continue;
    sumX += i % width;
    sumY += Math.floor(i / width);
    count++;
  }
  const focus = count > 0 ? { x: sumX / count, y: sumY / count } : { x: home.x, y: home.y };
  return { info, size, terrain: terrainLayer, rivals: rivalLayer, playerMask, borders, focus };
}

/**
 * Loads a bundled map and builds its preview layers; results are cached per map and size.
 * @param id Map id from GAME_MAPS.
 * @param size How much land the player owns.
 * @returns The prepared layers.
 */
export function loadGameMap(id: string, size: TerritorySize): Promise<GameMapLayers> {
  const info = GAME_MAPS.find((m) => m.id === id) ?? GAME_MAPS[0];
  const key = `${info.id}:${size}`;
  let layers = layerCache.get(key);
  if (!layers) {
    let terrain = terrainCache.get(info.id);
    if (!terrain) {
      terrain = fetch(urls[`../Data/Maps/${info.file}`])
        .then((r) => r.arrayBuffer())
        .then((buf) => new Uint8Array(buf));
      terrainCache.set(info.id, terrain);
    }
    layers = terrain.then((bytes) => buildLayers(info, bytes, size));
    layerCache.set(key, layers);
  }
  return layers;
}
