// Account pages. Each page route renders an empty #account-page shell; this fills it once `d` has loaded.
const views = {};
function inPage(fn) {
  host = $("#account-body");
  try {
    fn();
  } finally {
    host = null;
  }
}
views.settings = () => inPage(settings);
views.badges = () => inPage(dashboard);
views.following = () => inPage(followingPanel);
views.followers = () => inPage(followersPanel);
function signInPrompt() {
  return (
    "<article><h2>Sign in to continue</h2><p>Sign in to see this page.</p>" +
    btn("log-in", "Sign in", "login()", "primary") +
    "</article>"
  );
}
function renderAccountPage() {
  const root = $("#account-page");
  if (!root || !d) return;
  const body = $("#account-body");
  if (!d.self) {
    body.innerHTML = signInPrompt();
    icons();
    return;
  }
  const view = views[root.dataset.view];
  if (view) view(body, root.dataset);
  icons();
}
