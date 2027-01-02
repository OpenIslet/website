// Stage 2 of /roadmap. Run with node scripts/roadmap-plates.mjs from the website root.
// Cobalt cells, coral vessel and paired oxygen symbols use the homepage drawing key.
// This conceptual view is not to scale.
import sharp from 'sharp';
import { begin, save, blue, grey, cell, vessel } from './illustration/ink.mjs';
import { oxygen } from './illustration/subjects.mjs';

begin(602, 360, 240);
const tissue = [
  [143,44,29], [185,38,27], [220,60,31], [247,94,32], [252,133,27],
  [226,172,38], [193,203,27], [149,192,35], [116,169,31], [97,129,28],
  [106,79,35], [153,87,37], [195,87,34], [208,138,39], [155,147,36], [135,114,30],
];
for (const [i,[x,y,r]] of tissue.entries()) {
  cell(x,y,r,i % 5 === 0 ? grey : blue,{rotate:i*31,ry:i%2 ? 1.04 : .94});
}

// A single winding capillary at the edge of the cell cluster.
vessel('M21 45 C80 46 59 124 87 160 C126 211 206 153 253 171 S302 212 339 210', 26, [
  [31,46,10], [56,66,61], [68,100,76], [76,136,72], [95,168,39],
  [125,182,8], [158,179,-13], [191,172,-12], [225,167,0],
  [259,174,24], [289,194,31], [321,209,8],
]);
for (const [x,y,s] of [
  [330,77,1.32], [308,117,1.26], [282,78,1.19], [265,109,1.13],
  [239,86,1.06], [227,115,.99], [26,137,1.21], [54,167,1.14], [95,134,1.01],
]) oxygen(x,y,s);
const folder = 'public/roadmap-art';
await save('oxygen',648,folder);

// The map uses the same seven views without downloading the full-size set.
for (const name of ['blueprint', 'dish', 'oxygen', 'mouse', 'batches', 'trial', 'match']) {
  await sharp(folder + '/' + name + '.webp')
    .resize(162)
    .webp({quality: 81, alphaQuality: 94, effort: 5})
    .toFile(folder + '/' + name + '-small.webp');
}
