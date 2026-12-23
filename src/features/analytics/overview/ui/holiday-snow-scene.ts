/**
 * The snow on Home, drawn on one canvas behind the page. Flakes and small
 * lights fall, land on anything marked `data-snow-ledge` and pile up along its
 * top edge, and pass behind the rest. A number on the mark is how deep the pile
 * may get, for one with text just above it. The pointer stirs what is falling
 * and sweeps the piles away.
 *
 * Lengths are CSS pixels, speeds are pixels a second. The canvas sits behind
 * the cards, so a pile can be drawn a little way into a card and the card's
 * own edge trims it.
 */

/** The page's window, in square pixels, for each falling piece. */
const AREA_PER_PIECE = 15000;
const LIGHT_SHARE = 0.4;

/** A pile is a row of heights, one for every few pixels of the ledge. */
const COLUMN = 4;
const DEEPEST = 24;
/** Snow added by a flake landing: a soft bump this wide and high. */
const BUMP_REACH = 4;
const BUMP_HEIGHT = 0.85;
/** Neighbouring columns steeper than this slide level. */
const STEEPEST = 2.4;

const STIR_REACH = 120;
const PUFF_REACH = 180;
const SWEEP_REACH = 24;
/** The pointer only acts while it moves, and for a moment after. */
const STIRRING_MS = 200;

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
  /** The drift this pile grows into: how high each column may get. */
  drift: Float32Array;
  deepest: number;
};

const between = (min: number, max: number) => min + Math.random() * (max - min);
const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));

/** How far a rounded corner has dropped below the ledge's top at `x` along it. */
function cornerDrop(ledge: Ledge, x: number) {
  const fromEnd = Math.min(x, ledge.width - x);
  if (fromEnd >= ledge.corner) return 0;
  const across = ledge.corner - Math.max(fromEnd, 0);
  return ledge.corner - Math.sqrt(ledge.corner ** 2 - across ** 2);
}

/**
 * A drift the way wind leaves it: hills of different heights and widths, some
 * running into each other, with dips between them. It thins out towards the
 * ends, where snow would slide off.
 */
function makeDrift(width: number, corner: number, deepest: number) {
  const hills: { x: number; reach: number; height: number }[] = [];
  for (let x = between(8, 40); x < width; x += between(38, 104))
    hills.push({ x, reach: between(26, 60), height: between(0.32, 1) });
  // One is always full height, so no ledge ends up nearly bare.
  if (hills.length) hills[Math.floor(Math.random() * hills.length)].height = 1;

  return Float32Array.from(
    { length: Math.ceil(width / COLUMN) + 1 },
    (_, i) => {
      const x = i * COLUMN;
      let bare = 0.9;
      for (const hill of hills) {
        const away = Math.abs(x - hill.x) / hill.reach;
        if (away < 1)
          bare *= 1 - hill.height * (0.5 + 0.5 * Math.cos(Math.PI * away));
      }
      const fromEnd = Math.min(x, width - x);
      const slope = clamp((fromEnd - corner * 0.3) / (corner * 0.7 + 26), 0, 1);
      return deepest * (1 - bare) * slope * slope * (3 - 2 * slope);
    },
  );
}

/** The theme's colour at any strength, for shading, however it is written. */
function tintsOf(color: string) {
  const dot = document.createElement("canvas");
  dot.width = dot.height = 1;
  const context = dot.getContext("2d");
  if (context) {
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
  }
  const [red, green, blue] = context?.getImageData(0, 0, 1, 1).data ?? [
    0, 0, 0,
  ];
  return (strength: number) => `rgb(${red} ${green} ${blue} / ${strength})`;
}

const covers = (ledge: Ledge, x: number) =>
  x >= ledge.left && x <= ledge.left + ledge.width;

export function startSnow(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  const page = canvas.parentElement;
  if (!context || !page) return () => {};

  const flakePath = new Path2D(
    "M0-10.5v21M-9.1-5.25l18.2 10.5M-9.1 5.25l18.2-10.5",
  );
  const ledges = new Map<Element, Ledge>();
  let falling: Falling[] = [];
  let powder: Powder[] = [];
  let width = 0;
  let height = 0;
  let color = "";
  let tint = tintsOf("transparent");
  let pileTop = 0;
  let pileFoot = 0;
  let lastMeasure = -Infinity;
  let lastFrame = 0;
  let frame = 0;
  let onScreen = true;

  // Held in window coordinates, so scrolling doesn't move it.
  const pointer = { x: 0, y: 0, vx: 0, vy: 0, movedAt: -Infinity };
  let puff: { x: number; y: number } | null = null;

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

  /** Follows the page: its size, its theme, and where its cards are now. */
  const measure = () => {
    const box = canvas.getBoundingClientRect();
    const style = getComputedStyle(canvas);
    if (style.color !== color) {
      color = style.color;
      tint = tintsOf(color);
    }
    pileTop = Number(style.getPropertyValue("--pile-top"));
    pileFoot = Number(style.getPropertyValue("--pile-foot"));

    const scale = Math.min(window.devicePixelRatio || 1, 2);
    if (box.width !== width || box.height !== height) {
      const first = width === 0;
      width = box.width;
      height = box.height;
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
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
    context.setTransform(scale, 0, 0, scale, 0, 0);

    const seen = new Set<Element>();
    page.querySelectorAll("[data-snow-ledge]").forEach((element) => {
      const rect = element.getBoundingClientRect();
      const top = rect.top - box.top;
      if (rect.width < 40 || top <= 4 || top > height) return;
      seen.add(element);
      const known = ledges.get(element);
      const columns = Math.ceil(rect.width / COLUMN) + 1;
      const corner = Math.min(
        parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0,
        rect.height / 2,
        rect.width / 2,
      );
      const deepest =
        Number(element.getAttribute("data-snow-ledge")) || DEEPEST;
      const kept = known?.heights.length === columns ? known : undefined;
      const next: Ledge = {
        left: rect.left - box.left,
        top,
        width: rect.width,
        height: rect.height,
        corner,
        heights: kept?.heights ?? new Float32Array(columns),
        drift: kept?.drift ?? makeDrift(rect.width, corner, deepest),
        deepest,
      };
      ledges.set(element, next);
    });
    for (const element of ledges.keys())
      if (!seen.has(element)) ledges.delete(element);
  };

  const land = (ledge: Ledge, x: number, amount: number) => {
    const { heights, drift } = ledge;
    const middle = Math.round((x - ledge.left) / COLUMN);
    const usual = drift.reduce((sum, h) => sum + h, 0) / drift.length || 1;
    for (let i = middle - BUMP_REACH; i <= middle + BUMP_REACH; i++) {
      if (i < 0 || i >= heights.length) continue;
      const away = (i - middle) / BUMP_REACH;
      // More stays on the hills and less in the dips, so it is a drift from
      // the first few flakes and never a flat layer.
      const share = (amount * (1 - away * away) * drift[i]) / usual;
      heights[i] = Math.min(heights[i] + share, drift[i]);
    }
  };

  const slide = (ledge: Ledge) => {
    const { heights } = ledge;
    for (let i = 1; i < heights.length; i++) {
      const drop = heights[i - 1] - heights[i];
      if (Math.abs(drop) <= STEEPEST) continue;
      const moved = (drop - Math.sign(drop) * STEEPEST) * 0.25;
      heights[i - 1] -= moved;
      heights[i] += moved;
    }
  };

  /** Brushes the pile near (x, y) away, throwing powder the way it was moving. */
  const sweep = (
    ledge: Ledge,
    x: number,
    y: number,
    reach: number,
    vx: number,
    vy: number,
  ) => {
    const { heights } = ledge;
    const first = Math.max(Math.floor((x - reach - ledge.left) / COLUMN), 0);
    const last = Math.min(
      Math.ceil((x + reach - ledge.left) / COLUMN),
      heights.length - 1,
    );
    for (let i = first; i <= last; i++) {
      if (heights[i] < 0.2) continue;
      const cx = ledge.left + i * COLUMN;
      const surface = ledge.top + cornerDrop(ledge, i * COLUMN) - heights[i];
      if (y < surface - reach || y > ledge.top + reach) continue;
      const force = 1 - Math.abs(cx - x) / reach;
      if (force <= 0) continue;
      const taken = heights[i] * Math.min(force * 1.3, 1) * 0.6;
      heights[i] -= taken;

      // Some is pushed along the ledge, the rest flies off as powder.
      const ahead = i + Math.sign(vx) * 4;
      if (vx !== 0 && ahead >= 0 && ahead < heights.length)
        heights[ahead] = Math.min(
          heights[ahead] + taken * 0.25,
          ledge.drift[ahead],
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
    const box = canvas.getBoundingClientRect();
    const px = pointer.x - box.left;
    const py = pointer.y - box.top;
    const stirring = now - pointer.movedAt < STIRRING_MS;

    for (const ledge of ledges.values()) {
      if (stirring) sweep(ledge, px, py, SWEEP_REACH, pointer.vx, pointer.vy);
      if (puff) sweep(ledge, puff.x - box.left, puff.y - box.top, 44, 0, -60);
      slide(ledge);
    }

    falling.forEach((piece, i) => {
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
      if (puff) {
        const dx = piece.x - (puff.x - box.left);
        const dy = piece.y - (puff.y - box.top);
        const distance = Math.hypot(dx, dy) || 1;
        if (distance < PUFF_REACH) {
          const force = 1 - distance / PUFF_REACH;
          piece.vx += (dx / distance) * 420 * force;
          piece.vy += (dy / distance) * 420 * force;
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
        const column = clamp(
          Math.round(along / COLUMN),
          0,
          ledge.heights.length - 1,
        );
        const surface =
          ledge.top + cornerDrop(ledge, along) - ledge.heights[column];
        if (piece.y < surface || piece.y > ledge.top + ledge.height) continue;
        if (fromY <= surface + 6) {
          // Lights melt where they land; flakes add to the pile.
          land(ledge, piece.x, piece.light ? BUMP_HEIGHT / 2 : BUMP_HEIGHT);
          falling[i] = newPiece(piece.light, -20);
        } else {
          // Blown in from the side: it goes round the card, not behind it.
          const nearLeft = along < ledge.width / 2;
          piece.x = nearLeft ? ledge.left - 1 : ledge.left + ledge.width + 1;
        }
        return;
      }
      if (piece.y > height + 20 || piece.x < -60 || piece.x > width + 60)
        falling[i] = newPiece(piece.light, -20);
    });

    powder = powder.filter((grain) => {
      grain.vy += 300 * seconds;
      grain.vx *= Math.exp(-1.5 * seconds);
      grain.x += grain.vx * seconds;
      grain.y += grain.vy * seconds;
      grain.life -= seconds * 0.9;
      // Gone once it reaches a card, rather than falling on behind it.
      for (const ledge of ledges.values())
        if (
          covers(ledge, grain.x) &&
          grain.y > ledge.top + 2 &&
          grain.y < ledge.top + ledge.height
        )
          return false;
      return grain.life > 0;
    });

    puff = null;
  };

  const draw = () => {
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

    for (const ledge of ledges.values()) {
      const { heights } = ledge;
      if (!heights.some((h) => h > 0.15)) continue;
      // Down behind a card's rounded corners, whose own edge then trims it.
      const under = ledge.top + ledge.corner;
      context.beginPath();
      context.moveTo(ledge.left, under);
      heights.forEach((h, i) => {
        const x = Math.min(i * COLUMN, ledge.width);
        context.lineTo(ledge.left + x, ledge.top + cornerDrop(ledge, x) - h);
      });
      context.lineTo(ledge.left + ledge.width, under);
      context.closePath();
      // Lit from above, which is what makes it round: on a white page the foot
      // is the shaded part, on a dark one the top is the bright part.
      const shade = context.createLinearGradient(
        0,
        ledge.top - ledge.deepest,
        0,
        ledge.top,
      );
      shade.addColorStop(0, tint(pileTop));
      shade.addColorStop(1, tint(pileFoot));
      context.fillStyle = shade;
      context.globalAlpha = 1;
      context.fill();
    }
    context.fillStyle = color;

    for (const grain of powder) {
      context.globalAlpha = grain.life * 0.5;
      context.beginPath();
      context.arc(grain.x, grain.y, grain.size, 0, Math.PI * 2);
      context.fill();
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
    move(seconds, now);
    draw();
    frame = onScreen ? requestAnimationFrame(step) : 0;
  };

  const run = () => {
    if (frame) return;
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
  const onDown = (event: PointerEvent) => {
    puff = { x: event.clientX, y: event.clientY };
  };

  // Scrolled away: nothing to draw until it comes back.
  const watcher = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen) run();
  });
  watcher.observe(canvas);
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onDown, { passive: true });
  run();

  return () => {
    watcher.disconnect();
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerdown", onDown);
    onScreen = false;
    cancelAnimationFrame(frame);
  };
}
