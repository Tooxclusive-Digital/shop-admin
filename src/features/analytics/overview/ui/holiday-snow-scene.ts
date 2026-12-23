/**
 * The snow on Home. Flakes and small lights fall behind the page. They land on
 * anything marked `data-snow-ledge`, which is only the AI Assistant box, and
 * pass behind the rest. There they build up into a blanket that lies in front
 * of the page, hangs a little over the box, and keeps rising until the pointer
 * sweeps it away. The pointer also stirs what is still falling.
 *
 * Once the heading over the box is buried and nobody has touched the page for a
 * while, the last flakes land and it stops, until somebody is back.
 *
 * So there are two canvases of the same size: `behind` for what falls, and
 * `inFront` for the blanket. Lengths are CSS pixels, speeds pixels a second.
 */

/** The page's window, in square pixels, for each falling piece. */
const AREA_PER_PIECE = 15000;
const LIGHT_SHARE = 0.4;

/** A blanket is a row of heights, one for every few pixels of the ledge. */
const COLUMN = 4;
/**
 * It rises more slowly the nearer it gets to this, so it never just stops. On
 * the AI Assistant box it covers the heading and ends well under the figures.
 */
const TALLEST = 84;
/** Snow added by a flake landing: a wide, low swell, so no peaks form. */
const BUMP_REACH = 12;
const BUMP_HEIGHT = 0.62;
/** How quickly lumps round off, a second, and how much sooner sharp ones do. */
const SOFTENING = 0.09;
const SHARP = 8;
/** Neighbouring columns steeper than this slide down, as after a sweep. */
const STEEPEST = 4;
/** How far the ends of a deep blanket round over, and how far one hangs down. */
const END_REACH = 34;
const HANG = 5;

/** The snow's grain, drawn once and repeated along every blanket. */
const GRAIN = { width: 640, height: 128, detail: 1.5 };
/** Growing is slow, so an untouched blanket needs few redraws. */
const REDRAW_EVERY_MS = 120;

const STIR_REACH = 120;
/** Passing over the snow once clears it this far to each side. */
const SWEEP_REACH = 36;
/** The pointer only acts while it moves, and for a moment after. */
const STIRRING_MS = 200;

/** This deep on average, the blanket covers the heading over the box. */
const BURIED = 44;
/** Nothing touched for this long counts as nobody there. */
const AWAY_MS = 10_000;
/** While stopped, it still follows the page's size and theme this often. */
const CHECK_EVERY_MS = 1000;
const ACTIVITY = ["pointermove", "pointerdown", "keydown", "scroll", "resize"];

const MEASURE_EVERY_MS = 400;
const LONGEST_STEP_S = 0.05;

type Falling = {
  light: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  strength: number;
  /** Its own falling speed, which it returns to after being pushed. */
  pace: number;
  phase: number;
  spin: number;
};

type Powder = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
};

type Ledge = {
  left: number;
  top: number;
  width: number;
  height: number;
  corner: number;
  heights: Float32Array;
  /** How much of what lands stays in each column: 1 on average. */
  gather: Float32Array;
  /** How far it hangs over the ledge at each column. */
  hem: Float32Array;
  /** How high each column may get. */
  room: Float32Array;
};

const between = (min: number, max: number) => min + Math.random() * (max - min);
const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));

/** How far a rounded corner has dropped below the ledge's top at `x` along it. */
function cornerDrop(ledge: Ledge, x: number) {
  const fromEnd = Math.min(x, ledge.width - x);
  if (fromEnd >= ledge.corner) return 0;
  const across = ledge.corner - Math.max(fromEnd, 0);
  // Snow bridges the lowest part, so it doesn't run down a card's side.
  return Math.min(
    ledge.corner - Math.sqrt(ledge.corner ** 2 - across ** 2),
    12,
  );
}

/** A blanket's top and bottom at `x` along the ledge, measured from its top. */
function blanketAt(ledge: Ledge, x: number) {
  const drop = cornerDrop(ledge, x);
  const at = clamp(x / COLUMN, 0, ledge.heights.length - 1);
  const before = Math.floor(at);
  const after = Math.min(before + 1, ledge.heights.length - 1);
  const mix = (row: Float32Array) =>
    row[before] + (row[after] - row[before]) * (at - before);
  const deep = mix(ledge.heights);

  // Round at the ends, like the edge of a cushion: the deeper, the rounder.
  const reach = clamp(deep * 0.7, 6, END_REACH);
  const fromEnd = Math.max(Math.min(x, ledge.width - x), 0);
  const round = Math.sqrt(1 - (1 - Math.min(fromEnd / reach, 1)) ** 2);
  return {
    top: drop - deep * round,
    bottom: drop + mix(ledge.hem) * Math.min(deep / 8, 1) * round,
  };
}

/**
 * Where snow gathers along a ledge, the way wind leaves it: low swells of
 * different heights and widths, some running into each other.
 */
function makeHills(width: number) {
  const hills: { x: number; reach: number; height: number }[] = [];
  for (let x = between(12, 60); x < width; x += between(56, 140))
    hills.push({ x, reach: between(44, 100), height: between(0.4, 1) });

  const gather = Float32Array.from(
    { length: Math.ceil(width / COLUMN) + 1 },
    (_, i) => {
      let bare = 0.88;
      for (const hill of hills) {
        const away = Math.abs(i * COLUMN - hill.x) / hill.reach;
        if (away < 1)
          bare *= 1 - hill.height * (0.5 + 0.5 * Math.cos(Math.PI * away));
      }
      return 1 - bare;
    },
  );
  const average = gather.reduce((sum, g) => sum + g, 0) / gather.length;
  return gather.map((g) => 1 + (g / average - 1) * 0.3);
}

/** The uneven lower edge, where it hangs over the ledge. */
function makeHem(columns: number) {
  const first = between(0, 6);
  const second = between(0, 6);
  return Float32Array.from({ length: columns }, (_, i) => {
    const x = i * COLUMN;
    const wave = Math.sin(x / 34 + first) + Math.sin(x / 61 + second);
    return HANG * (1 + 0.3 * wave);
  });
}

/** A theme colour's red, green and blue, however it is written. */
function channelsOf(color: string) {
  const dot = document.createElement("canvas");
  dot.width = dot.height = 1;
  const context = dot.getContext("2d");
  if (!context) return [0, 0, 0];
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  return Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3));
}

/**
 * Soft slanting patches of shade over plain snow, speckled like the real thing.
 * Every wave fits the tile a whole number of times, so it repeats unseen.
 */
function makeGrain(snow: number[], shade: number[], strength: number) {
  const tile = document.createElement("canvas");
  tile.width = GRAIN.width * GRAIN.detail;
  tile.height = GRAIN.height * GRAIN.detail;
  const context = tile.getContext("2d");
  if (!context) return tile;

  const image = context.createImageData(tile.width, tile.height);
  const wave = (turns: number) => Math.sin(turns * Math.PI * 2);
  for (let y = 0, at = 0; y < tile.height; y++) {
    const v = y / tile.height;
    for (let x = 0; x < tile.width; x++, at += 4) {
      const u = x / tile.width;
      const bent = u + 0.04 * wave(v + u);
      const patches =
        wave(2 * bent + v) +
        0.6 * wave(3 * bent + v + 0.3) +
        0.25 * wave(5 * bent - v + 0.7);
      const patch = clamp((patches + 0.7) / 2.2, 0, 1);
      const soft = patch * patch * (3 - 2 * patch);
      const amount = strength * (0.12 + soft * (0.35 + Math.random() * 1.1));
      for (let c = 0; c < 3; c++)
        image.data[at + c] = snow[c] + (shade[c] - snow[c]) * amount;
      image.data[at + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return tile;
}

const covers = (ledge: Ledge, x: number) =>
  x >= ledge.left && x <= ledge.left + ledge.width;

export function startSnow(
  behind: HTMLCanvasElement,
  inFront: HTMLCanvasElement,
) {
  const context = behind.getContext("2d");
  const front = inFront.getContext("2d");
  const page = behind.parentElement;
  if (!context || !front || !page) return () => {};

  const flakePath = new Path2D(
    "M0-10.5v21M-9.1-5.25l18.2 10.5M-9.1 5.25l18.2-10.5",
  );
  const ledges = new Map<Element, Ledge>();
  let falling: Falling[] = [];
  let powder: Powder[] = [];
  let width = 0;
  let height = 0;
  let color = "";
  let snowLook = "";
  let grain: CanvasPattern | null = null;
  let shade = [0, 0, 0];
  let footShade = 0;
  let shadow = 0;
  let scale = 1;
  let lastBlankets = -Infinity;
  let lastMeasure = -Infinity;
  let lastFrame = 0;
  let frame = 0;
  let onScreen = true;
  let check = 0;
  let activeAt = performance.now();
  let stopping = false;

  // Held in window coordinates, so scrolling doesn't move it.
  const pointer = { x: 0, y: 0, vx: 0, vy: 0, movedAt: -Infinity };
  /** Where it was a frame ago, so a quick pass leaves no gaps. */
  let swept: { x: number; y: number } | null = null;

  const newPiece = (light: boolean, y: number): Falling => {
    // Bigger ones look nearer, so they are clearer and fall faster.
    const near = Math.random();
    return {
      light,
      x: Math.random() * width,
      y,
      vx: 0,
      vy: 0,
      size: light ? 8 + near * 7 : 6 + near * 6,
      strength: (light ? 0.35 : 0.28) + near * 0.26,
      pace: (light ? 34 : 42) + near * 24,
      phase: Math.random() * Math.PI * 2,
      spin: between(-0.7, 0.7),
    };
  };

  /** A piece that has landed or left starts again, unless it is stopping. */
  const again = (piece: Falling) =>
    stopping ? { ...piece, y: Infinity } : newPiece(piece.light, -20);

  /** Stops the snow when it is deep and nobody is there, or starts it again. */
  const stopOrStart = (now: number) => {
    const buried = Array.from(ledges.values()).some(
      ({ heights }) =>
        heights.reduce((sum, h) => sum + h, 0) / heights.length >= BURIED,
    );
    const stop = buried && now - activeAt > AWAY_MS;
    // From different heights above the page, so it doesn't start as one line.
    if (stopping && !stop)
      falling = falling.map((piece) =>
        piece.y === Infinity
          ? newPiece(piece.light, -20 - Math.random() * height)
          : piece,
      );
    stopping = stop;
  };

  /** Follows the page: its size, its theme, and where its cards are now. */
  const measure = () => {
    const box = behind.getBoundingClientRect();
    color = getComputedStyle(behind).color;
    const style = getComputedStyle(inFront);
    const shadeColor = style.getPropertyValue("--snow-shade").trim();
    const strength = Number(style.getPropertyValue("--snow-grain"));
    const look = [style.color, shadeColor, strength].join();
    if (look !== snowLook) {
      snowLook = look;
      shade = channelsOf(shadeColor);
      grain = front.createPattern(
        makeGrain(channelsOf(style.color), shade, strength),
        "repeat",
      );
      grain?.setTransform(new DOMMatrix().scale(1 / GRAIN.detail));
    }
    footShade = Number(style.getPropertyValue("--snow-foot"));
    shadow = Number(style.getPropertyValue("--snow-shadow"));

    scale = Math.min(window.devicePixelRatio || 1, 2);
    if (box.width !== width || box.height !== height) {
      const first = width === 0;
      width = box.width;
      height = box.height;
      for (const canvas of [behind, inFront]) {
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
      }
      const count = clamp(
        Math.round((width * height) / AREA_PER_PIECE),
        22,
        90,
      );
      falling = Array.from({ length: count }, (_, i) =>
        newPiece(i < count * LIGHT_SHARE, Math.random() * height),
      );
      if (!first) powder = [];
    }
    for (const layer of [context, front])
      layer.setTransform(scale, 0, 0, scale, 0, 0);

    const found = Array.from(page.querySelectorAll("[data-snow-ledge]"))
      .map((element) => ({ element, rect: element.getBoundingClientRect() }))
      .filter(({ rect }) => {
        const top = rect.top - box.top;
        return rect.width >= 40 && top > 4 && top <= height;
      });
    const seen = new Set<Element>();
    for (const { element, rect } of found) {
      seen.add(element);
      const known = ledges.get(element);
      const columns = Math.ceil(rect.width / COLUMN) + 1;
      const kept = known?.heights.length === columns ? known : undefined;
      const place = {
        left: rect.left - box.left,
        top: rect.top - box.top,
        width: rect.width,
        corner: Math.min(
          parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0,
          rect.height / 2,
          rect.width / 2,
        ),
      };
      const gather = kept?.gather ?? makeHills(rect.width);
      const most = gather.reduce((highest, g) => Math.max(highest, g), 0);
      ledges.set(element, {
        ...place,
        height: rect.height,
        heights: kept?.heights ?? new Float32Array(columns),
        gather,
        hem: kept?.hem ?? makeHem(columns),
        room: gather.map((g) => (TALLEST * g) / most),
      });
    }
    for (const element of ledges.keys())
      if (!seen.has(element)) ledges.delete(element);
  };

  const land = (ledge: Ledge, x: number, amount: number) => {
    const { heights, gather, room } = ledge;
    const middle = Math.round((x - ledge.left) / COLUMN);
    for (let i = middle - BUMP_REACH; i <= middle + BUMP_REACH; i++) {
      if (!room[i]) continue;
      const away = (i - middle) / BUMP_REACH;
      const slower = Math.max(1 - heights[i] / room[i], 0);
      heights[i] += amount * (1 - away * away) * gather[i] * slower;
    }
  };

  const slide = (ledge: Ledge, seconds: number) => {
    const { heights, room } = ledge;
    for (let i = 1; i < heights.length; i++) {
      const drop = heights[i - 1] - heights[i];
      if (Math.abs(drop) <= STEEPEST) continue;
      const moved = (drop - Math.sign(drop) * STEEPEST) * 0.25;
      heights[i - 1] -= moved;
      heights[i] += moved;
    }
    const soften = SOFTENING * seconds;
    let before = heights[0];
    for (let i = 1; i < heights.length - 1; i++) {
      const here = heights[i];
      const bend = before + heights[i + 1] - 2 * here;
      heights[i] += bend * soften * (1 + SHARP * Math.min(Math.abs(bend), 3));
      before = here;
    }
    for (let i = 0; i < heights.length; i++)
      heights[i] = Math.min(heights[i], room[i]);
  };

  /** Clears the snow the pointer passed over, throwing powder ahead of it. */
  const sweep = (
    ledge: Ledge,
    from: { x: number; y: number },
    to: { x: number; y: number },
  ) => {
    const { heights } = ledge;
    const { vx, vy } = pointer;
    const left = Math.min(from.x, to.x) - ledge.left;
    const right = Math.max(from.x, to.x) - ledge.left;
    const high = Math.min(from.y, to.y);
    const low = Math.max(from.y, to.y);
    const first = Math.max(Math.floor((left - SWEEP_REACH) / COLUMN), 0);
    const last = Math.min(
      Math.ceil((right + SWEEP_REACH) / COLUMN),
      heights.length - 1,
    );
    for (let i = first; i <= last; i++) {
      if (heights[i] < 0.2) continue;
      const cx = ledge.left + i * COLUMN;
      const surface = ledge.top + blanketAt(ledge, i * COLUMN).top;
      if (
        low < surface - SWEEP_REACH / 2 ||
        high > ledge.top + ledge.height / 2
      )
        continue;
      const along = i * COLUMN;
      const away = Math.max(left - along, along - right, 0);
      const force = 1 - away / SWEEP_REACH;
      if (force <= 0) continue;
      const taken = heights[i] * Math.min(force * 1.6, 0.9);
      heights[i] -= taken;

      // Some is pushed along the ledge, the rest flies off as powder.
      const ahead = i + Math.sign(vx) * 4;
      if (vx !== 0 && ahead >= 0 && ahead < heights.length)
        heights[ahead] = Math.min(
          heights[ahead] + taken * 0.25,
          ledge.room[ahead],
        );
      if (powder.length < 260 && Math.random() < taken * 0.4)
        powder.push({
          x: cx,
          y: surface + between(0, heights[i] + taken),
          vx: vx * between(0.15, 0.45) + between(-40, 40),
          vy: vy * 0.2 - between(30, 120),
          size: between(0.8, 2.2),
          life: 1,
        });
    }
  };

  const move = (seconds: number, now: number) => {
    const box = behind.getBoundingClientRect();
    const px = pointer.x - box.left;
    const py = pointer.y - box.top;
    const stirring = now - pointer.movedAt < STIRRING_MS;
    const here = stirring ? { x: px, y: py } : null;

    for (const ledge of ledges.values()) {
      if (here) sweep(ledge, swept ?? here, here);
      slide(ledge, seconds);
    }
    swept = here;

    falling.forEach((piece, i) => {
      if (piece.y === Infinity) return;
      if (stirring) {
        const dx = piece.x - px;
        const dy = piece.y - py;
        const distance = Math.hypot(dx, dy) || 1;
        if (distance < STIR_REACH) {
          const force = (1 - distance / STIR_REACH) * seconds;
          piece.vx += ((dx / distance) * 900 + pointer.vx * 2.4) * force;
          piece.vy += ((dy / distance) * 900 + pointer.vy * 2.4) * force;
        }
      }
      const calm = Math.exp(-2.2 * seconds);
      piece.vx *= calm;
      piece.vy *= calm;
      piece.phase += seconds;
      const fromY = piece.y;
      piece.x += (piece.vx + Math.sin(piece.phase * 0.9) * 9) * seconds;
      piece.y += (piece.vy + piece.pace) * seconds;

      for (const ledge of ledges.values()) {
        if (!covers(ledge, piece.x)) continue;
        const along = piece.x - ledge.left;
        const surface = ledge.top + blanketAt(ledge, along).top;
        if (piece.y < surface || piece.y > ledge.top + ledge.height) continue;
        if (fromY <= surface + 6) {
          // Lights are half melted already, so they add less.
          land(ledge, piece.x, piece.light ? BUMP_HEIGHT / 2 : BUMP_HEIGHT);
          falling[i] = again(piece);
        } else {
          // Blown in from the side: it goes round the card, not behind it.
          const nearLeft = along < ledge.width / 2;
          piece.x = nearLeft ? ledge.left - 1 : ledge.left + ledge.width + 1;
        }
        return;
      }
      if (piece.y > height + 20 || piece.x < -60 || piece.x > width + 60)
        falling[i] = again(piece);
    });

    powder = powder.filter((speck) => {
      speck.vy += 300 * seconds;
      speck.vx *= Math.exp(-1.5 * seconds);
      speck.x += speck.vx * seconds;
      speck.y += speck.vy * seconds;
      speck.life -= seconds * 0.9;
      // Gone once it reaches a card, rather than falling on behind it.
      for (const ledge of ledges.values())
        if (
          covers(ledge, speck.x) &&
          speck.y > ledge.top + 2 &&
          speck.y < ledge.top + ledge.height
        )
          return false;
      return speck.life > 0;
    });
  };

  /** The blanket's shape, in lengths from its ledge's top left corner. */
  const outline = (ledge: Ledge) => {
    // Closer together towards the ends, where it curves the most.
    const ends = Array.from(
      { length: 12 },
      (_, i) => END_REACH * (i / 12) ** 2,
    );
    const stops = [...ends];
    for (let x = END_REACH; x < ledge.width - END_REACH; x += COLUMN)
      stops.push(x);
    stops.push(
      ledge.width - END_REACH,
      ...ends.reverse().map((x) => ledge.width - x),
    );

    const edges = stops.map((x) => ({ x, ...blanketAt(ledge, x) }));
    const path = new Path2D();
    path.moveTo(0, edges[0].top);
    for (const { x, top } of edges) path.lineTo(x, top);
    for (const { x, bottom } of edges.reverse()) path.lineTo(x, bottom);
    path.closePath();
    return path;
  };

  const drawBlankets = () => {
    front.clearRect(0, 0, width, height);
    const tint = (strength: number) => `rgb(${shade.join(" ")} / ${strength})`;

    for (const ledge of ledges.values()) {
      const tallest = ledge.heights.reduce((most, h) => Math.max(most, h), 0);
      if (tallest < 0.4 || !grain) continue;
      const path = outline(ledge);
      front.save();
      front.translate(ledge.left, ledge.top);
      // A soft shadow tells white snow from a white page, without an outline.
      front.shadowColor = tint(shadow);
      front.shadowBlur = 6 * scale;
      front.shadowOffsetY = scale;
      front.fillStyle = grain;
      front.fill(path);
      front.shadowColor = "transparent";

      const foot = front.createLinearGradient(
        0,
        -tallest * 0.55,
        0,
        HANG * 1.6,
      );
      foot.addColorStop(0, tint(0));
      foot.addColorStop(1, tint(footShade));
      front.fillStyle = foot;
      front.fill(path);
      front.restore();
    }

    front.fillStyle = color;
    for (const speck of powder) {
      front.globalAlpha = speck.life * 0.5;
      front.beginPath();
      front.arc(speck.x, speck.y, speck.size, 0, Math.PI * 2);
      front.fill();
    }
    front.globalAlpha = 1;
  };

  const drawFalling = () => {
    context.clearRect(0, 0, width, height);
    context.fillStyle = color;
    context.strokeStyle = color;
    context.lineCap = "round";
    context.lineJoin = "round";

    for (const piece of falling) {
      // Fades over the last fifth, so the snow has no hard edge.
      const fade = clamp((1 - piece.y / height) * 5, 0, 1);
      const strength = piece.strength * fade;
      if (strength <= 0) continue;
      if (piece.light) {
        const radius = piece.size / 2;
        const twinkle = 0.7 + 0.3 * Math.sin(piece.phase * 1.6);
        for (const [part, alpha] of [
          [1, 0.14],
          [0.62, 0.24],
          [0.29, 1],
        ]) {
          context.globalAlpha = strength * twinkle * alpha;
          context.beginPath();
          context.arc(piece.x, piece.y, radius * part, 0, Math.PI * 2);
          context.fill();
        }
      } else {
        context.save();
        context.translate(piece.x, piece.y);
        context.rotate(piece.phase * piece.spin);
        context.scale(piece.size / 24, piece.size / 24);
        context.globalAlpha = strength;
        context.lineWidth = 2.2;
        context.stroke(flakePath);
        context.restore();
      }
    }

    context.globalAlpha = 1;
  };

  const step = (now: number) => {
    const seconds = Math.min((now - lastFrame) / 1000, LONGEST_STEP_S);
    lastFrame = now;
    if (now - lastMeasure > MEASURE_EVERY_MS) {
      measure();
      lastMeasure = now;
    }
    stopOrStart(now);
    move(seconds, now);
    drawFalling();
    const touched = powder.length > 0 || now - pointer.movedAt < STIRRING_MS;
    if (touched || now - lastBlankets > REDRAW_EVERY_MS) {
      drawBlankets();
      lastBlankets = now;
    }
    frame = 0;
    if (!onScreen) return;
    const still =
      stopping && !powder.length && falling.every(({ y }) => y === Infinity);
    if (still) check = window.setTimeout(run, CHECK_EVERY_MS);
    else frame = requestAnimationFrame(step);
  };

  const run = () => {
    if (frame || !onScreen) return;
    clearTimeout(check);
    lastFrame = performance.now();
    frame = requestAnimationFrame(step);
  };

  const onMove = (event: PointerEvent) => {
    const now = performance.now();
    const seconds = (now - pointer.movedAt) / 1000;
    if (seconds > 0 && seconds < STIRRING_MS / 1000) {
      const speed = (d: number) => clamp(d / seconds, -900, 900);
      // Smoothed, so one jumpy event doesn't fling everything.
      pointer.vx += (speed(event.clientX - pointer.x) - pointer.vx) * 0.4;
      pointer.vy += (speed(event.clientY - pointer.y) - pointer.vy) * 0.4;
    } else {
      pointer.vx = pointer.vy = 0;
    }
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.movedAt = now;
  };
  const onActivity = () => {
    activeAt = performance.now();
    run();
  };
  /** A finger can't hover, so on a touch screen a tap brushes instead. */
  const onDown = (event: PointerEvent) => {
    if (event.pointerType === "touch") onMove(event);
  };

  // Scrolled away: nothing to draw until it comes back.
  const watcher = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen) run();
  });
  watcher.observe(behind);
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onDown, { passive: true });
  for (const type of ACTIVITY)
    window.addEventListener(type, onActivity, { passive: true });
  run();

  return () => {
    watcher.disconnect();
    for (const type of ACTIVITY) window.removeEventListener(type, onActivity);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerdown", onDown);
    onScreen = false;
    cancelAnimationFrame(frame);
    clearTimeout(check);
  };
}
