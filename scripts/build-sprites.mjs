import { spawn } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = process.cwd();
const output = resolve(root, "public/sprites");
const sourcePath = resolve(root, "assets/portfolio/emma-lane-source.html");
const frameWidth = 432;
const frameHeight = 768;
const leftFrames = Array.from({ length: 28 }, (_, index) => `f${11 + index}`);
const upFrames = Array.from({ length: 25 }, (_, index) => `f${132 + index}`);
const codecs = [
  { extension: "webp", args: ["-c:v", "libwebp", "-q:v", "84", "-compression_level", "6"] },
  {
    extension: "avif",
    args: ["-c:v", "libaom-av1", "-still-picture", "1", "-crf", "28", "-cpu-used", "6"],
  },
];

function run(command, args) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, { stdio: "inherit" });
    child.once("error", reject);
    child.once("exit", (code) => {
      if (code === 0) resolvePromise();
      else reject(new Error(`${command} exited with status ${code}`));
    });
  });
}

async function dimensions(path) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn("ffprobe", [
      "-v",
      "error",
      "-select_streams",
      "v:0",
      "-show_entries",
      "stream=width,height",
      "-of",
      "csv=s=x:p=0",
      path,
    ]);
    let stdout = "";
    child.stdout.on("data", (chunk) => (stdout += chunk));
    child.once("error", reject);
    child.once("exit", (code) => {
      if (code === 0) resolvePromise(stdout.trim());
      else reject(new Error(`ffprobe exited with status ${code}`));
    });
  });
}

async function encode(input, baseName) {
  for (const codec of codecs) {
    const path = join(output, `${baseName}.${codec.extension}`);
    await run("ffmpeg", [
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-i",
      input,
      "-frames:v",
      "1",
      ...codec.args,
      "-pix_fmt",
      "yuv420p",
      path,
    ]);
    console.log(`${path.slice(root.length + 1)} ${await dimensions(path)}`);
  }
}

function extractFrames(source) {
  const match = source.match(/^const FRAMES = (\{[^\r\n]*\});?$/m);
  if (!match) {
    throw new Error(`Could not find the embedded FRAMES object in ${sourcePath}`);
  }

  const frames = JSON.parse(match[1]);
  const required = [...new Set([...leftFrames, ...upFrames])];
  for (const name of required) {
    if (typeof frames[name] !== "string") {
      throw new Error(`The supplied Gaze Girl source is missing frame ${name}`);
    }
  }

  return frames;
}

function frameBytes(dataUri, name) {
  const match = dataUri.match(/^data:image\/webp;base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    throw new Error(`Frame ${name} is not an embedded WebP image`);
  }
  return Buffer.from(match[1], "base64");
}

async function writeFrames(frames, directory) {
  const names = [...new Set(["f11", ...leftFrames, ...upFrames])];
  await Promise.all(
    names.map((name) => writeFile(join(directory, `${name}.webp`), frameBytes(frames[name], name))),
  );
}

async function createAtlas(directory, baseName, frames, sourceFrames) {
  for (const [index, name] of frames.entries()) {
    await writeFile(
      join(directory, `${baseName}-${String(index).padStart(2, "0")}.webp`),
      frameBytes(sourceFrames[name], name),
    );
  }

  const atlasPath = join(directory, `${baseName}-atlas.png`);
  await run("ffmpeg", [
    "-hide_banner",
    "-loglevel",
    "error",
    "-y",
    "-framerate",
    "24",
    "-start_number",
    "0",
    "-i",
    join(directory, `${baseName}-%02d.webp`),
    "-filter_complex",
    `[0:v]tile=${frames.length}x1[out]`,
    "-map",
    "[out]",
    "-frames:v",
    "1",
    "-compression_level",
    "3",
    atlasPath,
  ]);
  return atlasPath;
}

await mkdir(output, { recursive: true });

const source = await readFile(sourcePath, "utf8");
const frameData = extractFrames(source);
const workDirectory = await mkdtemp(join(tmpdir(), "gaze-girl-sprites-"));

try {
  await writeFrames(frameData, workDirectory);
  const leftAtlas = await createAtlas(workDirectory, "left", leftFrames, frameData);
  const upAtlas = await createAtlas(workDirectory, "up", upFrames, frameData);
  await encode(leftAtlas, "sprite-left");
  await encode(upAtlas, "sprite-top");
  await encode(join(workDirectory, "f11.webp"), "avatar-center");

  console.log(
    `Sprite frames: left ${leftFrames.length} × ${frameWidth} × ${frameHeight}; up ${upFrames.length} × ${frameWidth} × ${frameHeight}`,
  );
} finally {
  await rm(workDirectory, { recursive: true, force: true });
}
