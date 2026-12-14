// 인형뽑기 기계: a tall prize crane game. Glass box and lit header on top: top-heavy, the glass breaks easily.
import { B, BALL, BAR, CY, RBOX, deco, both, rep, SOUND } from '../itemKit.mjs';
const PINK = 0xf27aa8, DEEP = 0xc94f82, CREAM = 0xfff3e0, GLASS = 0xcfeaf7, CHROME = { metal: .85, rough: .2 };
const TOYS = [0xffcf4d, 0x7fd1ae, 0x9fb8ff, 0xf28b7a, 0xc9a0ff, 0xffffff, 0x8fda7f];
export default {
  name: '인형뽑기 기계', art: 'claw-machine', mass: 150, value: 2500000, str: 400, sound: SOUND.screen,
  parts: [
    B(.8, .9, .8, 0, .45, 0, PINK, { rough: .4 }),                              // cabinet
    B(.8, .72, .8, 0, 1.26, 0, GLASS, { glass: 1, rough: .05, w: .6 }),         // glass box (light for its size)
    B(.8, .24, .8, 0, 1.74, 0, DEEP, { w: 2.2, rough: .4 }),                     // lit header with the crane gantry (heavy)
    ...deco([
      // frame posts and the header sign
      ...both(s => both(e => B(.04, .72, .04, s * .38, 1.26, e * .38, CREAM))),
      B(.6, .14, .01, 0, 1.74, .401, CREAM), ...rep(5, i => BALL(.025, .025, .01, -.24 + i * .12, 1.74, .41, [0xffcf4d, 0x7fd1ae, 0xf28b7a, 0x9fb8ff, 0xffcf4d][i], { em: 0xffffff })),
      // prizes heaped on the floor of the glass box
      ...rep(14, i => { const x = -.27 + (i % 5) * .135, z = -.27 + Math.floor(i / 5) * .19, h = .95 + (i % 3) * .05;
        return [BALL(.07, .07, .07, x, h, z, TOYS[i % TOYS.length], { rough: .9 }), BALL(.03, .03, .03, x - .04, h + .06, z, TOYS[i % TOYS.length], { rough: .9 }), BALL(.03, .03, .03, x + .04, h + .06, z, TOYS[i % TOYS.length], { rough: .9 })]; }),
      // the claw on its cable
      BAR([.1, 1.62, -.05], [.1, 1.36, -.05], .006, 0x6b7482), CY(.04, .04, .1, 1.34, -.05, 0x9aa3ad, CHROME),
      ...[0, 120, 240].map(a => { const q = a * Math.PI / 180; return BAR([.1 + Math.sin(q) * .02, 1.32, -.05 + Math.cos(q) * .02], [.1 + Math.sin(q) * .06, 1.24, -.05 + Math.cos(q) * .06], .007, 0x9aa3ad, CHROME); }),
      // control panel, prize chute and coin slot
      RBOX(.8, .08, .22, .02, 0, .86, .47, CREAM, { rough: .4 }),
      BAR([-.15, .9, .48], [-.15, .99, .48], .012, 0x2b2f36), BALL(.03, .03, .03, -.15, 1.0, .48, 0xe5533d),
      CY(.045, .03, .12, .91, .48, 0xffcf4d, { em: 0x8a6a10 }),
      B(.26, .24, .02, -.18, .42, .401, 0x2b2f36), B(.08, .12, .02, .24, .62, .401, 0x6b7482, CHROME),
      ...rep(6, i => B(.7, .02, .005, 0, .12 + i * .045, .403, DEEP)),            // kick-plate stripes
    ]),
  ],
};
