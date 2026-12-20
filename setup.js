const fs = require("fs");
fs.copyFileSync(
  "node_modules/lucide/dist/umd/lucide.min.js",
  "public/icons.js",
);
for (const weight of [400, 500, 600]) {
  const file = "geist-latin-" + weight + "-normal.woff2";
  fs.copyFileSync(
    "node_modules/@fontsource/geist/files/" + file,
    "public/" + file,
  );
}
