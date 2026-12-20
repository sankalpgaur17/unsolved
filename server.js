const { DatabaseSync } = require("node:sqlite"),
  http = require("http"),
  fs = require("fs"),
  { randomUUID: id, randomInt } = require("crypto");
const db = new DatabaseSync(process.env.DB || "community.db"),
  demo = !process.env.SMTP_URL,
  mail = demo
    ? null
    : require("nodemailer").createTransport(process.env.SMTP_URL);
db.exec(
  "CREATE TABLE IF NOT EXISTS community(k INTEGER PRIMARY KEY,data TEXT)",
);
const user = (name, pic, email = "") => ({
  name,
  pic,
  email,
  handle: name.toLowerCase().replaceAll(" ", ""),
  notes: [],
  contacts: {},
  prefs: [],
});
const users = [
  "Alex Morgan",
  "Maya Chen",
  "Priya Shah",
  "Daniel Park",
  "Sarah Lee",
  "James Wilson",
].map((n, i) => user(n, [11, 47, 32, 68, 44, 12][i]));
function problem(
  author,
  title,
  body,
  category,
  tags,
  status = "",
  anon = false,
) {
  return {
    id: id(),
    author,
    title,
    body,
    category,
    tags,
    status,
    anon,
    time: Date.now(),
    comments: [],
    actions: { face: [], urgent: [], interest: [], save: [], follow: [] },
    score: 0,
  };
}
const posts = [
  [
    "Finding a nearby pharmacy that has your medicine in stock",
    "I had to visit five different pharmacies yesterday just to find one prescription. There’s no easy way to check availability before making the trip.",
    "Healthcare",
    "Pharmacy,LocalSearch,Access",
    248,
  ],
  [
    "Perfectly good food gets thrown away at the end of every day",
    "Our campus dining hall prepares meals for everyone enrolled. On weekends nearly half the students eat elsewhere, and trays of untouched food go to waste.",
    "Environment",
    "FoodWaste,CampusLife,Sustainability",
    186,
  ],
  [
    "Bus arrival times are unreliable outside the city center",
    "Our bus schedule rarely matches actual arrivals. Missing one connection means waiting another forty minutes.",
    "Transportation",
    "PublicTransit,Commuting",
    154,
  ],
  [
    "Students lose track of scholarships scattered across websites",
    "Every scholarship uses a different portal and deadlines change without warning. I missed two applications this term.",
    "Education",
    "Students,Scholarships",
    112,
  ],
  [
    "Small teams struggle to keep software subscriptions in check",
    "People sign up for tools with separate accounts and we keep paying for licenses long after a project ends.",
    "Technology",
    "SaaS,Teams",
    93,
  ],
  [
    "Splitting bills when roommates move mid-month",
    "Utilities arrive weeks after someone moves out and tracking shared expenses takes hours.",
    "Finance",
    "Rent,Budget",
    72,
  ],
  [
    "Sidewalk closures leave wheelchair users stranded",
    "Detours often point to stairs. I need to know where the next accessible crossing is before leaving home.",
    "Accessibility",
    "Mobility,Cities",
    60,
  ],
  [
    "Where can I borrow tools for one small repair?",
    "I need a drill for ten minutes but I have nowhere to store one. It is hard to find neighbors willing to lend tools.",
    "Everyday Life",
    "Sharing,Community",
    41,
  ],
].map(([t, b, c, tags, n], i) => ({
  ...problem(
    (i % 5) + 1,
    t,
    b,
    c,
    tags.split(","),
    i === 7 ? "Closed" : i % 3 === 1 ? "" : "Looking for solutions",
    i === 2,
  ),
  score: n,
  time: Date.now() - 3600000 * [2, 4, 1, 9, 19, 22, 33, 48][i],
}));
posts[0].comments = [
  {
    id: id(),
    by: 3,
    text: "I’ve had the same issue with refill prescriptions. Did any pharmacy offer to reserve it by phone?",
  },
  {
    id: id(),
    by: 4,
    text: "Our local clinic keeps a list of pharmacies that take stock inquiries by text.",
  },
];
const save = (s) =>
  db
    .prepare("INSERT OR REPLACE INTO community VALUES(1,?)")
    .run(JSON.stringify(s));
if (!db.prepare("select k from community").get())
  save({ users, posts, requests: [], sessions: {}, reports: [] });
const codes = new Map();
function check(v) {
  if (!v) throw Error("Check the fields or sign in again.");
}
function notify(s, to, p, text, pref) {
  const u = s.users[to];
  u.notes.unshift({ id: p.id, text, title: p.title });
  if (mail && u.email && u.prefs.includes(pref) && pref)
    mail
      .sendMail({
        from: process.env.MAIL_FROM,
        to: u.email,
        subject: "Unsolved connection update",
        text: "Open Unsolved to review your private connection update.",
      })
      .catch(() => console.error("Notification delivery failed"));
}
http
  .createServer(async (req, res) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    try {
      let path = req.url.split("?")[0];
      if (path != "/api") {
        if (path == "/") path = "/index.html";
        check(/^\/[\w.-]+\.(html|js|css|jpg|woff2|svg)$/.test(path));
        res.setHeader(
          "Content-Type",
          {
            html: "text/html; charset=utf-8",
            js: "text/javascript",
            css: "text/css",
            woff2: "font/woff2",
            jpg: "image/jpeg",
            svg: "image/svg+xml",
          }[path.split(".").pop()],
        );
        return res.end(fs.readFileSync("public" + path));
      }
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("Content-Type", "application/json");
      check(
        req.method === "POST" &&
          req.headers["content-type"] === "application/json",
      );
      let raw = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        raw += chunk;
        check(raw.length < 30000);
      }
      const a = JSON.parse(raw),
        s = JSON.parse(db.prepare("select data from community").get().data),
        { users, posts, requests } = s;
      let token = req.headers.cookie?.match(/sid=([\w-]+)/)?.[1],
        session = s.sessions[token],
        me = session?.end > Date.now() ? session.me : null,
        u = users[me],
        p = posts.find((x) => x.id === a.id);
      const send = (o) => res.end(JSON.stringify(o)),
        str = (v, l = 200) =>
          String(v || "")
            .trim()
            .slice(0, l);
      if (a.op === "login") {
        if (demo) {
          check([0, 1, 2, 3, 4, 5].includes(a.index));
          me = a.index;
        } else {
          const email = str(a.email).toLowerCase();
          check(/^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]+$/.test(email));
          const old = codes.get(email);
          if (!a.code) {
            check(!old || Date.now() - old.time > 60000);
            const code = String(randomInt(100000, 1000000));
            codes.set(email, { code, time: Date.now(), tries: 0 });
            await mail.sendMail({
              from: process.env.MAIL_FROM,
              to: email,
              subject: "Unsolved sign-in",
              text: "Your code is " + code,
            });
            return send({ sent: true });
          }
          check(
            old &&
              Date.now() - old.time < 600000 &&
              ++old.tries <= 5 &&
              old.code === a.code,
          );
          me = users.findIndex((x) => x.email === email);
          if (me < 0) {
            check(
              str(a.name) &&
                /^[\w]{3,25}$/.test(a.handle) &&
                !users.some((x) => x.handle === a.handle),
            );
            me =
              users.push({
                ...user(str(a.name), null, email),
                handle: a.handle,
              }) - 1;
          }
          codes.delete(email);
        }
        token = id();
        s.sessions[token] = { me, end: Date.now() + 2592000000 };
        res.setHeader(
          "Set-Cookie",
          "sid=" + token + "; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000",
        );
        u = users[me];
      } else if (a.op === "logout") {
        delete s.sessions[token];
        me = null;
        u = null;
      } else if (a.op) {
        check(u);
        switch (a.op) {
          case "profile":
            check(str(a.name));
            u.name = str(a.name);
            u.bio = str(a.bio);
            u.prefs = ["incoming", "accepted"].filter((k) => a[k]);
            for (let k of ["LinkedIn", "X", "Email"])
              u.contacts[k] = {
                value: str(a[k]),
                level: Number(a[k + "level"]),
              };
            break;
          case "post": {
            check(str(a.title) && str(a.body) && str(a.category));
            if (p) check(p.author === me);
            let q = problem(
              me,
              str(a.title),
              str(a.body, 6000),
              str(a.category),
              [
                ...new Set(
                  str(a.tags)
                    .split(/[, #]+/)
                    .filter(Boolean),
                ),
              ].slice(0, 5),
              ["Closed", "Looking for solutions"].includes(a.status)
                ? a.status
                : "",
              !!a.anon,
            );
            q.location = str(a.location);
            q.draft = !!a.draft;
            if (p) {
              for (let k of [
                "title",
                "body",
                "category",
                "tags",
                "status",
                "location",
                "draft",
              ])
                p[k] = q[k];
              p.actions.follow
                .filter((i) => i !== me)
                .forEach((i) => notify(s, i, p, "Followed problem updated"));
            } else posts.unshift(q);
            break;
          }
          case "delete":
            check(p.author === me);
            posts.splice(posts.indexOf(p), 1);
            break;
          case "react": {
            check(!p.draft && Object.hasOwn(p.actions, a.kind));
            let list = p.actions[a.kind];
            if (list.includes(me)) list.splice(list.indexOf(me), 1);
            else {
              list.push(me);
              if (a.kind === "face" && p.author !== me)
                notify(s, p.author, p, "Someone faces this too");
            }
            break;
          }
          case "comment": {
            check(!p.draft && str(a.text));
            let parent = p.comments.find((c) => c.id === a.parent);
            p.comments.push({
              id: id(),
              by: me,
              text: str(a.text, 1500),
              parent: parent?.id,
            });
            for (let i of new Set([p.author, parent?.by, ...p.actions.follow]))
              if (i != null && i !== me)
                notify(s, i, p, "New discussion activity");
            break;
          }
          case "request":
            check(
              !p.draft &&
                p.author !== me &&
                p.status !== "Closed" &&
                !requests.some((r) => r.post === p.id && r.from === me),
            );
            requests.unshift({
              id: id(),
              post: p.id,
              from: me,
              to: p.author,
              state: "Pending",
            });
            notify(s, p.author, p, "Someone has a solution", "incoming");
            break;
          case "decide": {
            let r = requests.find((x) => x.id === a.request);
            check(r.to === me && r.state === "Pending" && r.post === p.id);
            r.state = a.accept ? "Accepted" : "Declined";
            if (a.accept)
              notify(s, r.from, p, "Connection accepted", "accepted");
            break;
          }
          case "report":
            check(!p.draft);
            s.reports.push({
              id: id(),
              post: p.id,
              comment: a.comment,
              reason: str(a.reason),
            });
            break;
          case "review": {
            check(u.email && u.email === process.env.ADMIN_EMAIL);
            let r = s.reports.find((x) => x.id === a.report);
            check(r.post === p.id);
            if (a.remove) {
              if (r.comment)
                p.comments = p.comments.filter((c) => c.id !== r.comment);
              else posts.splice(posts.indexOf(p), 1);
            }
            s.reports.splice(s.reports.indexOf(r), 1);
            break;
          }
          default:
            check(false);
        }
      }
      if (a.op) save(s);
      const profile = (i) => {
        let x = users[i],
          connected = requests.some(
            (r) =>
              r.state === "Accepted" &&
              [r.to, r.from].includes(me) &&
              [r.to, r.from].includes(i),
          );
        return {
          i,
          name: x.name,
          pic: x.pic,
          bio: x.bio,
          handle: x.handle,
          contacts: Object.fromEntries(
            Object.entries(x.contacts).filter(
              ([k, c]) =>
                c.level === 1 ||
                (c.level === 2 && u) ||
                (c.level === 3 && connected),
            ),
          ),
        };
      };
      send({
        demo,
        me,
        self: u && { ...u, email: undefined },
        reports:
          u?.email && u.email === process.env.ADMIN_EMAIL
            ? s.reports
            : undefined,
        posts: posts
          .filter((p) => !p.draft || p.author === me)
          .map(({ author, actions, comments, ...q }) => ({
            ...q,
            owner: author === me,
            person: q.anon ? null : profile(author),
            comments: comments.map(({ by, ...c }) => ({
              ...c,
              person: q.anon && by === author ? null : profile(by),
              mine: by === me,
            })),
            counts: Object.fromEntries(
              Object.entries(actions).map(([k, l]) => [
                k,
                ["save", "follow"].includes(k) ? 0 : l.length,
              ]),
            ),
            active: Object.keys(actions).filter((k) => actions[k].includes(me)),
            requested: requests.some((r) => r.post === q.id),
          })),
        requests: requests
          .filter(
            (r) =>
              [r.from, r.to].includes(me) && posts.some((p) => p.id === r.post),
          )
          .map((r) => ({
            id: r.id,
            post: r.post,
            incoming: r.to === me,
            state: r.state,
            person:
              r.to === me
                ? profile(r.from)
                : r.state === "Accepted"
                  ? profile(r.to)
                  : null,
          })),
      });
    } catch (e) {
      res.statusCode = 400;
      res.end(
        JSON.stringify({
          error:
            "Unable to complete this action. Check your details and try again.",
        }),
      );
    }
  })
  .listen(process.env.PORT || 3000, "0.0.0.0");
