// Fills a demo database with the everyday problems the film shows. Usage: node video/sample-problems.js file.db
// (start the server once with DEMO_MODE=1 DB=file.db first, so the sample members exist)
const { DatabaseSync } = require("node:sqlite"), { randomUUID } = require("node:crypto");
const HOUR = 3600000;
// author, title, description, topic, tags, people who face it, hours ago
const PROBLEMS = [
  [1, "Duplicate photos keep filling up my phone storage", "I have 14,000 photos and half of them are copies or near copies. Deleting them one by one takes hours.", "Technology", "Photos,Storage,Phones", 248, 2],
  [2, "Finding one photo in a gallery of thousands", "I know the picture exists. I remember the day and who was in it, but I still scroll for ten minutes to find it.", "Technology", "Photos,Search", 256, 4],
  [0, "Voice notes are impossible to search later", "Someone sent me an address inside a four minute voice note. I had to listen to all of it twice.", "Technology", "VoiceNotes,Chats", 273, 1],
  [4, "Screenshots pile up and I can never find the right one", "Tickets, recipes, payment proofs. Everything is a screenshot and nothing has a name.", "Everyday Life", "Screenshots,Phones", 142, 9],
  [5, "Free trials quietly turn into paid plans", "I signed up for a week, forgot about it and paid for four months. Cancelling was harder than joining.", "Finance", "Subscriptions,Money", 231, 3],
  [1, "Groceries go bad before I remember I have them", "I find spinach at the back of the fridge every week. I want a nudge the day before something expires.", "Everyday Life", "Food,Waste", 128, 22],
  [2, "Medicine labels are too small for my parents to read", "The dose and the expiry date are printed in tiny letters. They call me every time to check.", "Healthcare", "Medicine,Parents", 117, 33],
  [3, "I forget where I parked in big parking lots", "Every level looks the same and there is no signal in the basement.", "Transportation", "Parking,Cities", 96, 48, "Solved"],
  [3, "Receipts fade before the warranty ends", "The shop asked for the bill, and the paper was blank.", "Finance", "Receipts,Warranty", 88, 30],
  [4, "Lecture recordings are too long to search", "The answer is somewhere in two hours of video.", "Education", "Students,Lectures", 77, 26],
  [5, "Old chargers pile up with nowhere to recycle them", "I have a drawer full of cables and no idea who takes them.", "Environment", "EWaste,Recycling", 64, 40],
];
const COMMENTS = [
  [3, "I delete apps every month just to make room. The near copies are the worst part.", 1],
  [4, "Let me keep the sharpest one and clear the rest. That alone would help.", 0.5],
];
const db = new DatabaseSync(process.argv[2]);
const s = JSON.parse(db.prepare("SELECT data FROM community").get().data), now = Date.now();
s.posts = PROBLEMS.map(([author, title, body, category, tags, score, ago, status = "Looking for solutions"], i) => ({
  id: randomUUID(), author, title, body, category, tags: tags.split(","), status, anon: false, score, time: now - ago * HOUR,
  comments: i ? [] : COMMENTS.map(([by, text, h]) => ({ id: randomUUID(), by, text, time: now - h * HOUR })),
  actions: { face: [], urgent: [], interest: [], save: [], follow: [] },
}));
db.prepare("UPDATE community SET data=?").run(JSON.stringify(s));
