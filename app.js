(() => {
  const cfg = window.PORTAL_CONFIG || {};
  const status = document.getElementById("login-status");
  const loginPanel = document.getElementById("login-panel");
  const dashboard = document.getElementById("dashboard");
  let supabase = null;

  if (window.supabase && cfg.supabaseUrl && cfg.supabaseAnonKey &&
      !cfg.supabaseUrl.includes("YOUR_PROJECT_REF") &&
      !cfg.supabaseAnonKey.includes("YOUR_SUPABASE_ANON_KEY")) {
    supabase = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
  }

  document.getElementById("login-button").addEventListener("click", async () => {
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;
    if (!username || !password) {
      status.textContent = "Enter your username and password.";
      return;
    }
    if (!supabase) {
      status.textContent = "Setup needed: configure Supabase in config.js first.";
      return;
    }
    status.textContent = "Login endpoint setup is required before sign-in is available.";
  });

  document.getElementById("logout-button").addEventListener("click", async () => {
    if (supabase) await supabase.auth.signOut();
    dashboard.hidden = true;
    loginPanel.hidden = false;
    status.textContent = "Signed out.";
  });
})();
