'use strict';

const palettes = {
  ember: {
    name: 'Ember Dusk', sky: ['#242442', '#683548', '#cf6e61', '#f5ae78'],
    haze: '#ffc78f', orb: '#ffe2a5', cloud: '#fcb292', shadowCloud: '#543451',
    water: ['#6a555e', '#374a5b', '#172b3a'], crest: '#a0a8a0', shine: '#ffd091',
    far: ['#836477', '#604f69', '#464459'], rock: '#343447', fissure: '#665263',
    dark: '#202434', grass: '#d09963', plumage: '#302b3c', tower: ['#f7c194', '#ac7771', '#58475e'],
  },
  lagoon: {
    name: 'Verdigris Tide', sky: ['#152d39', '#29606a', '#849486', '#dfc389'],
    haze: '#ffe7ae', orb: '#fff0b4', cloud: '#e4cf9a', shadowCloud: '#365766',
    water: ['#71867b', '#245a5c', '#112f3b'], crest: '#95c5b4', shine: '#ffe3a5',
    far: ['#7b9090', '#597e80', '#416f73'], rock: '#304b4a', fissure: '#647166',
    dark: '#182c34', grass: '#c6a773', plumage: '#263f46', tower: ['#f5d6a2', '#8e9b85', '#496569'],
  },
  moon: {
    name: 'Violet Moon', sky: ['#191c3a', '#394074', '#786d9b', '#bba7bd'],
    haze: '#d2c5e9', orb: '#f6e7eb', cloud: '#ccbae0', shadowCloud: '#424369',
    water: ['#657092', '#34436e', '#141f3f'], crest: '#b3c7e0', shine: '#efdcf2',
    far: ['#9186a5', '#6c6b90', '#505878'], rock: '#333951', fissure: '#626684',
    dark: '#1b243a', grass: '#b0a4bd', plumage: '#232942', tower: ['#e6d6df', '#9c95b5', '#514d76'],
  },
};

const W = 1200;
const H = 690;
const horizon = 370;
const tau = Math.PI * 2;

function randomFrom(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function polygon(ctx, points, fill) {
  ctx.beginPath();
  points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
}

function line(ctx, points, color, width, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function gradient(ctx, x1, y1, x2, y2, colors) {
  const ink = ctx.createLinearGradient(x1, y1, x2, y2);
  colors.forEach((color, index) => ink.addColorStop(index / (colors.length - 1), color));
  return ink;
}

function sky(ctx, p) {
  ctx.fillStyle = gradient(ctx, 0, 0, 0, horizon + 25, p.sky);
  ctx.fillRect(0, 0, W, horizon + 1);
  const x = 320;
  const y = 232;
  const halo = ctx.createRadialGradient(x, y, 24, x, y, 165);
  halo.addColorStop(0, p.haze + 'd8');
  halo.addColorStop(.34, p.haze + '59');
  halo.addColorStop(1, p.haze + '00');
  ctx.fillStyle = halo;
  ctx.fillRect(150, 65, 340, 305);
  ctx.beginPath();
  ctx.arc(x, y, 51, 0, tau);
  ctx.fillStyle = gradient(ctx, 0, y - 51, 0, y + 51, [p.orb, p.haze]);
  ctx.fill();

  const random = randomFrom(720);
  for (let i = 0; i < 155; i++) {
    const cx = random() * 1340 - 75;
    const cy = 37 + random() * 309;
    const length = (14 + random() * 148) * (cy > 180 ? .72 : 1);
    const thin = 1 + random() ** 2 * 10;
    if (Math.hypot(cx - x, (cy - y) * 1.1) < 83 && cy < y + 14) continue;
    ctx.globalAlpha = .025 + random() * .14;
    const cloudInk = ctx.createLinearGradient(cx - length, cy, cx + length, cy);
    cloudInk.addColorStop(0, p.cloud + '00');
    cloudInk.addColorStop(.3, cy < 185 ? p.shadowCloud : p.cloud);
    cloudInk.addColorStop(.76, p.cloud);
    cloudInk.addColorStop(1, p.cloud + '00');
    ctx.fillStyle = cloudInk;
    ctx.beginPath();
    ctx.ellipse(cx, cy, length, thin, -.018, 0, tau);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

const ranges = [
  [[-45, 368], [37, 339], [79, 343], [128, 328], [159, 340], [201, 336], [241, 352], [314, 370]],
  [[-45, 375], [16, 356], [56, 343], [78, 345], [103, 331], [123, 337], [162, 361], [186, 360], [237, 374]],
  [[-38, 392], [44, 365], [74, 363], [94, 355], [114, 363], [131, 374], [173, 381], [224, 385]],
];

function ocean(ctx, p, phase, wind) {
  ctx.fillStyle = gradient(ctx, 0, horizon, 0, H, p.water);
  ctx.fillRect(0, horizon, W, H - horizon);
  ranges.forEach((ridge, index) => {
    polygon(ctx, [...ridge, [224, 396], [-45, 396]], gradient(ctx, 0, 330, 0, 396, [p.far[index], p.water[0]]));
  });
  const random = randomFrom(1504);
  for (let i = 0; i < 2310; i++) {
    const distance = random();
    const baseX = random() * 1260 - 30;
    const stretch = 2 + random() ** 1.7 * (10 + distance * 84);
    const delta = random() * tau;
    const wave = phase + delta;
    const y = horizon + distance ** 2 * (H - horizon) + Math.sin(wave) * distance * (1 + wind * 4);
    const x = baseX + Math.cos(wave) * (1 + 13 * distance) * wind;
    const glint = Math.abs(x - 320) < 15 + distance * 132 + random() * (10 + distance * 38);
    const lit = random() + .16 * Math.sin(wave) > .4;
    const color = glint && lit ? p.shine : lit ? p.crest : p.dark;
    const alpha = glint && lit ? .23 + random() * .55 : .09 + random() * .22;
    line(ctx, [[x, y], [x + stretch * .42, y - distance * .9], [x + stretch, y]], color, .42 + distance * (1.5 + wind), alpha);
  }
}

const land = [
  [1200, 303], [1170, 296], [1144, 310], [1120, 307], [1082, 322], [1064, 333],
  [1025, 326], [998, 333], [975, 343], [945, 340], [927, 349], [903, 346],
  [886, 354], [862, 351], [833, 362], [815, 360], [782, 379], [744, 396],
  [706, 417], [712, 428], [735, 432], [748, 451], [799, 464], [845, 474],
  [914, 488], [977, 507], [1070, 511], [1134, 530], [1200, 541],
];

function cliffs(ctx, p) {
  const rockFace = gradient(ctx, 0, 316, 0, 542, [p.fissure, p.rock, p.dark]);
  polygon(ctx, land, rockFace);
  ctx.save();
  polygon(ctx, land);
  ctx.clip();
  polygon(ctx, [[720,418],[784,373],[850,353],[910,351],[996,332],[1090,319],[1200,285],[1200,333],[1031,368],[995,366],[916,386],[857,381],[805,402]], p.fissure);
  polygon(ctx, [[746,425],[781,397],[817,389],[799,449],[817,479],[781,465]], p.dark);
  polygon(ctx, [[843,389],[917,373],[946,364],[922,415],[880,473],[833,484],[869,431]], p.rock);
  polygon(ctx, [[992,363],[1060,345],[1085,351],[1061,391],[1048,460],[1003,477],[968,513],[957,480]], p.dark);
  polygon(ctx, [[1101,367],[1140,334],[1200,317],[1200,469],[1158,483],[1086,474],[1132,416]], p.rock);
  const random = randomFrom(8912);
  for (let i = 0; i < 296; i++) {
    const x = 705 + random() * 514;
    const y = 314 + random() * 230;
    const run = 5 + random() * 45;
    line(ctx, [[x, y], [x + run * .52, y - 5], [x + run, y - 7]], i % 3 ? p.dark : p.crest, .55 + random() * 1.8, .07 + random() * .25);
  }
  for (let i = 0; i < 32; i++) {
    const x = 742 + i * 14 + random() * 11;
    const y = 368 + random() * 140;
    line(ctx, [[x, y], [x - 12, y + 21], [x - 9, y + 35], [x - 16, y + 48]], p.dark, 1.9, .38);
  }
  ctx.restore();
  line(ctx, land.slice(0, 18), p.grass, 1.7, .54);
}

function pine(ctx, x, y, scale, ink) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  line(ctx, [[0, 0], [1, -29]], ink, 1.5);
  for (let i = 0; i < 5; i++) {
    const tip = -34 + i * 5.4;
    const spread = 3.6 + i * 1.6;
    polygon(ctx, [[1, tip], [spread, tip + 12], [2, tip + 10], [-spread, tip + 12], [-2, tip + 6]], ink);
  }
  ctx.restore();
}

function beacon(ctx, p, phase) {
  const lampX = 916;
  const lampY = 231;
  const sweep = Math.sin(phase) * 35;
  const ray = ctx.createLinearGradient(lampX, lampY, 380, lampY + 106);
  ray.addColorStop(0, p.orb + '96');
  ray.addColorStop(.32, p.haze + '31');
  ray.addColorStop(1, p.haze + '00');
  polygon(ctx, [[lampX, lampY - 5], [350, 267 + sweep], [350, 395 + sweep], [lampX, lampY + 4]], ray);
  line(ctx, [[lampX, lampY], [507, 293 + sweep]], p.orb, 1, .10);

  const paint = gradient(ctx, 889, 0, 943, 0, p.tower);
  polygon(ctx, [[888, 351], [899, 247], [933, 247], [946, 352], [928, 358], [897, 356]], paint);
  ctx.save();
  polygon(ctx, [[888, 351], [899, 247], [933, 247], [946, 352], [928, 358], [897, 356]]);
  ctx.clip();
  const random = randomFrom(222);
  for (let i = 0; i < 105; i++) {
    const y = 248 + random() * 107;
    const x = 891 + random() * 56;
    line(ctx, [[x, y], [x + 2 + random() * 8, y + .3]], p.rock, .7, .11 + random() * .15);
  }
  polygon(ctx, [[893, 280], [937, 282], [939, 293], [892, 292]], p.rock + 'b5');
  polygon(ctx, [[889, 316], [944, 319], [944, 329], [889, 327]], p.rock + 'b5');
  ctx.restore();
  polygon(ctx, [[906, 355], [907, 336], [910, 332], [918, 332], [921, 337], [922, 355]], p.dark);
  ctx.fillStyle = p.dark;
  ctx.fillRect(915, 260, 5, 9);
  ctx.fillRect(908, 301, 4, 8);
  polygon(ctx, [[895, 247], [900, 243], [934, 244], [941, 250], [938, 255], [898, 253]], p.dark);
  ctx.fillStyle = p.tower[0];
  ctx.fillRect(902, 220, 28, 24);
  ctx.fillStyle = p.orb;
  ctx.fillRect(907, 222, 18, 20);
  for (const x of [903, 914, 928]) line(ctx, [[x, 219], [x, 246]], p.dark, 2);
  polygon(ctx, [[895, 220], [900, 214], [913, 207], [916, 203], [932, 213], [937, 221]], p.dark);
  line(ctx, [[900, 216], [916, 206], [927, 212]], p.grass, 1.5, .83);
  line(ctx, [[916, 206], [916, 194]], p.dark, 1.7);
  const lantern = ctx.createRadialGradient(lampX, lampY, 1, lampX, lampY, 36);
  lantern.addColorStop(0, p.orb + 'db');
  lantern.addColorStop(.45, p.orb + '54');
  lantern.addColorStop(1, p.orb + '00');
  ctx.fillStyle = lantern;
  ctx.fillRect(lampX - 36, lampY - 36, 72, 72);
}

const stacks = [
  [[628, 479], [639, 465], [648, 432], [658, 429], [673, 449], [674, 472], [690, 484]],
  [[549, 497], [557, 478], [573, 469], [580, 486], [592, 493], [596, 502]],
  [[683, 527], [711, 506], [727, 507], [734, 520], [759, 526], [769, 535]],
];

function breakers(ctx, p, phase, wind) {
  const coastEdge = land.slice(19);
  for (let band = 0; band < 3; band++) {
    const foam = coastEdge.map(([x, y], index) => [
      x - 4 + band * 6,
      y + 5 + band * 5 + Math.sin(phase + index * .51 + band * .76) * (1 + wind * 4),
    ]);
    line(ctx, foam, p.crest, .8 + wind * .65, .29 - band * .063);
  }
  stacks.forEach((stack, index) => {
    const [left, y] = stack[0];
    const right = stack.at(-1)[0];
    const [, top] = stack[3];
    polygon(ctx, stack, gradient(ctx, left, top, right, y, [p.fissure, p.rock, p.dark]));
    line(ctx, stack.slice(0, 4), p.crest, 1.5, .35);
    for (let i = 0; i < 5; i++) {
      const swell = Math.sin(phase + i * .7 + index);
      const crestY = y + 3 + i * 3 + swell * (1 + 2 * wind);
      line(ctx, [[left - 16 - i * 4, crestY + 2], [left + 2, crestY], [right - i * 4, crestY + 5], [right + 25 + i * 6, crestY + 2]], p.crest, .9 + wind, .26 + .06 * swell);
    }
  });
}

function gull(ctx, p, x, y, scale, beat, turn) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(scale, scale);
  const lift = Math.sin(beat) * 7;
  const tips = Math.sin(beat - .48) * 12;
  ctx.beginPath();
  ctx.moveTo(1, 0);
  ctx.bezierCurveTo(-9, -4 - lift, -14, -4 - lift, -27, -1 - tips);
  ctx.quadraticCurveTo(-22, 2 - tips, -19, 3 - lift);
  ctx.quadraticCurveTo(-8, 2 - lift, 0, 4);
  ctx.bezierCurveTo(10, 0 - lift, 16, -2 - lift, 24, -4 - tips);
  ctx.quadraticCurveTo(19, -4 - tips, 16, -6 - lift);
  ctx.quadraticCurveTo(10, -8 - lift, 1, 0);
  ctx.fillStyle = p.plumage;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 2, 5, 1.9, -.12, 0, tau);
  ctx.fill();
  line(ctx, [[-1, 0], [8, -4 - lift], [15, -5 - tips * .55]], p.cloud, .8, .72);
  ctx.restore();
}

const bluff = [
  [-10, 564], [18, 558], [48, 569], [63, 560], [82, 579], [126, 585],
  [141, 602], [171, 599], [205, 622], [222, 625], [247, 646], [299, 664],
  [334, 690], [-10, 700],
];

function foreground(ctx, p, phase, wind) {
  polygon(ctx, bluff, gradient(ctx, 0, 558, 0, 690, [p.rock, p.dark]));
  line(ctx, bluff.slice(0, 12), p.grass, 2, .58);
  polygon(ctx, [[0,596],[64,571],[140,601],[171,602],[201,623],[104,650],[0,651]], p.rock);
  polygon(ctx, [[0,643],[89,622],[151,625],[230,644],[299,671],[97,691],[0,690]], p.dark);
  const random = randomFrom(81);
  for (let i = 0; i < 162; i++) {
    const x = random() * 302;
    const depth = random();
    const y = 577 + x * .33 + depth * 62;
    const height = 4 + random() ** 2 * (22 + depth * 35);
    const lean = Math.sin(phase * 2 + x / 49) * (1 + wind * 9) + 8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 1, y - height * .52, x + lean, y - height);
    ctx.strokeStyle = i % 4 ? p.grass : p.crest;
    ctx.lineWidth = .65 + depth;
    ctx.globalAlpha = .18 + random() * .48;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawTidelight(ctx, palette, progress, wind, skyLayer) {
  const p = palettes[palette];
  const phase = progress * tau;
  ctx.lineCap = 'round';
  if (skyLayer) ctx.drawImage(skyLayer, 0, 0);
  else sky(ctx, p);
  ocean(ctx, p, phase, wind);
  cliffs(ctx, p);
  breakers(ctx, p, phase, wind);
  [[810,369,.55],[833,360,.7],[852,357,.42],[978,344,.86],[995,339,1.22],[1020,333,.92],
    [1040,335,.73],[1089,327,1.35],[1113,316,.88],[1134,314,1.15],[1162,309,1.65],[1190,308,1.38]]
    .forEach(([x,y,scale]) => pine(ctx, x, y, scale, p.dark));
  beacon(ctx, p, phase);
  const beats = Math.round(4 + 6 * wind);
  for (let i = 0; i < 5; i++) {
    const angle = phase + i * .36;
    const x = 552 + Math.cos(angle) * (116 - i * 9) + i * 32;
    const y = 183 + Math.sin(angle * 2 + i * .52) * (14 + i * 2) + i * 13;
    gull(ctx, p, x, y, .64 - i * .066, phase * beats + i * 1.85, Math.sin(angle) * .103);
  }
  foreground(ctx, p, phase, wind);
}

function initStudio() {
  const get = id => document.getElementById(id);
  const ctx = get('coast').getContext('2d');
  const palette = get('palette');
  const wind = get('wind');
  const timeline = get('time');
  const play = get('play');
  if (!ctx) {
    get('timeline-help').textContent = 'This browser could not open the illustration canvas.';
    for (const input of [palette, wind, timeline, play]) input.disabled = true;
    return;
  }

  const backdrop = document.createElement('canvas');
  backdrop.width = W;
  backdrop.height = horizon + 1;
  const skyContext = backdrop.getContext('2d');
  let backdropPalette;
  let position = Number(timeline.value) / 1000;
  let request = null;
  let previous;
  function render() {
    if (backdropPalette !== palette.value) {
      if (skyContext) sky(skyContext, palettes[palette.value]);
      backdropPalette = palette.value;
      get('edition').textContent = palettes[palette.value].name + ' inks';
    }
    get('wind-label').value = wind.value + '%';
    get('time-label').value = (position * 12).toFixed(1) + ' s';
    timeline.setAttribute('aria-valuetext', get('time-label').value);
    drawTidelight(ctx, palette.value, position, Number(wind.value) / 100, skyContext ? backdrop : undefined);
  }
  function stop() {
    if (request !== null) cancelAnimationFrame(request);
    request = null;
    previous = undefined;
    play.textContent = 'Play scene';
  }
  function tick(now) {
    if (previous === undefined || now - previous >= 31) {
      if (previous !== undefined) position = (position + (now - previous) / 12000) % 1;
      previous = now;
      timeline.value = Math.round(position * 1000);
      render();
    }
    request = requestAnimationFrame(tick);
  }
  play.addEventListener('click', () => {
    if (request !== null) stop();
    else {
      play.textContent = 'Pause scene';
      request = requestAnimationFrame(tick);
    }
  });
  timeline.addEventListener('input', () => {
    stop();
    position = Number(timeline.value) / 1000;
    render();
  });
  palette.addEventListener('change', render);
  wind.addEventListener('input', render);
  render();
}

if (typeof document !== 'undefined') initStudio();
