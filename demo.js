const isTool = require("./lib/tool");
const { DatabaseSync } = require("node:sqlite"),
  http = require("http"),
  { randomUUID: id } = require("crypto");
if (process.env.DEMO_MODE !== "1") throw Error("Demo mode required");
const db = new DatabaseSync(process.env.DB || ":memory:"),
  demo = process.env.DEMO_MODE === "1",
  mail =
    demo || !process.env.SMTP_URL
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
    i === 7 ? "Solved" : i % 3 === 1 ? "" : "Looking for solutions",
    i === 2,
  ),
  score: n,
  time: Date.now() - 3600000 * [2, 4, 1, 9, 19, 22, 33, 48][i],
}));
posts[0].comments = [
  {
    id: id(),
    by: 3,
    time: Date.now() - 3600000,
    text: "I’ve had the same issue with refill prescriptions. Did any pharmacy offer to reserve it by phone?",
  },
  {
    id: id(),
    by: 4,
    time: Date.now() - 1800000,
    text: "Our local clinic keeps a list of pharmacies that take stock inquiries by text.",
  },
];
const save = (s) =>
  db
    .prepare("INSERT OR REPLACE INTO community VALUES(1,?)")
    .run(JSON.stringify(s));
if (!db.prepare("select k from community").get())
  save({ users, posts, sessions: {}, reports: [] });
const authenticate = require("./auth");
function check(v) {
  if (!v) throw Error("Check the fields or sign in again.");
}
function notify(s, to, p, type, by, words) {
  const { name, handle } = s.users[by],
    text = (p?.anon && p.author === by ? "The person who posted this" : name) + " " + words,
    notes = s.users[to].notes;
  if (!type.includes("comment") && notes.some((n) => n.id === p?.id && n.text === text)) return;
  notes.unshift({ nid: id(), id: p?.id, type, text, title: p?.title, handle: p?.anon && p.author === by ? undefined : handle, unread: true, time: Date.now() });
}
module.exports = async function demoApi(req, res) {
  try {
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
    const a = JSON.parse(raw);
    const cookie = (name, value, age) =>
      name +
      "=" +
      value +
      "; HttpOnly; SameSite=Lax; Path=/; Max-Age=" +
      age +
      (req.socket.encrypted || req.headers["x-forwarded-proto"] === "https"
        ? "; Secure"
        : "");
    let auth;
    if (!demo && ["login", "onboard"].includes(a.op)) {
      auth = await authenticate(a, req);
      if (auth.sent)
        res.setHeader("Set-Cookie", cookie("unsolved_probe", "1", 1200));
      if (!auth.profile) return res.end(JSON.stringify(auth));
    }
    const s = JSON.parse(db.prepare("select data from community").get().data),
      { users, posts } = s;
    const cookies = req.headers.cookie || "";
    const useTabSession =
      !!auth && !/(?:^|;\s*)unsolved_probe=1(?:;|$)/.test(cookies);
    let token =
        req.headers["x-unsolved-session"] ||
        cookies.match(/(?:^|;\s*)sid=([\w-]+)/)?.[1],
      session = s.sessions[token],
      me =
        session?.end > Date.now() && session.demo === demo ? session.me : null,
      u = users[me],
      p = posts.find((x) => x.id === a.id);
    const send = (o) => res.end(JSON.stringify(o)),
      str = (v, l = 200) =>
        String(v || "")
          .trim()
          .slice(0, l);
    if (a.op === "searchMembers") {
      const q = str(a.q).replace(/^@/, "").toLowerCase();
      return send({
        members: users
          .map(({ name, handle, pic, bio, profession, photo }, i) => ({
            i,
            name,
            handle,
            pic,
            bio,
            profession,
            photo,
            contacts: {},
          }))
          .filter((x) => (x.name + " " + x.handle).toLowerCase().includes(q)),
      });
    }
    if (a.op === "notes") return send({ notes: u ? u.notes.slice(0, 30) : null });
    if (a.op === "login" || auth) {
      if (demo) {
        check([0, 1, 2, 3, 4, 5].includes(a.index));
        me = a.index;
      } else {
        const { profile, email } = auth;
        me = users.findIndex((x) => x.uid === profile.id);
        if (me < 0)
          me =
            users.push({
              ...user(profile.display_name, null, email),
              uid: profile.id,
              handle: profile.username,
              bio: profile.bio,
            }) - 1;
        users[me].email = email;
      }
      delete s.sessions[token];
      token = id();
      const duration = useTabSession ? 3600 : 2592000;
      s.sessions[token] = { me, demo, end: Date.now() + duration * 1000 };
      if (!useTabSession)
        res.setHeader("Set-Cookie", cookie("sid", token, duration));
      u = users[me];
    } else if (a.op === "logout") {
      delete s.sessions[token];
      res.setHeader("Set-Cookie", cookie("sid", "", 0));
      me = null;
      u = null;
    } else if (a.op) {
      check(u);
      if (a.op === "adminStats") {
        // Demo only: the first sample member is the admin so the dashboard can be tried and tested.
        check(demo && me === 0);
        const day = 86400000,
          now = Date.now(),
          real = posts.filter((x) => !x.draft),
          all = real.flatMap((x) => x.comments),
          within = (t, n) => now - (t || 0) < n * day;
        const series = Array.from({ length: 14 }, (_, i) => {
          const from = now - (13 - i) * day - (now % day);
          const inDay = (t) => t >= from && t < from + day;
          return {
            day: new Date(from).toISOString().slice(0, 10),
            signups: 0,
            problems: real.filter((x) => inDay(x.time)).length,
            comments: all.filter((x) => inDay(x.time)).length,
          };
        });
        return send({
          received: true,
          stats: {
            totals: {
              members: users.length,
              problems: real.length,
              solved: real.filter((x) => x.status === "Solved").length,
              comments: all.length,
              reactions: real.reduce((n, x) => n + (x.actions?.face?.length || 0), 0),
            },
            last7: {
              signups: 0,
              problems: real.filter((x) => within(x.time, 7)).length,
              comments: all.filter((x) => within(x.time, 7)).length,
            },
            active7: users.length,
            contributors: new Set([...real.map((x) => x.author), ...all.map((x) => x.by)]).size,
            series,
            top: [...real]
              .map((x) => ({ title: x.title, faced: (x.score || 0) + (x.actions?.face?.length || 0) }))
              .sort((x, y) => y.faced - x.faced)
              .slice(0, 5),
            feedback: (s.feedback || []).slice(-12).reverse().map((f) => ({ kind: f.kind, message: f.message })),
          },
        });
      }
      if (a.op === "feedback") {
        check(str(a.message));
        (s.feedback ??= []).push({
          kind: a.kind,
          message: str(a.message),
          author: me,
        });
        save(s);
        return res.end(JSON.stringify({ received: true }));
      }
      switch (a.op) {
        case "lookup": {
          const i = users.findIndex(
            (x) => x.handle === str(a.handle).replace(/^@/, ""),
          );
          check(i >= 0 && i !== me);
          const { name, handle, bio, pic } = users[i];
          return send({ member: { i, name, handle, bio, pic, contacts: {} } });
        }
        case "member": {
          const i = Number(a.id);
          check(
            Number.isInteger(i) &&
              users[i] &&
              i !== me &&
              ["follow", "remove"].includes(a.action),
          );
          u.following = (u.following || []).filter((n) => n !== i);
          if (a.action === "follow") {
            u.following.push(i);
            notify(s, i, null, "new_follower", me, "started following you");
          }
          break;
        }
        case "profile":
          check(str(a.name));
          check(!users.some((x, i) => i !== me && x.handle === a.handle));
          u.handle = str(a.handle);
          u.profession = str(a.profession);
          if (a.photo !== undefined) u.photo = a.photo;
          u.name = str(a.name);
          u.bio = str(a.bio);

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
            ["Solved", "Looking for solutions"].includes(a.status)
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
              .forEach((i) => notify(s, i, p, "problem_updated", me, "updated a problem you follow"));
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
              notify(s, p.author, p, "problem_faced", me, "faces this too");
            if (a.kind === "interest" && p.author !== me)
              notify(s, p.author, p, "want_to_solve", me, "wants to solve your problem");
          }
          break;
        }
        case "solve": {
          check(!p.draft && !(p.anon && p.author === me));
          p.solvedBy = (p.solvedBy || []).filter((i) => i !== me);
          if (!a.remove) {
            p.solvedBy.push(me);
            if (p.author !== me)
              notify(s, p.author, p, "problem_solved", me, "solved your problem");
          }
          break;
        }
        case "comment": {
          check(!p.draft && str(a.text));
          let parent = p.comments.find((c) => c.id === a.parent);
          p.comments.push({
            id: id(),
            by: me,
            time: Date.now(),
            text: str(a.text, 1500),
            parent: parent?.id,
          });
          for (let i of new Set([p.author, parent?.by, ...p.actions.follow]))
            if (i != null && i !== me)
              notify(
                s, i, p, i === parent?.by ? "comment_reply" : "new_comment", me,
                i === parent?.by ? "replied to your comment" : "commented on " + (i === p.author ? "your problem" : "a problem you follow"),
              );
          break;
        }
        case "read":
          u.notes.forEach((n) => (!a.nid || n.nid === a.nid) && (n.unread = false));
          break;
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
      let x = users[i];
      return {
        i,
        name: x.name,
        profession: x.profession,
        photo: x.photo,
        pic: x.pic,
        bio: x.bio,
        handle: x.handle,
        contacts: Object.fromEntries(
          Object.entries(x.contacts).filter(
            ([k, c]) => c.level === 1 || (c.level === 2 && u),
          ),
        ),
      };
    };
    send({
      tabSession: useTabSession ? token : undefined,
      demo,
      me,
      network: u
        ? (u.following || []).map((i) => ({ id: i, person: profile(i) }))
        : undefined,
      self: u && {
        ...u,
        extended: true,
        email: undefined,
        followers: users.flatMap((x, i) =>
          x.following?.includes(me) ? [profile(i)] : [],
        ),
      },
      reports:
        u?.email && u.email === process.env.ADMIN_EMAIL ? s.reports : undefined,
      admin: !!(demo && me === 0),
      solving: true,
      posts: posts
        .filter((p) => !p.draft || p.author === me)
        .map(({ author, actions, comments, solvedBy = [], ...q }) => ({
          ...q,
          tool: isTool(q.id, q.category),
          solved: solvedBy.includes(me),
          solvers: solvedBy.map(profile),
          faced: actions.face
            .filter((i) => !(q.anon && i === author))
            .map(profile),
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
};
