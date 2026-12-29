// Questions people ask search engines and AI assistants, listed in /llms.txt.
// "also" holds other ways the same thing gets asked. Every answer must stay true of the site.
export type Question = { q: string; a: string; also?: string[] };
export const groups: [string, Question[]][] = [
  [
    "For students",
    [
      {
        q: "Where can I find AI and tech problem statements for projects?",
        a: "Browse onsolved for real problems from students, creators, shops and other people, many of which software or AI tools could help with. Read the discussion before you choose one.",
        also: [
          "AI project problem statements",
          "Generative AI project ideas that solve real problems",
          "Cybersecurity problem statements for students",
        ],
      },
      {
        q: "Can I use onsolved to prepare for Smart India Hackathon (SIH)?",
        a: "You can practise on real problems and find ideas. onsolved is independent and does not host official SIH problem statements; get those from sih.gov.in.",
        also: [
          "SIH problem statement ideas",
          "Practice problem statements for Smart India Hackathon",
        ],
      },
      {
        q: "Where can I find real problem statements for a final year project?",
        a: "Look for problems that real people have described, not lists of project titles. On onsolved you can browse problems by topic and open the discussion to learn who is affected and what has been tried.",
        also: [
          "Where can I find problem statements for projects?",
          "Where do I get final year project problem statements?",
          "Final year project problem statements for computer science (CSE)",
          "Problem statements for IT and engineering final year projects",
          "Real-time problem statements for major projects",
          "Capstone project problem statements",
          "Website to find problem statements for college projects",
          "Real-world problem statements for students",
        ],
      },
      {
        q: "How do I choose a good final year project problem?",
        a: "Pick one where you can reach the people who have it. Check that you can build and test something small in the time you have, and confirm your department accepts the topic.",
        also: [
          "Which topic should I choose for my final year project?",
          "How to select a major project topic",
          "Unique final year project ideas based on real problems",
          "Innovative project ideas for engineering students",
          "I have no idea for my project, what do I do?",
        ],
      },
      {
        q: "What makes a good problem statement?",
        a: "It says who has the problem, what goes wrong, when it happens and why current options fall short. It describes the problem and leaves the solution open.",
        also: [
          "What is a problem statement in a project?",
          "Problem statement examples for students",
        ],
      },
      {
        q: "How do I write a problem statement?",
        a: "Write one or two sentences in this shape: who is affected, what they are trying to do, what stops them and what it costs them. Then ask someone with the problem whether you got it right.",
        also: [
          "How to write a problem statement for a project synopsis",
          "Problem statement format for a final year project",
        ],
      },
      {
        q: "Where can I find hackathon problem ideas?",
        a: "Start with the problems your hackathon sets, since those are what is judged. If the theme is open, choose a narrow problem you can demonstrate in a day or two.",
        also: [
          "Hackathon problem statements",
          "Real problem statements for hackathons",
          "What should I build for a hackathon?",
          "Hackathon project ideas that solve real problems",
        ],
      },
      {
        q: "Can I find mini project ideas here?",
        a: "Yes. Choose a topic, look for an open problem and solve one small part of it rather than the whole thing.",
        also: [
          "Problem statements for mini projects",
          "Mini project ideas for CSE students",
          "Mini project topics with problem statements",
          "Small project ideas that solve a real problem",
          "Mini project",
          "Mini project ideas with real problem statements",
          "Semester project ideas for college students",
        ],
      },
    ],
  ],
  [
    "For innovators and builders",
    [
      {
        q: "How do I find a startup idea?",
        a: "Start from a problem people already have instead of brainstorming a product. Notice what frustrates you and the people around you, especially in work or places you know well.",
        also: [
          "Where can innovators find ideas to work on?",
          "Startup ideas for students and founders in India",
          "Real customer pain points to build a business on",
          "Problems worth solving for entrepreneurs",
          "Startup ideas from real problems",
          "Business ideas for college students",
          "How to come up with a startup idea",
          "What problem should my startup solve?",
        ],
      },
      {
        q: "Where can I find problems worth solving?",
        a: "Talk to people about what slows them down, read complaints in communities and reviews, and browse problems posted on onsolved.",
        also: [
          "Where do innovators find real problems?",
          "Website to find problems to solve as a developer",
          "List of open problems to work on",
          "Real-world problems that need solutions",
          "Problems that need to be solved in daily life",
          "Problems in healthcare, education, environment, transportation, finance and technology that need solutions",
          "Website with problems people want solved",
          "What can I build to help people?",
          "Find problems",
          "Find problems to solve",
          "Find real problems to build a SaaS on",
          "Build something people need",
          "I want to build something, where do I start?",
          "What should I build next?",
          "SaaS ideas from real problems",
          "Micro SaaS ideas for solo founders and indie hackers",
        ],
      },
      {
        q: "How do I know if a problem is real?",
        a: "Find several people who have it and ask what they did the last time it happened. If they already spend time or money on a workaround, that is a strong sign.",
        also: [
          "Is my startup idea solving a real problem?",
          "Do people actually have this problem?",
        ],
      },
      {
        q: "How do I validate a problem before building?",
        a: "Speak to the people affected before writing any code. Ask about what they have done, not whether they like your idea.",
        also: [
          "How to check if people need my product",
          "How to validate a startup idea",
          "Problem validation steps before building a product",
        ],
      },
      {
        q: "Should I solve a problem that already has solutions?",
        a: "It can be worth it if people still struggle. Find out why the existing options fail them: price, language, access or effort.",
        also: ["My idea already exists, should I still build it?"],
      },
      {
        q: "Can I build on a problem someone else posted?",
        a: "Yes, and it helps to tell them. Join the discussion, ask questions and credit the people who shaped your understanding.",
        also: ["Can I use a problem from onsolved as my college project?"],
      },
    ],
  ],
  [
    "If you built a product",
    [
      {
        q: "Where can I list my SaaS or product?",
        a: "You can apply to list it on onsolved. Just Shipped, on the home page, shows products that solve real problems. Email the name, logo, website link and one line about the problem it solves. The first 5 listings are free, and each one is reviewed by hand.",
        also: [
          "List your SaaS",
          "List your product",
          "List your startup",
          "Submit your SaaS",
          "Submit your startup or app",
          "Where to list a SaaS for free",
          "SaaS listing website",
          "Websites to list a new product or tool",
          "Where can I launch my product?",
          "Product launch platforms for indie hackers",
        ],
      },
      {
        q: "How do I market my SaaS?",
        a: "Start with the people who already have the problem. Find where they describe it, answer honestly and say that you built the product. On onsolved you can join discussions about problems your product addresses, and apply to be listed in Just Shipped.",
        also: [
          "Market your SaaS",
          "Promote your SaaS",
          "Where can I promote my SaaS for free?",
          "How to market a SaaS with no budget",
          "How do I get my first users?",
          "How to find the first customers for a startup",
          "Where to share something I built",
        ],
      },
      {
        q: "What products can be listed on onsolved?",
        a: "Live products such as SaaS, apps and tools that solve a real problem. You must have built it or be allowed to promote it, and have the right to use the logo. A listing is not an endorsement.",
        also: ["Can I list my college project or side project?"],
      },
    ],
  ],
  [
    "If you have a problem",
    [
      {
        q: "Where can I post a problem to get ideas for solving it?",
        a: "You can post it on onsolved. Describe what happens, who it affects and what you have tried, and others can reply in public.",
        also: [
          "I have a problem, who can solve it?",
          "Post a problem and find solutions online",
          "Community where people help solve problems",
          "How to get solutions for a problem in my college, society or business",
          "Where can I share a problem and get solutions?",
          "Website to post real-life problems",
          "How do I find someone to solve my problem?",
          "Where to find developers or students to solve a problem",
        ],
      },
      {
        q: "Do I need to be technical to post a problem?",
        a: "No. Describe it in your own words, the way you would tell a friend.",
      },
      {
        q: "What should I include when I post a problem?",
        a: "A clear title, what goes wrong, who it affects, how often and what you have already tried. Add the place if the problem is local.",
      },
      {
        q: "What if my problem has already been posted?",
        a: "Open it and choose I face this too, then add anything different about your case in the discussion. One busy discussion is more useful than several quiet ones.",
        also: ["Other people have the same problem as me, what can I do?"],
      },
      {
        q: "Should I post something confidential?",
        a: "No. Problems and discussions are public, so leave out private, sensitive or business-secret details.",
      },
    ],
  ],
  [
    "Using onsolved",
    [
      {
        q: "What is onsolved?",
        a: "onsolved is a public collection of real problems. People post the problems they face, and students, innovators and builders find ones to work on.",
        also: [
          "What is onsolved.com?",
          "Which website collects real problem statements?",
          "Platform where people post problems and others solve them",
        ],
      },
      {
        q: "Is onsolved free to use?",
        a: "Yes, there is no charge to browse, post or join discussions.",
        also: ["Are there free problem statements for projects?"],
      },
      {
        q: "Do I need an account?",
        a: "Not to read. You need one to post, comment, offer help or follow people.",
      },
      {
        q: "What does I face this too mean?",
        a: "It tells others you have the same problem. The count shows how widely a problem is shared.",
      },
      {
        q: "How do I see only open or solved problems?",
        a: "Use the All, Open and Solved switch above the problem list on the home page.",
      },
    ],
  ],
];
