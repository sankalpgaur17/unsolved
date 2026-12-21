// Public ownership proof served from /<key>.txt.
const key = "897e7278593e032ded8f7af7f146557f";
const host = "unsolved.live";
async function notifyIndexNow(op, rows) {
  if (
    process.env.VERCEL_ENV !== "production" ||
    process.env.DEMO_MODE === "1" ||
    !["post", "delete"].includes(op) ||
    rows?.length !== 1 ||
    rows[0]?.is_draft !== false ||
    !rows[0].id
  )
    return;
  try {
    const response = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(2000),
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host,
        key,
        keyLocation: "https://" + host + "/" + key + ".txt",
        urlList: [
          "https://" + host + "/problems/" + encodeURIComponent(rows[0].id),
        ],
      }),
    });
    if (![200, 202].includes(response.status))
      console.warn("IndexNow rejected submission", response.status);
  } catch {
    console.warn("IndexNow submission unavailable");
  }
}
module.exports = { notifyIndexNow, key };
