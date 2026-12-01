/**
 * TioProject — Project Physics Pre
 * Arquitectura Serverless (GitHub Pages + Supabase Auth/DB + Google Apps Script)
 */

// ==========================================
// 1. CONFIGURACIÓN GENERAL Y SUPABASE
// ==========================================
const DEFAULT_APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxw72UEbjGz-9dvkgJUk4BsalMb7jXPdXBPvSvsrdWUKREHmSramT69w5KSKW9uW3bL/exec";
const DEFAULT_SUPABASE_URL = "https://aahcxzcnwfzzxcbcsrhc.supabase.co";
const DEFAULT_SUPABASE_ANON_KEY = "sb_publishable_-Q5yaBJnlNhPrH1zdul8oQ_jjIOvE3V";

const CONFIG = {
  whatsappNumber: "51912138703",
  facebookUrl: "https://www.facebook.com/projectphysicspre/?locale=es_LA",
  youtubeUrl: "https://www.youtube.com/@johanprojectpre",
  tiktokUrl: "https://www.tiktok.com/@comunidad_naosu?_r=1&_t=ZS-9BglBUeu6NN",

  // Carpetas de Google Drive
  driveFolders: {
    cepreuni2027I: "https://drive.google.com/drive/u/0/folders/1RKJBuVx7MuGxI5gec14qZ5EKNclPPibm",
    preSanMarcos2026II: "https://drive.google.com/drive/u/0/folders/1RQvCYoIfRmMTdJCiHnFtxDP8oRVAhM3l",
    cepreVillarreal: "https://drive.google.com/drive/folders/1km7dlbYKDLAQtcy-km9bVmYAvgLQHowx",
    escritosDeProject: "https://drive.google.com/drive/u/0/folders/1tmkMRWUrau6S8K9vbPQDmPHvncbUigza"
  },

  googleAppsScriptUrl: (typeof window !== "undefined" && window.TIOPROJECT_SCRIPT_URL)
    ? window.TIOPROJECT_SCRIPT_URL
    : DEFAULT_APPS_SCRIPT_URL,

  supabaseUrl: (typeof window !== "undefined" && window.TIOPROJECT_SUPABASE_URL)
    ? window.TIOPROJECT_SUPABASE_URL
    : DEFAULT_SUPABASE_URL,

  supabaseAnonKey: (typeof window !== "undefined" && window.TIOPROJECT_SUPABASE_ANON_KEY)
    ? window.TIOPROJECT_SUPABASE_ANON_KEY
    : DEFAULT_SUPABASE_ANON_KEY,

  editorPin: "2026",
  refreshIntervalMs: 2 * 60 * 60 * 1000
};

// ==========================================
// CLIENTE SUPABASE + SINCRONIZACIÓN DE PROGRESO
// ==========================================
let supabaseClient = null;
let currentAuthUser = null;
let currentUserAlias = "";
let cloudSyncTimer = null;
let isApplyingRemoteState = false;

function escapeHtml(raw) {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeAliasInput(raw) {
  return String(raw ?? "")
    .replace(/[<>&"'`\/]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 18);
}

function getGoogleDefaultName(user) {
  if (!user) return "Alumno";
  const meta = user.user_metadata || {};
  const base = meta.full_name || meta.name || (user.email ? user.email.split("@")[0] : "Alumno");
  const clean = sanitizeAliasInput(base);
  return clean.length >= 3 ? clean : "Alumno";
}

function resolveEffectiveAlias(user, remoteDisplayName = "") {
  if (!user) return "";
  const fromRemote = sanitizeAliasInput(remoteDisplayName);
  if (fromRemote.length >= 3) return fromRemote;
  const meta = user.user_metadata || {};
  const fromMeta = sanitizeAliasInput(meta.custom_alias);
  if (fromMeta.length >= 3) return fromMeta;
  return getGoogleDefaultName(user);
}

function getSupabaseClient() {
  if (supabaseClient) return supabaseClient;
  if (typeof window !== "undefined" && window.supabase && typeof window.supabase.createClient === "function") {
    supabaseClient = window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });
  }
  return supabaseClient;
}

function updateCloudBadgeUI(mode, detailText = "") {
  document.querySelectorAll("[data-cloud-status]").forEach(el => {
    if (mode === "synced") {
      el.textContent = detailText || "☁️ Sincronizado en la nube";
      el.className = "px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/40 font-mono text-[10px] text-emerald-300 whitespace-nowrap shrink-0";
    } else if (mode === "syncing") {
      el.textContent = detailText || "⏳ Guardando en nube...";
      el.className = "px-2 py-0.5 rounded bg-sky-950/60 border border-sky-500/40 font-mono text-[10px] text-sky-300 whitespace-nowrap shrink-0";
    } else if (mode === "error") {
      el.textContent = detailText || "⚠️ Error de sincronización";
      el.className = "px-2 py-0.5 rounded bg-rose-950/60 border border-rose-500/40 font-mono text-[10px] text-rose-300 whitespace-nowrap shrink-0";
    } else {
      el.textContent = detailText || "💾 Local (Inicia sesión para nube)";
      el.className = "px-2 py-0.5 rounded bg-obsidian-900 border border-obsidian-700 font-mono text-[10px] text-silver-400 whitespace-nowrap shrink-0";
    }
  });
}

function updateAuthHeaderUI(user) {
  const loginBtn = document.getElementById("supabase-login-btn");
  const userBox = document.getElementById("supabase-user-box");
  const nameEl = document.getElementById("supabase-user-name");
  const avatarEl = document.getElementById("supabase-user-avatar");
  const lbEditBtn = document.getElementById("leaderboard-edit-alias-btn");

  if (!loginBtn || !userBox) return;

  if (user) {
    loginBtn.classList.add("hidden");
    userBox.classList.remove("hidden");
    userBox.classList.add("inline-flex");
    if (lbEditBtn) lbEditBtn.classList.remove("hidden");

    const meta = user.user_metadata || {};
    if (!currentUserAlias) {
      currentUserAlias = resolveEffectiveAlias(user);
    }
    if (nameEl) nameEl.textContent = currentUserAlias;
    if (avatarEl && (meta.avatar_url || meta.picture)) {
      avatarEl.src = meta.avatar_url || meta.picture;
    }
    updateCloudBadgeUI("synced");
  } else {
    currentUserAlias = "";
    loginBtn.classList.remove("hidden");
    userBox.classList.add("hidden");
    userBox.classList.remove("inline-flex");
    if (lbEditBtn) lbEditBtn.classList.add("hidden");
    updateCloudBadgeUI("local");
  }
}

function mergeProgressStates(localRank, localCompleted, remoteRow) {
  const mergedRetos = {
    ...(remoteRow?.answered_retos || {}),
    ...(localRank?.answeredRetos || {})
  };
  const mergedErrors = {
    ...(remoteRow?.answered_errors || {}),
    ...(localRank?.answeredErrors || {})
  };
  const mergedRewardedTopics = Array.from(new Set([
    ...(Array.isArray(remoteRow?.rewarded_topics) ? remoteRow.rewarded_topics : []),
    ...(Array.isArray(localRank?.rewardedTopics) ? localRank.rewardedTopics : [])
  ]));
  const mergedCompletedTopics = Array.from(new Set([
    ...(Array.isArray(remoteRow?.completed_topics) ? remoteRow.completed_topics : []),
    ...(Array.isArray(localCompleted) ? localCompleted : [])
  ]));

  const remotePoints = Math.max(0, Math.floor(Number(remoteRow?.points) || 0));
  const localPoints = Math.max(0, Math.floor(Number(localRank?.points) || 0));
  const mergedPoints = Math.max(remotePoints, localPoints);

  const remoteStreak = Math.max(0, Math.floor(Number(remoteRow?.streak) || 0));
  const localStreak = Math.max(0, Math.floor(Number(localRank?.streak) || 0));
  const mergedStreak = mergedPoints === localPoints && localPoints > remotePoints
    ? localStreak
    : Math.max(remoteStreak, localStreak);

  const mergedBestStreak = Math.max(
    mergedStreak,
    Math.floor(Number(remoteRow?.best_streak) || 0),
    Math.floor(Number(localRank?.bestStreak) || 0)
  );

  return {
    rankState: {
      points: mergedPoints,
      streak: mergedStreak,
      bestStreak: mergedBestStreak,
      answeredRetos: mergedRetos,
      answeredErrors: mergedErrors,
      rewardedTopics: mergedRewardedTopics
    },
    completedTopics: mergedCompletedTopics
  };
}

async function pushUserProgressToSupabase(user = currentAuthUser) {
  const sb = getSupabaseClient();
  if (!sb || !user || isApplyingRemoteState) return;

  updateCloudBadgeUI("syncing");
  try {
    const rankState = loadRankState();
    const completedTopics = getCompletedNodes();
    const displayName = resolveEffectiveAlias(user, currentUserAlias);
    currentUserAlias = displayName;

    const payload = {
      user_id: user.id,
      email: user.email || null,
      display_name: displayName,
      points: rankState.points,
      streak: rankState.streak,
      best_streak: rankState.bestStreak,
      answered_retos: rankState.answeredRetos,
      answered_errors: rankState.answeredErrors,
      rewarded_topics: rankState.rewardedTopics,
      completed_topics: completedTopics
    };

    const { error } = await sb
      .from("user_progress")
      .upsert(payload, { onConflict: "user_id" });

    if (error) {
      console.error("Error guardando progreso en Supabase:", error);
      updateCloudBadgeUI("error", "⚠️ No se pudo guardar");
      return;
    }

    updateCloudBadgeUI("synced", "☁️ Guardado en nube");
    if (typeof loadLeaderboardTop15 === "function") {
      loadLeaderboardTop15();
    }
  } catch (err) {
    console.error("Excepción al sincronizar con Supabase:", err);
    updateCloudBadgeUI("error", "⚠️ Sin conexión nube");
  }
}

function scheduleCloudSync() {
  if (!currentAuthUser || isApplyingRemoteState) return;
  if (cloudSyncTimer) clearTimeout(cloudSyncTimer);
  cloudSyncTimer = setTimeout(() => {
    pushUserProgressToSupabase(currentAuthUser);
  }, 450);
}

const RANK_OWNER_KEY = "tioproject_rank_owner_v1";

function resetLocalUserProgress() {
  isApplyingRemoteState = true;
  try {
    const freshRank = createDefaultRankState();
    saveRankState(freshRank, false);
    localStorage.setItem(COMPLETED_TOPICS_KEY, JSON.stringify([]));
    localStorage.removeItem(RANK_OWNER_KEY);
  } finally {
    isApplyingRemoteState = false;
  }

  updateRankHUD();
  updateProgressUI();
  if (typeof renderChallenge === "function" && Array.isArray(activeChallenges) && activeChallenges.length > 0) {
    renderChallenge();
  }
  if (typeof renderErrorHuntCard === "function" && Array.isArray(activeErrorCases) && activeErrorCases.length > 0) {
    renderErrorHuntCard();
  }
  if (typeof renderTopicList === "function") {
    renderTopicList(currentCourse);
    renderNodeInspector(currentCourse, selectedNodeId);
  }
}

async function syncUserProgressOnSignIn(user) {
  const sb = getSupabaseClient();
  if (!sb || !user) return;

  updateCloudBadgeUI("syncing", "⏳ Sincronizando cuenta...");
  try {
    const { data: remoteRow, error } = await sb
      .from("user_progress")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      console.error("Error leyendo user_progress:", error);
      updateCloudBadgeUI("error", "⚠️ Error leyendo nube");
      return;
    }

    const storedOwner = localStorage.getItem(RANK_OWNER_KEY);
    // Solo fusiona el avance local si era de un invitado (sin dueño) o del mismo usuario
    const canMergeLocal = !storedOwner || storedOwner === user.id;

    const localRank = canMergeLocal ? loadRankState() : createDefaultRankState();
    const localCompleted = canMergeLocal ? getCompletedNodes() : [];
    const merged = mergeProgressStates(localRank, localCompleted, remoteRow);

    isApplyingRemoteState = true;
    try {
      saveRankState(merged.rankState, false);
      localStorage.setItem(COMPLETED_TOPICS_KEY, JSON.stringify(merged.completedTopics));
      localStorage.setItem(RANK_OWNER_KEY, user.id);
    } finally {
      isApplyingRemoteState = false;
    }

    currentUserAlias = resolveEffectiveAlias(user, remoteRow?.display_name || "");
    updateAuthHeaderUI(user);
    updateRankHUD();
    updateProgressUI();
    if (typeof renderChallenge === "function" && Array.isArray(activeChallenges) && activeChallenges.length > 0) {
      renderChallenge();
    }
    if (typeof renderErrorHuntCard === "function" && Array.isArray(activeErrorCases) && activeErrorCases.length > 0) {
      renderErrorHuntCard();
    }
    if (typeof renderTopicList === "function") {
      renderTopicList(currentCourse);
      renderNodeInspector(currentCourse, selectedNodeId);
    }

    await pushUserProgressToSupabase(user);
  } catch (err) {
    console.error("Error en syncUserProgressOnSignIn:", err);
    updateCloudBadgeUI("error", "⚠️ Error de sincronización");
  }
}

async function initSupabaseAuth() {
  const sb = getSupabaseClient();
  const loginBtn = document.getElementById("supabase-login-btn");
  const logoutBtn = document.getElementById("supabase-logout-btn");

  if (!sb) {
    console.warn("SDK de Supabase no disponible.");
    return;
  }

  loginBtn?.addEventListener("click", async () => {
    try {
      loginBtn.disabled = true;
      const redirectTo = window.location.origin + window.location.pathname;
      const { error } = await sb.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo }
      });
      if (error) {
        alert("No se pudo iniciar sesión con Google: " + error.message);
        loginBtn.disabled = false;
      }
    } catch (err) {
      console.error("Error OAuth Google:", err);
      loginBtn.disabled = false;
    }
  });

  logoutBtn?.addEventListener("click", async () => {
    try {
      await sb.auth.signOut();
      currentAuthUser = null;
      currentUserAlias = "";
      resetLocalUserProgress();
      updateAuthHeaderUI(null);
      if (typeof loadLeaderboardTop15 === "function") {
        loadLeaderboardTop15();
      }
    } catch (err) {
      console.error("Error al cerrar sesión:", err);
    }
  });

  sb.auth.onAuthStateChange(async (event, session) => {
    const user = session?.user || null;
    const prevId = currentAuthUser?.id || null;
    currentAuthUser = user;
    updateAuthHeaderUI(user);

    if (user && (event === "SIGNED_IN" || event === "INITIAL_SESSION") && user.id !== prevId) {
      await syncUserProgressOnSignIn(user);
    }
  });

  const { data } = await sb.auth.getSession();
  if (data?.session?.user) {
    currentAuthUser = data.session.user;
    updateAuthHeaderUI(currentAuthUser);
    await syncUserProgressOnSignIn(currentAuthUser);
  } else {
    updateAuthHeaderUI(null);
  }
}


// ==========================================
// CUADRO DE CLASIFICACIÓN TOP 15 + EDITOR DE ALIAS
// ==========================================
async function loadLeaderboardTop15() {
  const listEl = document.getElementById("leaderboard-list");
  const totalEl = document.getElementById("leaderboard-total-text");
  const meFooterEl = document.getElementById("leaderboard-me-footer");
  if (!listEl) return;

  const sb = getSupabaseClient();
  if (!sb) {
    listEl.innerHTML = `<div class="p-5 text-center font-mono text-xs text-silver-400">Ranking no disponible sin conexión a Supabase.</div>`;
    return;
  }

  try {
    const { data, error } = await sb.rpc("get_leaderboard_top15", {
      p_user_id: currentAuthUser?.id || null
    });

    if (error) {
      console.error("Error cargando get_leaderboard_top15:", error);
      listEl.innerHTML = `<div class="p-5 text-center font-mono text-xs text-rose-300">No se pudo cargar la clasificación.</div>`;
      if (totalEl) totalEl.textContent = "Error de sincronización";
      return;
    }

    const top15 = Array.isArray(data?.top15) ? data.top15 : [];
    const me = data?.me || null;
    const total = Number(data?.total) || top15.length;

    if (totalEl) {
      totalEl.textContent = total === 1
        ? "1 alumno clasificado"
        : `${total} alumnos clasificados`;
    }

    if (top15.length === 0) {
      listEl.innerHTML = `
        <div class="py-8 px-4 text-center space-y-1">
          <p class="font-mono text-xs text-silver-300">Aún no hay puntajes registrados.</p>
          <p class="font-mono text-[11px] text-silver-500">¡Inicia sesión con Google y sé el #1!</p>
        </div>
      `;
    } else {
      listEl.innerHTML = top15.map((row) => {
        const pos = Number(row.pos) || 0;
        const pts = Math.max(0, Number(row.points) || 0);
        const bestStreak = Math.max(0, Number(row.best_streak) || 0);
        const rankInfo = getCurrentGunboundRank(pts);
        const isMe = Boolean(currentAuthUser && row.user_id === currentAuthUser.id);
        const safeAlias = escapeHtml(row.alias || "Alumno");

        let posBadge = `<span class="font-mono text-xs text-silver-400">${pos}</span>`;
        if (pos === 1) posBadge = `<span class="text-sm" title="1er Puesto">🥇</span>`;
        else if (pos === 2) posBadge = `<span class="text-sm" title="2do Puesto">🥈</span>`;
        else if (pos === 3) posBadge = `<span class="text-sm" title="3er Puesto">🥉</span>`;

        return `
          <div class="grid grid-cols-12 gap-2 items-center px-4 py-2.5 text-xs transition ${
            isMe
              ? "bg-emerald-950/35 border-l-2 border-l-emerald-400"
              : pos <= 3
              ? "bg-amber-950/10 hover:bg-obsidian-900/80"
              : "hover:bg-obsidian-900/60"
          }">
            <div class="col-span-2 text-center font-bold">${posBadge}</div>
            <div class="col-span-5 min-w-0 flex items-center gap-1.5">
              <span class="truncate font-semibold ${isMe ? "text-emerald-200" : "text-white"}" title="${safeAlias}">
                ${safeAlias}
              </span>
              ${isMe ? `<span class="shrink-0 px-1.5 py-0.2 rounded bg-emerald-500/20 border border-emerald-500/40 font-mono text-[9px] text-emerald-300">TÚ</span>` : ""}
            </div>
            <div class="col-span-3 min-w-0" title="${escapeHtml(rankInfo.current.name)} (Nv. ${rankInfo.current.id}/17) • Mejor racha: ${bestStreak}">
              <span class="inline-flex items-center gap-1 font-mono text-[11px] ${rankInfo.current.color} truncate">
                <span>${rankInfo.current.emoji}</span>
                <span>Nv.${rankInfo.current.id}</span>
              </span>
            </div>
            <div class="col-span-2 text-right font-mono font-bold tabular-nums ${isMe ? "text-emerald-300" : "text-silver-200"}">
              ${pts}
            </div>
          </div>
        `;
      }).join("");
    }

    if (meFooterEl) {
      if (currentAuthUser && me) {
        const myPts = Math.max(0, Number(me.points) || 0);
        const myRank = getCurrentGunboundRank(myPts);
        const safeMyAlias = escapeHtml(me.alias || currentUserAlias || "Alumno");
        meFooterEl.innerHTML = `
          <div class="flex items-center justify-between gap-2">
            <div class="min-w-0">
              <span class="font-mono text-[10px] uppercase tracking-wider text-emerald-400 block">Tu posición actual</span>
              <p class="text-xs font-bold text-white truncate">
                #${me.pos} <span class="text-silver-400 font-normal">de ${total}</span> • ${safeMyAlias}
              </p>
            </div>
            <div class="text-right shrink-0 font-mono">
              <span class="text-[11px] ${myRank.current.color} block">${myRank.current.emoji} Nv.${myRank.current.id}</span>
              <span class="text-xs font-bold text-emerald-300">${myPts} pts</span>
            </div>
          </div>
        `;
      } else if (currentAuthUser && !me) {
        meFooterEl.innerHTML = `
          <p class="font-mono text-[11px] text-amber-300">
            Aún no apareces en la tabla. Responde un micro-reto para registrar tu puesto.
          </p>
        `;
      } else {
        meFooterEl.innerHTML = `
          <p class="font-mono text-[11px] text-silver-400">
            Inicia sesión con Google arriba para entrar al ranking y personalizar tu alias.
          </p>
        `;
      }
    }
  } catch (err) {
    console.error("Excepción cargando leaderboard Top 15:", err);
    listEl.innerHTML = `<div class="p-5 text-center font-mono text-xs text-rose-300">Error de red al cargar el ranking.</div>`;
  }
}

async function saveUserAlias(rawAlias) {
  const sb = getSupabaseClient();
  if (!sb || !currentAuthUser) {
    return { ok: false, error: "Debes iniciar sesión con Google primero." };
  }

  const clean = sanitizeAliasInput(rawAlias);
  if (clean.length < 3) {
    return { ok: false, error: "El alias debe tener al menos 3 caracteres." };
  }

  try {
    const rankState = loadRankState();
    const completedTopics = getCompletedNodes();

    const { error: upsertErr } = await sb
      .from("user_progress")
      .upsert({
        user_id: currentAuthUser.id,
        email: currentAuthUser.email || null,
        display_name: clean,
        points: rankState.points,
        streak: rankState.streak,
        best_streak: rankState.bestStreak,
        answered_retos: rankState.answeredRetos,
        answered_errors: rankState.answeredErrors,
        rewarded_topics: rankState.rewardedTopics,
        completed_topics: completedTopics
      }, { onConflict: "user_id" });

    if (upsertErr) {
      console.error("Error actualizando display_name en user_progress:", upsertErr);
      return { ok: false, error: "No se pudo guardar el alias en la base de datos." };
    }

    await sb.auth.updateUser({
      data: { custom_alias: clean }
    });

    currentUserAlias = clean;
    updateAuthHeaderUI(currentAuthUser);
    await loadLeaderboardTop15();
    return { ok: true, alias: clean };
  } catch (err) {
    console.error("Excepción al guardar alias:", err);
    return { ok: false, error: "Error inesperado al guardar tu alias." };
  }
}

function initAliasEditorModal() {
  const modal = document.getElementById("alias-editor-modal");
  const openHeaderBtn = document.getElementById("open-alias-modal-btn");
  const openLbBtn = document.getElementById("leaderboard-edit-alias-btn");
  const closeBtn = document.getElementById("close-alias-modal-btn");
  const form = document.getElementById("alias-editor-form");
  const input = document.getElementById("alias-input");
  const countEl = document.getElementById("alias-char-count");
  const previewRow = document.getElementById("alias-preview-row");
  const feedbackEl = document.getElementById("alias-feedback-msg");
  const resetGoogleBtn = document.getElementById("reset-google-alias-btn");
  const submitBtn = document.getElementById("save-alias-submit-btn");

  if (!modal || !form || !input) return;

  const updatePreview = () => {
    const val = sanitizeAliasInput(input.value) || currentUserAlias || "Alumno";
    if (countEl) countEl.textContent = `${input.value.length}/18`;
    if (previewRow) {
      const rankState = loadRankState();
      const rankInfo = getCurrentGunboundRank(rankState.points);
      previewRow.innerHTML = `
        <span class="font-semibold text-white truncate">${escapeHtml(val)}</span>
        <span class="font-mono ${rankInfo.current.color} shrink-0">${rankInfo.current.emoji} Nv. ${rankInfo.current.id} • ${rankState.points} pts</span>
      `;
    }
  };

  const openModal = () => {
    if (!currentAuthUser) return;
    input.value = currentUserAlias || resolveEffectiveAlias(currentAuthUser);
    if (feedbackEl) {
      feedbackEl.classList.add("hidden");
      feedbackEl.textContent = "";
    }
    updatePreview();
    modal.classList.remove("hidden");
    setTimeout(() => input.focus(), 40);
  };

  const closeModal = () => modal.classList.add("hidden");

  openHeaderBtn?.addEventListener("click", openModal);
  openLbBtn?.addEventListener("click", openModal);
  closeBtn?.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  input.addEventListener("input", updatePreview);

  resetGoogleBtn?.addEventListener("click", () => {
    if (!currentAuthUser) return;
    input.value = getGoogleDefaultName(currentAuthUser);
    updatePreview();
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!currentAuthUser) return;

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Guardando...";
    }
    if (feedbackEl) feedbackEl.classList.add("hidden");

    const res = await saveUserAlias(input.value);

    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = "Guardar alias";
    }

    if (!res.ok) {
      if (feedbackEl) {
        feedbackEl.textContent = res.error;
        feedbackEl.className = "font-mono text-xs text-rose-300";
        feedbackEl.classList.remove("hidden");
      }
      return;
    }

    if (feedbackEl) {
      feedbackEl.textContent = `✓ Alias actualizado a "${res.alias}".`;
      feedbackEl.className = "font-mono text-xs text-emerald-300";
      feedbackEl.classList.remove("hidden");
    }
    setTimeout(closeModal, 650);
  });
}

// ==========================================
// SANITIZACIÓN DE SPOILERS (error) Y TIPOGRAFÍA KaTeX / S/.
// ==========================================
function sanitizeErrorStepText(rawText) {
  let str = String(rawText ?? "");
  if (!str) return "";

  str = str
    .replace(/\s*[\(\[\{]\s*(?:paso\s*)?(?:error|err[oó]neo|incorrecto|incorrecta|falla|equivocado|equivocada|mal|falso|falsa)\s*[\)\]\}]\s*\.?/gi, "")
    .replace(/\s*(?:<--|←|->|—|-)\s*(?:aqui\s+est[aá]\s+el\s+)?(?:error|incorrecto|falla|mal)\b\.?\s*$/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();

  return str;
}

function formatMathSegment(inner) {
  let content = String(inner ?? "").trim();
  if (!content) return "";

  // 0. Convierte el punto medio Unicode (·) dentro de \text{...} a \cdot matemático
  // Ej: \text{L·atm·K}^{-1}\text{·mol}^{-1} -> \text{L}\cdot\text{atm}\cdot\text{K}^{-1}\cdot\text{mol}^{-1}
  content = content.replace(/\\text\s*\{([^{}]*)\}/g, (m, txt) => {
    if (!/[·•]/.test(txt)) return m;
    const pieces = txt.split(/[·•]/).map(p => (p ? `\\text{${p}}` : ""));
    return pieces.join("\\cdot ");
  });
  content = content.replace(/[·•]/g, "\\cdot ");

  // 1. Separa comandos LaTeX pegados a letras (ej. "\cdotpatm" -> "\cdot atm", "\sinx" -> "\sin x")
  content = content
    .replace(/\\cdotp?(?=[a-zA-Z])/g, "\\cdot ")
    .replace(/\\cdotp(?![a-zA-Z])/g, "\\cdot")
    .replace(/\\(sin|cos|tan)(?=[A-Za-gi-z])/g, "\\$1 ")
    .replace(/\\(cot|sec|csc|ln|log)(?=[A-Za-z])/g, "\\$1 ");

  // 2. Agrupa exponentes negativos o compuestos sin llaves (ej. 10^-2 -> 10^{-2})
  content = content.replace(/\^(-?\d{2,}|-\d)/g, "^{$1}");

  // 3. Formatea unidades físicas/químicas pegadas a números dentro de $...$ para que no salgan en cursiva
  const inlineUnits = "(?:atm|mmHg|mol|kg|mg|cm|mm|km|Hz|kHz|MHz|Pa|kPa|MPa|mL|rad|cal|kcal|uma|g|L|N|J|W|V|A|K|s|m)";
  const inlineUnitRegex = new RegExp(`(\\d+(?:[.,]\\d+)?)\\s+(${inlineUnits})(?![a-zA-Z0-9_])`, "g");
  content = content.replace(inlineUnitRegex, "$1\\text{ $2}");

  // 4. Formatea unidades tras \cdot (ej. "\cdot atm" -> "\cdot \text{atm}")
  const dotUnitRegex = new RegExp(`\\\\cdot\\s*(${inlineUnits})(?![a-zA-Z0-9_])`, "g");
  content = content.replace(dotUnitRegex, "\\cdot \\text{$1}");

  return content;
}

function escapeUnsafeHtmlAngles(str) {
  // Evita que desigualdades como "$a < b$" sean interpretadas como etiquetas HTML al usar innerHTML,
  // conservando únicamente <strong> y </strong>.
  return str
    .replace(/<(\/?strong)>/gi, "__HTML_$1__")
    .replace(/</g, "&lt;")
    .replace(/__HTML_(\/?strong)__/gi, "<$1>");
}

function sanitizePreuTypography(rawText) {
  let str = String(rawText ?? "");
  if (!str) return "";

  // 1. Convierte delimitadores LaTeX \(...\) y \[...\] (simples o doblemente escapados) a $...$ y $$...$$
  str = str
    .replace(/\\\\?\(/g, () => "$")
    .replace(/\\\\?\)/g, () => "$")
    .replace(/\\\\?\[/g, () => "$$")
    .replace(/\\\\?\]/g, () => "$$");

  // 2. Corrige puntos dobles después de la moneda peruana S/.
  str = str
    .replace(/S\/\.\s*\.+/g, "S/.")
    .replace(/S\/\.(?=\d)/g, "S/. ");

  // 3. Procesa bloques display $$...$$
  str = str.replace(/\$\$([\s\S]*?)\$\$/g, (match, inner) => {
    const formatted = formatMathSegment(inner);
    return formatted ? `$$${formatted}$$` : "";
  });

  // 4. Procesa bloques inline $...$
  const unitWordsPattern = "(?:a(?:ñ|n)os?|mes(?:es)?|d[ií]as?|horas?|minutos?|segundos?|soles?|alumnos?|personas?|libros?|unidades?|veces|m\\/s\\^2|m\\/s|km\\/h|g\\/cm\\^3|g\\/mol|cm\\^2|cm\\^3|m\\^2|m\\^3|kg|cm|mm|km|Hz|Pa|mol|mL|rad|atm|mmHg)";

  str = str.replace(/\$(?!\$)([^\n$]+?)\$/g, (match, inner) => {
    let content = inner.trim();

    if (/^S\/\.\s*[\d.,]+$/i.test(content)) {
      return content.replace(/S\/\.\s*\.+/g, "S/.");
    }

    let prefix = "";
    if (/^S\/\.\s*/i.test(content)) {
      prefix = "S/. ";
      content = content.replace(/^S\/\.\s*/i, "").trim();
    }

    let suffix = "";
    const trailingUnitRegex = new RegExp(`\\s+(${unitWordsPattern})\\.?$`, "i");
    const unitMatch = content.match(trailingUnitRegex);
    if (unitMatch && !/\\text\s*\{/.test(content)) {
      suffix = " " + unitMatch[1];
      content = content.slice(0, unitMatch.index).trim();
    }

    if (!content) {
      return (prefix + suffix).trim();
    }

    const formatted = formatMathSegment(content);
    return `${prefix}$${formatted}$${suffix}`;
  });

  // 5. Limpieza final de puntos dobles tras S/. y espacios redundantes
  str = str
    .replace(/S\/\.\s*\.+/g, "S/.")
    .replace(/\s+([,.;:?!])/g, "$1");

  return str;
}

// Respaldo embebido para carga local (file://) o sin servidor
const EMBEDDED_FALLBACK = {
  retos: [
    {
      "tag": "FÍSICA • CINEMÁTICA",
      "question": "Un móvil parte del origen en línea recta con velocidad $v_0 = +20\\text{ m/s}$ y aceleración constante $a = -4\\text{ m/s}^2$. ¿Cuál es el recorrido total (distancia recorrida) durante los primeros $8\\text{ s}$?",
      "options": [
        { "id": "A", "text": "$32\\text{ m}$" },
        { "id": "B", "text": "$68\\text{ m}$" },
        { "id": "C", "text": "$50\\text{ m}$" }
      ],
      "correct": "B",
      "explanation": "La trampa es calcular el desplazamiento ($d = 20(8) - 2(64) = +32\\text{ m}$). El móvil se detiene en $t = 5\\text{ s}$ avanzando $50\\text{ m}$, y en los $3\\text{ s}$ restantes retrocede $18\\text{ m}$. El recorrido total es $50 + 18 = 68\\text{ m}$."
    },
    {
      "tag": "FÍSICA • ESTÁTICA",
      "question": "Un bloque de $10\\text{ kg}$ reposa sobre un plano inclinado rugoso que forma $37^\\circ$ con la horizontal ($\\mu_s = 0.8$, $\\mu_k = 0.5$, $g = 10\\text{ m/s}^2$). ¿Cuál es el módulo de la fuerza de rozamiento que actúa sobre el bloque?",
      "options": [
        { "id": "A", "text": "$64\\text{ N}$" },
        { "id": "B", "text": "$40\\text{ N}$" },
        { "id": "C", "text": "$60\\text{ N}$" }
      ],
      "correct": "C",
      "explanation": "La fuerza que intenta deslizarlo es $mg\\sin 37^\\circ = 60\\text{ N}$, mientras que el rozamiento estático máximo es $f_{s,\\text{máx}} = 0.8(80) = 64\\text{ N}$. Como $60\\text{ N} < 64\\text{ N}$, el bloque no se mueve y el rozamiento estático iguala a la componente tangencial: $60\\text{ N}$."
    },
    {
      "tag": "FÍSICA • ELECTROSTÁTICA",
      "question": "Se tienen dos esferas conductoras idénticas con cargas $q_1 = +10\\text{ }\\mu\\text{C}$ y $q_2 = -4\\text{ }\\mu\\text{C}$ separadas cierta distancia. Si se ponen en contacto y luego se vuelven a separar la misma distancia inicial, ¿qué sucede con el módulo de la fuerza eléctrica entre ellas?",
      "options": [
        { "id": "A", "text": "Se reduce a la novena parte y pasa a ser repulsiva" },
        { "id": "B", "text": "Se reduce a $\\frac{9}{40}$ del valor inicial y sigue siendo atractiva" },
        { "id": "C", "text": "Se reduce a $\\frac{9}{40}$ del valor inicial y pasa a ser repulsiva" }
      ],
      "correct": "C",
      "explanation": "Al tocarse, la carga neta ($+6\\text{ }\\mu\\text{C}$) se reparte en partes iguales ($+3\\text{ }\\mu\\text{C}$ cada una), volviéndose repulsiva. El producto de cargas cambia de $|(+10)(-4)| = 40$ a $|(+3)(+3)| = 9$, reduciendo la fuerza a $\\frac{9}{40}$."
    },
    {
      "tag": "FÍSICA • HIDROSTÁTICA",
      "question": "Un bloque de madera de densidad $0.6\\text{ g/cm}^3$ flota en equilibrio dentro de un recipiente con agua ($\\rho_{\\text{agua}} = 1\\text{ g/cm}^3$) ubicado en un ascensor que sube con aceleración constante $a = 2\\text{ m/s}^2$. ¿Qué porcentaje del volumen del bloque permanece sumergido?",
      "options": [
        { "id": "A", "text": "$60\\%$" },
        { "id": "B", "text": "$72\\%$" },
        { "id": "C", "text": "$50\\%$" }
      ],
      "correct": "A",
      "explanation": "En un marco acelerado, tanto el peso aparente como el empuje dependen de la gravedad efectiva $g_{\\text{ef}} = g + a$. Al igualar $E = W_{\\text{ap}}$, $g_{\\text{ef}}$ se cancela en ambos miembros y la fracción sumergida sigue siendo $\\frac{\\rho_{\\text{cuerpo}}}{\\rho_{\\text{líquido}}} = 0.60$ ($60\\%$)."
    },
    {
      "tag": "ÁLGEBRA • ECUACIONES",
      "question": "Resuelva en $\\mathbb{R}$ la ecuación irracional $\\sqrt{x + 2} = -x$ e indique el producto de sus soluciones reales.",
      "options": [
        { "id": "A", "text": "$-2$" },
        { "id": "B", "text": "$-1$" },
        { "id": "C", "text": "$2$" }
      ],
      "correct": "B",
      "explanation": "La raíz cuadrada principal exige $-x \\ge 0 \\implies x \\le 0$. Al elevar al cuadrado se obtiene $x^2 - x - 2 = 0$, cuyas raíces son $x = 2$ y $x = -1$. Descartando $x = 2$ por restricción de signo, la única solución es $x = -1$."
    },
    {
      "tag": "ÁLGEBRA • INECUACIONES",
      "question": "Determine la suma de los valores enteros que verifican la inecuación $\\frac{(x - 2)^2 (x - 5)}{x - 1} \\le 0$.",
      "options": [
        { "id": "A", "text": "$14$" },
        { "id": "B", "text": "$15$" },
        { "id": "C", "text": "$12$" }
      ],
      "correct": "A",
      "explanation": "Por puntos críticos, $x \\in \\langle 1; 5]$. La trampa clásica es incluir $x = 1$ (anula el denominador) u olvidar $x = 2$ (aunque ya está dentro del intervalo $\\langle 1; 5]$). Los enteros válidos son $2, 3, 4, 5$, cuya suma es $14$."
    },
    {
      "tag": "ÁLGEBRA • LOGARITMOS",
      "question": "Halle el conjunto solución de la ecuación $\\log_2(x - 1) + \\log_2(x - 3) = 3$.",
      "options": [
        { "id": "A", "text": "$\\{5; -1\\}$" },
        { "id": "B", "text": "$\\{5\\}$" },
        { "id": "C", "text": "$\\emptyset$" }
      ],
      "correct": "B",
      "explanation": "El dominio de existencia exige $x - 1 > 0$ y $x - 3 > 0$, es decir, $x > 3$. Al resolver $(x - 1)(x - 3) = 2^3$ surgen $x = 5$ y $x = -1$, pero $x = -1$ queda fuera del dominio real del logaritmo."
    },
    {
      "tag": "ÁLGEBRA • VALOR ABSOLUTO",
      "question": "Si $x \\in \\langle -3; -1 \\rangle$, simplifique la expresión $M = \\frac{\\sqrt{x^2 + 6x + 9} + |2x + 1|}{x + 1}$.",
      "options": [
        { "id": "A", "text": "$\\frac{2 - x}{x + 1}$" },
        { "id": "B", "text": "$\\frac{3x + 4}{x + 1}$" },
        { "id": "C", "text": "$-1$" }
      ],
      "correct": "A",
      "explanation": "Recuerda que $\\sqrt{(x+3)^2} = |x+3|$, no $x+3$. Como $-3 < x < -1$, se cumple $x + 3 > 0$ y $2x + 1 < 0$. Así, $|x+3| + |2x+1| = (x + 3) - (2x + 1) = 2 - x$."
    },
    {
      "tag": "ARITMÉTICA • TEORÍA DE CONJUNTOS",
      "question": "Dado el conjunto $A = \\{1; \\{2\\}; \\{1; 2\\}; 3\\}$, ¿cuántas de las siguientes proposiciones son verdaderas? I. $\\{2\\} \\subset A$  II. $\\{\\{2\\}\\} \\subset A$  III. $\\{1; 2\\} \\in A$  IV. $\\{1; 3\\} \\in A$",
      "options": [
        { "id": "A", "text": "$2$" },
        { "id": "B", "text": "$3$" },
        { "id": "C", "text": "$1$" }
      ],
      "correct": "A",
      "explanation": "La relación $\\in$ vincula elemento con conjunto, y $\\subset$ vincula subconjunto con conjunto. $\\{2\\}$ es elemento de $A$, por lo que $\\{\\{2\\}\\} \\subset A$ (II) es verdadera; además $\\{1; 2\\} \\in A$ (III) es verdadera. I y IV confunden pertenencia con inclusión."
    },
    {
      "tag": "ARITMÉTICA • DIVISIBILIDAD",
      "question": "¿Cuántos números enteros positivos de dos cifras son múltiplos de $4$ o múltiplos de $6$, pero no de ambos a la vez?",
      "options": [
        { "id": "A", "text": "$21$" },
        { "id": "B", "text": "$29$" },
        { "id": "C", "text": "$37$" }
      ],
      "correct": "A",
      "explanation": "Entre $10$ y $99$ hay $22$ múltiplos de $4$ ($12$ al $96$) y $15$ múltiplos de $6$ ($12$ al $96$). Los múltiplos de ambos son los de $\\text{MCM}(4,6) = 12$, que son $8$ ($12$ al $96$). La diferencia simétrica es $(22 - 8) + (15 - 8) = 21$."
    },
    {
      "tag": "ARITMÉTICA • PORCENTAJES",
      "question": "Un comerciante fija el precio de un artículo aumentando su costo en un $50\\%$, pero al venderlo realiza dos descuentos sucesivos del $20\\%$ y $20\\%$. ¿Qué porcentaje del costo gana o pierde al final?",
      "options": [
        { "id": "A", "text": "Gana el $10\\%$" },
        { "id": "B", "text": "Pierde el $4\\%$" },
        { "id": "C", "text": "No gana ni pierde ($0\\%$)" }
      ],
      "correct": "B",
      "explanation": "La trampa es sumar descuentos ($20\\% + 20\\% = 40\\%$) y restarlos al $150\\%$. El precio final es $150\\% \\times 0.8 \\times 0.8 = 96\\%$ del costo, lo que significa una pérdida neta del $4\\%$."
    },
    {
      "tag": "TRIGONOMETRÍA • IDENTIDADES",
      "question": "Si $\\sin x + \\cos x = \\sqrt{2}$, calcule el valor de $\\sin^3 x + \\cos^3 x$.",
      "options": [
        { "id": "A", "text": "$\\frac{\\sqrt{2}}{2}$" },
        { "id": "B", "text": "$\\frac{\\sqrt{2}}{4}$" },
        { "id": "C", "text": "$\\sqrt{2}$" }
      ],
      "correct": "A",
      "explanation": "Elevando al cuadrado $(\\sin x + \\cos x)^2 = 2 \\implies 1 + 2\\sin x\\cos x = 2 \\implies \\sin x\\cos x = \\frac{1}{2}$. Luego $\\sin^3 x + \\cos^3 x = (\\sin x + \\cos x)(1 - \\sin x\\cos x) = \\sqrt{2}\\left(1 - \\frac{1}{2}\\right) = \\frac{\\sqrt{2}}{2}$."
    },
    {
      "tag": "TRIGONOMETRÍA • FUNCIONES INVERSAS",
      "question": "Calcule el valor exacto de $E = \\arcsin\\left(\\sin\\frac{5\\pi}{6}\\right) + \\arccos\\left(\\cos\\frac{7\\pi}{6}\\right)$.",
      "options": [
        { "id": "A", "text": "$2\\pi$" },
        { "id": "B", "text": "$\\pi$" },
        { "id": "C", "text": "$\\frac{4\\pi}{3}$" }
      ],
      "correct": "B",
      "explanation": "La trampa es cancelar directamente $\\arcsin(\\sin\\theta) = \\theta$. El rango de $\\arcsin$ es $\\left[-\\frac{\\pi}{2}; \\frac{\\pi}{2}\\right]$, por lo que $\\arcsin\\left(\\sin\\frac{5\\pi}{6}\\right) = \\frac{\\pi}{6}$. El rango de $\\arccos$ es $[0; \\pi]$, por lo que $\\arccos\\left(\\cos\\frac{7\\pi}{6}\\right) = \\frac{5\\pi}{6}$. Su suma es $\\pi$."
    },
    {
      "tag": "TRIGONOMETRÍA • ECUACIONES",
      "question": "¿Cuántas soluciones tiene la ecuación $\\tan(2x) = 1$ en el intervalo $[0; \\pi]$?",
      "options": [
        { "id": "A", "text": "$1$" },
        { "id": "B", "text": "$2$" },
        { "id": "C", "text": "$4$" }
      ],
      "correct": "B",
      "explanation": "Si $x \\in [0; \\pi]$, entonces el argumento $2x \\in [0; 2\\pi]$. En una vuelta completa, la tangente toma el valor $1$ en dos ángulos: $2x = \\frac{\\pi}{4}$ y $2x = \\frac{5\\pi}{4}$, dando $x = \\frac{\\pi}{8}$ y $x = \\frac{5\\pi}{8}$."
    },
    {
      "tag": "GEOMETRÍA • TRIÁNGULOS",
      "question": "En un triángulo $ABC$, las longitudes de dos de sus lados son $AB = 5\\text{ cm}$ y $BC = 12\\text{ cm}$. Si el ángulo interior en $B$ es obtuso ($m\\angle ABC > 90^\\circ$), ¿cuántos valores enteros puede tomar la longitud del tercer lado $AC$?",
      "options": [
        { "id": "A", "text": "$9$" },
        { "id": "B", "text": "$3$" },
        { "id": "C", "text": "$4$" }
      ],
      "correct": "B",
      "explanation": "Por existencia triangular, $7 < AC < 17$ ($9$ enteros). Pero el dato de ángulo obtuso exige $AC^2 > 5^2 + 12^2 = 169 \\implies AC > 13$. Así, $13 < AC < 17$, dejando solo $3$ valores enteros ($14, 15, 16$)."
    },
    {
      "tag": "GEOMETRÍA • CIRCUNFERENCIA",
      "question": "Desde un punto exterior $P$ a una circunferencia se trazan dos tangentes $PA$ y $PB$ ($A$ y $B$ puntos de tangencia). Si el ángulo $APB$ mide $50^\\circ$ y $Q$ es un punto cualquiera del arco mayor $AB$, ¿cuánto mide el ángulo inscrito $AQB$?",
      "options": [
        { "id": "A", "text": "$65^\\circ$" },
        { "id": "B", "text": "$115^\\circ$" },
        { "id": "C", "text": "$130^\\circ$" }
      ],
      "correct": "A",
      "explanation": "El ángulo exterior $APB$ y el arco menor $AB$ suman $180^\\circ$, por lo que el arco menor $AB$ mide $130^\\circ$. El ángulo inscrito $AQB$ subtiende dicho arco menor $AB$, así que mide la mitad: $\\frac{130^\\circ}{2} = 65^\\circ$."
    },
    {
      "tag": "GEOMETRÍA • SÓLIDOS",
      "question": "Si el radio de una esfera sólida se incrementa en un $100\\%$ (se duplica), ¿en qué porcentaje aumenta su volumen?",
      "options": [
        { "id": "A", "text": "$700\\%$" },
        { "id": "B", "text": "$800\\%$" },
        { "id": "C", "text": "$300\\%$" }
      ],
      "correct": "A",
      "explanation": "Al duplicarse el radio ($R' = 2R$), el nuevo volumen es $V' = (2)^3 V = 8V$, es decir, el $800\\%$ del volumen inicial. La trampa de lectura es confundir 'en qué porcentaje se convierte' ($800\\%$) con 'en qué porcentaje aumenta' ($800\\% - 100\\% = 700\\%$)."
    },
    {
      "tag": "QUÍMICA • ESTEQUIOMETRÍA",
      "question": "Se hacen reaccionar $4\\text{ g}$ de $\\text{H}_2$ ($M = 2\\text{ g/mol}$) con $16\\text{ g}$ de $\\text{O}_2$ ($M = 32\\text{ g/mol}$) según $2\\text{H}_2 + \\text{O}_2 \\to 2\\text{H}_2\\text{O}$. ¿Cuántos gramos de agua ($M = 18\\text{ g/mol}$) se producen como máximo?",
      "options": [
        { "id": "A", "text": "$20\\text{ g}$" },
        { "id": "B", "text": "$36\\text{ g}$" },
        { "id": "C", "text": "$18\\text{ g}$" }
      ],
      "correct": "C",
      "explanation": "La trampa es sumar las masas ($4 + 16 = 20\\text{ g}$) sin hallar el reactivo limitante. Tenemos $2\\text{ mol}$ de $\\text{H}_2$ y $0.5\\text{ mol}$ de $\\text{O}_2$. El limitante es el $\\text{O}_2$ ($0.5\\text{ mol}$), que produce $1\\text{ mol}$ de $\\text{H}_2\\text{O} = 18\\text{ g}$ (sobran $2\\text{ g}$ de $\\text{H}_2$)."
    },
    {
      "tag": "QUÍMICA • ESTRUCTURA ATÓMICA",
      "question": "Determine el número de electrones desapareados que presenta el catión trivalente de hierro, $\\text{Fe}^{3+}$ ($Z = 26$), en su estado basal.",
      "options": [
        { "id": "A", "text": "$5$" },
        { "id": "B", "text": "$3$" },
        { "id": "C", "text": "$1$" }
      ],
      "correct": "A",
      "explanation": "El átomo neutro $\\text{Fe}$ ($Z=26$) termina en $[\\text{Ar}]\\,4s^2\\,3d^6$. La trampa es quitar los $3$ electrones del subnivel $3d$; al ionizarse un metal de transición, primero salen los electrones del nivel más externo ($4s^2$) y luego uno de $3d$, quedando $[\\text{Ar}]\\,3d^5$ con $5$ electrones desapareados."
    },
    {
      "tag": "QUÍMICA • SOLUCIONES",
      "question": "¿Cuál es la normalidad ($\\text{N}$) de una solución acuosa $0.5\\text{ M}$ de ácido fosforoso, $\\text{H}_3\\text{PO}_3$, en una reacción de neutralización completa?",
      "options": [
        { "id": "A", "text": "$1.5\\text{ N}$" },
        { "id": "B", "text": "$1.0\\text{ N}$" },
        { "id": "C", "text": "$0.5\\text{ N}$" }
      ],
      "correct": "B",
      "explanation": "Aunque la fórmula $\\text{H}_3\\text{PO}_3$ muestra tres hidrógenos, es una excepción clásica: solo dos están unidos a oxígeno (ionizables) y el tercero está unido directamente al fósforo. Por ello su parámetro $\\theta = 2$, y $N = M \\cdot \\theta = 0.5 \\times 2 = 1.0\\text{ N}$."
    }
  ],
  errores: [
    {
      "id": "ERR01",
      "tag": "PROBLEMA • ÁLGEBRA / INECUACIONES RACIONALES",
      "statement": "Resuelva en $\\mathbb{R}$ la siguiente inecuación racional: $$\\frac{x^2 - 4}{x - 2} > 0$$",
      "lines": [
        { "num": 1, "text": "Factorizamos el numerador usando diferencia de cuadrados: $$\\frac{(x + 2)(x - 2)}{x - 2} > 0$$" },
        { "num": 2, "text": "Simplificamos el factor común $(x - 2)$ en el numerador y denominador: $$x + 2 > 0$$" },
        { "num": 3, "text": "Despejamos $x$ y concluimos que el conjunto solución es: $$x \\in \\langle -2; +\\infty \\rangle$$" }
      ],
      "errorLine": 2,
      "successTitle": "✓ ¡Buen ojo! El error está en la Línea 2.",
      "successBody": "Al cancelar el factor $(x - 2)$ se pierde la restricción del Conjunto de Valores Admisibles (CVA), que exige $x - 2 \\neq 0 \\implies x \\neq 2$. El conjunto solución correcto debe excluir ese punto: $\\langle -2; +\\infty \\rangle - \\{2\\}$.",
      "hintBody": "Cuando simplificas una expresión algebraica que contiene la incógnita en el denominador, ¿qué ocurre con los valores que anulan dicho denominador?"
    },
    {
      "id": "ERR02",
      "tag": "PROBLEMA • FÍSICA / CINEMÁTICA VERTICAL",
      "statement": "Desde la azotea de un edificio de $45\\text{ m}$ de altura se lanza una piedra verticalmente hacia arriba con rapidez $v_0 = 20\\text{ m/s}$. Calcule el tiempo que tarda en llegar al suelo ($g = 10\\text{ m/s}^2$).",
      "lines": [
        { "num": 1, "text": "Tomamos como origen el punto de lanzamiento con eje $+Y$ hacia arriba, planteando: $$\\Delta y = v_0 t + \\frac{1}{2} g t^2 \\implies 45 = 20t - 5t^2$$" },
        { "num": 2, "text": "Reordenamos la ecuación cuadrática dividiendo entre $5$: $$t^2 - 4t + 9 = 0$$" },
        { "num": 3, "text": "Analizamos el discriminante $\\Delta = (-4)^2 - 4(1)(9) = -20 < 0$ y concluimos que el problema no tiene solución real." }
      ],
      "errorLine": 1,
      "successTitle": "✓ ¡Buen ojo! El error está en la Línea 1.",
      "successBody": "Si el eje $+Y$ apunta hacia arriba y el origen está en la azotea, el suelo se ubica $45\\text{ m}$ por debajo, por lo que el desplazamiento vertical es $\\Delta y = -45\\text{ m}$, no $+45\\text{ m}$. Con $-45 = 20t - 5t^2$ se obtiene $t^2 - 4t - 9 = 0$, que sí tiene raíz positiva.",
      "hintBody": "Revisa cuidadosamente el sistema de referencia elegido en la primera línea: si el origen es el punto de lanzamiento y hacia arriba es positivo, ¿qué signo tiene la posición final en el suelo?"
    },
    {
      "id": "ERR03",
      "tag": "PROBLEMA • TRIGONOMETRÍA / IDENTIDADES",
      "statement": "Simplifique la expresión trigonométrica $E = \\sqrt{1 - \\sin^2 x} + \\cos x$, sabiendo que el ángulo $x$ pertenece al tercer cuadrante ($x \\in \\text{III C}$).",
      "lines": [
        { "num": 1, "text": "Aplicamos la identidad pitagórica fundamental $1 - \\sin^2 x = \\cos^2 x$: $$E = \\sqrt{\\cos^2 x} + \\cos x$$" },
        { "num": 2, "text": "Extraemos la raíz cuadrada del término cuadrático: $$E = \\cos x + \\cos x$$" },
        { "num": 3, "text": "Reducimos términos semejantes y obtenemos: $$E = 2\\cos x$$" }
      ],
      "errorLine": 2,
      "successTitle": "✓ ¡Buen ojo! El error está en la Línea 2.",
      "successBody": "Por definición algebraica, $\\sqrt{\\cos^2 x} = |\\cos x|$. Como $x \\in \\text{III C}$, el coseno es negativo ($\\cos x < 0$), así que $|\\cos x| = -\\cos x$. Por lo tanto, $E = -\\cos x + \\cos x = 0$.",
      "hintBody": "Recuerda que $\\sqrt{a^2} = |a|$ y presta atención al dato del cuadrante al que pertenece el ángulo $x$."
    },
    {
      "id": "ERR04",
      "tag": "PROBLEMA • GEOMETRÍA / TRIÁNGULOS",
      "statement": "En un triángulo $ABC$, las longitudes de dos lados son $AB = 6\\text{ cm}$ y $BC = 9\\text{ cm}$. Si el ángulo interior en $B$ es agudo ($m\\angle ABC < 90^\\circ$), halle el mayor valor entero posible para el lado $AC$.",
      "lines": [
        { "num": 1, "text": "Aplicamos el teorema de la existencia triangular para el lado $AC$: $$9 - 6 < AC < 9 + 6 \\implies 3 < AC < 15$$" },
        { "num": 2, "text": "Dado que el ángulo $ABC$ es agudo, aplicamos la naturaleza del triángulo: $$AC^2 < 6^2 + 9^2 \\implies AC^2 < 117$$" },
        { "num": 3, "text": "Intersectando $3 < AC < 15$ con $AC < \\sqrt{117} \\approx 10.81$, concluimos que el mayor valor entero es $AC = 14\\text{ cm}$." }
      ],
      "errorLine": 3,
      "successTitle": "✓ ¡Buen ojo! El error está en la Línea 3.",
      "successBody": "Al intersectar los intervalos $3 < AC < 15$ y $AC < 10.81$, prevalece la cota superior más restrictiva: $3 < AC < 10.81$. Por lo tanto, el mayor valor entero para $AC$ es $10\\text{ cm}$, no $14\\text{ cm}$.",
      "hintBody": "Verifica la intersección de las dos desigualdades obtenidas en las líneas anteriores al elegir el máximo entero."
    },
    {
      "id": "ERR05",
      "tag": "PROBLEMA • ARITMÉTICA / TEORÍA DE CONJUNTOS",
      "statement": "Dado el conjunto $M = \\{2; \\{3\\}; \\{2; 3\\}; 4\\}$, determine el valor de verdad de la proposición: $\\{3\\} \\subset M$.",
      "lines": [
        { "num": 1, "text": "Identificamos los elementos explícitos del conjunto $M$: son $2$, $\\{3\\}$, $\\{2; 3\\}$ y $4$." },
        { "num": 2, "text": "Como $\\{3\\}$ aparece listado dentro de las llaves de $M$, afirmamos que $\\{3\\} \\subset M$ es verdadera." },
        { "num": 3, "text": "Por consiguiente, concluimos que el valor de verdad de la proposición dada es Verdadero (V)." }
      ],
      "errorLine": 2,
      "successTitle": "✓ ¡Buen ojo! El error está en la Línea 2.",
      "successBody": "El símbolo $\\subset$ representa inclusión (subconjunto), no pertenencia ($\\in$). Como $\\{3\\}$ es un elemento directo de $M$, lo correcto es $\\{3\\} \\in M$. Para que sea subconjunto debe llevar doble llave: $\\{\\{3\\}\\} \\subset M$.",
      "hintBody": "Distingue cuidadosamente entre la relación de pertenencia ($\\in$, elemento a conjunto) y la relación de inclusión ($\\subset$, conjunto a conjunto)."
    },
    {
      "id": "ERR06",
      "tag": "PROBLEMA • ÁLGEBRA / LOGARITMOS",
      "statement": "Resuelva la siguiente ecuación logarítmica en los reales: $$\\log_3(x - 2) + \\log_3(x + 4) = 3$$",
      "lines": [
        { "num": 1, "text": "Aplicamos la propiedad del logaritmo de un producto: $$\\log_3[(x - 2)(x + 4)] = 3$$" },
        { "num": 2, "text": "Convertimos a forma exponencial y desarrollamos: $$(x - 2)(x + 4) = 3^3 \\implies x^2 + 2x - 35 = 0$$" },
        { "num": 3, "text": "Factorizamos $(x + 7)(x - 5) = 0$ y concluimos que el conjunto solución es $CS = \\{-7; 5\\}$." }
      ],
      "errorLine": 3,
      "successTitle": "✓ ¡Buen ojo! El error está en la Línea 3.",
      "successBody": "Se omitió verificar el dominio (CVA) de la ecuación original: $x - 2 > 0$ y $x + 4 > 0$, lo que exige $x > 2$. El valor $x = -7$ genera argumentos negativos en los logaritmos originales y debe descartarse. El conjunto solución es $CS = \\{5\\}$.",
      "hintBody": "Antes de aceptar todas las raíces de la ecuación cuadrática, reemplázalas en la ecuación logarítmica inicial."
    },
    {
      "id": "ERR07",
      "tag": "PROBLEMA • FÍSICA / DINÁMICA LINEAL",
      "statement": "Un bloque de $4\\text{ kg}$ reposa sobre una superficie horizontal rugosa ($\\mu_s = 0.6$, $\\mu_k = 0.4$, $g = 10\\text{ m/s}^2$). Si se le aplica una fuerza horizontal de $F = 20\\text{ N}$, determine el módulo de la fuerza de rozamiento que actúa sobre el bloque.",
      "lines": [
        { "num": 1, "text": "Calculamos la fuerza normal en el eje vertical: $$N = m \\cdot g = 4 \\cdot 10 = 40\\text{ N}$$" },
        { "num": 2, "text": "Calculamos la fuerza de rozamiento estático máximo: $$f_{s,\\text{máx}} = \\mu_s \\cdot N = 0.6 \\cdot 40 = 24\\text{ N}$$" },
        { "num": 3, "text": "Concluimos que la fuerza de rozamiento sobre el bloque tiene un módulo de $24\\text{ N}$." }
      ],
      "errorLine": 3,
      "successTitle": "✓ ¡Buen ojo! El error está en la Línea 3.",
      "successBody": "Como la fuerza aplicada ($20\\text{ N}$) es menor que el rozamiento estático máximo ($24\\text{ N}$), el bloque permanece en reposo. En equilibrio estático, la fuerza de rozamiento se ajusta exactamente a la fuerza aplicada: $f_s = 20\\text{ N}$.",
      "hintBody": "Si el bloque no se mueve, la suma de fuerzas horizontales debe ser cero. Compara la fuerza aplicada con el límite estático."
    },
    {
      "id": "ERR08",
      "tag": "PROBLEMA • TRIGONOMETRÍA / ECUACIONES",
      "statement": "Halle el número de soluciones de la ecuación $\\sin(2x) = \\sin x$ en el intervalo $[0; \\pi]$.",
      "lines": [
        { "num": 1, "text": "Desarrollamos el seno del ángulo doble en el primer miembro: $$2\\sin x \\cos x = \\sin x$$" },
        { "num": 2, "text": "Cancelamos $\\sin x$ en ambos lados de la igualdad: $$2\\cos x = 1 \\implies \\cos x = \\frac{1}{2}$$" },
        { "num": 3, "text": "En el intervalo $[0; \\pi]$, $\\cos x = \\frac{1}{2}$ tiene una única solución ($x = \\frac{\\pi}{3}$), por lo que hay $1$ solución." }
      ],
      "errorLine": 2,
      "successTitle": "✓ ¡Buen ojo! El error está en la Línea 2.",
      "successBody": "Al dividir ambos miembros entre $\\sin x$, se pierden las soluciones donde $\\sin x = 0$. En $[0; \\pi]$, $\\sin x = 0$ aporta dos soluciones adicionales ($x = 0$ y $x = \\pi$), dando un total de $3$ soluciones.",
      "hintBody": "Nunca canceles una función trigonométrica que contiene la incógnita sin igualarla primero a cero para rescatar sus raíces."
    },
    {
      "id": "ERR09",
      "tag": "PROBLEMA • ÁLGEBRA / NÚMEROS COMPLEJOS",
      "statement": "Simplifique y calcule el valor de la siguiente expresión en el campo de los complejos: $$K = \\sqrt{-4} \\cdot \\sqrt{-9} + i^{2026}$$",
      "lines": [
        { "num": 1, "text": "Aplicamos la propiedad del producto de radicales $\\sqrt{a}\\cdot\\sqrt{b} = \\sqrt{a\\cdot b}$ al primer término: $$\\sqrt{-4} \\cdot \\sqrt{-9} = \\sqrt{(-4)(-9)} = \\sqrt{36} = 6$$" },
        { "num": 2, "text": "Reducimos la potencia de la unidad imaginaria dividiendo el exponente entre $4$: $$i^{2026} = i^{4(506) + 2} = i^2 = -1$$" },
        { "num": 3, "text": "Sumamos ambos resultados parciales y obtenemos: $$K = 6 + (-1) = 5$$" }
      ],
      "errorLine": 1,
      "successTitle": "✓ ¡Buen ojo! El error está en la Línea 1.",
      "successBody": "La propiedad $\\sqrt{a}\\cdot\\sqrt{b} = \\sqrt{ab}$ solo es válida cuando al menos uno de los radicandos es no negativo ($a \\ge 0$ o $b \\ge 0$). En los complejos: $\\sqrt{-4}\\cdot\\sqrt{-9} = (2i)(3i) = 6i^2 = -6$. Así, $K = -6 - 1 = -7$.",
      "hintBody": "Revisa si la propiedad distributiva del radical respecto al producto se cumple cuando ambos radicandos son negativos."
    },
    {
      "id": "ERR10",
      "tag": "PROBLEMA • ARITMÉTICA / PORCENTAJES",
      "statement": "El precio de un artículo aumentó en un $25\\%$ en enero y luego disminuyó en un $20\\%$ en febrero. Determine la variación porcentual neta respecto al precio inicial.",
      "lines": [
        { "num": 1, "text": "Denotamos el precio inicial del artículo como $P_0 = 100\\%$." },
        { "num": 2, "text": "Calculamos la variación neta sumando algebraicamente los porcentajes: $$+25\\% - 20\\% = +5\\%$$" },
        { "num": 3, "text": "Concluimos que el precio final experimentó un aumento neto del $5\\%$ respecto al inicial." }
      ],
      "errorLine": 2,
      "successTitle": "✓ ¡Buen ojo! El error está en la Línea 2.",
      "successBody": "Las variaciones porcentuales sucesivas no se suman directamente porque se aplican sobre bases distintas. Tras subir $25\\%$, el precio es $125\\%$; al bajar $20\\%$ de ese nuevo valor queda $125\\% \\times 0.80 = 100\\%$. La variación neta es $0\\%$.",
      "hintBody": "¿El descuento del $20\\%$ en febrero se aplica sobre el precio original o sobre el precio ya incrementado en enero?"
    }
  ],
  dudas: [
    {
      "curso": "Física • Dinámica",
      "alumno": "Consulta en grupo",
      "pregunta": "Si un bloque sube por un plano inclinado rugoso con velocidad constante, ¿la fuerza neta es cero o existe fuerza resultante hacia abajo?",
      "explicacion": "Si avanza con velocidad constante (MRU/traslación uniforme), su aceleración es cero ($a = 0$), por lo que por Segunda Ley de Newton $\\sum \\vec{F} = 0$. El rozamiento cinético se opone al deslizamiento (va hacia abajo), sumándose a la componente del peso paralela al plano, y ambas son equilibradas por la fuerza que impulsa el ascenso."
    },
    {
      "curso": "Álgebra • Funciones",
      "alumno": "Duda de práctica",
      "pregunta": "¿Para hallar el rango de $f(x) = \\frac{x^2 + 1}{x^2 + 2}$ basta despejar $x$ y analizar el discriminante?",
      "explicacion": "Sí, siempre que respetes que $x^2 \\ge 0$ para todo $x \\in \\mathbb{R}$. Despejando $x^2 = \\frac{1 - 2y}{y - 1} \\ge 0$, al resolver la inecuación fraccionaria obtienes $\\text{Ran}(f) = \\left[\\frac{1}{2}; 1\\right\\rangle$."
    }
  ],
  materiales: [
    {
      "titulo": "Los Escritos de Project — Compendio General",
      "descripcion": "Resúmenes teóricos, formularios clave y problemas tipo admisión organizados por cursos de Ciencias y Matemáticas.",
      "curso": "Ciencias",
      "nivel": "Preuniversitario",
      "universidad": "UNI / UNMSM / UNFV",
      "url": "https://drive.google.com/drive/u/0/folders/1tmkMRWUrau6S8K9vbPQDmPHvncbUigza"
    },
    {
      "titulo": "Solucionarios CEPREUNI 2027-I",
      "descripcion": "Prácticas calificadas, seminarios y solucionarios desarrollados paso a paso para el ciclo UNI.",
      "curso": "Matemáticas",
      "nivel": "Preuniversitario",
      "universidad": "UNI",
      "url": "https://drive.google.com/drive/u/0/folders/1RKJBuVx7MuGxI5gec14qZ5EKNclPPibm"
    },
    {
      "titulo": "Solucionarios Pre San Marcos 2026-II",
      "descripcion": "Boletines semanales y exámenes resueltos con enfoque DECO y análisis conceptual.",
      "curso": "Ciencias",
      "nivel": "Preuniversitario",
      "universidad": "UNMSM",
      "url": "https://drive.google.com/drive/u/0/folders/1RQvCYoIfRmMTdJCiHnFtxDP8oRVAhM3l"
    }
  ]
};

// ==========================================
// 2. MICRO-RETOS INTERACTIVOS
// ==========================================
const MICRO_CHALLENGES = [...EMBEDDED_FALLBACK.retos];

// ==========================================
// SISTEMA DE RANGOS GUNBOUND, PUNTAJES, RACHA Y ANTI-TRAMPAS
// ==========================================
const GUNBOUND_RANKS = [
  { id: 1,  name: "Hacha de Oro",               emoji: "🪓",   min: 0,    color: "text-amber-300",  stage: "Hachas" },
  { id: 2,  name: "Doble Hacha de Oro",         emoji: "🪓🪓", min: 20,   color: "text-amber-200",  stage: "Hachas" },
  { id: 3,  name: "Hacha de Batalla",           emoji: "⚔️",   min: 45,   color: "text-slate-200",  stage: "Batalla" },
  { id: 4,  name: "Hacha de Batalla +",         emoji: "⚔️✨", min: 75,   color: "text-slate-100",  stage: "Batalla" },
  { id: 5,  name: "Hacha de Batalla de Plata",  emoji: "🛡️",   min: 110,  color: "text-sky-300",    stage: "Batalla" },
  { id: 6,  name: "Hacha de Batalla de Plata +",emoji: "🛡️✨", min: 150,  color: "text-sky-200",    stage: "Batalla" },
  { id: 7,  name: "Hacha de Batalla de Oro",    emoji: "🏆",   min: 195,  color: "text-amber-300",  stage: "Batalla" },
  { id: 8,  name: "Hacha de Batalla de Oro +",  emoji: "🏆✨", min: 245,  color: "text-amber-200",  stage: "Batalla" },
  { id: 9,  name: "Cetro Violeta",              emoji: "🔮",   min: 300,  color: "text-purple-300", stage: "Cetros" },
  { id: 10, name: "Cetro Zafiro",               emoji: "💙",   min: 370,  color: "text-blue-300",   stage: "Cetros" },
  { id: 11, name: "Cetro Rubí",                 emoji: "❤️",   min: 450,  color: "text-rose-300",   stage: "Cetros" },
  { id: 12, name: "Cetro Diamante",             emoji: "💎",   min: 540,  color: "text-cyan-300",   stage: "Cetros" },
  { id: 13, name: "Cetro de Oro",               emoji: "👑",   min: 640,  color: "text-amber-300",  stage: "Cetros" },
  { id: 14, name: "Cetro de Platino",           emoji: "🪩",   min: 750,  color: "text-indigo-200", stage: "Cetros" },
  { id: 15, name: "Dragón Azul",                emoji: "🐉💙", min: 880,  color: "text-sky-300",    stage: "Dragones" },
  { id: 16, name: "Dragón Rojo",                emoji: "🐉🔥", min: 1030, color: "text-rose-400",   stage: "Dragones" },
  { id: 17, name: "Dragón Blanco",              emoji: "🐉🤍", min: 1200, color: "text-white",      stage: "Dragones" }
];

const RANK_STORAGE_KEY = "tioproject_gunbound_state_v1";
const COMPLETED_TOPICS_KEY = "tioproject_completed_topics_v3";
const RANK_SALT = "TP_GB_2026_ANTI_CHEAT_#912138703";

function computeStateSignature(state) {
  const raw = [
    RANK_SALT,
    Number(state.points) || 0,
    Number(state.streak) || 0,
    Number(state.bestStreak) || 0,
    Object.keys(state.answeredRetos || {}).sort().join(","),
    Object.keys(state.answeredErrors || {}).sort().join(","),
    (state.rewardedTopics || []).slice().sort().join(",")
  ].join("|");

  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < raw.length; i++) {
    const c = raw.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= (c + i);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return ((h1 >>> 0).toString(16).padStart(8, "0")) + ((h2 >>> 0).toString(16).padStart(8, "0"));
}

function createDefaultRankState() {
  const base = {
    points: 0,
    streak: 0,
    bestStreak: 0,
    answeredRetos: {},
    answeredErrors: {},
    rewardedTopics: []
  };
  base.sig = computeStateSignature(base);
  return base;
}

function loadRankState() {
  try {
    const raw = localStorage.getItem(RANK_STORAGE_KEY);
    if (!raw) return createDefaultRankState();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return createDefaultRankState();

    const clean = {
      points: Math.max(0, Math.floor(Number(parsed.points) || 0)),
      streak: Math.max(0, Math.floor(Number(parsed.streak) || 0)),
      bestStreak: Math.max(0, Math.floor(Number(parsed.bestStreak) || 0)),
      answeredRetos: parsed.answeredRetos && typeof parsed.answeredRetos === "object" ? parsed.answeredRetos : {},
      answeredErrors: parsed.answeredErrors && typeof parsed.answeredErrors === "object" ? parsed.answeredErrors : {},
      rewardedTopics: Array.isArray(parsed.rewardedTopics) ? parsed.rewardedTopics : []
    };

    if (parsed.sig !== computeStateSignature(clean)) {
      console.warn("Manipulación detectada en localStorage. Progreso reiniciado.");
      const reset = createDefaultRankState();
      saveRankState(reset, false);
      return reset;
    }

    return clean;
  } catch (e) {
    return createDefaultRankState();
  }
}

function saveRankState(state, triggerCloud = true) {
  try {
    state.points = Math.max(0, Math.floor(Number(state.points) || 0));
    state.streak = Math.max(0, Math.floor(Number(state.streak) || 0));
    state.bestStreak = Math.max(state.streak, Math.floor(Number(state.bestStreak) || 0));
    state.sig = computeStateSignature(state);
    localStorage.setItem(RANK_STORAGE_KEY, JSON.stringify(state));
    if (triggerCloud) scheduleCloudSync();
  } catch (e) {}
}

function getCurrentGunboundRank(points) {
  const pts = Math.max(0, Number(points) || 0);
  let current = GUNBOUND_RANKS[0];
  let next = null;
  for (let i = 0; i < GUNBOUND_RANKS.length; i++) {
    if (pts >= GUNBOUND_RANKS[i].min) {
      current = GUNBOUND_RANKS[i];
      next = GUNBOUND_RANKS[i + 1] || null;
    } else {
      break;
    }
  }
  let progressPct = 100;
  let remaining = 0;
  if (next) {
    const span = Math.max(1, next.min - current.min);
    progressPct = Math.min(100, Math.max(0, Math.round(((pts - current.min) / span) * 100)));
    remaining = Math.max(0, next.min - pts);
  }
  return { current, next, progressPct, remaining };
}

function buildItemFingerprint(prefix, text) {
  const clean = String(text || "").replace(/\s+/g, " ").trim().slice(0, 180);
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = ((hash << 5) - hash) + clean.charCodeAt(i);
    hash |= 0;
  }
  return `${prefix}_${Math.abs(hash).toString(36)}`;
}

function getChallengeLockKey(ch, idx) {
  return buildItemFingerprint("RETO", ch && ch.question ? ch.question : `IDX_${idx}`);
}

function getErrorLockKey(item, idx) {
  return buildItemFingerprint("ERR", item && item.statement ? item.statement : `IDX_${idx}`);
}

function updateRankHUD() {
  const state = loadRankState();
  const { current, next, progressPct, remaining } = getCurrentGunboundRank(state.points);

  document.querySelectorAll("[data-rank-hud]").forEach(hud => {
    const emojiEl = hud.querySelector("[data-rank-emoji]");
    const nameEl = hud.querySelector("[data-rank-name]");
    const streakEl = hud.querySelector("[data-rank-streak]");
    const ptsEl = hud.querySelector("[data-rank-points]");
    const nextEl = hud.querySelector("[data-rank-next]");
    const barEl = hud.querySelector("[data-rank-bar]");

    if (emojiEl) emojiEl.textContent = current.emoji;
    if (nameEl) {
      nameEl.textContent = `${current.name} (Nv. ${current.id}/17)`;
      nameEl.className = nameEl.className.replace(/text-[a-z]+-\d+/g, "").trim() + ` ${current.color}`;
    }
    if (streakEl) {
      const isCompact = streakEl.textContent.trim().length <= 6;
      streakEl.textContent = isCompact ? `🔥 ${state.streak}` : `🔥 Racha: ${state.streak}`;
    }
    if (ptsEl) ptsEl.textContent = `${state.points} pts`;
    if (nextEl) {
      if (next) {
        const isCompact = nextEl.textContent.trim().startsWith("Meta:");
        nextEl.textContent = isCompact
          ? `Meta: ${next.min} pts`
          : `Faltan ${remaining} pts → ${next.emoji} ${next.name}`;
      } else {
        nextEl.textContent = "¡Rango Máximo alcanzado!";
      }
    }
    if (barEl) barEl.style.width = `${progressPct}%`;
  });

  renderRankScaleAccordion(state.points, current.id);
}

function renderRankScaleAccordion(points, currentRankId) {
  const container = document.getElementById("rank-accordion-content");
  const countBadge = document.getElementById("rank-accordion-count");
  if (!container) return;

  const pts = Math.max(0, Number(points) || 0);
  const unlockedCount = GUNBOUND_RANKS.filter(r => pts >= r.min).length;
  if (countBadge) {
    countBadge.textContent = `${unlockedCount}/${GUNBOUND_RANKS.length}`;
  }

  const stages = [
    { key: "Hachas",   label: "Etapa I • Hachas",   range: "0 – 44 pts" },
    { key: "Batalla",  label: "Etapa II • Batalla", range: "45 – 299 pts" },
    { key: "Cetros",   label: "Etapa III • Cetros", range: "300 – 879 pts" },
    { key: "Dragones", label: "Etapa IV • Dragones",range: "880+ pts" }
  ];

  container.innerHTML = stages.map(st => {
    const items = GUNBOUND_RANKS.filter(r => r.stage === st.key);
    return `
      <div>
        <div class="flex items-center justify-between gap-2 mb-2">
          <span class="font-mono text-[11px] uppercase tracking-wider text-silver-400 font-semibold">${st.label}</span>
          <span class="font-mono text-[10px] text-silver-500">${st.range}</span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          ${items.map(r => {
            const isUnlocked = pts >= r.min;
            const isCurrent = r.id === currentRankId;
            return `
              <div class="px-3 py-2 rounded-lg border flex items-center justify-between gap-2 text-xs transition ${
                isCurrent
                  ? "border-amber-400/70 bg-amber-950/20 shadow-sm"
                  : isUnlocked
                  ? "border-emerald-700/50 bg-obsidian-900/90"
                  : "border-obsidian-800 bg-obsidian-950/60 opacity-60"
              }">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="shrink-0 text-sm select-none">${r.emoji}</span>
                  <div class="min-w-0">
                    <p class="font-semibold leading-snug ${isUnlocked ? r.color : "text-silver-400"}">${r.id}. ${r.name}</p>
                    <p class="font-mono text-[10px] text-silver-500">${r.min}+ pts</p>
                  </div>
                </div>
                <div class="shrink-0 font-mono text-[10px]">
                  ${
                    isCurrent
                      ? `<span class="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-400/50 text-amber-200 font-bold">ACTUAL</span>`
                      : isUnlocked
                      ? `<span class="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 font-bold">✓</span>`
                      : `<span class="text-silver-600">🔒</span>`
                  }
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
  }).join("");
}

function initRankAccordion() {
  const toggleBtn = document.getElementById("rank-accordion-toggle");
  const panel = document.getElementById("rank-accordion-panel");
  const chevron = document.getElementById("rank-accordion-chevron");
  if (!toggleBtn || !panel || toggleBtn.dataset.bound === "1") return;

  toggleBtn.dataset.bound = "1";
  toggleBtn.addEventListener("click", () => {
    const isHidden = panel.classList.toggle("hidden");
    const expanded = !isHidden;
    toggleBtn.setAttribute("aria-expanded", String(expanded));
    if (chevron) {
      chevron.style.transform = expanded ? "rotate(180deg)" : "rotate(0deg)";
    }
  });
}

function recordChallengeAttempt(ch, idx, chosenOption) {
  const state = loadRankState();
  const key = getChallengeLockKey(ch, idx);
  if (state.answeredRetos[key]) {
    return { alreadyAnswered: true, record: state.answeredRetos[key], state };
  }

  const isCorrect = chosenOption === ch.correct;
  const delta = isCorrect ? 10 : -5;
  state.points = Math.max(0, state.points + delta);
  state.streak = isCorrect ? state.streak + 1 : 0;
  state.bestStreak = Math.max(state.bestStreak, state.streak);

  const record = { chosen: chosenOption, correct: ch.correct, isCorrect, delta, at: Date.now() };
  state.answeredRetos[key] = record;
  saveRankState(state, true);
  initRankAccordion();
  updateRankHUD();
  return { alreadyAnswered: false, record, state };
}

function recordErrorHuntAttempt(item, idx, chosenLine) {
  const state = loadRankState();
  const key = getErrorLockKey(item, idx);
  if (state.answeredErrors[key]) {
    return { alreadyAnswered: true, record: state.answeredErrors[key], state };
  }

  const isCorrect = chosenLine === item.errorLine;
  const delta = isCorrect ? 15 : -5;
  state.points = Math.max(0, state.points + delta);
  state.streak = isCorrect ? state.streak + 1 : 0;
  state.bestStreak = Math.max(state.bestStreak, state.streak);

  const record = { chosen: chosenLine, errorLine: item.errorLine, isCorrect, delta, at: Date.now() };
  state.answeredErrors[key] = record;
  saveRankState(state, true);
  updateRankHUD();
  return { alreadyAnswered: false, record, state };
}

function awardTopicMasteryPoints(nodeId) {
  const state = loadRankState();
  if (state.rewardedTopics.includes(nodeId)) {
    return { awarded: false, state };
  }
  state.rewardedTopics.push(nodeId);
  state.points = Math.max(0, state.points + 5);
  saveRankState(state, true);
  updateRankHUD();
  return { awarded: true, state };
}

document.addEventListener("DOMContentLoaded", () => {
  const bodyScriptUrl = document.body?.getAttribute("data-apps-script-url");
  if (bodyScriptUrl && bodyScriptUrl.trim() !== "") {
    CONFIG.googleAppsScriptUrl = bodyScriptUrl.trim();
  }

  if (window.lucide) lucide.createIcons();

  setupLinks();
  initRankAccordion();
  initAliasEditorModal();
  initSupabaseAuth();
  loadLeaderboardTop15();

  document.getElementById("leaderboard-refresh-btn")?.addEventListener("click", () => {
    loadLeaderboardTop15();
  });

  const mobileBtn = document.getElementById("mobile-menu-btn");
  const mobileMenu = document.getElementById("mobile-menu");
  if (mobileBtn && mobileMenu) {
    mobileBtn.addEventListener("click", () => {
      mobileMenu.classList.toggle("hidden");
    });
  }

  const allSectionIds = ["inicio", "micro-reto", "ruta-estudio", "solucionarios", "boveda", "caza-errores", "clases"];
  const navTabLinks = document.querySelectorAll(".nav-tab-link");

  function switchTabImmediate(targetId, scrollToTop = true) {
    const activeTab = allSectionIds.includes(targetId) ? targetId : "inicio";
    const visibleSections = activeTab === "inicio"
      ? ["inicio", "boveda"]
      : [activeTab];

    allSectionIds.forEach(id => {
      const sec = document.getElementById(id);
      if (!sec) return;
      if (visibleSections.includes(id)) {
        sec.classList.remove("hidden");
        sec.style.display = "";
      } else {
        sec.classList.add("hidden");
        sec.style.display = "none";
      }
    });

    navTabLinks.forEach(link => {
      const linkTab = link.getAttribute("data-tab-link") || (link.getAttribute("href") || "").replace(/^#/, "");
      const isSelected = linkTab === activeTab;
      link.classList.toggle("active", isSelected);
      if (isSelected) {
        link.classList.add("text-white", "font-semibold");
      } else {
        link.classList.remove("text-white", "font-semibold");
      }
    });

    if (activeTab === "micro-reto") {
      if (typeof renderChallenge === "function") {
        const c = document.getElementById("challenge-container");
        if (c && c.innerHTML.trim() === "" && Array.isArray(activeChallenges) && activeChallenges.length > 0) {
          renderChallenge();
        }
      }
      if (typeof loadLeaderboardTop15 === "function") {
        loadLeaderboardTop15();
      }
    }

    if (scrollToTop) {
      window.scrollTo(0, 0);
    }
  }

  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    const href = anchor.getAttribute("href");
    const targetId = href ? href.slice(1) : "";
    if (allSectionIds.includes(targetId)) {
      anchor.addEventListener("click", (e) => {
        e.preventDefault();
        if (mobileMenu) mobileMenu.classList.add("hidden");
        try {
          history.replaceState(null, "", targetId === "inicio" ? window.location.pathname : `#${targetId}`);
        } catch (_) {}
        switchTabImmediate(targetId, true);
      });
    }
  });

  const startHash = (window.location.hash || "").replace(/^#/, "");
  switchTabImmediate(allSectionIds.includes(startHash) ? startHash : "inicio", false);

  updateRankHUD();
  initMicroChallenges();
  initCourseExplorer();
  initSolucionariosAndVault();
  initErrorHunt();
  initSolvedDoubts();
  initDynamic2HSync();
  renderMath();
});

function normalizeInlineMathText(rawText) {
  let str = sanitizePreuTypography(rawText);
  if (!str) return "";

  const parts = str.split(/(\$\$[\s\S]*?\$\$|\$(?!\$)[^\n$]*?\$)/g);

  const normalized = parts.map(part => {
    if (!part) return "";
    if (part.startsWith("$")) return part;

    let out = part;

    // 1. Envuelve comandos LaTeX sueltos que la IA olvidó encerrar entre $...$
    out = out.replace(/\\(?:frac|dfrac|tfrac|sqrt|vec|overline)\s*\{[^{}]*\}(?:\s*\{[^{}]*\})?/g, m => `$${m.trim()}$`);
    out = out.replace(/\\(?:theta|alpha|beta|gamma|delta|Delta|pi|sigma|omega|Omega|mu|lambda|rho|phi|psi|varepsilon|infty)(?![a-zA-Z])/g, m => `$${m}$`);

    // 2. Envuelve expresiones con operadores binarios LaTeX sin delimitadores
    out = out.replace(
      /(?:[A-Za-z0-9_]+(?:\s*\^\s*\{?[^\s,.;:()]+\}?)?\s*(?:\\times|\\cdot|\\div|\\pm|\\mp|\\leq|\\geq|\\neq|\\approx|\\rightarrow|\\Rightarrow)\s*)+[A-Za-z0-9_]+(?:\s*=\s*[A-Za-z0-9_\-+*/^().\\]+)?/g,
      m => `$${m.trim()}$`
    );

    // 3. Reemplaza comandos sueltos remanentes y espaciadores LaTeX fuera de $...$
    out = out.replace(/\\times(?![a-zA-Z])/g, " × ");
    out = out.replace(/\\cdotp?(?![a-zA-Z])/g, " · ");
    out = out.replace(/\\div(?![a-zA-Z])/g, " ÷ ");
    out = out.replace(/\\pm(?![a-zA-Z])/g, " ± ");
    out = out.replace(/\\leq(?![a-zA-Z])/g, " ≤ ");
    out = out.replace(/\\geq(?![a-zA-Z])/g, " ≥ ");
    out = out.replace(/\\neq(?![a-zA-Z])/g, " ≠ ");
    out = out.replace(/\\approx(?![a-zA-Z])/g, " ≈ ");
    out = out.replace(/\\(?:,|;|:|quad|qquad|\s)/g, " ");
    return out;
  }).join("");

  return escapeUnsafeHtmlAngles(sanitizePreuTypography(normalized));
}

function renderMath(target = document.body) {
  if (window.renderMathInElement) {
    renderMathInElement(target, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "$", right: "$", display: false }
      ],
      throwOnError: false
    });
  }
}

function setupLinks() {
  if (CONFIG.tiktokUrl && CONFIG.tiktokUrl.trim() !== "") {
    document.querySelectorAll("[data-tiktok-link]").forEach(el => el.setAttribute("href", CONFIG.tiktokUrl));
  }
  if (CONFIG.youtubeUrl) {
    document.querySelectorAll("[data-youtube-link]").forEach(el => el.setAttribute("href", CONFIG.youtubeUrl));
  }
  if (CONFIG.facebookUrl) {
    document.querySelectorAll("[data-facebook-link]").forEach(el => el.setAttribute("href", CONFIG.facebookUrl));
  }
  if (CONFIG.driveFolders.escritosDeProject) {
    document.querySelectorAll("[data-escritos-link]").forEach(el => el.setAttribute("href", CONFIG.driveFolders.escritosDeProject));
  }
  if (CONFIG.driveFolders.cepreuni2027I) {
    document.querySelectorAll("[data-cepreuni-link]").forEach(el => el.setAttribute("href", CONFIG.driveFolders.cepreuni2027I));
  }
  if (CONFIG.driveFolders.preSanMarcos2026II) {
    document.querySelectorAll("[data-presm-link]").forEach(el => el.setAttribute("href", CONFIG.driveFolders.preSanMarcos2026II));
  }
  if (CONFIG.driveFolders.cepreVillarreal) {
    document.querySelectorAll("[data-ceprevi-link]").forEach(el => el.setAttribute("href", CONFIG.driveFolders.cepreVillarreal));
  }
}

function getPeruDateParts() {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Lima",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  });
  const parts = formatter.formatToParts(new Date());
  const year = parseInt(parts.find(p => p.type === "year").value, 10);
  const month = parseInt(parts.find(p => p.type === "month").value, 10);
  const day = parseInt(parts.find(p => p.type === "day").value, 10);
  return { year, month, day };
}

function getDailyIndex(totalItems, offset = 0) {
  if (!totalItems || totalItems <= 0) return 0;
  const { year, month, day } = getPeruDateParts();
  const daysSinceEpoch = Math.floor(Date.UTC(year, month - 1, day) / 86400000);
  return ((daysSinceEpoch + offset) % totalItems + totalItems) % totalItems;
}

function getFormattedToday() {
  return new Date().toLocaleDateString("es-PE", {
    timeZone: "America/Lima",
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

// ==========================================
// MÓDULO: MICRO-RETOS
// ==========================================
let currentChallengeIdx = 0;
let activeChallenges = [...MICRO_CHALLENGES];
const CUSTOM_CHALLENGES_KEY = "tioproject_custom_retos_v1";

async function initMicroChallenges() {
  initChallengeEditor();

  const dailyBadge = document.getElementById("challenge-daily-badge");
  if (dailyBadge) dailyBadge.textContent = `Bloque 2h • ${getFormattedToday()}`;

  const savedCustom = localStorage.getItem(CUSTOM_CHALLENGES_KEY);
  if (savedCustom) {
    try {
      const parsed = JSON.parse(savedCustom);
      if (Array.isArray(parsed) && parsed.length > 0) {
        activeChallenges = parsed;
        currentChallengeIdx = 0;
        renderChallenge();
        return;
      }
    } catch (e) {}
  }

  // 1. Pintado inmediato (0 ms) desde caché dinámica para evitar el destello con el JSON estático
  const cached2H = readCachedDynamic2H();
  const cachedNorm = normalizeDynamic2HPayload(cached2H);
  let renderedQuestion = null;

  if (cachedNorm && cachedNorm.retoNorm) {
    activeChallenges = [cachedNorm.retoNorm, ...EMBEDDED_FALLBACK.retos];
    currentChallengeIdx = 0;
    renderedQuestion = cachedNorm.retoNorm.question;
    if (dailyBadge && cachedNorm.updatedAt) {
      dailyBadge.textContent = `Bloque 2h • Act. ${format2HTime(cachedNorm.updatedAt)}`;
    }
    renderChallenge();
  } else {
    renderLoadingPlaceholder("challenge-container", "Sincronizando reto activo de 2 horas...");
  }

  // 2. Verificación en segundo plano contra ?action=dinamico
  const liveRaw = await fetchDynamicContent2H(false);
  const liveNorm = normalizeDynamic2HPayload(liveRaw);
  if (liveNorm && liveNorm.retoNorm) {
    const hasChanged = renderedQuestion !== liveNorm.retoNorm.question;
    activeChallenges = [liveNorm.retoNorm, ...EMBEDDED_FALLBACK.retos];
    currentChallengeIdx = 0;
    if (dailyBadge && liveNorm.updatedAt) {
      dailyBadge.textContent = `Bloque 2h • Act. ${format2HTime(liveNorm.updatedAt)}`;
    }
    if (hasChanged) {
      renderChallenge();
    }
    return;
  }

  // Si ya había caché dinámica pintada y falló la red, conservarla sin bajar al estático
  if (renderedQuestion) return;

  // 3. Respaldo estático (data/retos.json) solo si no hay contenido dinámico disponible
  let staticRetos = [...EMBEDDED_FALLBACK.retos];
  try {
    const res = await fetch("data/retos.json");
    if (res.ok) {
      const jsonRetos = await res.json();
      if (Array.isArray(jsonRetos) && jsonRetos.length > 0) {
        staticRetos = jsonRetos;
      }
    }
  } catch (e) {
    console.warn("Usando retos embebidos de respaldo:", e);
  }

  const { ordered } = pickNextUnseenStatic(staticRetos, SEEN_STATIC_KEYS.retos);
  activeChallenges = ordered.length > 0 ? ordered : staticRetos;
  currentChallengeIdx = 0;
  if (dailyBadge) dailyBadge.textContent = `Respaldo Base • ${getFormattedToday()}`;
  renderChallenge();
}

function initChallengeEditor() {
  const modal = document.getElementById("challenge-editor-modal");
  const openBtn = document.getElementById("open-editor-btn");
  const closeBtn = document.getElementById("close-editor-btn");
  const authBox = document.getElementById("editor-auth-box");
  const formBox = document.getElementById("editor-form-box");
  const pinInput = document.getElementById("editor-pin-input");
  const loginBtn = document.getElementById("editor-login-btn");
  const authError = document.getElementById("editor-auth-error");
  const selectEl = document.getElementById("editor-question-select");
  const addBtn = document.getElementById("editor-add-question-btn");
  const saveBtn = document.getElementById("editor-save-btn");
  const exportBtn = document.getElementById("editor-export-json-btn");
  const resetBtn = document.getElementById("editor-reset-btn");

  if (!modal || !openBtn) return;

  let editingIdx = 0;

  const populateSelect = () => {
    if (!selectEl) return;
    selectEl.innerHTML = activeChallenges.map((c, i) => `<option value="${i}">Reto ${i + 1}: ${c.tag}</option>`).join("");
    selectEl.value = String(Math.min(editingIdx, activeChallenges.length - 1));
  };

  const loadFormFromIndex = (idx) => {
    editingIdx = Math.max(0, Math.min(idx, activeChallenges.length - 1));
    const item = activeChallenges[editingIdx];
    document.getElementById("edit-tag").value = item.tag || "";
    document.getElementById("edit-question").value = item.question || "";
    document.getElementById("edit-opt-a").value = item.options?.[0]?.text || "";
    document.getElementById("edit-opt-b").value = item.options?.[1]?.text || "";
    document.getElementById("edit-opt-c").value = item.options?.[2]?.text || "";
    document.getElementById("edit-correct").value = item.correct || "A";
    document.getElementById("edit-explanation").value = item.explanation || "";
  };

  openBtn.addEventListener("click", () => {
    modal.classList.remove("hidden");
    authError?.classList.add("hidden");
    populateSelect();
    loadFormFromIndex(currentChallengeIdx);
  });

  closeBtn?.addEventListener("click", () => modal.classList.add("hidden"));

  loginBtn?.addEventListener("click", () => {
    if ((pinInput?.value || "").trim() === CONFIG.editorPin) {
      authBox?.classList.add("hidden");
      formBox?.classList.remove("hidden");
      authError?.classList.add("hidden");
    } else {
      authError?.classList.remove("hidden");
    }
  });

  selectEl?.addEventListener("change", (e) => {
    loadFormFromIndex(parseInt(e.target.value, 10) || 0);
  });

  addBtn?.addEventListener("click", () => {
    activeChallenges.push({
      tag: "NUEVO RETO • CIENCIAS",
      question: "Escribe aquí tu nueva pregunta con LaTeX ($...$)",
      options: [
        { id: "A", text: "Alternativa A" },
        { id: "B", text: "Alternativa B" },
        { id: "C", text: "Alternativa C" }
      ],
      correct: "A",
      explanation: "Escribe aquí la explicación paso a paso."
    });
    editingIdx = activeChallenges.length - 1;
    populateSelect();
    loadFormFromIndex(editingIdx);
  });

  saveBtn?.addEventListener("click", () => {
    activeChallenges[editingIdx] = {
      tag: document.getElementById("edit-tag").value.trim() || "RETO",
      question: document.getElementById("edit-question").value.trim(),
      options: [
        { id: "A", text: document.getElementById("edit-opt-a").value.trim() },
        { id: "B", text: document.getElementById("edit-opt-b").value.trim() },
        { id: "C", text: document.getElementById("edit-opt-c").value.trim() }
      ],
      correct: document.getElementById("edit-correct").value,
      explanation: document.getElementById("edit-explanation").value.trim()
    };
    localStorage.setItem(CUSTOM_CHALLENGES_KEY, JSON.stringify(activeChallenges));
    currentChallengeIdx = editingIdx;
    renderChallenge();
    modal.classList.add("hidden");
  });

  exportBtn?.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(activeChallenges, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "retos.json";
    a.click();
    URL.revokeObjectURL(url);
  });

  resetBtn?.addEventListener("click", () => {
    localStorage.removeItem(CUSTOM_CHALLENGES_KEY);
    activeChallenges = [...MICRO_CHALLENGES];
    currentChallengeIdx = 0;
    populateSelect();
    loadFormFromIndex(0);
    renderChallenge();
  });
}

function renderChallenge() {
  const container = document.getElementById("challenge-container");
  const counter = document.getElementById("challenge-counter");
  if (!container) return;

  const ch = activeChallenges[currentChallengeIdx];
  if (counter) counter.textContent = "Reto del Día";

  const rankState = loadRankState();
  const lockKey = getChallengeLockKey(ch, currentChallengeIdx);
  const existingRecord = rankState.answeredRetos[lockKey] || null;

  container.innerHTML = `
    <div class="flex items-center justify-between gap-2 mb-4">
      <span class="px-2.5 py-1 rounded bg-obsidian-800 border border-obsidian-700 font-mono text-xs text-silver-300">${ch.tag}</span>
      <span class="font-mono text-xs ${existingRecord ? "text-amber-300" : "text-silver-500"}">
        ${existingRecord ? "🔒 Respondido (1 intento)" : "+10 pts acierto / -5 pts fallo"}
      </span>
    </div>
    <p class="text-base sm:text-lg font-medium text-white leading-relaxed mb-6">${normalizeInlineMathText(ch.question)}</p>
    <div class="space-y-3" id="challenge-options">
      ${ch.options.map(opt => `
        <button data-opt="${opt.id}" class="challenge-opt w-full text-left p-4 rounded-xl border border-obsidian-700 bg-obsidian-950/70 hover:border-silver-400 transition flex items-center gap-3.5">
          <span class="w-7 h-7 rounded-lg bg-obsidian-800 border border-obsidian-700 flex items-center justify-center font-mono text-xs font-bold text-silver-200 shrink-0">
            ${opt.id}
          </span>
          <span class="text-sm text-silver-200">${normalizeInlineMathText(opt.text)}</span>
        </button>
      `).join("")}
    </div>
    <div id="challenge-feedback" class="hidden mt-6 p-4 rounded-xl border text-sm leading-relaxed"></div>
  `;

  renderMath(container);

  const buttons = container.querySelectorAll(".challenge-opt");
  const feedbackEl = document.getElementById("challenge-feedback");

  const lockChallengeUI = (chosen, record, fromStorage = false) => {
    const isCorrect = chosen === ch.correct;
    buttons.forEach(b => {
      b.disabled = true;
      const optId = b.getAttribute("data-opt");
      b.classList.remove("hover:border-silver-400");
      b.classList.add("cursor-not-allowed");
      if (optId === ch.correct) {
        b.classList.add("border-emerald-500", "bg-emerald-950/30");
      } else if (optId === chosen && !isCorrect) {
        b.classList.add("border-rose-500", "bg-rose-950/30");
      } else {
        b.classList.add("opacity-50");
      }
    });

    const ptsBadge = isCorrect
      ? `<span class="inline-block ml-2 px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 font-mono text-xs text-emerald-300">+10 pts</span>`
      : `<span class="inline-block ml-2 px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 font-mono text-xs text-rose-300">-5 pts • Racha reiniciada</span>`;

    const lockNote = fromStorage
      ? `<p class="mt-2 font-mono text-[11px] text-silver-400">🔒 Ya completaste este reto. Espera la siguiente rotación de 2 horas para sumar más puntos.</p>`
      : "";

    const cleanExplanation = normalizeInlineMathText(ch.explanation);

    feedbackEl.classList.remove("hidden");
    if (isCorrect) {
      feedbackEl.className = "mt-6 p-4 rounded-xl border border-emerald-500/40 bg-emerald-950/25 text-emerald-100 text-sm leading-relaxed";
      feedbackEl.innerHTML = `<p class="font-bold text-emerald-300 mb-1">✓ ¡Excelente criterio! No caíste en la trampa.${ptsBadge}</p><p>${cleanExplanation}</p>${lockNote}`;
    } else {
      feedbackEl.className = "mt-6 p-4 rounded-xl border border-rose-500/40 bg-rose-950/25 text-rose-100 text-sm leading-relaxed";
      feedbackEl.innerHTML = `<p class="font-bold text-rose-300 mb-1">✕ ¡Cuidado! Caíste en la trampa clásica.${ptsBadge}</p><p>${cleanExplanation}</p>${lockNote}`;
    }
    renderMath(feedbackEl);
  };

  if (existingRecord) {
    lockChallengeUI(existingRecord.chosen, existingRecord, true);
    return;
  }

  buttons.forEach(btn => {
    btn.addEventListener("click", () => {
      const chosen = btn.getAttribute("data-opt");
      const result = recordChallengeAttempt(ch, currentChallengeIdx, chosen);
      lockChallengeUI(result.record.chosen, result.record, result.alreadyAnswered);
    });
  });
}

// ==========================================
// MÓDULO: CURSOS Y TEMARIO
// ==========================================
function buildCourseTopics(prefix, list) {
  const nodes = {};
  list.forEach((title, idx) => {
    const id = `${prefix}${idx + 1}`;
    const numStr = String(idx + 1).padStart(2, "0");
    nodes[id] = {
      id,
      title: `${numStr}. ${title}`,
      badge: idx === 0 ? "FUNDAMENTO" : idx < 4 ? "BASE DEL CURSO" : "TEMA DE EXAMEN",
      weight: idx % 2 === 0 ? "Frecuente en UNI / UNMSM" : "Enfoque DECO y Admisión",
      prereq: idx === 0 ? "Base previa del nivel" : `${String(idx).padStart(2, "0")}. ${list[idx - 1]}`,
      desc: `Tema #${idx + 1} del temario de ${title}. Domina los fundamentos teóricos, deducciones clave y ejercicios graduados antes de avanzar al siguiente tema.`,
      escritosLabel: "Buscar en Los Escritos de Project",
      solucionarioLabel: "Ver Solucionarios CEPREUNI / PRE SM"
    };
  });
  return nodes;
}

function buildLinearMermaid(prefix, list) {
  const total = list.length;
  const numPhases = 4;
  const chunkSize = Math.ceil(total / numPhases);
  const phaseNames = ["Bloque I: Base", "Bloque II: Desarrollo", "Bloque III: Intermedio", "Bloque IV: Avanzado"];
  const lines = [
    "flowchart LR",
    "  classDef phase fill:#131317,stroke:#71717A,stroke-width:1.5px,color:#F4F4F6,rx:8,ry:8;"
  ];

  const phases = [];
  for (let p = 0; p < numPhases; p++) {
    const startIdx = p * chunkSize;
    if (startIdx >= total) break;
    const endIdx = Math.min(total - 1, (p + 1) * chunkSize - 1);
    const sNum = String(startIdx + 1).padStart(2, "0");
    const eNum = String(endIdx + 1).padStart(2, "0");
    const firstTopic = list[startIdx].split(":")[0].split("-")[0].trim();
    const phaseId = `${prefix}_B${p + 1}`;
    const label = `${phaseNames[p]}<br/>Temas ${sNum} al ${eNum}<br/>(${firstTopic}...)`;
    lines.push(`  ${phaseId}["${label}"]:::phase`);
    phases.push({ id: phaseId, firstTopicId: `${prefix}${startIdx + 1}` });
  }

  for (let j = 0; j < phases.length - 1; j++) {
    lines.push(`  ${phases[j].id} --> ${phases[j + 1].id}`);
  }
  return { graph: lines.join("\n"), phases };
}

const ALGEBRA_LIST = [
  "Potenciación y Radicación", "El Polinomio", "Productos Notables", "División de Polinomios",
  "Divisibilidad entre Polinomios", "Factorización de Polinomios", "Máximo Común Divisor - Mínimo Común Múltiplo",
  "Factorial - Análisis Combinatorio", "Racionalización", "Conjunto de los Números Complejos",
  "Teoría Elemental de las Ecuaciones", "Matrices y Determinantes", "Sistemas de Ecuaciones",
  "Desigualdades e Inecuaciones", "Programación Lineal", "Relaciones y Funciones",
  "Logaritmación", "Sucesiones y Series", "Progresiones"
];

const ARITMETICA_LIST = [
  "Razones - Proporciones", "Regla del Tanto por Ciento", "Magnitudes Proporcionales", "Regla de Tres",
  "Promedios o Medias", "Regla de Mezcla", "Regla de Interés", "Lógica Proposicional",
  "Teoría de Conjuntos", "Teoría de la Numeración", "Cuatro Operaciones en los Naturales",
  "Sucesiones - Series", "Teoría de la Divisibilidad", "Estudio de los Divisores Positivos de un Número",
  "Máximo Común Divisor - Mínimo Común Múltiplo", "El Conjunto de los Números Racionales",
  "Estadística", "Análisis Combinatorio", "Teoría de Probabilidades"
];

const TRIGONOMETRIA_LIST = [
  "Ángulo Trigonométrico - Sistema de Medición Angular", "Longitud de Arco de Circunferencia",
  "Razones Trigonométricas de Ángulos Agudos", "Ángulos Verticales - Horizontales",
  "Ángulos en Posición Estándar", "Reducción al Primer Cuadrante", "Circunferencia Trigonométrica",
  "Identidades Trigonométricas", "Identidades de los Arcos Compuestos", "Identidades de los Arcos Múltiples",
  "Identidades para Transformaciones Trigonométricas", "Funciones Trigonométricas",
  "Funciones Trigonométricas Inversas", "Ecuaciones Trigonométricas",
  "Resolución de Figuras Geométricas", "Geometría Analítica",
  "La Recta - Circunferencia - Parábola", "Elipse - Hipérbola"
];

const GEOMETRIA_PLANA_LIST = [
  "Representación Geométrica: Segmentos - Ángulos", "Triángulo", "Líneas Notables asociadas al Triángulo",
  "Congruencia de Triángulos", "Criterios para hacer trazos auxiliares en Triángulos",
  "Polígono", "Cuadrilátero", "Circunferencia", "Posiciones Relativas entre dos Circunferencias",
  "Posiciones Relativas entre un Polígono y una Circunferencia", "Puntos Notables",
  "Proporcionalidad de Segmentos", "Semejanza de Triángulos",
  "Relaciones Métricas en la Circunferencia", "Relaciones Métricas en el Triángulo Rectángulo",
  "Relaciones Métricas en Triángulos Oblicuángulos", "Relaciones Métricas en Cuadriláteros",
  "Áreas de Regiones Triangulares", "Áreas de Regiones Cuadrangulares", "Área del Círculo y sus Partes"
];

const GEOMETRIA_ESPACIO_LIST = [
  "Estereometría: Rectas y Planos", "Ángulo Diedro", "Ángulo Triedro", "Poliedros",
  "Poliedros Regulares", "Prisma", "Pirámide", "Cilindro Circular Recto",
  "Cono Circular Recto", "Esfera, Superficie Esférica y sus Partes"
];

const FISICA_LIST = [
  "Análisis Dimensional", "Análisis Vectorial", "Cinemática", "Estática", "Dinámica",
  "Trabajo Mecánico - Potencia", "Energía Mecánica", "Cantidad de Movimiento",
  "Gravitación Universal", "Movimiento Armónico Simple", "Mecánica de Fluidos",
  "Temperatura - Dilatación - Calorimetría", "Electrostática - Capacitancia Eléctrica",
  "Electrodinámica - Circuitos Eléctricos", "Magnetismo - Electromagnetismo",
  "Ondas Mecánicas - Sonido", "Ondas Electromagnéticas", "Óptica - Óptica Física",
  "Física Moderna - Relatividad"
];

const QUIMICA_LIST = [
  "Materia y Energía", "Estructura Atómica Actual", "Química Nuclear", "Teorías y Modelos Atómicos",
  "Números Cuánticos - Configuración Electrónica", "Tabla Periódica", "Enlaces Químicos",
  "Geometría y Fuerzas Intermoleculares", "Formulación y Nomenclatura Inorgánica",
  "Unidades Químicas de Masa", "Densidad, Presión y Temperatura", "Estados Sólido y Líquido",
  "Fundamentos Básicos del Comportamiento de los Gases", "Mezclas de Gases",
  "Reacciones Químicas", "Estequiometría de las Reacciones Químicas", "Sistemas Dispersos",
  "Cinética y Equilibrio Químico", "Ácidos y Bases", "Electroquímica",
  "Petróleo y los Hidrocarburos", "Compuestos Orgánicos Oxigenados",
  "Compuestos Orgánicos Nitrogenados", "Contaminación Ambiental"
];

const COURSES = {
  algebra: { name: "Álgebra", prefix: "ALG", mermaidData: buildLinearMermaid("ALG", ALGEBRA_LIST), nodes: buildCourseTopics("ALG", ALGEBRA_LIST) },
  aritmetica: { name: "Aritmética", prefix: "ARI", mermaidData: buildLinearMermaid("ARI", ARITMETICA_LIST), nodes: buildCourseTopics("ARI", ARITMETICA_LIST) },
  trigonometria: { name: "Trigonometría", prefix: "TRI", mermaidData: buildLinearMermaid("TRI", TRIGONOMETRIA_LIST), nodes: buildCourseTopics("TRI", TRIGONOMETRIA_LIST) },
  geometria_plana: { name: "Geometría Plana", prefix: "GPL", mermaidData: buildLinearMermaid("GPL", GEOMETRIA_PLANA_LIST), nodes: buildCourseTopics("GPL", GEOMETRIA_PLANA_LIST) },
  geometria_espacio: { name: "Geometría del Espacio", prefix: "GES", mermaidData: buildLinearMermaid("GES", GEOMETRIA_ESPACIO_LIST), nodes: buildCourseTopics("GES", GEOMETRIA_ESPACIO_LIST) },
  fisica: { name: "Física", prefix: "FIS", mermaidData: buildLinearMermaid("FIS", FISICA_LIST), nodes: buildCourseTopics("FIS", FISICA_LIST) },
  quimica: { name: "Química", prefix: "QUI", mermaidData: buildLinearMermaid("QUI", QUIMICA_LIST), nodes: buildCourseTopics("QUI", QUIMICA_LIST) }
};

let currentCourse = "algebra";
let selectedNodeId = "ALG1";

function getCompletedNodes() {
  try {
    return JSON.parse(localStorage.getItem(COMPLETED_TOPICS_KEY) || "[]");
  } catch {
    return [];
  }
}

function toggleNodeComplete(nodeId) {
  const completed = getCompletedNodes();
  const idx = completed.indexOf(nodeId);
  if (idx >= 0) {
    completed.splice(idx, 1);
  } else {
    completed.push(nodeId);
    awardTopicMasteryPoints(nodeId);
  }
  localStorage.setItem(COMPLETED_TOPICS_KEY, JSON.stringify(completed));
  scheduleCloudSync();
  updateProgressUI();
  renderTopicList(currentCourse);
  renderNodeInspector(currentCourse, nodeId);
}

function updateProgressUI() {
  const completed = getCompletedNodes();
  const allNodeIds = Object.values(COURSES).flatMap(c => Object.keys(c.nodes));
  const total = allNodeIds.length;
  const count = completed.filter(id => allNodeIds.includes(id)).length;
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;

  const textEl = document.getElementById("roadmap-progress-text");
  const barEl = document.getElementById("roadmap-progress-bar");
  if (textEl) textEl.textContent = `${count} de ${total} temas dominados`;
  if (barEl) barEl.style.width = `${pct}%`;
}

function initCourseExplorer() {
  if (window.mermaid) {
    mermaid.initialize({ startOnLoad: false, theme: "dark", securityLevel: "loose", flowchart: { curve: "basis", padding: 12 } });
  }

  const tabs = document.querySelectorAll(".roadmap-tab");
  tabs.forEach(tab => {
    tab.addEventListener("click", () => {
      tabs.forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      currentCourse = tab.getAttribute("data-course");
      const firstNode = Object.keys(COURSES[currentCourse].nodes)[0];
      selectedNodeId = firstNode;

      const labelEl = document.getElementById("current-course-label");
      if (labelEl) labelEl.textContent = `CURSO: ${COURSES[currentCourse].name.toUpperCase()}`;

      renderTopicList(currentCourse);
      renderNodeInspector(currentCourse, firstNode);
    });
  });

  updateProgressUI();
  renderTopicList(currentCourse);
  renderNodeInspector(currentCourse, selectedNodeId);
}

function renderTopicList(courseKey) {
  const listEl = document.getElementById("course-topic-list");
  const countEl = document.getElementById("course-topic-count");
  if (!listEl) return;

  const course = COURSES[courseKey];
  const entries = Object.values(course.nodes);
  const completed = getCompletedNodes();

  if (countEl) countEl.textContent = `${entries.length} temas`;

  listEl.innerHTML = entries.map(item => {
    const isSelected = item.id === selectedNodeId;
    const isDone = completed.includes(item.id);
    return `
      <button data-topic-id="${item.id}" class="topic-item-btn text-left px-3 py-2 rounded-lg border text-xs transition flex items-center justify-between gap-2 ${
        isSelected
          ? "bg-white text-obsidian-950 border-white font-bold"
          : isDone
          ? "bg-emerald-950/30 border-emerald-700/60 text-emerald-200 hover:border-emerald-400"
          : "bg-obsidian-950/70 border-obsidian-800 text-silver-300 hover:border-silver-500 hover:text-white"
      }">
        <span class="truncate">${item.title}</span>
        ${isDone ? `<span class="shrink-0 font-mono text-[10px]">✓</span>` : ""}
      </button>
    `;
  }).join("");

  listEl.querySelectorAll(".topic-item-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      selectedNodeId = btn.getAttribute("data-topic-id");
      renderTopicList(courseKey);
      renderNodeInspector(courseKey, selectedNodeId);
    });
  });
}

function renderNodeInspector(courseKey, nodeId) {
  const inspector = document.getElementById("node-inspector");
  if (!inspector) return;

  const course = COURSES[courseKey];
  const node = course.nodes[nodeId];
  if (!node) return;

  const isDone = getCompletedNodes().includes(nodeId);
  const waMsg = encodeURIComponent(`Hola TioProject, quisiera orientación o material sobre "${course.name} - ${node.title}".`);
  const escritosUrl = CONFIG.driveFolders.escritosDeProject || "https://drive.google.com/drive/u/0/folders/1tmkMRWUrau6S8K9vbPQDmPHvncbUigza";

  inspector.innerHTML = `
    <div class="flex items-center justify-between gap-2 mb-3">
      <span class="px-2.5 py-1 rounded bg-obsidian-800 border border-obsidian-700 font-mono text-[11px] text-silver-300">${course.name.toUpperCase()} • ${node.badge}</span>
      <span class="font-mono text-xs text-silver-400">${node.weight}</span>
    </div>
    <h3 class="text-xl font-bold text-white leading-snug">${node.title}</h3>
    <p class="text-xs font-mono text-silver-400 mt-2">Eslabón previo: <span class="text-silver-200">${node.prereq}</span></p>
    <p class="text-sm text-silver-300 mt-4 leading-relaxed">${node.desc}</p>

    <div class="mt-6 space-y-2.5">
      <a href="${escritosUrl}" target="_blank" rel="noopener noreferrer" class="w-full flex items-center justify-between p-3.5 rounded-xl bg-obsidian-950 border border-obsidian-700 hover:border-white transition group">
        <div class="flex items-center gap-3">
          <i data-lucide="book-marked" class="w-4 h-4 text-silver-300"></i>
          <div>
            <p class="text-xs font-mono text-silver-400">LOS ESCRITOS DE PROJECT</p>
            <p class="text-sm font-semibold text-white">Abrir Resúmenes del TioProject</p>
          </div>
        </div>
        <i data-lucide="arrow-up-right" class="w-4 h-4 text-silver-400 group-hover:text-white"></i>
      </a>

      <a href="https://wa.me/${CONFIG.whatsappNumber}?text=${waMsg}" target="_blank" rel="noopener noreferrer" class="w-full flex items-center justify-between p-3.5 rounded-xl bg-obsidian-950 border border-obsidian-700 hover:border-white transition group">
        <div class="flex items-center gap-3">
          <i data-lucide="message-circle" class="w-4 h-4 text-silver-300"></i>
          <div>
            <p class="text-xs font-mono text-silver-400">CONSULTA DIRECTA</p>
            <p class="text-sm font-semibold text-white">Pedir guía o clase de este tema</p>
          </div>
        </div>
        <i data-lucide="arrow-up-right" class="w-4 h-4 text-silver-400 group-hover:text-white"></i>
      </a>
    </div>

    <div class="mt-6 pt-5 border-t border-obsidian-800">
      <button id="toggle-complete-btn" class="w-full py-3 px-4 rounded-xl font-semibold text-xs font-mono uppercase tracking-wider transition flex items-center justify-center gap-2 ${
        isDone
          ? "bg-emerald-500/20 border border-emerald-500/50 text-emerald-200 hover:bg-emerald-500/30"
          : "bg-white text-obsidian-950 hover:bg-silver-200"
      }">
        <i data-lucide="${isDone ? "check-circle-2" : "circle"}" class="w-4 h-4"></i>
        <span>${isDone ? "Tema Dominado (Clic para desmarcar)" : "Marcar tema como dominado"}</span>
      </button>
    </div>
  `;

  if (window.lucide) lucide.createIcons();
  document.getElementById("toggle-complete-btn")?.addEventListener("click", () => toggleNodeComplete(nodeId));
}

// ==========================================
// MÓDULO: SOLUCIONARIOS EN VIVO + BÓVEDA
// ==========================================
let allMaterials = [];

async function initSolucionariosAndVault() {
  if (CONFIG.googleAppsScriptUrl && CONFIG.googleAppsScriptUrl.trim() !== "") {
    try {
      const sep = CONFIG.googleAppsScriptUrl.includes("?") ? "&" : "?";
      const liveRes = await fetch(`${CONFIG.googleAppsScriptUrl}${sep}_t=${Date.now()}`, {
        method: "GET",
        redirect: "follow",
        cache: "no-store"
      });
      if (!liveRes.ok) throw new Error(`HTTP ${liveRes.status}`);
      const liveData = await liveRes.json();
      if (liveData.cepreuni && Array.isArray(liveData.cepreuni)) {
        renderFolderFeed("cepreuni-feed", liveData.cepreuni);
      }
      if (liveData.presm && Array.isArray(liveData.presm)) {
        renderFolderFeed("presm-feed", liveData.presm);
      }
      if (liveData.ceprevi && Array.isArray(liveData.ceprevi)) {
        renderFolderFeed("ceprevi-feed", liveData.ceprevi);
      }
      if (liveData.escritos && Array.isArray(liveData.escritos)) {
        allMaterials = liveData.escritos;
        if (!Array.isArray(allMaterials) || allMaterials.length === 0) allMaterials = EMBEDDED_FALLBACK.materiales;
        renderVault(allMaterials);
      }
      const badge = document.getElementById("solucionarios-sync-badge");
      if (badge) {
        badge.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-400"></span><span>Conectado en vivo a Google Drive</span>`;
      }
    } catch (err) {
      console.warn("No se pudo leer Google Apps Script aún, usando catálogo local:", err);
    }
  }

  if (allMaterials.length === 0) {
    try {
      const res = await fetch("data/materiales.json");
      allMaterials = await res.json();
    } catch (err) {
      console.error("Error cargando data/materiales.json:", err);
    }
  }

  if (!Array.isArray(allMaterials) || allMaterials.length === 0) allMaterials = EMBEDDED_FALLBACK.materiales;
  renderVault(allMaterials);

  const searchInput = document.getElementById("vault-search");
  const courseSelect = document.getElementById("vault-course-filter");
  const levelSelect = document.getElementById("vault-level-filter");

  const applyFilters = () => {
    const q = (searchInput?.value || "").toLowerCase().trim();
    const course = courseSelect?.value || "ALL";
    const level = levelSelect?.value || "ALL";

    const filtered = allMaterials.filter(item => {
      const title = String(item.titulo || item.name || "").toLowerCase();
      const desc = String(item.descripcion || "").toLowerCase();
      const itemCourse = String(item.curso || "Ciencias");
      const itemLevel = String(item.nivel || "Preuniversitario");

      const matchesQuery = title.includes(q) || desc.includes(q) || itemCourse.toLowerCase().includes(q);
      const matchesCourse = course === "ALL" || itemCourse === course;
      const matchesLevel = level === "ALL" || itemLevel === level;
      return matchesQuery && matchesCourse && matchesLevel;
    });

    renderVault(filtered);
  };

  searchInput?.addEventListener("input", applyFilters);
  courseSelect?.addEventListener("change", applyFilters);
  levelSelect?.addEventListener("change", applyFilters);
}

function renderFolderFeed(containerId, files) {
  const el = document.getElementById(containerId);
  if (!el || !files.length) return;
  el.innerHTML = files.slice(0, 5).map(f => `
    <a href="${f.url}" target="_blank" rel="noopener noreferrer" class="p-3 rounded-xl bg-obsidian-950 border border-obsidian-800 hover:border-silver-400 flex items-center justify-between gap-2 transition">
      <span class="truncate text-silver-200">${f.name}</span>
      <span class="shrink-0 text-[11px] text-silver-400">Abrir →</span>
    </a>
  `).join("");
}

function renderVault(items) {
  const grid = document.getElementById("vault-grid");
  if (!grid) return;

  if (items.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full text-center py-12 rounded-2xl border border-obsidian-700 bg-obsidian-900">
        <p class="text-silver-300 font-medium">No se encontraron separatas con ese filtro.</p>
        <p class="text-xs text-silver-500 mt-1">Revisa también la carpeta completa de Los Escritos de Project en Drive.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = items.map(item => {
    const title = item.titulo || item.name || "Material de Estudio";
    const desc = item.descripcion || "Documento disponible en la carpeta oficial de Los Escritos de Project.";
    const curso = item.curso || "Ciencias";
    const nivel = item.nivel || "Preuniversitario";
    const uni = item.universidad || "UNI / UNMSM";
    const url = item.url || CONFIG.driveFolders.escritosDeProject;

    return `
      <article class="rounded-2xl border border-obsidian-700 bg-obsidian-900 p-5 flex flex-col justify-between hover:border-silver-400 transition group">
        <div>
          <div class="flex items-center justify-between gap-2 mb-3">
            <span class="px-2.5 py-0.5 rounded bg-obsidian-800 border border-obsidian-700 font-mono text-[11px] font-semibold text-white">${curso}</span>
            <span class="font-mono text-[11px] text-silver-400">${nivel}</span>
          </div>
          <h4 class="text-base font-bold text-white group-hover:text-silver-200 transition">${title}</h4>
          <p class="text-xs text-silver-400 mt-2 leading-relaxed">${desc}</p>
        </div>

        <div class="mt-5 pt-4 border-t border-obsidian-800 flex items-center justify-between gap-3">
          <span class="font-mono text-[11px] text-silver-500">${uni}</span>
          <a href="${url}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white text-obsidian-950 font-bold text-xs hover:bg-silver-200 transition">
            <i data-lucide="folder-open" class="w-3.5 h-3.5"></i>
            <span>Abrir en Drive</span>
          </a>
        </div>
      </article>
    `;
  }).join("");

  if (window.lucide) lucide.createIcons();
}

// ==========================================
// MÓDULO: CLUB CAZA-ERRORES
// ==========================================
const DEFAULT_ERROR_CASES = [...EMBEDDED_FALLBACK.errores];
let activeErrorCases = [...DEFAULT_ERROR_CASES];
let currentErrorIdx = 0;

async function initErrorHunt() {
  const card = document.getElementById("error-hunt-card");
  if (!card) return;

  const errDailyBadge = document.getElementById("error-daily-badge");
  if (errDailyBadge) errDailyBadge.textContent = `Bloque 2h • ${getFormattedToday()}`;

  // 1. Pintado inmediato (0 ms) desde caché dinámica para evitar destello al hacer F5
  const cached2H = readCachedDynamic2H();
  const cachedNorm = normalizeDynamic2HPayload(cached2H);
  let renderedStatement = null;

  if (cachedNorm && cachedNorm.errorNorm) {
    activeErrorCases = [cachedNorm.errorNorm, ...EMBEDDED_FALLBACK.errores];
    currentErrorIdx = 0;
    renderedStatement = cachedNorm.errorNorm.statement;
    if (errDailyBadge && cachedNorm.updatedAt) {
      errDailyBadge.textContent = `Bloque 2h • ${format2HTime(cachedNorm.updatedAt)}`;
    }
    renderErrorHuntCard();
  } else {
    renderLoadingPlaceholder("error-hunt-card", "Sincronizando caso activo de 2 horas...");
  }

  // 2. Verificación en segundo plano contra ?action=dinamico
  const liveRaw = await fetchDynamicContent2H(false);
  const liveNorm = normalizeDynamic2HPayload(liveRaw);
  if (liveNorm && liveNorm.errorNorm) {
    const hasChanged = renderedStatement !== liveNorm.errorNorm.statement;
    activeErrorCases = [liveNorm.errorNorm, ...EMBEDDED_FALLBACK.errores];
    currentErrorIdx = 0;
    if (errDailyBadge && liveNorm.updatedAt) {
      errDailyBadge.textContent = `Bloque 2h • ${format2HTime(liveNorm.updatedAt)}`;
    }
    if (hasChanged) {
      renderErrorHuntCard();
    }
    return;
  }

  if (renderedStatement) return;

  // 3. Respaldo estático (data/errores.json) solo si no hay bloque dinámico
  let staticErrors = [...DEFAULT_ERROR_CASES];
  try {
    const res = await fetch("data/errores.json");
    if (res.ok) {
      const jsonErrors = await res.json();
      if (Array.isArray(jsonErrors) && jsonErrors.length > 0) {
        staticErrors = jsonErrors;
      }
    }
  } catch (e) {
    console.warn("Usando casos embebidos de respaldo para caza-errores:", e);
  }

  const { ordered: orderedErrors } = pickNextUnseenStatic(staticErrors, SEEN_STATIC_KEYS.errores);
  activeErrorCases = orderedErrors.length > 0 ? orderedErrors : staticErrors;
  currentErrorIdx = 0;
  if (errDailyBadge) errDailyBadge.textContent = `Respaldo • ${getFormattedToday()}`;
  renderErrorHuntCard();
}

function renderErrorHuntCard() {
  const card = document.getElementById("error-hunt-card");
  if (!card) return;

  const item = activeErrorCases[currentErrorIdx];
  const rankState = loadRankState();
  const lockKey = getErrorLockKey(item, currentErrorIdx);
  const existingRecord = rankState.answeredErrors[lockKey] || null;

  card.innerHTML = `
    <div class="pb-3 border-b border-obsidian-800 flex items-center justify-between gap-2">
      <div>
        <span class="font-mono text-xs text-silver-400">${item.tag}</span>
        <p class="text-sm text-silver-200 mt-1">${normalizeInlineMathText(item.statement)}</p>
      </div>
      <span class="font-mono text-[11px] ${existingRecord ? "text-amber-300" : "text-silver-400"} shrink-0">
        ${existingRecord ? "🔒 RESPONDIDO" : "+15 PTS / -5 PTS"}
      </span>
    </div>

    <div id="error-hunt-lines" class="space-y-2.5">
      ${item.lines.map(l => {
        const cleanStep = sanitizeErrorStepText(l.text);
        return `
          <button data-line="${l.num}" type="button" class="error-line w-full text-left p-3 rounded-xl border border-obsidian-700 bg-obsidian-950/60 hover:border-silver-400 transition flex items-start gap-3">
            <span class="font-mono text-xs text-silver-500 mt-0.5">L${l.num}</span>
            <span class="text-sm text-silver-200">${normalizeInlineMathText(cleanStep)}</span>
          </button>
        `;
      }).join("")}
    </div>

    <div id="error-hunt-feedback" class="hidden rounded-xl p-4 text-sm border"></div>
  `;

  renderMath(card);

  const lines = card.querySelectorAll(".error-line");
  const feedback = document.getElementById("error-hunt-feedback");

  const lockErrorHuntUI = (chosenLine, fromStorage = false) => {
    const isCorrect = chosenLine === item.errorLine;
    lines.forEach(b => {
      b.disabled = true;
      const bNum = parseInt(b.getAttribute("data-line"), 10);
      b.classList.remove("hover:border-silver-400", "border-emerald-500", "bg-emerald-950/25", "border-rose-500", "bg-rose-950/25");
      b.classList.add("cursor-not-allowed");
      if (bNum === item.errorLine) {
        b.classList.add("border-emerald-500", "bg-emerald-950/25");
      } else if (bNum === chosenLine && !isCorrect) {
        b.classList.add("border-rose-500", "bg-rose-950/25");
      } else {
        b.classList.add("opacity-55");
      }
    });

    const ptsBadge = isCorrect
      ? `<span class="inline-block ml-2 px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 font-mono text-xs text-emerald-300">+15 pts</span>`
      : `<span class="inline-block ml-2 px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 font-mono text-xs text-rose-300">-5 pts • Racha reiniciada</span>`;

    const lockNote = fromStorage
      ? `<p class="mt-2 font-mono text-[11px] text-silver-400">🔒 Caso bloqueado tras tu primer intento.</p>`
      : "";

    const cleanSuccessBody = normalizeInlineMathText(item.successBody);

    feedback.classList.remove("hidden");

    if (isCorrect) {
      feedback.className = "rounded-xl p-4 text-sm border border-emerald-500/40 bg-emerald-950/25 text-emerald-100 leading-relaxed";
      feedback.innerHTML = `
        <p class="font-bold text-emerald-300 mb-1">${item.successTitle}${ptsBadge}</p>
        <p>${cleanSuccessBody}</p>
        ${lockNote}
      `;
    } else {
      feedback.className = "rounded-xl p-4 text-sm border border-rose-500/40 bg-rose-950/25 text-rose-100 leading-relaxed";
      feedback.innerHTML = `
        <p class="font-bold text-rose-300 mb-1">✕ La Línea ${chosenLine} era válida. El error real estaba en la Línea ${item.errorLine}.${ptsBadge}</p>
        <p>${cleanSuccessBody}</p>
        ${lockNote}
      `;
    }
    renderMath(feedback);
  };

  if (existingRecord) {
    lockErrorHuntUI(existingRecord.chosen, true);
    return;
  }

  lines.forEach(lineBtn => {
    lineBtn.addEventListener("click", () => {
      const lineNum = parseInt(lineBtn.getAttribute("data-line"), 10);
      const result = recordErrorHuntAttempt(item, currentErrorIdx, lineNum);
      lockErrorHuntUI(result.record.chosen, result.alreadyAnswered);
    });
  });
}

// ==========================================
// MÓDULO: MURO DE DUDAS RESUELTAS
// ==========================================
async function initSolvedDoubts() {
  const container = document.getElementById("solved-doubts-list");
  if (!container) return;

  // 1. Pintado inmediato (0 ms) desde caché dinámica si ya existe en este navegador
  const cached2H = readCachedDynamic2H();
  const cachedNorm = normalizeDynamic2HPayload(cached2H);
  let renderedSignature = null;

  if (cachedNorm && Array.isArray(cachedNorm.dudasSemanaNorm) && cachedNorm.dudasSemanaNorm.length > 0) {
    renderedSignature = cachedNorm.dudasSemanaNorm.map(d => d.pregunta).join("|");
    renderSolvedDoubtsList(cachedNorm.dudasSemanaNorm);
  } else {
    renderLoadingPlaceholder("solved-doubts-list", "Sincronizando dudas resueltas de la semana...");
  }

  // 2. Consultar ?action=dinamico (que ya incluye dudas_semana en un solo viaje)
  const liveRaw = await fetchDynamicContent2H(false);
  const liveNorm = normalizeDynamic2HPayload(liveRaw);
  if (liveNorm && Array.isArray(liveNorm.dudasSemanaNorm) && liveNorm.dudasSemanaNorm.length > 0) {
    const liveSig = liveNorm.dudasSemanaNorm.map(d => d.pregunta).join("|");
    if (renderedSignature !== liveSig) {
      renderSolvedDoubtsList(liveNorm.dudasSemanaNorm);
    }
    return;
  }

  // 3. Fallback opcional a ?action=dudas si existiera endpoint dedicado
  const weeklyFromAction = await fetchWeeklyDoubtsEndpoint(false);
  if (weeklyFromAction && weeklyFromAction.length > 0) {
    const actionSig = weeklyFromAction.map(d => d.pregunta).join("|");
    if (renderedSignature !== actionSig) {
      renderSolvedDoubtsList(weeklyFromAction);
    }
    return;
  }

  if (renderedSignature) return;

  // 4. Respaldo estático (data/dudas.json -> EMBEDDED_FALLBACK) solo si no hay contenido dinámico
  let fallbackDoubts = Array.isArray(EMBEDDED_FALLBACK.dudas) ? [...EMBEDDED_FALLBACK.dudas] : [];
  try {
    const res = await fetch("data/dudas.json");
    if (res.ok) {
      const doubts = await res.json();
      if (Array.isArray(doubts) && doubts.length > 0) {
        fallbackDoubts = doubts;
      }
    }
  } catch (err) {
    console.warn("Usando dudas embebidas por defecto:", err);
  }
  dynamic2HState.baseDoubts = fallbackDoubts;

  if (liveNorm && liveNorm.dudaNorm) {
    renderSolvedDoubtsList([liveNorm.dudaNorm, ...dynamic2HState.baseDoubts]);
    return;
  }

  renderSolvedDoubtsList(dynamic2HState.baseDoubts);
}

// ==========================================
// SINCRONIZACIÓN DINÁMICA CADA 2 HORAS
// ==========================================
const SEEN_STATIC_KEYS = {
  retos: "tioproject_seen_retos_v1",
  errores: "tioproject_seen_errores_v1"
};

const DYNAMIC_2H_CACHE_KEY = "tioproject_dynamic_2h_cache_v1";

function readCachedDynamic2H() {
  try {
    const raw = localStorage.getItem(DYNAMIC_2H_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.ok ? parsed : null;
  } catch (e) {
    return null;
  }
}

function saveCachedDynamic2H(payload) {
  try {
    if (payload && payload.ok) {
      localStorage.setItem(DYNAMIC_2H_CACHE_KEY, JSON.stringify(payload));
    }
  } catch (e) {}
}

function renderLoadingPlaceholder(containerId, message) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = `
    <div class="rounded-2xl border border-obsidian-800 bg-obsidian-950/60 p-6 flex items-center gap-3 text-xs font-mono text-silver-400">
      <span class="w-2.5 h-2.5 rounded-full bg-sky-400 animate-pulse shrink-0"></span>
      <span>${message}</span>
    </div>
  `;
}

let dynamic2HState = { fetchedAt: 0, promise: null, doubtsPromise: null, baseDoubts: [] };

function format2HTime(isoStr) {
  if (!isoStr) return "Cada 2 horas";
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return "Cada 2 horas";
  return d.toLocaleTimeString("es-PE", { timeZone: "America/Lima", hour: "2-digit", minute: "2-digit" });
}

function cleanDynamicText(rawText) {
  if (!rawText) return "";
  const withBold = String(rawText)
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    // Des-escapa dobles barras tanto en comandos con letras (\\frac) como en símbolos (\\,, \\;, \\{, \\})
    .replace(/\\\\([a-zA-Z,;:{}\[\]()%])/g, "\\$1")
    .trim();
  return normalizeInlineMathText(withBold);
}

function pickNextUnseenStatic(items, storageKey) {
  if (!Array.isArray(items) || items.length === 0) return { item: null, ordered: [] };

  let seen = [];
  try {
    seen = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (!Array.isArray(seen)) seen = [];
  } catch (e) {
    seen = [];
  }

  const getItemKey = (it, idx) => String(it.id || it.question || it.statement || `IDX_${idx}`);
  let unseen = items
    .map((it, idx) => ({ idx, key: getItemKey(it, idx) }))
    .filter(x => !seen.includes(x.key));

  if (unseen.length === 0) {
    const lastKey = seen[seen.length - 1];
    seen = [];
    unseen = items
      .map((it, idx) => ({ idx, key: getItemKey(it, idx) }))
      .filter(x => items.length === 1 || x.key !== lastKey);
  }

  const chosen = unseen[Math.floor(Math.random() * unseen.length)];
  seen.push(chosen.key);
  try {
    localStorage.setItem(storageKey, JSON.stringify(seen.slice(-items.length)));
  } catch (e) {}

  const ordered = [
    items[chosen.idx],
    ...items.filter((_, i) => i !== chosen.idx)
  ];
  return { item: items[chosen.idx], ordered };
}

async function fetchDynamicContent2H(forceRefresh = false) {
  if (!CONFIG.googleAppsScriptUrl || CONFIG.googleAppsScriptUrl.trim() === "") return null;
  const now = Date.now();
  const isFresh = !forceRefresh && dynamic2HState.promise && (now - dynamic2HState.fetchedAt < CONFIG.refreshIntervalMs);
  if (!isFresh) {
    dynamic2HState.fetchedAt = now;
    dynamic2HState.promise = (async () => {
      try {
        const sep = CONFIG.googleAppsScriptUrl.includes("?") ? "&" : "?";
        const url = `${CONFIG.googleAppsScriptUrl}${sep}action=dinamico&_t=${Date.now()}`;
        const res = await fetch(url, { method: "GET", redirect: "follow", cache: "no-store" });
        if (!res.ok) return null;
        const data = await res.json();
        if (data && data.ok) {
          saveCachedDynamic2H(data);
          return data;
        }
        return null;
      } catch (err) {
        console.warn("No se pudo obtener ?action=dinamico:", err);
        return null;
      }
    })();
  }
  return dynamic2HState.promise;
}

async function fetchWeeklyDoubtsEndpoint(forceRefresh = false) {
  if (!CONFIG.googleAppsScriptUrl || CONFIG.googleAppsScriptUrl.trim() === "") return null;
  if (!forceRefresh && dynamic2HState.doubtsPromise) return dynamic2HState.doubtsPromise;

  dynamic2HState.doubtsPromise = (async () => {
    try {
      const sep = CONFIG.googleAppsScriptUrl.includes("?") ? "&" : "?";
      const url = `${CONFIG.googleAppsScriptUrl}${sep}action=dudas&_t=${Date.now()}`;
      const res = await fetch(url, { method: "GET", redirect: "follow", cache: "no-store" });
      if (!res.ok) return null;
      const data = await res.json();
      const rawList = Array.isArray(data)
        ? data
        : (data && data.ok !== false && Array.isArray(data.dudas))
        ? data.dudas
        : (data && data.ok !== false && Array.isArray(data.dudas_semana))
        ? data.dudas_semana
        : null;

      if (rawList && rawList.length > 0) {
        return rawList
          .filter(d => d && d.pregunta && (d.explicacion || d.respuesta))
          .slice(0, 3)
          .map((d, idx) => ({
            id: `DYN_DUDA_SEM_${idx + 1}`,
            curso: d.tema ? `${d.curso || "Ciencias"} • ${d.tema}` : (d.curso || "Ciencias"),
            alumno: d.alumno || "Consulta de la semana",
            pregunta: cleanDynamicText(d.pregunta),
            explicacion: cleanDynamicText(d.explicacion || d.respuesta || "")
          }));
      }
    } catch (err) {
      console.warn("No se pudo obtener ?action=dudas:", err);
    }
    return null;
  })();

  return dynamic2HState.doubtsPromise;
}

function normalizeDynamic2HPayload(data) {
  if (!data || !data.ok) return null;
  let retoNorm = null;
  let errorNorm = null;
  let dudaNorm = null;

  if (data.micro_reto && data.micro_reto.enunciado && data.micro_reto.opciones) {
    const optsObj = data.micro_reto.opciones;
    const optsArr = Array.isArray(optsObj)
      ? optsObj
      : ["A", "B", "C", "D"]
          .filter(k => optsObj[k] !== undefined && optsObj[k] !== null && String(optsObj[k]).trim() !== "")
          .map(k => ({ id: k, text: cleanDynamicText(optsObj[k]) }));

    if (optsArr.length >= 2) {
      const cursoUpper = String(data.micro_reto.curso || "CIENCIAS").toUpperCase();
      const temaUpper = data.micro_reto.tema ? ` • ${String(data.micro_reto.tema).toUpperCase()}` : "";
      const expParts = [
        data.micro_reto.trampa_clasica ? `Trampa clásica: ${cleanDynamicText(data.micro_reto.trampa_clasica)}` : "",
        cleanDynamicText(data.micro_reto.explicacion_corta || "")
      ].filter(Boolean);

      retoNorm = {
        isDynamic2H: true,
        tag: `${cursoUpper}${temaUpper} • 2H`,
        question: cleanDynamicText(data.micro_reto.enunciado),
        options: optsArr,
        correct: String(data.micro_reto.respuesta_correcta || "A").trim(),
        explanation: expParts.join(" — ")
      };
    }
  }

  if (data.caza_error && data.caza_error.problema && Array.isArray(data.caza_error.pasos) && data.caza_error.pasos.length > 0) {
    const cursoUpper = String(data.caza_error.curso || "CIENCIAS").toUpperCase();
    const temaUpper = data.caza_error.tema ? ` / ${String(data.caza_error.tema).toUpperCase()}` : "";
    const errLine = Number(data.caza_error.linea_error) || 1;
    errorNorm = {
      id: "DYN_2H",
      tag: `PROBLEMA • ${cursoUpper}${temaUpper} • 2H`,
      statement: cleanDynamicText(data.caza_error.problema),
      lines: data.caza_error.pasos.map((txt, idx) => {
        const withoutPrefix = String(txt).replace(/^Paso\s*\d+\s*:\s*/i, "");
        const withoutSpoiler = sanitizeErrorStepText(withoutPrefix);
        return {
          num: idx + 1,
          text: cleanDynamicText(withoutSpoiler)
        };
      }),
      errorLine: errLine,
      successTitle: `✓ ¡Buen ojo! El error está en el Paso ${errLine}.`,
      successBody: cleanDynamicText(data.caza_error.diagnostico || "Revisa la inconsistencia en este paso."),
      hintBody: "Analiza cada paso en orden y detecta dónde se rompe la equivalencia o definición."
    };
  }

  let dudasSemanaNorm = null;
  if (Array.isArray(data.dudas_semana) && data.dudas_semana.length > 0) {
    const validList = data.dudas_semana
      .filter(d => d && d.pregunta && (d.explicacion || d.respuesta))
      .slice(0, 3)
      .map((d, idx) => ({
        id: `DYN_DUDA_SEM_${idx + 1}`,
        curso: d.tema ? `${d.curso || "Ciencias"} • ${d.tema}` : (d.curso || "Ciencias"),
        alumno: d.alumno || "Consulta de la semana",
        pregunta: cleanDynamicText(d.pregunta),
        explicacion: cleanDynamicText(d.explicacion || d.respuesta)
      }));
    if (validList.length > 0) {
      dudasSemanaNorm = validList;
    }
  } else {
    const rawDuda = data.duda_semana || data.duda;
    if (rawDuda && rawDuda.pregunta && (rawDuda.explicacion || rawDuda.respuesta)) {
      const cursoTxt = rawDuda.curso || "Ciencias";
      const temaTxt = rawDuda.tema ? ` • ${rawDuda.tema}` : "";
      dudaNorm = {
        id: "DYN_DUDA_2H",
        curso: `${cursoTxt}${temaTxt}`,
        alumno: rawDuda.alumno || "Consulta destacada • Bloque 2h",
        pregunta: cleanDynamicText(rawDuda.pregunta),
        explicacion: cleanDynamicText(rawDuda.explicacion || rawDuda.respuesta)
      };
    }
  }

  return {
    retoNorm,
    errorNorm,
    dudaNorm,
    dudasSemanaNorm,
    semanaId: data.semana_id || "",
    updatedAt: data.actualizado_en || data.updatedAt || ""
  };
}

function renderSolvedDoubtsList(doubts) {
  const container = document.getElementById("solved-doubts-list");
  if (!container || !Array.isArray(doubts)) return;

  container.innerHTML = doubts.map(d => `
    <div class="rounded-2xl border ${String(d.id || "").startsWith("DYN_DUDA") ? "border-sky-500/40 bg-obsidian-900/95" : "border-obsidian-700 bg-obsidian-900"} p-5 space-y-3">
      <div class="flex items-center justify-between gap-2 text-xs font-mono">
        <span class="text-white font-semibold">${d.curso}</span>
        <span class="${String(d.id || "").startsWith("DYN_DUDA") ? "text-sky-400" : "text-silver-500"}">${d.alumno}</span>
      </div>
      <p class="text-sm font-medium text-silver-200">"${cleanDynamicText(d.pregunta)}"</p>
      <div class="p-3.5 rounded-xl bg-obsidian-950 border border-obsidian-800 text-xs text-silver-300 leading-relaxed">
        <span class="font-mono text-white font-semibold block mb-1">Aclaración TioProject:</span>
        ${cleanDynamicText(d.explicacion)}
      </div>
    </div>
  `).join("");

  renderMath(container);
}

async function applyDynamic2HContent(forceRefresh = false) {
  const raw = await fetchDynamicContent2H(forceRefresh);
  const norm = normalizeDynamic2HPayload(raw);

  if (norm) {
    const timeLabel = format2HTime(norm.updatedAt);

    if (norm.retoNorm && Array.isArray(activeChallenges) && !localStorage.getItem(CUSTOM_CHALLENGES_KEY)) {
      const isAlreadySame = activeChallenges[0] && activeChallenges[0].question === norm.retoNorm.question;
      const rest = activeChallenges.filter(c => !c.isDynamic2H && !String(c.tag || "").includes("• 2H"));
      activeChallenges = [norm.retoNorm, ...rest];
      currentChallengeIdx = 0;
      const dailyBadge = document.getElementById("challenge-daily-badge");
      if (dailyBadge) dailyBadge.textContent = `Bloque 2h • Act. ${timeLabel}`;
      if (!isAlreadySame && typeof renderChallenge === "function") renderChallenge();
    }

    if (norm.errorNorm && Array.isArray(activeErrorCases)) {
      const isAlreadySameErr = activeErrorCases[0] && activeErrorCases[0].statement === norm.errorNorm.statement;
      const restErr = activeErrorCases.filter(e => e.id !== "DYN_2H");
      activeErrorCases = [norm.errorNorm, ...restErr];
      currentErrorIdx = 0;
      const errDailyBadge = document.getElementById("error-daily-badge");
      if (errDailyBadge) errDailyBadge.textContent = `Bloque 2h • ${timeLabel}`;
      if (!isAlreadySameErr && typeof renderErrorHuntCard === "function") renderErrorHuntCard();
    }

    if (norm.dudasSemanaNorm && norm.dudasSemanaNorm.length > 0) {
      renderSolvedDoubtsList(norm.dudasSemanaNorm);
      return true;
    }

    if (norm.dudaNorm) {
      const base = dynamic2HState.baseDoubts.filter(d => d.id !== "DYN_DUDA_2H");
      renderSolvedDoubtsList([norm.dudaNorm, ...base]);
      return true;
    }
  }

  const weeklyList = await fetchWeeklyDoubtsEndpoint(forceRefresh);
  if (weeklyList && weeklyList.length > 0) {
    renderSolvedDoubtsList(weeklyList);
    return true;
  }
  return Boolean(norm);
}

function initDynamic2HSync() {
  if (!CONFIG.googleAppsScriptUrl || CONFIG.googleAppsScriptUrl.trim() === "") return;

  setInterval(() => {
    if (!document.hidden) {
      applyDynamic2HContent(true);
    }
  }, CONFIG.refreshIntervalMs);

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && Date.now() - dynamic2HState.fetchedAt >= CONFIG.refreshIntervalMs) {
      applyDynamic2HContent(true);
    }
  });
}