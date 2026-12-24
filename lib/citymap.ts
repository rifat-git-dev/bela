import type { LayerSpecification, StyleSpecification } from 'maplibre-gl';
import type { LonLat } from './dhaka';
import { ROADS, WATER, areaNames } from './names';

/* The street map: free tiles from OpenFreeMap, made from OpenStreetMap data. No key and no account. */
const STYLE = 'https://tiles.openfreemap.org/styles/bright';
let saved: Promise<StyleSpecification> | undefined;
export const loadStyle = () => saved ??= fetch(STYLE).then(r => { if (!r.ok) throw new Error(`Map style: ${r.status}`); return r.json(); }).catch(e => { saved = undefined; throw e; });

/* Evening colours, matched to the dark theme. The first rule that fits a layer's name is used. */
const NIGHT: [RegExp, string][] = [
  [/^water/, '#23466f'], [/park|wood|grass|cemetery/, '#2a4034'], [/building/, '#3a262d'], [/casing/, '#26141a'], [/path|pier/, '#4a333a'], [/rail|cablecar|ferry/, '#5d454d'],
  [/motorway|trunk|primary/, '#8d626d'], [/secondary|tertiary|link/, '#73505a'], [/highway|tunnel|bridge/, '#533a42'], [/boundary/, '#7b5a63'], [/background/, '#2c1a20'], [/./, '#311e25'],
];
function night(l: LayerSpecification): LayerSpecification {
  if (l.type === 'symbol') return { ...l, paint: { ...l.paint, 'text-color': /water/.test(l.id) ? '#9cc3f2' : '#ecd3d8', 'text-halo-color': '#21090f' } };
  const colour = NIGHT.find(([name]) => name.test(l.id))![1];
  if (l.type === 'fill') return { ...l, paint: { ...l.paint, 'fill-color': colour, ...(l.paint?.['fill-outline-color'] ? { 'fill-outline-color': colour } : {}) } };
  if (l.type === 'line') return { ...l, paint: { ...l.paint, 'line-color': colour } };
  return l.type === 'background' ? { ...l, paint: { 'background-color': colour } } : l;
}

export const line = (path: LonLat[]) => ({ type: 'Feature' as const, properties: {}, geometry: { type: 'MultiLineString' as const, coordinates: path.length ? [path] : [] } });
const round = { 'line-cap': 'round', 'line-join': 'round' } as const;
/* Shops, ponds, small lanes and tiny quarters are left without names: that data is untidy and hides the main areas. */
const NAMELESS = /shield|^poi|name-path|^label_|airport/;
const get = (k: string) => ['get', k];
/** One checked name per road or lake. Anything else stays without a name. */
const named = (list: Record<string, [string, string]>, bangla: boolean) => ['match', ['coalesce', get('name:en'), get('name_en'), ''], ...Object.entries(list).flatMap(([k, v]) => [k, v[bangla ? 1 : 0]]), ''];
/* Where the food of one area stands, in pixels. A phone has little height, so there the food stands in a row. */
export const SPREAD = [[0, 0], [56, 0], [28, 66], [-56, 0], [-28, 66], [84, 66]], ROW = [[0, 0], [50, 0], [100, 0], [-50, 0], [0, 64], [50, 64]];
/** Room that a marker or a tag needs: the area, the middle of the room from there in pixels, and its height. */
export interface Room { at: LonLat; x: number; y: number; size: number; shape: string }
export const marks = (list: Room[]) => ({ type: 'FeatureCollection' as const, features: list.map(({ at, x, y, size, shape }) => ({ type: 'Feature' as const, properties: { size, shape, at: [x / size, y / size] }, geometry: { type: 'Point' as const, coordinates: at } })) });
/** The letter height of a big area name at a zoom level. */
export const nameSize = (zoom: number) => 13 + Math.max(0, Math.min(5, zoom - 10));
const LEVELS = [[1, 9, 15, 'Noto Sans Bold'], [2, 11.8, 13.5, 'Noto Sans Regular'], [3, 13.2, 13, 'Noto Sans Regular']] as const;

/** The base map in one language and theme, with our own area names and an empty line for the trip. */
export function cityStyle(base: StyleSpecification, dark: boolean, bangla: boolean): StyleSpecification {
  const text = (value: unknown) => value as string;
  const layers = base.layers.filter(l => !NAMELESS.test(l.id)).map(l => l.type !== 'symbol' || !l.layout?.['text-field'] ? l
    : { ...l, layout: { ...l.layout, 'text-field': text(named(/water/.test(l.id) ? WATER : ROADS, bangla)) } } as LayerSpecification);
  const first = layers.findIndex(l => l.type === 'symbol');
  layers.splice(first, 0,
    { id: 'way-edge', type: 'line', source: 'way', layout: round, paint: { 'line-color': '#fff', 'line-width': 11 } },
    { id: 'way', type: 'line', source: 'way', layout: round, paint: { 'line-color': '#c5203d', 'line-width': 6 } });
  /* The last layer is placed first: names beside food, then the room the markers cover, then big areas, then small ones.
     A name that would be half hidden by a marker moves to the side, or waits until the person zooms in. */
  const paint = (level: number) => ({ 'text-color': level === 1 ? '#2d0b14' : '#5d3b43', 'text-halo-color': '#fff', 'text-halo-width': 1.6 });
  const look = (big: number, font: string) => ({ 'text-field': text(get(bangla ? 'bn' : 'en')), 'text-font': [font], 'text-size': ['interpolate', ['linear'], ['zoom'], 10, big - 2, 15, big + 3], 'text-max-width': 8, 'text-padding': 4 });
  const symbol = (layer: object) => layers.push({ type: 'symbol', ...layer } as LayerSpecification);
  for (const [level, minzoom, big, font] of [...LEVELS].reverse()) symbol({ id: `area-${level}`, source: 'areas', minzoom, filter: ['all', ['==', ['get', 'level'], level], ['==', ['get', 'own'], '']],
    layout: { ...look(big, font), 'text-variable-anchor': ['center', 'left', 'right', 'top', 'bottom'], 'text-justify': 'auto' }, paint: paint(level) });
  symbol({ id: 'covered', source: 'marks', layout: { 'text-field': ['get', 'shape'], 'text-font': ['Noto Sans Bold'], 'text-size': ['get', 'size'], 'text-allow-overlap': true, 'text-offset': ['array', 'number', 2, ['get', 'at']] }, paint: { 'text-opacity': 0 } });
  symbol({ id: 'area-own', source: 'areas', filter: ['==', ['get', 'own'], 'yes'],
    layout: { ...look(15, 'Noto Sans Bold'), 'text-allow-overlap': true, 'text-offset': ['array', 'number', 2, ['get', 'at']] }, paint: paint(1) });
  return { ...base, sources: { ...base.sources, way: { type: 'geojson', data: line([]) }, areas: { type: 'geojson', data: areaNames({}) }, marks: { type: 'geojson', data: marks([]) } }, layers: dark ? layers.map(l => l.id.startsWith('way') ? l : night(l)) : layers };
}
