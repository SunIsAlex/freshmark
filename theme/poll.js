const POLL_STRINGS = {
  zh: {
    vote: "投票",
    voted: "已投票",
    submitting: "提交中...",
    participants: (n) => `${n} 人参与`,
    totalParticipants: (n) => `共 ${n} 人参与`,
    votes: (n) => `(${n} 票)`,
    alreadyVoted: "您已投过票",
    voteSuccess: "✓ 投票成功",
    localPreview: "✓ 已揭晓（离线/本地预览）",
    rateLimited: "操作过于频繁，请稍后再试",
    voteFailed: "提交失败，请稍后重试",
  },
  en: {
    vote: "Vote",
    voted: "Voted",
    submitting: "Submitting...",
    participants: (n) => `${n} ${n === 1 ? "participant" : "participants"}`,
    totalParticipants: (n) => `${n} total ${n === 1 ? "vote" : "votes"}`,
    votes: (n) => `(${n})`,
    alreadyVoted: "Already voted",
    voteSuccess: "✓ Vote recorded",
    localPreview: "✓ Revealed (offline preview)",
    rateLimited: "Too many attempts, please try again later",
    voteFailed: "Could not submit vote, please retry",
  },
};

function pollStrings() {
  const lang = (window.FRESHMARK?.locale || document.documentElement.lang || "zh").toLowerCase();
  return lang.startsWith("en") ? POLL_STRINGS.en : POLL_STRINGS.zh;
}

function getCookie(name) {
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}

function setCookie(name, value, days = 365) {
  const maxAge = days * 24 * 60 * 60;
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}

function getVoterToken() {
  try {
    let token = localStorage.getItem("freshmark-voter-token");
    if (!token || token.length < 8) token = getCookie("fm_voter");
    if (!token || token.length < 8) {
      token = (typeof crypto !== "undefined" && crypto.randomUUID)
        ? crypto.randomUUID()
        : `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
    }
    localStorage.setItem("freshmark-voter-token", token);
    setCookie("fm_voter", token);
    return token;
  } catch {
    return `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
  }
}

function getStoredVote(pollId) {
  try {
    const raw = localStorage.getItem(`freshmark-poll:${pollId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setStoredVote(pollId, data) {
  try {
    localStorage.setItem(`freshmark-poll:${pollId}`, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

function clearStoredVote(pollId) {
  try {
    localStorage.removeItem(`freshmark-poll:${pollId}`);
  } catch {
    // Ignore storage errors
  }
}

function resetPollUI(poll, totalVotes = 0) {
  const t = pollStrings();
  poll.classList.remove("is-voted");

  const inputs = poll.querySelectorAll("input[type='radio']");
  for (const input of inputs) {
    input.disabled = false;
    input.checked = false;
  }

  poll.querySelectorAll(".poll-option").forEach((opt) => {
    opt.classList.remove("is-selected", "is-voted-option");
    const bar = opt.querySelector(".poll-result-bar");
    const pctEl = opt.querySelector(".poll-result-percent");
    const votesEl = opt.querySelector(".poll-result-votes");
    if (bar) bar.style.width = "0%";
    if (pctEl) pctEl.textContent = "0%";
    if (votesEl) votesEl.textContent = "";
  });

  const submitBtn = poll.querySelector(".poll-submit-btn");
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = t.vote;
  }

  const statusEl = poll.querySelector(".poll-status");
  if (statusEl) statusEl.textContent = "";

  const totalCountEl = poll.querySelector(".poll-total-count");
  if (totalCountEl) totalCountEl.textContent = t.participants(totalVotes);

  const revealEl = poll.querySelector(".poll-reveal");
  if (revealEl) {
    revealEl.setAttribute("hidden", "");
    revealEl.setAttribute("aria-hidden", "true");
    revealEl.classList.remove("is-revealed");
  }
}

function updatePollUI(poll, votedOption, stats, { localOnly = false } = {}) {
  const t = pollStrings();
  poll.classList.add("is-voted");

  const inputs = poll.querySelectorAll("input[type='radio']");
  for (const input of inputs) input.disabled = true;

  if (typeof votedOption === "number" && inputs[votedOption]) {
    inputs[votedOption].checked = true;
    poll.querySelectorAll(".poll-option").forEach((opt) => opt.classList.remove("is-selected"));
    const selectedOption = poll.querySelector(`.poll-option[data-option-index="${votedOption}"]`);
    if (selectedOption) selectedOption.classList.add("is-voted-option");
  }

  if (poll.dataset.correctIndex !== undefined) {
    const correctIdx = Number(poll.dataset.correctIndex);
    const correctOption = poll.querySelector(`.poll-option[data-option-index="${correctIdx}"]`);
    if (correctOption) correctOption.classList.add("is-correct-answer");
  }

  const submitBtn = poll.querySelector(".poll-submit-btn");
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = t.voted;
  }

  const totalCountEl = poll.querySelector(".poll-total-count");
  if (totalCountEl) {
    if (!localOnly && typeof stats?.totalVotes === "number") {
      totalCountEl.textContent = t.totalParticipants(stats.totalVotes);
    } else if (localOnly) {
      totalCountEl.textContent = "";
    }
  }

  if (!localOnly && Array.isArray(stats?.percentages)) {
    const optionEls = poll.querySelectorAll(".poll-option");
    optionEls.forEach((opt, idx) => {
      const pct = stats.percentages[idx] || 0;
      const votes = stats.counts ? stats.counts[idx] : null;
      const bar = opt.querySelector(".poll-result-bar");
      const pctEl = opt.querySelector(".poll-result-percent");
      const votesEl = opt.querySelector(".poll-result-votes");

      if (bar) bar.style.width = `${pct}%`;
      if (pctEl) pctEl.textContent = `${pct}%`;
      if (votesEl && votes !== null && votes !== undefined) {
        votesEl.textContent = t.votes(votes);
      }
    });
  } else if (localOnly) {
    const optionEls = poll.querySelectorAll(".poll-option");
    optionEls.forEach((opt) => {
      const pctEl = opt.querySelector(".poll-result-percent");
      const votesEl = opt.querySelector(".poll-result-votes");
      if (pctEl) pctEl.textContent = "";
      if (votesEl) votesEl.textContent = "";
    });
  }

  const revealEl = poll.querySelector(".poll-reveal");
  if (revealEl) {
    revealEl.removeAttribute("hidden");
    revealEl.setAttribute("aria-hidden", "false");
    revealEl.classList.add("is-revealed");
  }
}

function initPoll(poll) {
  if (poll.dataset.pollInitialized === "true") return;
  poll.dataset.pollInitialized = "true";

  const t = pollStrings();
  const pollId = poll.dataset.pollId;
  const form = poll.querySelector(".poll-form");
  const options = poll.querySelectorAll(".poll-option");
  const submitBtn = poll.querySelector(".poll-submit-btn");
  const statusEl = poll.querySelector(".poll-status");
  const totalCountEl = poll.querySelector(".poll-total-count");
  const pollConfig = window.FRESHMARK?.poll;
  const backendEnabled = pollConfig?.enabled !== false;
  const endpoint = pollConfig?.endpoint || "/api/poll";

  // Check local storage for previous vote
  const localVote = getStoredVote(pollId);
  if (localVote && typeof localVote.option === "number") {
    updatePollUI(poll, localVote.option, localVote.stats, { localOnly: Boolean(localVote.localOnly) });
  } else if (!backendEnabled && totalCountEl) {
    totalCountEl.textContent = "";
  }

  // Fetch latest stats from server when backend is enabled
  if (backendEnabled) {
    const voterToken = getVoterToken();
    const query = new URLSearchParams({
      id: pollId,
      path: location.pathname,
      voter: voterToken,
    });

    fetch(`${endpoint}?${query.toString()}`, { credentials: "same-origin", cache: "no-store" })
      .then((res) => (res.ok && res.headers.get("content-type")?.includes("application/json") ? res.json() : null))
      .then((data) => {
        if (!data) return;
        if (data.hasVoted) {
          setStoredVote(pollId, { option: data.votedOption, stats: data, localOnly: false });
          updatePollUI(poll, data.votedOption, data, { localOnly: false });
        } else if (localVote?.localOnly) {
          // Clear unrecorded offline preview vote now that real server is reachable
          clearStoredVote(pollId);
          resetPollUI(poll, typeof data.totalVotes === "number" ? data.totalVotes : 0);
        } else if (typeof data.totalVotes === "number" && totalCountEl && !poll.classList.contains("is-voted")) {
          totalCountEl.textContent = t.participants(data.totalVotes);
        }
      })
      .catch(() => {});
  }

  // Handle radio selection
  form.addEventListener("change", () => {
    if (poll.classList.contains("is-voted")) return;
    options.forEach((opt) => opt.classList.remove("is-selected"));
    const checked = form.querySelector("input[type='radio']:checked");
    if (checked) {
      checked.closest(".poll-option")?.classList.add("is-selected");
      if (submitBtn) submitBtn.disabled = false;
      if (statusEl) statusEl.textContent = "";
    }
  });

  // Handle vote submission
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (poll.classList.contains("is-voted")) return;

    const checked = form.querySelector("input[type='radio']:checked");
    if (!checked) return;

    const optionIndex = Number(checked.value);
    if (Number.isNaN(optionIndex)) return;

    if (!backendEnabled) {
      setStoredVote(pollId, { option: optionIndex, stats: null, localOnly: true });
      updatePollUI(poll, optionIndex, null, { localOnly: true });
      if (statusEl) statusEl.textContent = t.localPreview;
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = t.submitting;
    }

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({
          id: pollId,
          path: location.pathname,
          optionIndex,
          optionCount: options.length,
          voterToken: getVoterToken(),
        }),
      });

      const isJson = response.headers.get("content-type")?.includes("application/json");
      const result = isJson ? await response.json().catch(() => ({})) : {};

      if (response.ok && (result.ok || result.error === "already_voted")) {
        const votedOption = result.votedOption !== undefined ? result.votedOption : optionIndex;
        setStoredVote(pollId, { option: votedOption, stats: result, localOnly: false });
        updatePollUI(poll, votedOption, result, { localOnly: false });
        if (statusEl) {
          statusEl.textContent = result.error === "already_voted" ? t.alreadyVoted : t.voteSuccess;
        }
        return;
      }

      // Static preview server returning 404 HTML: allow local preview without poisoning server state
      if (response.status === 404 && !isJson) {
        setStoredVote(pollId, { option: optionIndex, stats: null, localOnly: true });
        updatePollUI(poll, optionIndex, null, { localOnly: true });
        if (statusEl) statusEl.textContent = t.localPreview;
        return;
      }

      // Transient server / rate-limit / validation error: keep form unlocked for retry
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = t.vote;
      }
      if (statusEl) {
        statusEl.textContent = response.status === 429 ? t.rateLimited : t.voteFailed;
      }
    } catch {
      // Genuine network offline fallback: reveal locally with localOnly=true so online reload recovers
      setStoredVote(pollId, { option: optionIndex, stats: null, localOnly: true });
      updatePollUI(poll, optionIndex, null, { localOnly: true });
      if (statusEl) statusEl.textContent = t.localPreview;
    }
  });
}

export function initPolls(scope = document) {
  for (const poll of scope.querySelectorAll(".freshmark-poll")) {
    initPoll(poll);
  }
}
