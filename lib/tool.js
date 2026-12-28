// Problems a software or SaaS tool could solve. These are listed first under Trending.
// Any problem in these topics counts, plus the starter problems below from other topics.
const topics = ["Technology", "Business & Productivity"];
const starters = new Set([
  "ba5e1200-1eed-4a11-8820-a56d59afbde7",
  "ba5e1200-1eed-4a11-8820-dc3d5e7d8e11",
  "ba5e1200-1eed-4a11-8820-a2fe09c4737b",
  "ba5e1200-1eed-4a11-8820-bbe92c9163f8",
  "ba5e1200-1eed-4a11-8820-634004747e44",
  "ba5e1200-1eed-4a11-8820-19a087e50b49",
  "ba5e1200-1eed-4a11-8820-01a0e90d0081",
  "ba5e1200-1eed-4a11-8820-791f043b62ca",
  "ba5e1200-1eed-4a11-8820-9c24652b4003",
  "ba5e1200-1eed-4a11-8820-07b18d4e8c91",
  "ba5e1200-1eed-4a11-8820-83cc305dd8c1",
  "ba5e1200-1eed-4a11-8820-c570ea9c54c3",
  "ba5e1200-1eed-4a11-8820-71af5fd03dd4",
  "ba5e1200-1eed-4a11-8820-7cb5c1f5b99e",
  "ba5e1200-1eed-4a11-8820-cffbb66ecf74",
  "ba5e1200-1eed-4a11-8820-f974102664ea",
  "ba5e1200-1eed-4a11-8820-0d3614ef033c",
  "ba5e1200-1eed-4a11-8820-6eabed9559fb",
  "ba5e1200-1eed-4a11-8820-75cd9d72fd8c",
  "ba5e1200-1eed-4a11-8820-c15a896153d6",
]);
module.exports = (id, category) => topics.includes(category) || starters.has(id);
