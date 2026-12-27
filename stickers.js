// Stickers: drag one to peel it off the page, carry it, and let go to stick it.
// Sticker Forge (vendor/sticker-forge) draws the curl. This file moves the
// stickers around the page and adds the holographic shine.
(() => {
  const layer = document.querySelector(".sticker-layer");
  if (!layer) return;
  const hero = document.querySelector(".hero");
  const stage = document.querySelector(".stage");
  const section = document.querySelector(".stickers");

  const LIBRARY = "vendor/sticker-forge/sticker-forge.iife.js";
  const PICTURES = "assets/stickers-set/stickers-data.js";
  const TEXTURE = 1024; // longest side of the picture given to Sticker Forge
  const PADDING = 24;   // clear border Sticker Forge puts around that picture
  const RAINBOW = ["#ff5fa8", "#ffb03a", "#f4f04a", "#4fe39a", "#45c8ff", "#a47bff", "#ff5fa8"];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const ease = (from, to, speed, seconds) => to + (from - to) * Math.exp(-speed * seconds);

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
  }

  // Each sticker's outline, as x,y points in percent of its picture. Used for
  // the area that can be touched and for the edge that lifts first.
  const SHAPES = {
    "star-silver": "49,0 53,0 56,3 62,28 67,34 72,36 96,36 100,38 99,44 80,59 76,64 77,74 83,92 83,99 82,100 75,100 55,87 50,85 26,100 23,100 21,98 21,91 25,72 25,67 8,52 0,42 0,37 3,34 17,34 18,35 31,35 33,34 37,31 42,12 46,4",
    "new-sticker2": "65,-1 69,0 99,22 101,24 101,31 41,96 36,101 34,101 31,100 0,79 -1,70",
    "star-colourful": "43,0 50,0 54,1 71,22 79,22 82,24 98,44 101,52 98,60 80,72 82,83 82,92 80,97 74,100 66,100 52,90 36,100 27,100 22,97 6,77 5,73 6,66 11,54 1,41 -1,35 0,28 3,25 6,23 27,22 37,4",
    "cert-1": "44,-1 48,0 70,11 85,20 92,29 92,61 97,64 101,68 100,74 96,79 86,83 65,90 65,95 55,101 50,99 45,97 44,93 39,96 36,96 -1,76 0,71 14,62 20,62 20,59 14,55 18,44 20,13 35,4 39,1",
    "star-red": "48,0 52,0 54,32 56,38 96,14 100,13 101,15 100,18 63,49 63,51 66,54 99,81 101,83 100,86 97,86 56,62 54,68 52,99 52,100 48,100 46,65 44,62 3,86 0,86 0,83 2,81 38,51 38,49 34,46 2,19 0,17 0,13 3,13 44,38 46,35",
    "cert-2": "18,-1 94,-1 99,3 101,7 101,82 99,86 86,99 82,101 7,101 3,99 0,96 -1,93 -1,18 1,14 14,1",
    "star-stack": "64,-1 66,-1 67,1 73,28 98,38 101,39 101,41 92,46 92,50 75,61 74,87 71,87 67,83 66,95 63,95 58,91 57,101 53,99 35,83 32,82 4,89 5,84 15,60 -1,36 -1,34 9,34 8,28 19,29 16,20 40,22 47,13 50,14",
    "new-sticker1": "24,-1 80,0 89,3 97,11 100,18 101,24 101,76 100,82 97,89 91,96 85,99 76,101 20,100 11,97 3,89 0,82 -1,76 -1,24 0,18 3,11 9,4 15,1",
  };

  /* ---------- Where stickers are on the page ---------- */

  const phone = matchMedia("(max-width: 760px)");
  const upright = matchMedia("(max-width: 640px) and (orientation: portrait)");
  const wide = matchMedia("(min-aspect-ratio: 3/2) and (min-width: 1150px)");

  // An element's box, measured from the page's corner.
  function boxOf(element) {
    const box = element.getBoundingClientRect(), page = layer.getBoundingClientRect();
    return { x: box.left - page.left, y: box.top - page.top, w: box.width, h: box.height };
  }

  // The starting place, worked out from the current window.
  function homeSpot(sticker) {
    const style = getComputedStyle(sticker);
    const value = (name) => parseFloat(style.getPropertyValue(name));
    if (sticker.dataset.home === "stickers") {
      const box = boxOf(section);
      const px = phone.matches ? Math.min(1.15, box.w / 375) : Math.min(1, box.w / 1180);
      const [x, y] = phone.matches ? ["--phone-x", "--phone-y"] : ["--x", "--y"];
      return { x: box.x + box.w / 2 + value(x) * px, y: box.y + box.h * value(y) / 100 };
    }
    // First screen. Wide windows have clear space to the left of the box, tall
    // ones have it under the box, beside the first folder's tab. In between, only
    // two small gaps are free: the top left corner and under the ID card.
    const star = sticker.dataset.sticker === "star-silver";
    const box = boxOf(stage);
    if (upright.matches) { // beside the ID card
      const u = layer.clientWidth / 1060;
      sticker.style.setProperty("--room", `${345 * u}px`);
      return { x: box.x + (star ? 220 : 250) * u, y: box.y + (star ? 1560 : 1810) * u };
    }
    const u = box.w / 1600;
    if (wide.matches) {
      const gap = box.x + 95 * u;
      sticker.style.setProperty("--room", `${gap * (star ? .7 : .92)}px`);
      return { x: gap * (star ? .56 : .5), y: box.y + (star ? 860 : 610) * u };
    }
    if (1200 * u > innerHeight - 40) {
      sticker.style.setProperty("--room", `${(star ? 105 : 148) * u}px`);
      return { x: box.x + (star ? 72 : 1302) * u, y: box.y + (star ? 190 : 1140) * u };
    }
    const tab = boxOf(document.querySelector(".folder-tab"));
    const left = tab.x + tab.w, free = box.x + box.w - left;
    const top = box.y + 1200 * u, tall = hero.offsetHeight - 1200 * u;
    sticker.style.setProperty("--room", `${Math.min(free * (star ? .36 : .6), tall * (star ? .9 : 1.25))}px`);
    return { x: left + free * (star ? .2 : .69), y: top + tall / 2 };
  }

  // A stuck sticker remembers which part of the page it is on, so it stays put
  // there when a folder opens above it or the window changes size.
  function anchorAt(point) {
    const inside = (box) => point.y >= box.y && point.y < box.y + box.h;
    let part = hero;
    for (const folder of document.querySelectorAll(".folder")) {
      if (inside(boxOf(folder.querySelector(".folder-sheet")))) {
        part = folder.querySelector(".folder-sheet");
        const paper = folder.querySelector(".folder-inner");
        if (folder.classList.contains("is-open") && inside(boxOf(paper))) part = paper;
      }
    }
    for (const other of [section, document.querySelector(".contact")]) {
      if (inside(boxOf(other))) part = other;
    }
    if (part === hero) part = stage;
    const box = boxOf(part);
    const scales = part === stage || part === section;
    return {
      part,
      x: (point.x - box.x) / box.w,
      y: scales ? (point.y - box.y) / box.h : point.y - box.y,
      scales,
    };
  }

  function spotOf({ part, x, y, scales }) {
    const box = boxOf(part);
    return { x: box.x + x * box.w, y: box.y + (scales ? y * box.h : y) };
  }

  let topLayer = 1;

  function setUp(sticker) {
    const lift = sticker.querySelector(".sticker-lift");
    const picture = sticker.querySelector("img");
    const shape = SHAPES[sticker.dataset.sticker].split(" ").map((point) => point.split(",").map(Number));
    const angle = (parseFloat(getComputedStyle(sticker).getPropertyValue("--r")) || 0) * Math.PI / 180;

    let forge = null;       // the Sticker Forge sticker, once loaded
    let forgeCanvas, shineCanvas, shine2d;
    let width, height, sheetWidth, sheetHeight, margin;

    // What the sticker is doing: "still", "peel", "carry" or "land".
    let mode = "still";
    let grab = null;        // where the pointer took hold
    let edge = { x: 0, y: 0 };
    let direction = { x: 1, y: 0 };
    let peel = 0;           // how far the edge has been pulled, in px
    let height01 = 0;       // 0 stuck down, 1 held up
    let shine = 0;
    let shade = 0;          // strength of the curl's own shadow, 0 to 1
    let sweep = 0;          // moves the colours along
    let sway = 0;
    let at = { x: 0, y: 0 };
    let goal = { x: 0, y: 0 };
    let last = 0;
    let frame = 0;
    let seenTop = 0;        // where the page's top was on the last frame

    // Measured from the real outline, so a star peels from its tips and not
    // from the empty corners beside them.
    const along = ([x, y]) => (x / 100 - .5) * width * direction.x + (y / 100 - .5) * height * direction.y;
    const nearSide = () => Math.min(...shape.map(along));
    const reach = () => Math.max(...shape.map(along)) - nearSide();

    function measure() {
      width = sticker.offsetWidth;
      height = sticker.offsetHeight;
      const scale = Math.max(width, height) / (TEXTURE - PADDING * 2);
      sheetWidth = width + PADDING * 2 * scale;
      sheetHeight = height + PADDING * 2 * scale;
      margin = Math.round(Math.max(width, height) * .45);
    }

    let anchor = null;      // the part of the page it is stuck to, once moved

    function place(point) {
      at = point;
      sticker.style.left = `${point.x}px`;
      sticker.style.top = `${point.y}px`;
    }

    // Puts a sticker that nobody is holding where it belongs right now.
    function settle() {
      if (mode === "peel" || mode === "carry") return;
      const spot = inside(anchor ? spotOf(anchor) : homeSpot(sticker));
      if (mode === "land") goal = spot;
      else place(spot);
      const folder = anchor?.part.matches(".folder-inner") && anchor.part.closest(".folder");
      sticker.classList.toggle("is-away", Boolean(folder) && !folder.classList.contains("is-open"));
      sticker.classList.add("is-placed");
    }

    function inside(point) {
      const x = Math.min(sticker.offsetWidth * .56, layer.clientWidth / 2);
      const y = sticker.offsetHeight * .56;
      return {
        x: clamp(point.x, x, layer.clientWidth - x),
        y: clamp(point.y, y, layer.clientHeight - y),
      };
    }

    // The pointer, measured from the page's corner. Read again on every frame,
    // because the page can scroll under a pointer that isn't moving.
    const pointer = { x: 0, y: 0 };
    function readPointer(event) {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      return onPage();
    }
    function onPage() {
      const page = layer.getBoundingClientRect();
      return { x: pointer.x - page.left, y: pointer.y - page.top };
    }

    // Holding a sticker near the top or bottom of the window scrolls the page.
    function scrollAlong(seconds) {
      const zone = Math.min(110, innerHeight * .16);
      const pulled = pointer.y - grab.screenY;
      let push = 0;
      if (pointer.y > innerHeight - zone && pulled > 24) push = (pointer.y - innerHeight + zone) / zone;
      if (pointer.y < zone && pulled < -24) push = (pointer.y - zone) / zone;
      if (!push) return;
      push = clamp(push, -1, 1);
      scrollBy({ top: push * Math.abs(push) * 1500 * seconds + Math.sign(push), behavior: "instant" });
    }

    // The same movement as seen by the sticker, which sits at an angle.
    function turned(x, y) {
      const cos = Math.cos(-angle), sin = Math.sin(-angle);
      return { x: x * cos - y * sin, y: x * sin + y * cos };
    }

    function choosePeel(drag) {
      const length = Math.hypot(drag.x, drag.y);
      direction = { x: drag.x / length, y: drag.y / length };
      // Lift the edge behind the pull, level with the pointer.
      const back = grab.on.x * direction.x + grab.on.y * direction.y - nearSide();
      edge = { x: grab.on.x - direction.x * back, y: grab.on.y - direction.y * back };
    }

    let raised = null;
    function raise(folder) {
      raised?.classList.remove("is-raised");
      raised = folder;
      raised?.classList.add("is-raised");
    }
    // A folder that rose for the mouse stays up while the mouse is on a sticker
    // stuck to it. Otherwise it would drop and rise again and again.
    sticker.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse" && mode === "still" && anchor?.part.matches(".folder-sheet")) {
        raise(anchor.part.closest(".folder"));
      }
    });
    sticker.addEventListener("pointerleave", () => raise(null));

    function drawPeel() {
      if (!forge) return;
      // The curl's shadow grows with the peel, in steps to save work, so a flat
      // sticker looks exactly like the plain picture.
      const wanted = Math.round(clamp(peel / (reach() * .25), 0, 1) * 8) / 8;
      if (wanted !== shade) {
        shade = wanted;
        forge.setOptions({ shadow: { opacity: .5 * shade } });
      }
      const far = (width + height) * 2;
      const origin = { x: edge.x / sheetWidth + .5, y: edge.y / sheetHeight + .5 };
      forge.setPeelProgress(peel / far, {
        origin,
        target: {
          x: origin.x + direction.x * far / sheetWidth,
          y: origin.y + direction.y * far / sheetHeight,
        },
      });
    }

    // Lays moving rainbow foil over exactly what Sticker Forge has drawn,
    // so the colours follow the curl and the underside too.
    function drawShine() {
      if (!forge) return;
      const w = forgeCanvas.width, h = forgeCanvas.height;
      const c = shine2d;
      if (shineCanvas.width !== w || shineCanvas.height !== h) {
        shineCanvas.width = w;
        shineCanvas.height = h;
      }
      c.clearRect(0, 0, w, h);
      c.drawImage(forgeCanvas, 0, 0);

      const size = Math.hypot(w, h);
      const band = size * .62;
      const shift = ((sweep % 1) + 1) % 1 * band;
      // One slanted gradient holding enough rainbows to cover the sticker.
      const bands = 6;
      const from = shift - band * 2, to = from + band * bands;
      const rainbow = c.createLinearGradient(from * .82, from * .57, to * .82, to * .57);
      for (let i = 0; i < bands; i++) {
        RAINBOW.forEach((colour, j) => rainbow.addColorStop((i + j / (RAINBOW.length - 1)) / bands, colour));
      }
      const fill = (blend, alpha, paint) => {
        c.globalCompositeOperation = blend;
        c.globalAlpha = alpha * shine;
        c.fillStyle = paint;
        c.fillRect(0, 0, w, h);
      };
      fill("multiply", .62, rainbow);
      fill("screen", .22, rainbow);

      // A bright glint that crosses as the colours move.
      const x = shift / band * size * 1.6 - size * .3;
      const glint = c.createLinearGradient(x, 0, x + size * .22, size * .15);
      glint.addColorStop(0, "rgb(255 255 255 / 0)");
      glint.addColorStop(.5, "rgb(255 255 255 / .85)");
      glint.addColorStop(1, "rgb(255 255 255 / 0)");
      fill("screen", 1, glint);

      c.globalAlpha = 1;
      c.globalCompositeOperation = "destination-in";
      c.drawImage(forgeCanvas, 0, 0);
      c.globalCompositeOperation = "source-over";
    }

    function tick(now) {
      const seconds = Math.min((now - last) / 1000, .05);
      last = now;
      const quick = calm.matches;
      if (mode === "carry" && grab) {
        scrollAlong(seconds);
        // Travel with the window, so the sticker doesn't trail behind it.
        const shifted = seenTop - layer.getBoundingClientRect().top;
        seenTop -= shifted;
        at = { x: at.x, y: at.y + shifted };
        const point = onPage();
        goal = { x: point.x - grab.off.x, y: point.y - grab.off.y };
      }
      if (mode === "land" && anchor) settle();
      const before = at;

      if (mode === "peel") {
        height01 = ease(height01, 0, 14, seconds);
      } else if (mode === "carry") {
        peel = ease(peel, reach() * .34, 11, seconds);
        height01 = quick ? 1 : ease(height01, 1, 12, seconds);
      } else {
        peel = quick ? 0 : ease(peel, 0, 11, seconds);
        height01 = quick ? 0 : ease(height01, 0, 13, seconds);
      }
      if (mode === "carry" || mode === "land") {
        const speed = quick ? 1000 : mode === "land" ? 20 : 22;
        place({ x: ease(at.x, goal.x, speed, seconds), y: ease(at.y, goal.y, speed, seconds) });
      }

      const moved = at.x - before.x;
      const lean = mode === "carry" && !quick && seconds ? clamp(moved / seconds * .008, -11, 11) : 0;
      sway = ease(sway, lean, 9, seconds);

      // Shine: comes up with the peel, stays while held, and runs across once
      // more after landing before it fades.
      const landed = mode === "land" && height01 < .15;
      const bright = mode === "peel" ? clamp(peel / (reach() * .3), 0, 1) : mode === "carry" ? 1 : 0;
      if (mode === "land") shine = Math.max(0, shine - seconds * (landed ? .62 : .1));
      else shine = ease(shine, bright, 12, seconds);
      if (!quick) sweep += seconds * (mode === "land" ? .7 : .16) + (moved + (at.y - before.y)) / 900;

      lift.style.setProperty("--lift", height01.toFixed(3));
      lift.style.setProperty("--sway", `${sway.toFixed(2)}deg`);
      drawPeel();
      drawShine();

      if (mode === "land" && shine <= .004 && height01 < .004 && peel < .5) return rest();
      frame = requestAnimationFrame(tick);
    }

    function wake() {
      if (forge) sticker.classList.add("is-live");
      sticker.style.zIndex = ++topLayer;
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }

    function rest() {
      frame = 0;
      mode = "still";
      peel = height01 = shine = sway = 0;
      lift.style.setProperty("--lift", 0);
      lift.style.setProperty("--sway", "0deg");
      // The plain picture takes over again, exactly as it was.
      sticker.classList.remove("is-live");
      settle();
      if (document.activeElement === sticker && sticker.matches(":focus-visible")) {
        sticker.scrollIntoView({ block: "nearest" });
      }
    }

    function letGo() {
      if (mode === "still" || mode === "land") return;
      // A small tug that didn't come off springs back where it was.
      if (mode === "peel") goal = at;
      else anchor = anchorAt(inside(goal));
      mode = "land";
    }

    sticker.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || grab) return;
      measure();
      sticker.setPointerCapture(event.pointerId);
      const start = readPointer(event);
      raise(null);
      grab = {
        id: event.pointerId,
        screenY: event.clientY,
        start,
        off: { x: start.x - at.x, y: start.y - at.y },
        on: turned(start.x - at.x, start.y - at.y),
      };
    });

    sticker.addEventListener("pointermove", (event) => {
      if (!grab || event.pointerId !== grab.id) return;
      const point = readPointer(event);
      const drag = turned(point.x - grab.start.x, point.y - grab.start.y);
      const pulled = Math.hypot(drag.x, drag.y);

      if (mode === "still" || mode === "land") {
        if (pulled < 5) return;
        choosePeel(drag);
        goal = at;
        mode = "peel";
        wake();
      }
      if (mode === "peel") {
        // Follow small changes of direction; the lifted edge stays the same.
        const ahead = drag.x * direction.x + drag.y * direction.y;
        if (pulled > 24 && ahead > pulled * .5) {
          direction = { x: drag.x / pulled, y: drag.y / pulled };
        }
        peel = Math.max(0, ahead);
        // Pulled far enough: it comes off the page and into your hand.
        if (peel > reach() * .6 || !forge) {
          mode = "carry";
          seenTop = layer.getBoundingClientRect().top;
        }
      }
    });

    const release = (event) => {
      if (!grab || event.pointerId !== grab.id) return;
      grab = null;
      letGo();
    };
    sticker.addEventListener("pointerup", release);
    sticker.addEventListener("pointercancel", release);
    sticker.addEventListener("lostpointercapture", release);

    // Keyboard: arrow keys pick the sticker up and stick it a little further on.
    let hop = 0;
    sticker.addEventListener("keydown", (event) => {
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
      if (!step || grab) return;
      event.preventDefault();
      if (mode !== "carry") {
        measure();
        if (mode === "still") goal = at;
        grabForKeys(step);
      }
      goal = inside({ x: goal.x + step[0] * 40, y: goal.y + step[1] * 40 });
      wake();
      clearTimeout(hop);
      hop = setTimeout(letGo, 320);
    });

    function grabForKeys(step) {
      const way = turned(...step);
      direction = way;
      edge = { x: way.x * nearSide(), y: way.y * nearSide() };
      mode = "carry";
    }

    async function connect() {
      const src = window.STICKER_PICTURES[sticker.dataset.sticker];
      measure();
      const mount = document.createElement("span");
      mount.className = "sticker-forge";
      const fit = () => {
        mount.style.width = `${Math.round(sheetWidth) + margin * 2}px`;
        mount.style.height = `${Math.round(sheetHeight) + margin * 2}px`;
        return { width: sheetWidth, height: sheetHeight };
      };
      const display = fit();
      lift.append(mount);
      try {
        const made = await window.StickerForge.createSticker(mount, {
          source: { type: "image", src, padding: PADDING, textureMaxEdge: TEXTURE },
          outline: { width: 0 },
          display,
          tilt: 0,
          wind: 0,
          quality: "medium",
          peel: { residue: false, radius: .13 },
          back: { color: "#dcd9d2", gloss: .9, roughness: .2 },
          shadow: { opacity: 0, blur: Math.max(width, height) * .05, distance: Math.max(width, height) * .02 },
          sound: { enabled: false },
        });
        forgeCanvas = mount.querySelector("canvas");
        forgeCanvas.tabIndex = -1;
        forgeCanvas.removeAttribute("role");
        mount.setAttribute("aria-hidden", "true");
        shineCanvas = document.createElement("canvas");
        shineCanvas.className = "sticker-shine";
        shine2d = shineCanvas.getContext("2d");
        mount.append(shineCanvas);
        // Draw one hidden peel now, so the first real one doesn't stutter.
        made.setPeelProgress(.2);
        made.setPeelProgress(0);
        forge = made;
        if (frame) sticker.classList.add("is-live");
      } catch {
        // No WebGL: the plain picture can still be dragged and stuck.
        mount.remove();
        return;
      }
      mount.addEventListener("error", () => {
        forge = null;
        sticker.classList.remove("is-live");
        mount.remove();
      });
      new ResizeObserver(() => {
        if (sticker.offsetWidth === width || !forge) return;
        measure();
        forge.setOptions({ display: fit() });
      }).observe(sticker);
    }

    picture.draggable = false;
    sticker.querySelector(".sticker-hit").style.clipPath =
      `polygon(${shape.map(([x, y]) => `${x}% ${y}%`).join(",")})`;
    return { connect, settle, home: sticker.dataset.home };
  }

  const stickers = [...layer.querySelectorAll(".sticker")].map(setUp);
  const settleAll = () => stickers.forEach((sticker) => sticker.settle());

  // Keep stuck stickers in step with the page: window size, folders opening
  // (the page gets longer) and folders rising under the mouse.
  settleAll();
  new ResizeObserver(settleAll).observe(layer);
  addEventListener("resize", settleAll);
  let until = 0;
  function follow(now) {
    settleAll();
    if (now < until) requestAnimationFrame(follow);
    else until = 0;
  }
  document.querySelector(".folders").addEventListener("transitionrun", (event) => {
    if (!event.target.matches(".folder-sheet, .folder-content")) return;
    const running = until;
    until = performance.now() + 700;
    if (!running) requestAnimationFrame(follow);
  });

  // Sticker Forge is large, so it waits until the page itself has loaded. The
  // first screen's stickers come first, the rest when they are getting close.
  let ready;
  const load = () => ready ??= Promise.all([loadScript(LIBRARY), loadScript(PICTURES)]);
  let queue = Promise.resolve();
  function connect(home) {
    queue = queue.then(async () => {
      await load();
      for (const sticker of stickers) if (sticker.home === home) await sticker.connect();
    }).catch(() => {}); // plain pictures can still be dragged
  }
  const start = () => {
    connect("hero");
    const watcher = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      watcher.disconnect();
      connect("stickers");
    }, { rootMargin: "1200px" });
    watcher.observe(section);
  };
  if (document.readyState === "complete") start();
  else addEventListener("load", start);
})();
