import { renderFrames, selectComposition } from "@remotion/renderer";
import { bundle } from "@remotion/bundler";
import { resolve, join } from "node:path";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import sharp from "sharp";
const root = fs.realpathSync(".work/frames");
const tmp = join(root, "tmp");
fs.mkdirSync(tmp, { recursive: true });
process.env.TMP = process.env.TEMP = tmp;
const ff =
  process.env.FFMPEG ||
  execFileSync("python", [
    "-c",
    "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())",
  ])
    .toString()
    .trim();
const browserExecutable =
  process.env.CHROME ||
  join(
    process.env.LOCALAPPDATA,
    "ms-playwright",
    "chromium_headless_shell-1260",
    "chrome-headless-shell-win64",
    "chrome-headless-shell.exe",
  );
const publicDir = join(root, "input");
fs.mkdirSync(publicDir, { recursive: true });
for (let n of [
  "portrait.webp",
  "cup.webp",
  "saucer.webp",
  "spoon.webp",
  "table.webp",
  "logo.png",
  "latin.woff2",
  "arabic.woff2",
])
  fs.copyFileSync("public/" + n, join(publicDir, n));
const ids =
  process.argv.length > 2 ? process.argv.slice(2) : ["Day", "Lamp", "Pour"];
const fluid = join(publicDir, "fluid");
if (ids.includes("Pour")) {
  fs.mkdirSync(fluid, { recursive: true });
  for (let n of fs
    .readdirSync(join(root, "fluid"))
    .filter((n) => n.endsWith(".png")))
    fs.copyFileSync(join(root, "fluid", n), join(fluid, n));
}
const serveUrl = await bundle({
  entryPoint: resolve("motion/index.tsx"),
  publicDir,
  enableCaching: false,
});
const opts = {
  serveUrl,
  browserExecutable,
  chromiumOptions: { gl: "swangle" },
  timeoutInMilliseconds: 90000,
};
for (const id of ids) {
  const composition = await selectComposition({ ...opts, id });
  const outputDir = join(root, id);
  fs.mkdirSync(outputDir, { recursive: true });
  console.log("rendering", id);
  await renderFrames({
    ...opts,
    composition,
    outputDir,
    imageFormat: "png",
    concurrency: 3,
    onStart() {},
    onFrameUpdate: (n) => {
      if (n % 30 === 0) console.log(n);
    },
  });
  let frame = fs
    .readdirSync(outputDir)
    .filter((f) => f.endsWith(".png"))
    .sort()[0];
  const source = join(
    outputDir,
    frame.replace(/\d+/, (s) => "%0" + s.length + "d"),
  );
  const slug = id.toLowerCase();
  const dir = id === "Pour" ? "public/media/" : "proof/media/";
  const exportFile = (flags, dest) =>
    execFileSync(
      ff,
      [
        "-y",
        "-v",
        "error",
        "-threads",
        "4",
        "-framerate",
        "30",
        "-i",
        source,
        ...flags,
        dest,
      ],
      { stdio: "inherit" },
    );
  await sharp(join(outputDir, frame))
    .webp({ quality: 94 })
    .toFile(dir + slug + ".webp");
  if (id === "Pour")
    await sharp(join(outputDir, frame.replace(/0+\.png$/, "073.png")))
      .webp({ quality: 94 })
      .toFile(dir + "latte.webp");
  const types = [
    [
      "mp4",
      "-c:v libx264 -threads 5 -crf 16 -preset fast -movflags +faststart",
    ],
    ["webm", "-c:v libvpx-vp9 -row-mt 1 -threads 5 -crf 23 -b:v 0 -speed 4"],
  ];
  for (let [ext, codec] of types) {
    exportFile(
      [...codec.split(" "), "-pix_fmt", "yuv420p", "-g", "15"],
      dir + slug + "." + ext,
    );
    if (id === "Pour")
      exportFile(
        [
          "-vf",
          "scale=900:864:force_original_aspect_ratio=increase,crop=900:864:0:0",
          ...codec.split(" "),
          "-pix_fmt",
          "yuv420p",
          "-g",
          "15",
        ],
        dir + "mobile." + ext,
      );
  }
  exportFile(
    [
      "-filter_complex",
      "fps=15,scale=" +
        (id === "Pour" ? 460 : 640) +
        ":-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=3",
      "-loop",
      "0",
    ],
    "proof/media/" + slug + ".gif",
  );
  console.log("encoded", id);
}
