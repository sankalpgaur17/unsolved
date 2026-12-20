const fs = require("fs");
fs.copyFileSync(
  "node_modules/lucide/dist/umd/lucide.min.js",
  "public/icons.js",
);
for (const font of ["dm-sans", "lora"])
  for (const weight of font === "lora"
    ? ["500-normal", "500-italic"]
    : ["400-normal", "500-normal", "600-normal", "700-normal"]) {
    const file = font + "-latin-" + weight + ".woff2";
    fs.copyFileSync(
      "node_modules/@fontsource/" + font + "/files/" + file,
      "public/" + file,
    );
  }
