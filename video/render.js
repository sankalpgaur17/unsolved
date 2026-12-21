// Render video/index.html frame by frame into an MP4.
// Usage: node video/render.js [out.mp4] [--fps 30] [--audio file.wav] [--range a,b] [--frames dir]
const { chromium } = require("playwright"),
  { spawn } = require("node:child_process"),
  path = require("node:path"),
  fs = require("node:fs");
const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const out =
  args[0] && !args[0].startsWith("--")
    ? args[0]
    : "video/out/unsolved-launch.mp4";
const fps = +opt("--fps", 30),
  audio = opt("--audio", ""),
  frames = opt("--frames", "");
(async () => {
  const b = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  const page = await b.newPage({
    viewport: { width: 1080, height: 1080 },
    deviceScaleFactor: 1,
  });
  await page.goto("file://" + path.resolve(__dirname, "index.html"));
  await page.evaluate(() => window.ready);
  const dur = await page.evaluate(() => LENGTH);
  const [a, z] = opt("--range", "0," + dur)
    .split(",")
    .map(Number);
  const first = Math.round(a * fps),
    last = Math.round(z * fps);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  let ff;
  if (!frames) {
    const argv = [
      "-y",
      "-loglevel",
      "error",
      "-f",
      "image2pipe",
      "-framerate",
      String(fps),
      "-c:v",
      "mjpeg",
      "-i",
      "-",
    ];
    if (audio) argv.push("-i", audio);
    argv.push(
      "-c:v",
      "libx264",
      "-crf",
      "18",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
    );
    if (audio) argv.push("-c:a", "aac", "-b:a", "192k", "-t", String(z - a));
    argv.push(out);
    ff = spawn("ffmpeg", argv, { stdio: ["pipe", "inherit", "inherit"] });
  } else fs.mkdirSync(frames, { recursive: true });
  for (let f = first; f <= last; f++) {
    await page.evaluate((t) => seekReal(t), f / fps);
    const buf = await page.screenshot({ type: "jpeg", quality: 95 });
    if (frames)
      fs.writeFileSync(
        path.join(frames, "f" + String(f).padStart(5, "0") + ".jpg"),
        buf,
      );
    else if (!ff.stdin.write(buf))
      await new Promise((r) => ff.stdin.once("drain", r));
  }
  if (ff)
    await new Promise((r) => {
      ff.on("close", r);
      ff.stdin.end();
    });
  await b.close();
  console.log("rendered", frames || out, "frames", first, "-", last);
})();
