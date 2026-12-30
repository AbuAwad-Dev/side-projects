import sharp from "sharp";
import { readFileSync } from "node:fs";
const W = 1254,
  root = ".work/frames/fluid/";
const plate = async (n) =>
  sharp("art/" + n + ".png")
    .removeAlpha()
    .raw()
    .toBuffer();
const A = await plate("milk"),
  B = await plate("coffee");
const sat = (a) => Math.max(0, Math.min(1, a));
const ease = (a) => sat(a) ** 2 * (3 - 2 * sat(a));
const tag = (i) => String(i).padStart(3, "0");
const sq = (x) => x * x;
const pilot = process.argv.includes("pilot");
const batch = [];
for (let i = 0; i < (pilot ? 39 : 144); i++) {
  const t = i / 30,
    f = readFileSync(root + tag(i) + ".bin"),
    V = new Float32Array(f.buffer, f.byteOffset, f.length / 4);
  const result = Buffer.from(B);
  const end = ease((t - 3.07) / 0.46);
  const pulse = 1 - ease((t - 3) / 1.47);
  const streamTime = t - 3.04;
  for (let y = 0; y < W; y++) {
    let streamX = 490 - y * 0.026;
    let local = streamTime - y * 0.00056;
    let radius = 1 - ease((local + 0.09) / 0.26) * 0.97;
    let tail = 1 - ease((local - 0.13) / 0.06);
    let head = ease((t - 0.00066 * y) / 0.04);
    let dropY = (t - 3.22) * 1080 + 1000 * sq(t - 3.22);

    for (let x = 0; x < W; x++) {
      let a = (y * W + x) * 3;
      if (y < 236) {
        if (Math.abs(x - streamX) > 36 && y < 170) continue;
        let dot = sq((x - 485) / 11) + sq((y - dropY) / 16);
        let droplet = t > 3.18 && dot < 1.25;
        let u = droplet
          ? 485 +
            ((x - 485) * 1.48) /
              Math.sqrt(Math.max(0.16, 1 - sq((y - dropY) / 18)))
          : streamX +
            (x - streamX + 1.3 * Math.sin(t * 29 - y * 0.052) * pulse) / radius;
        let m = droplet
          ? ease((1.1 - dot) * 6)
          : ease((26 - Math.abs(u - streamX)) / 4) * tail * head;
        if (droplet) u = Math.max(470, Math.min(499, u));
        let k = Math.floor(u),
          b = 3 * (y * W + Math.max(0, Math.min(W - 2, k)));

        for (let j = 0; j < 3; j++) {
          const liquid = B[b + j] + (B[b + 3 + j] - B[b + j]) * (u - k);
          const base =
            A[a + j] +
            (B[a + j] - A[a + j]) * ease((Math.abs(x - streamX) - 23) / 10);
          result[a + j] = base + (liquid - base) * m;
        }
        if (y < 170) continue;
      }
      const l = 1 - ease((y - 563 - 16 * Math.sin((x - 300) / 186)) / 46);
      if (l > 0) {
        let hue =
          sat((B[a] - B[a + 2] - 40) / 37) * ease((177 - B[a + 1]) / 64);
        let gate =
          ease((x - 340) / 75) * ease((620 - x) / 62) * ease((524 - y) / 70);
        let front = ease((t - 0.108 - (y - 199) * 0.00068) / 0.09);
        let fade = ease((t - 3.26 - (y - 199) * 0.0013) / 0.18);
        let flowing = front * (1 - fade);
        let zone = Math.max(
          gate * hue,
          gate * ease((254 - y) / 48) * ease((29 - Math.abs(x - 484)) / 7),
          ease((y - 463) / 72) * ease((x - 96) / 82) * ease((1180 - x) / 90),
        );
        let m =
          (1 - flowing) * zone * (1 - 0.9 * ease((y - 437) / 103) * front);
        let mask =
          y >= 236
            ? 1
            : Math.max(
                ease((y - 202 + Math.abs(x - 482) * 0.36) / 28),
                ease((Math.abs(x - streamX) - 23) / 10),
              );
        let shine =
          1 +
          gate *
            hue *
            flowing *
            (0.14 * Math.sin(y * 0.112 - t * 34 + x * 0.063) +
              0.075 * Math.sin(y * 0.28 - t * 47));
        for (let j = 0; j < 3; j++)
          result[a + j] =
            result[a + j] * (1 - mask) +
            Math.min(255, B[a + j] * shine * (1 - m) + A[a + j] * m) * mask;
      }
      if (l === 1) continue;
      let X = x * 0.5,
        Y = Math.max(0, (y - 560) * 0.5),
        ix = X | 0,
        iy = Y | 0,
        dx = X - ix,
        dy = Y - iy;
      let k = (iy * 628 + ix) * 3;
      let z =
        (1 - dy) * (V[k] * (1 - dx) + V[k + 3] * dx) +
        dy * (V[k + 1884] * (1 - dx) + V[k + 1887] * dx);
      let side =
        ease((x - 54 - (y - 560) * 0.075) / 168) *
        ease((1200 - x - (y - 560) * 0.075) / 168);
      let front = ease(
        (t -
          0.24 -
          Math.abs(x - 478) * 0.00047 -
          (y - 554) * 0.0028 +
          side *
            (z * 0.65 +
              0.13 * Math.cos(x * 0.028) +
              0.09 * Math.sin(x * 0.018 + y * 0.009 + t))) /
          0.49,
      );
      let dens = sat(
        0.92 * front +
          0.36 * z +
          0.24 * ease((627 - y) / 64) * ease((t - 0.31) / 0.25),
      );
      let amount =
        side * dens + (1 - side) * ease((t - 0.23 - (y - 550) * 0.0018) / 1.14);
      let eddy =
        side *
        sat(z) *
        (0.38 + front * 0.35) *
        (1 - end * 0.55) *
        ease((y - 585) / 98);
      let wave =
        side *
        ease((t - 0.28) / 0.5) *
        pulse *
        0.62 *
        Math.min(1, Math.abs(V[k + 1]) * 0.64) *
        ease((y - 605) / 127);
      for (let j = 0; j < 3; j++) {
        let milk = A[a + j],
          coffee = B[a + j];
        let ch =
          milk +
          (coffee - milk) * amount -
          (eddy * sat((coffee - 58) / 144) + wave * 0.38) * [67, 87, 79][j];
        result[a + j] = Math.max(
          0,
          Math.min(255, l * result[a + j] + (1 - l) * ch),
        );
      }
    }
  }
  batch.push(
    sharp(result, { raw: { width: W, height: W, channels: 3 } })
      .png({ compressionLevel: 2 })
      .toFile(root + tag(i) + ".png"),
  );
  if (batch.length == 4) await Promise.all(batch.splice(0));
}
await Promise.all(batch);
