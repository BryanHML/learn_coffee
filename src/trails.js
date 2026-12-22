// Where the pig may go on the counter, as [x, z] in metres. It walks along the clear strip
// at the back, behind the machine, and turns off it only at places with nothing in the way.
export const BACK = -.506;
export const SPOTS = [[-.26, -.43], [0, BACK], [.28, -.42], [1, -.27], [1.12, -.1], [1.5, -.2], [1.78, -.4]];

export const trail = ([x, z], [x2, z2]) => [[x, z], [x, BACK], [x2, BACK], [x2, z2]];

// Somewhere new: far from here when it is scared.
export function choose([x, z], scared, random = Math.random) {
  const far = SPOTS.filter((s) => Math.hypot(s[0] - x, s[1] - z) > (scared ? .6 : .1));
  return far[Math.floor(random() * far.length)];
}
