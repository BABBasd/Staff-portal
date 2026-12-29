
(() => {
  const cfg = window.PORTAL_CONFIG || {};

  const loginPanel = document.getElementById("login-panel");
  const dashboard = document.getElementById("dashboard");
  const status = document.getElementById("login-status");
  const roster = document.getElementById("staff-roster");

  const supabase = window.supabase.createClient(
    cfg.supabaseUrl,
    cfg.supabaseAnonKey
  );

  const rankOrder = [
    "Owner",
    "Server Operations",
    "Head Admin",
    "Senior Admin",
    "Admin",
    "New Admin",
    "Senior Mod",
    "Mod",
    "New Mod",
    "Member"
  ];

  function formatQuota(quotaData) {
    const quota = quotaData || {};

    if (quota.exempt === true) {
      return "Game night quota: Exempt";
    }

    const target = Number(quota.monthly_target || 0);
    const completed = Number(quota.completed || 0);

    if (target <= 0) {
      return "Game night quota: Not assigned";
    }

    const remaining = Math.max(0, target - completed);

    return `Game nights: ${completed} / ${target} completed • ${remaining} remaining this month`;
  }

  async function loadRoster() {
    roster.textContent = "Loading staff roster...";

    const { data, error } = await supabase
      .from("staff_profiles")
      .select("username, display_name, rank, quota");

    if (error) {
      roster.textContent = "Could not load staff roster.";
      console.error("Roster error:", error);
      return;
    }

    roster.replaceChildren();

    if (!data || data.length === 0) {
      roster.textContent = "No staff profiles found.";
      return;
    }

    data.sort((a, b) => {
      const aRank = rankOrder.indexOf(a.rank);
      const bRank = rankOrder.indexOf(b.rank);

      return (aRank === -1 ? 999 : aRank) -
             (bRank === -1 ? 999 : bRank);
    });

    data.forEach(member => {
      const card = document.createElement("article");
      card.className = "panel";

      const name = document.createElement("h4");
      name.textContent = member.display_name || "Unnamed staff";

      const username = document.createElement("p");
      username.textContent = `@${member.username}`;

      const rank = document.createElement("p");
      rank.textContent = `Rank: ${member.rank}`;

      const quota = document.createElement("p");
      quota.textContent = formatQuota(member.quota);

      card.append(name, username, rank, quota);
      roster.appendChild(card);
    });
  }

  async function showDashboard(user) {
    const { data: profile, error } = await supabase
      .from("staff_profiles")
      .select("username, display_name, rank")
      .eq("id", user.id)
      .single();

    if (error || !profile) {
      status.textContent = "Could not load your staff profile.";
      console.error("Profile error:", error);
      return;
    }

    dashboard.hidden = false;
    loginPanel.hidden = true;

    document.querySelector("#dashboard h2").textContent =
      `Welcome, ${profile.display_name}`;

    document.getElementById("staff-identity").textContent =
      `Signed in as ${profile.username} • ${profile.rank}`;

    await loadRoster();
  }

  document.getElementById("login-button").addEventListener("click", async () => {
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;

    if (!username || !password) {
      status.textContent = "Enter your username and password.";
      return;
    }

    status.textContent = "Signing in...";

    const { data, error } = await supabase.functions.invoke(
      "login-with-username",
      { body: { username, password } }
    );

    if (error || !data?.session) {
      status.textContent =
        data?.error || "Sign-in failed. Please try again.";
      return;
    }

    const { error: sessionError } = await supabase.auth.setSession({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token
    });

    if (sessionError) {
      status.textContent = "Could not establish your session.";
      return;
    }

    status.textContent = "";
    await showDashboard(data.user);
  });

  document.getElementById("logout-button").addEventListener("click", async () => {
    await supabase.auth.signOut();

    dashboard.hidden = true;
    loginPanel.hidden = false;
    status.textContent = "Signed out.";
  });

  supabase.auth.getSession().then(({ data }) => {
    if (data.session) {
      showDashboard(data.session.user);
    }
  });
})();

