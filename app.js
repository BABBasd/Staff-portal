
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
    "Owner", "Server Operations", "Head Admin",
    "Senior Admin", "Admin", "New Admin",
    "Senior Mod", "Mod", "New Mod", "Member"
  ];

  const adminRanks = [
    "Owner", "Server Operations", "Head Admin",
    "Senior Admin", "Admin"
  ];

  let currentProfile = null;
  let staffMembers = [];

  const gameNightSection =
    document.getElementById("game-night-management");
  const gameNightForm =
    document.getElementById("game-night-form");
  const gameNightHost =
    document.getElementById("game-night-host");
  const gameNightName =
    document.getElementById("game-night-name");
  const gameNightDate =
    document.getElementById("game-night-date");
  const gameNightStatus =
    document.getElementById("game-night-status");

  const historySection =
    document.getElementById("game-night-history");
  const historyList =
    document.getElementById("game-night-history-list");
  const historyStatus =
    document.getElementById("game-night-history-status");

  function todayLocal() {
    const now = new Date();
    return new Date(
      now.getTime() - now.getTimezoneOffset() * 60000
    ).toISOString().slice(0, 10);
  }

  function formatQuota(quotaData, completedCount) {
    const quota = quotaData || {};

    if (quota.exempt === true) {
      return "Game night quota: Exempt";
    }

    const target = Number(quota.monthly_target || 0);

    if (target <= 0) {
      return "Game night quota: Not assigned";
    }

    const completed = Number(completedCount || 0);
    const remaining = Math.max(0, target - completed);

    return `Game nights: ${completed} / ${target} completed • ${remaining} remaining this month`;
  }

  async function loadMonthlyCounts() {
    const { data, error } = await supabase.rpc(
      "get_monthly_game_night_counts"
    );

    if (error) {
      console.error("Monthly counts error:", error);
      return null;
    }

    const counts = {};

    (data || []).forEach(item => {
      counts[item.host_id] = Number(item.completed || 0);
    });

    return counts;
  }

  function populateHostDropdown() {
    if (!gameNightHost) return;

    gameNightHost.replaceChildren();

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Select a host";
    gameNightHost.appendChild(placeholder);

    staffMembers.forEach(member => {
      const option = document.createElement("option");
      option.value = member.id;
      option.textContent =
        `${member.display_name} (${member.rank})`;
      gameNightHost.appendChild(option);
    });
  }

  async function loadRoster() {
    roster.textContent = "Loading staff roster...";

    const { data, error } = await supabase
      .from("staff_profiles")
      .select("id, username, display_name, rank, quota");

    if (error) {
      roster.textContent = "Could not load staff roster.";
      console.error("Roster error:", error);
      return;
    }

    staffMembers = data || [];

    staffMembers.sort((a, b) => {
      const aRank = rankOrder.indexOf(a.rank);
      const bRank = rankOrder.indexOf(b.rank);

      return (aRank === -1 ? 999 : aRank) -
        (bRank === -1 ? 999 : bRank);
    });

    if (currentProfile &&
        adminRanks.includes(currentProfile.rank)) {
      populateHostDropdown();
    }

    const counts = await loadMonthlyCounts();

    roster.replaceChildren();

    if (staffMembers.length === 0) {
      roster.textContent = "No staff profiles found.";
      return;
    }

    staffMembers.forEach(member => {
      const card = document.createElement("article");
      card.className = "panel";

      const name = document.createElement("h4");
      name.textContent = member.display_name || "Unnamed staff";

      const username = document.createElement("p");
      username.textContent = `@${member.username}`;

      const rank = document.createElement("p");
      rank.textContent = `Rank: ${member.rank}`;

      const quota = document.createElement("p");

      quota.textContent = counts === null
        ? "Game-night totals temporarily unavailable."
        : formatQuota(
            member.quota,
            counts[member.id] || 0
          );

      card.append(name, username, rank, quota);
      roster.appendChild(card);
    });
  }

  async function loadGameNightHistory() {
    if (!historyList || !currentProfile ||
        !adminRanks.includes(currentProfile.rank)) {
      return;
    }

    historyList.textContent = "Loading history...";

    const { data, error } = await supabase
      .from("game_night_events")
      .select(
        "id, event_name, event_date, host_id, recorded_by, voided_at, void_reason"
      )
      .order("event_date", { ascending: false });

    if (error) {
      historyList.textContent =
        "Could not load game-night history.";
      console.error("History error:", error);
      return;
    }

    historyList.replaceChildren();

    if (!data || data.length === 0) {
      historyList.textContent = "No game nights recorded yet.";
      return;
    }

    const names = {};

    staffMembers.forEach(member => {
      names[member.id] =
        member.display_name || member.username;
    });

    data.forEach(event => {
      const card = document.createElement("article");
      card.className = "panel";

      const title = document.createElement("h4");
      title.textContent = event.event_name;

      const date = document.createElement("p");
      date.textContent = `Date: ${event.event_date}`;

      const host = document.createElement("p");
      host.textContent =
        `Host: ${names[event.host_id] || "Unknown staff"}`;

      const recorder = document.createElement("p");
      recorder.textContent =
        `Recorded by: ${names[event.recorded_by] || "Unknown staff"}`;

      const state = document.createElement("p");

      if (event.voided_at) {
        state.textContent =
          `Voided. Reason: ${event.void_reason || "Not provided"}`;
      } else {
        state.textContent = "Status: Active";
      }

      card.append(title, date, host, recorder, state);

      if (!event.voided_at) {
        const voidButton = document.createElement("button");
        voidButton.type = "button";
        voidButton.textContent = "Correct / Void Event";
        voidButton.className = "secondary";

        voidButton.addEventListener("click", async () => {
          const reason = window.prompt(
            "Enter the reason for correcting this event:"
          );

          if (reason === null) return;

          if (reason.trim().length < 3) {
            window.alert("Please enter a reason of at least 3 characters.");
            return;
          }

          const confirmed = window.confirm(
            "Void this event? It will no longer count toward the monthly quota."
          );

          if (!confirmed) return;

          voidButton.disabled = true;
          historyStatus.textContent = "Processing correction...";

          const { error: voidError } = await supabase.rpc(
            "void_game_night_event",
            {
              p_event_id: event.id,
              p_reason: reason.trim()
            }
          );

          if (voidError) {
            console.error("Correction error:", voidError);
            historyStatus.textContent =
              "Could not correct the event. Check permissions.";
            voidButton.disabled = false;
            return;
          }

          historyStatus.textContent =
            "Event voided. Monthly totals updated.";

          await loadRoster();
          await loadGameNightHistory();
        });

        card.appendChild(voidButton);
      }

      historyList.appendChild(card);
    });
  }

  async function refreshPortal() {
    await loadRoster();
    await loadGameNightHistory();
  }

  async function showDashboard(user) {
    const { data: profile, error } = await supabase
      .from("staff_profiles")
      .select("id, username, display_name, rank")
      .eq("id", user.id)
      .single();

    if (error || !profile) {
      status.textContent = "Could not load your staff profile.";
      console.error("Profile error:", error);
      return;
    }

    currentProfile = profile;

    dashboard.hidden = false;
    loginPanel.hidden = true;

    document.querySelector("#dashboard h2").textContent =
      `Welcome, ${profile.display_name}`;

    document.getElementById("staff-identity").textContent =
      `Signed in as ${profile.username} • ${profile.rank}`;

    const isAdmin = adminRanks.includes(profile.rank);

    if (gameNightSection) {
      gameNightSection.hidden = !isAdmin;
    }

    if (historySection) {
      historySection.hidden = !isAdmin;
    }

    if (gameNightDate) {
      gameNightDate.value = todayLocal();
    }

    await refreshPortal();
  }

  if (gameNightForm) {
    gameNightForm.addEventListener("submit", async event => {
      event.preventDefault();

      if (!currentProfile ||
          !adminRanks.includes(currentProfile.rank)) {
        gameNightStatus.textContent =
          "You do not have permission to record game nights.";
        return;
      }

      const eventName = gameNightName.value.trim();
      const hostId = gameNightHost.value;
      const eventDate = gameNightDate.value;

      if (!eventName || !hostId || !eventDate) {
        gameNightStatus.textContent =
          "Complete all fields before submitting.";
        return;
      }

      gameNightStatus.textContent = "Recording game night...";

      const { error } = await supabase
        .from("game_night_events")
        .insert({
          event_name: eventName,
          host_id: hostId,
          event_date: eventDate,
          recorded_by: currentProfile.id
        });

      if (error) {
        console.error("Game night error:", error);
        gameNightStatus.textContent =
          "Could not record the game night. Check permissions and try again.";
        return;
      }

      gameNightStatus.textContent =
        "Game night recorded successfully!";

      gameNightForm.reset();
      gameNightDate.value = todayLocal();

      await refreshPortal();
    });
  }

  document.getElementById("login-button")
    .addEventListener("click", async () => {
      const username =
        document.getElementById("username").value.trim();
      const password =
        document.getElementById("password").value;

      if (!username || !password) {
        status.textContent =
          "Enter your username and password.";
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

      const { error: sessionError } =
        await supabase.auth.setSession({
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token
        });

      if (sessionError) {
        status.textContent =
          "Could not establish your session.";
        return;
      }

      status.textContent = "";
      await showDashboard(data.user);
    });

  document.getElementById("logout-button")
    .addEventListener("click", async () => {
      await supabase.auth.signOut();

      currentProfile = null;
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
