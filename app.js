(() => {
  const cfg = window.PORTAL_CONFIG || {};
  const loginPanel = document.getElementById("login-panel");
  const dashboard = document.getElementById("dashboard");
  const status = document.getElementById("login-status");

  const supabase = window.supabase.createClient(
    cfg.supabaseUrl,
    cfg.supabaseAnonKey
  );

  async function showDashboard(user) {
    const { data: profile, error } = await supabase
      .from("staff_profiles")
      .select("username, display_name, rank")
      .eq("id", user.id)
      .single();

    if (error || !profile) {
      status.textContent = "Could not load your staff profile.";
      return;
    }

    dashboard.hidden = false;
    loginPanel.hidden = true;

    document.querySelector("#dashboard h2").textContent =
      `Welcome, ${profile.display_name}`;

    document.querySelector("#dashboard .muted").textContent =
      `Signed in as ${profile.username} • ${profile.rank}`;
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
    if (data.session) showDashboard(data.session.user);
  });
})();
