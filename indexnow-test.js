const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { notifyIndexNow, key } = require("./indexnow");
const { write } = require("./community");

test("Only confirmed public production problem changes notify IndexNow", async (t) => {
  process.env.VERCEL_ENV = "production";
  delete process.env.DEMO_MODE;
  const calls = [];
  t.mock.method(global, "fetch", async (url, options) => {
    calls.push([url, JSON.parse(options.body)]);
    return { status: 202 };
  });
  const id = crypto.randomUUID();
  const post = {
    op: "post",
    category: "Technology",
    title: "Example",
    body: "Example",
  };
  const db = async (path, method, row, prefer) => {
    if (!method) return [{ id: 1 }];
    assert.match(path, /select=id,is_draft/);
    assert.equal(prefer, "return=representation");
    return [{ id, is_draft: row?.is_draft ?? false }];
  };
  for (const action of [
    post,
    { ...post, id },
    { op: "delete", id },
    { ...post, draft: true },
  ]) {
    await notifyIndexNow(action.op, await write(db, action, "me"));
  }
  const rows = [{ id, is_draft: false }];
  await notifyIndexNow("delete", [{ id, is_draft: true }]);
  await notifyIndexNow("post", []);
  await notifyIndexNow("post", [{ id }]);
  await notifyIndexNow("comment", rows);
  process.env.VERCEL_ENV = "preview";
  await notifyIndexNow("post", rows);
  assert.equal(calls.length, 3);
  assert.equal(readFileSync("public/" + key + ".txt", "utf8"), key);
  for (const call of calls)
    assert.deepEqual(call, [
      "https://api.indexnow.org/indexnow",
      {
        host: "unsolved.live",
        key,
        keyLocation: "https://unsolved.live/" + key + ".txt",
        urlList: ["https://unsolved.live/problems/" + id],
      },
    ]);
  process.env.VERCEL_ENV = "production";
  const log = t.mock.method(console, "warn", () => {});
  global.fetch = async () => ({ status: 429 });
  await notifyIndexNow("post", rows);
  global.fetch = async () => {
    throw Error("network");
  };
  await notifyIndexNow("delete", rows);
  assert.equal(log.mock.callCount(), 2);
});
