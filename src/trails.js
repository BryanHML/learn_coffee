// Where the pigs may go on the counter, as [x, z] in metres. They walk along the clear strip
// at the back, behind the machine, and turn off it only at places with nothing in the way.
export const BACK = -.506;
// Each place seats both pigs, left one first, and each seat has its own clear way to the strip,
// so either can leave first. A third number is the way that seat faces; the rest face the room.
export const PLACES = [
  [[-.365, -.443, 1.57], [-.25, -.42]], // behind the grinder, peeping out
  [[.25, -.42], [.345, -.42]],
  [[1.1, -.03], [1.195, -.05]],
  [[1.5, -.2], [1.595, -.22]],
  [[1.78, -.4], [1.875, -.4]],
];

export const trail = ([x, z], [x2, z2]) => [[x, z], [x, BACK], [x2, BACK], [x2, z2]];

// The number of a new place: far from here when they are scared.
export function choose(place, scared, random = Math.random) {
  const x = (i) => PLACES[i][0][0], far = PLACES.map((_, i) => i).filter((i) => Math.abs(x(i) - x(place)) > (scared ? .6 : .3));
  return far[Math.floor(random() * far.length)];
}
