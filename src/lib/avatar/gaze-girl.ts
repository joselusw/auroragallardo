import { clamp01, gazeAim, smooth } from "./math";

const LEFT = Array.from({ length: 28 }, (_, index) => `f${11 + index}`);
const UP = Array.from({ length: 25 }, (_, index) => `f${132 + index}`);
const BLINK_LO = 6;
const BLINK_HI = 12;
const FRAME_WIDTH = 432;
const FRAME_HEIGHT = 768;
const BASE_URL = import.meta.env.BASE_URL;

type Axis = "l" | "u";
type Playheads = { l: number; u: number };
type Point = { x: number; y: number };
type StripImages = { left: HTMLImageElement; up: HTMLImageElement };

function positiveAttribute(element: Element, name: string, fallback: number): number {
  const value = Number.parseFloat(element.getAttribute(name) ?? "");
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

class GazeGirl extends HTMLElement {
  private readonly canvas: HTMLCanvasElement;
  private readonly context: CanvasRenderingContext2D;
  private readonly reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  private images: StripImages | undefined;
  private observer: IntersectionObserver | undefined;
  private mouse: Point | null = null;
  private p: Playheads = { l: 0, u: 0 };
  private v: Playheads = { l: 0, u: 0 };
  private side: "lo" | "hi" = "lo";
  private axis: Axis = "l";
  private signature = "";
  private animationFrame = 0;
  private last = 0;
  private visible = false;
  private startedLoading = false;

  private readonly onPointerMove = (event: PointerEvent): void => {
    this.mouse = { x: event.clientX, y: event.clientY };
    this.start();
  };

  private readonly onPointerUp = (event: PointerEvent): void => {
    if (event.pointerType === "touch") {
      this.mouse = null;
      this.start();
    }
  };

  private readonly onPointerOut = (event: PointerEvent): void => {
    if (!event.relatedTarget) {
      this.mouse = null;
      this.start();
    }
  };

  private readonly onWindowBlur = (): void => {
    this.mouse = null;
    this.start();
  };

  private readonly onVisibilityChange = (): void => {
    if (document.hidden) this.stop();
    else this.start();
  };

  private readonly onMotionChange = (): void => {
    if (this.reducedMotion.matches) {
      this.mouse = null;
      this.p = { l: 0, u: 0 };
      this.v = { l: 0, u: 0 };
      this.stop();
      if (this.images) this.draw();
      this.dataset.pose = "center";
    } else {
      this.scheduleLoading();
      this.start();
    }
  };

  constructor() {
    super();
    const shadow = this.attachShadow({ mode: "open" });
    shadow.innerHTML = `
      <style>
        :host{position:absolute;inset:0;display:block;overflow:hidden}
        canvas{display:block;width:100%;height:100%}
      </style>
      <canvas width="${FRAME_WIDTH}" height="${FRAME_HEIGHT}" aria-hidden="true"></canvas>
    `;
    const canvas = shadow.querySelector("canvas");
    const context = canvas?.getContext("2d");
    if (!canvas || !context) {
      throw new Error("Gaze Girl could not create its canvas rendering context.");
    }
    this.canvas = canvas;
    this.context = context;
    this.context.imageSmoothingEnabled = true;
    this.context.imageSmoothingQuality = "high";
  }

  get radius(): number {
    const value = Number.parseFloat(this.getAttribute("radius") ?? "");
    return Number.isFinite(value) && value > 0 ? value : 520;
  }

  connectedCallback(): void {
    window.addEventListener("pointermove", this.onPointerMove, { passive: true });
    window.addEventListener("pointerup", this.onPointerUp, { passive: true });
    window.addEventListener("pointercancel", this.onPointerUp, { passive: true });
    window.addEventListener("pointerout", this.onPointerOut);
    window.addEventListener("blur", this.onWindowBlur);
    document.addEventListener("visibilitychange", this.onVisibilityChange);
    this.reducedMotion.addEventListener("change", this.onMotionChange);

    this.observer = new IntersectionObserver(
      ([entry]) => {
        this.visible = entry.isIntersecting;
        if (this.visible) {
          this.scheduleLoading();
          this.start();
        } else {
          this.stop();
        }
      },
      { threshold: 0.01 },
    );
    this.observer.observe(this);
  }

  disconnectedCallback(): void {
    window.removeEventListener("pointermove", this.onPointerMove);
    window.removeEventListener("pointerup", this.onPointerUp);
    window.removeEventListener("pointercancel", this.onPointerUp);
    window.removeEventListener("pointerout", this.onPointerOut);
    window.removeEventListener("blur", this.onWindowBlur);
    document.removeEventListener("visibilitychange", this.onVisibilityChange);
    this.reducedMotion.removeEventListener("change", this.onMotionChange);
    this.observer?.disconnect();
    this.stop();
    this.mouse = null;
    this.visible = false;
  }

  private scheduleLoading(): void {
    if (this.startedLoading || this.reducedMotion.matches || !this.isConnected) return;
    this.startedLoading = true;

    const load = (): void => {
      if (!this.isConnected || this.reducedMotion.matches) {
        this.startedLoading = false;
        return;
      }
      void this.loadSprites();
    };

    const requestIdleCallback = Reflect.get(window, "requestIdleCallback") as
      | ((callback: IdleRequestCallback, options?: IdleRequestOptions) => number)
      | undefined;
    if (requestIdleCallback) {
      requestIdleCallback.call(window, load, { timeout: 1000 });
    } else {
      window.setTimeout(load, 0);
    }
  }

  private async loadSprites(): Promise<void> {
    const supportsAvif = CSS.supports(
      "background-image",
      `image-set(url("${BASE_URL}sprites/sprite-left.avif") type("image/avif"))`,
    );
    const preferred = supportsAvif ? "avif" : "webp";

    try {
      this.images = await this.loadImageSet(preferred);
    } catch (error) {
      if (preferred !== "avif") {
        this.dataset.error = "true";
        console.error("Gaze Girl sprite images could not be loaded.", error);
        return;
      }
      try {
        this.images = await this.loadImageSet("webp");
      } catch (fallbackError) {
        this.dataset.error = "true";
        console.error("Gaze Girl sprite images could not be loaded.", fallbackError);
        return;
      }
    }

    this.dataset.ready = "true";
    this.draw();
    this.start();
  }

  private async loadImageSet(extension: "avif" | "webp"): Promise<StripImages> {
    const [left, up] = await Promise.all([
      this.loadImage(`${BASE_URL}sprites/sprite-left.${extension}`),
      this.loadImage(`${BASE_URL}sprites/sprite-top.${extension}`),
    ]);
    return { left, up };
  }

  private loadImage(source: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.decoding = "async";
      image.fetchPriority = "low";
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(`Unable to load avatar sprite: ${source}`));
      image.src = source;
    });
  }

  private start(): void {
    if (
      !this.images ||
      this.animationFrame ||
      !this.visible ||
      document.hidden ||
      this.reducedMotion.matches
    ) {
      return;
    }
    this.last = performance.now();
    this.animationFrame = requestAnimationFrame((time) => this.tick(time));
  }

  private stop(): void {
    if (this.animationFrame) cancelAnimationFrame(this.animationFrame);
    this.animationFrame = 0;
    this.last = 0;
  }

  private tick(now: number): void {
    if (!this.visible || document.hidden || this.reducedMotion.matches) {
      this.stop();
      return;
    }

    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const rect = this.canvas.getBoundingClientRect();
    const origin = { x: rect.left + rect.width * 0.47, y: rect.top + rect.height * 0.235 };
    const anchorSelector = this.getAttribute("left-anchor");
    const anchor = anchorSelector ? document.querySelector(anchorSelector) : null;
    const anchorBounds = anchor?.getBoundingClientRect();
    const { a, b } = gazeAim({
      pointer: this.mouse,
      origin,
      radius: this.radius,
      anchor: anchorBounds ? { top: anchorBounds.top, bottom: anchorBounds.bottom } : null,
      leftBand: positiveAttribute(this, "left-band", 60),
      leftReach: positiveAttribute(this, "left-reach", 1100),
    });

    if (this.axis === "l" && b > a * 1.25 + 0.05) this.axis = "u";
    else if (this.axis === "u" && a > b * 1.25 + 0.05) this.axis = "l";

    const idleL = 1 - smooth(clamp01(this.p.l / 2));
    const idleU = 1 - smooth(clamp01(this.p.u / 2));
    let targetL = 0;
    let targetU = 0;
    if (this.axis === "l") targetL = Math.max(a, b) * (LEFT.length - 1) * idleU;
    else targetU = Math.max(a, b) * (UP.length - 1) * idleL;

    if (targetL > 9.5) this.side = "hi";
    else if (targetL < 8.5) this.side = "lo";
    if (targetL > BLINK_LO && targetL < BLINK_HI) {
      targetL = this.side === "hi" ? BLINK_HI : BLINK_LO;
    }

    const frequency = 12;
    const steps = 3;
    const step = dt / steps;
    for (let index = 0; index < steps; index += 1) {
      this.v.l += (frequency ** 2 * (targetL - this.p.l) - 2 * frequency * this.v.l) * step;
      this.v.u += (frequency ** 2 * (targetU - this.p.u) - 2 * frequency * this.v.u) * step;
      this.p.l += this.v.l * step;
      this.p.u += this.v.u * step;
    }

    this.p.l = Math.max(0, Math.min(LEFT.length - 1, this.p.l));
    this.p.u = Math.max(0, Math.min(UP.length - 1, this.p.u));
    const pose = this.p.u > 0.2 && this.p.u > this.p.l ? "up" : this.p.l > 0.2 ? "left" : "center";
    this.dataset.pose = pose;

    const signature = `${this.p.l.toFixed(3)}|${this.p.u.toFixed(3)}`;
    if (signature !== this.signature) {
      this.signature = signature;
      this.draw();
    }

    const unsettled =
      Math.abs(targetL - this.p.l) + Math.abs(targetU - this.p.u) > 0.01 ||
      Math.abs(this.v.l) + Math.abs(this.v.u) > 0.01;
    if (unsettled) this.animationFrame = requestAnimationFrame((time) => this.tick(time));
    else this.stop();
  }

  private drawStrip(key: "left" | "up", frames: string[], position: number, alpha: number): void {
    if (!this.images) return;
    const image = this.images[key];
    const index = Math.floor(position);
    const fraction = position - index;
    const drawFrame = (frame: number): void => {
      this.context.drawImage(
        image,
        frame * FRAME_WIDTH,
        0,
        FRAME_WIDTH,
        FRAME_HEIGHT,
        0,
        0,
        FRAME_WIDTH,
        FRAME_HEIGHT,
      );
    };

    this.context.globalAlpha = alpha;
    drawFrame(Math.min(index, frames.length - 1));
    if (fraction > 0.002) {
      this.context.globalAlpha = fraction;
      drawFrame(Math.min(frames.length - 1, index + 1));
    }
    this.context.globalAlpha = 1;
  }

  private draw(): void {
    const upAlpha = smooth(clamp01(this.p.u / 1.2));
    if (upAlpha < 1) this.drawStrip("left", LEFT, this.p.l, 1);
    if (upAlpha > 0) this.drawStrip("up", UP, this.p.u, upAlpha);
  }
}

if (!customElements.get("gaze-girl")) {
  customElements.define("gaze-girl", GazeGirl);
}
