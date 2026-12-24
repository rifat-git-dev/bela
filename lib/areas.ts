type Geo = [number, number];

/** The parts of Dhaka people can choose, as latitude and longitude. After a change, run scripts/roads.mjs. */
export const AREAS: Record<string, Geo> = {
  Agargaon: [23.7786, 90.3765], Badda: [23.783, 90.4275], Banani: [23.7925, 90.407], Dhanmondi: [23.748, 90.3755], Farmgate: [23.758, 90.39],
  Gulshan: [23.7935, 90.415], Jatrabari: [23.711, 90.434], Kamrangirchar: [23.713, 90.372], Khilgaon: [23.7507, 90.426], Lalbagh: [23.7195, 90.3885],
  Mirpur: [23.807, 90.3687], 'Mirpur 1': [23.7985, 90.3533], Mohakhali: [23.778, 90.4035], Mohammadpur: [23.7655, 90.3595], Motijheel: [23.728, 90.42], Rampura: [23.763, 90.421],
};
/** Kilometres in a straight line. */
const apart = (a: Geo, b: Geo) => Math.hypot((a[1] - b[1]) * 101.6, (a[0] - b[0]) * 111);
/** The closest area to a real position, or nothing when it is far outside the city. */
export function nearestArea(lat: number, lon: number): string | null {
  const [area, km] = Object.keys(AREAS).map(a => [a, apart(AREAS[a], [lat, lon])] as const).sort((a, b) => a[1] - b[1])[0];
  return km < 8 ? area : null;
}
