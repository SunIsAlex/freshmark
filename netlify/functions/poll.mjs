import { createHash } from "node:crypto";
import { getStore } from "../lib/store.mjs";
import { normalizeArticlePath, sameOrigin } from "../lib/comments.mjs";
import { pollsEnabled } from "../../lib/site-config.mjs";

const MAX_POLL_OPTIONS = 16;
const MAX_STORED_VOTERS = 5_000;
const POLL_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;

const responseHeaders = {
  "cache-control": "no-store",
  "content-type": "application/json; charset=utf-8",
  "x-content-type-options": "nosniff",
};

const json = (body, status = 200, extraHeaders = {}) => new Response(JSON.stringify(body), {
  status,
  headers: { ...responseHeaders, ...extraHeaders },
});

export function pollStorageKey(id) {
  const digest = createHash("sha256").update(String(id)).digest("base64url");
  return `poll:${digest}`;
}

export function computeVoterHash(pollId, voterToken) {
  if (!voterToken) return null;
  return createHash("sha256").update(`${pollId}:${voterToken}`).digest("hex").slice(0, 32);
}

export function calculatePercentages(counts, total) {
  if (!total || total <= 0) return counts.map(() => 0);
  return counts.map((count) => Math.round((count / total) * 100));
}

function validVoterToken(value) {
  return typeof value === "string"
    && value.length >= 8
    && value.length <= 128
    && !/[\u0000-\u001f\u007f]/.test(value);
}

function parseCookie(header, name) {
  if (!header) return null;
  const match = header.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  if (!match) return null;
  try {
    const decoded = decodeURIComponent(match[1]);
    return validVoterToken(decoded) ? decoded : null;
  } catch {
    return null;
  }
}

export default async function handler(request) {
  if (!pollsEnabled()) return json({ error: "not_found" }, 404);

  const url = new URL(request.url, "http://localhost");
  const store = getStore({ name: "freshmark-polls", consistency: "strong" });

  if (request.method === "GET") {
    if (!sameOrigin(request)) return json({ error: "forbidden" }, 403);
    const id = url.searchParams.get("id")?.trim() || "";
    if (!POLL_ID_PATTERN.test(id)) return json({ error: "invalid_id" }, 400);

    const queryVoter = url.searchParams.get("voter");
    const voterToken = validVoterToken(queryVoter)
      ? queryVoter
      : parseCookie(request.headers.get("cookie"), "fm_voter");
    const voterHash = computeVoterHash(id, voterToken);

    try {
      const entry = await store.get(pollStorageKey(id));
      const totalVotes = Number.isSafeInteger(entry?.totalVotes) ? entry.totalVotes : 0;
      const counts = Array.isArray(entry?.counts) ? entry.counts : [];
      const voters = entry?.voters && typeof entry.voters === "object" ? entry.voters : null;
      const votedOption = voterHash && voters && Object.hasOwn(voters, voterHash) ? voters[voterHash] : null;
      const hasVoted = votedOption !== null;

      if (hasVoted) {
        return json({
          id,
          totalVotes,
          counts,
          percentages: calculatePercentages(counts, totalVotes),
          hasVoted: true,
          votedOption,
        });
      }

      // If voter has NOT voted yet, hide counts & percentages for blind test integrity
      return json({
        id,
        totalVotes,
        hasVoted: false,
      });
    } catch (error) {
      console.error("Freshmark poll stats failed", error);
      return json({ error: "unavailable" }, 503);
    }
  }

  if (request.method === "POST") {
    if (!sameOrigin(request)) return json({ error: "forbidden" }, 403);
    if (Number(request.headers.get("content-length") || 0) > 4_096) {
      return json({ error: "invalid_input" }, 413);
    }
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "invalid_json" }, 400);
    }

    const id = typeof body?.id === "string" ? body.id.trim() : "";
    const articlePath = normalizeArticlePath(typeof body?.path === "string" ? body.path.trim() : "");
    const optionIndex = Number.isInteger(body?.optionIndex) && body.optionIndex >= 0 ? body.optionIndex : -1;
    const declaredCount = Number.isInteger(body?.optionCount)
      && body.optionCount >= 2
      && body.optionCount <= MAX_POLL_OPTIONS
      ? body.optionCount
      : null;
    const voterToken = validVoterToken(body?.voterToken)
      ? body.voterToken
      : parseCookie(request.headers.get("cookie"), "fm_voter");

    if (
      !POLL_ID_PATTERN.test(id)
      || !articlePath
      || optionIndex < 0
      || optionIndex >= (declaredCount ?? MAX_POLL_OPTIONS)
      || !voterToken
    ) {
      return json({ error: "invalid_input" }, 400);
    }

    const voterHash = computeVoterHash(id, voterToken);
    const key = pollStorageKey(id);
    const secureCookie = url.protocol === "https:" ? "; Secure" : "";

    try {
      for (let attempt = 0; attempt < 16; attempt += 1) {
        const entry = await store.getWithMetadata(key);
        const existing = entry?.data;
        const lockedOptionCount = Number.isInteger(existing?.optionCount)
          && existing.optionCount >= 2
          && existing.optionCount <= MAX_POLL_OPTIONS
          ? existing.optionCount
          : declaredCount;

        if (lockedOptionCount !== null && optionIndex >= lockedOptionCount) {
          return json({ error: "invalid_input" }, 400);
        }

        const counts = Array.isArray(existing?.counts) ? [...existing.counts] : [];
        const existingVoters = existing?.voters && typeof existing.voters === "object" ? existing.voters : {};

        // Check if voter already voted
        if (Object.hasOwn(existingVoters, voterHash)) {
          const currentTotal = existing?.totalVotes || 0;
          return json({
            ok: false,
            error: "already_voted",
            totalVotes: currentTotal,
            counts,
            percentages: calculatePercentages(counts, currentTotal),
            votedOption: existingVoters[voterHash],
          });
        }

        const targetLength = Math.max(counts.length, lockedOptionCount || 0, optionIndex + 1);
        while (counts.length < targetLength) counts.push(0);
        counts[optionIndex] = (counts[optionIndex] || 0) + 1;

        const nextVoters = { ...existingVoters };
        const voterKeys = Object.keys(nextVoters);
        if (voterKeys.length >= MAX_STORED_VOTERS) {
          for (let idx = 0; idx <= voterKeys.length - MAX_STORED_VOTERS; idx += 1) {
            delete nextVoters[voterKeys[idx]];
          }
        }
        nextVoters[voterHash] = optionIndex;

        const data = {
          id,
          path: existing?.path || articlePath,
          ...(lockedOptionCount ? { optionCount: lockedOptionCount } : {}),
          totalVotes: (existing?.totalVotes || 0) + 1,
          counts,
          voters: nextVoters,
          updatedAt: Date.now(),
        };

        const options = entry ? { onlyIfMatch: entry.etag } : { onlyIfNew: true };
        const result = await store.setJSON(key, data, options);
        if (result.modified) {
          const percentages = calculatePercentages(data.counts, data.totalVotes);
          return json({
            ok: true,
            totalVotes: data.totalVotes,
            counts: data.counts,
            percentages,
            votedOption: optionIndex,
          }, 200, {
            "set-cookie": `fm_voter=${encodeURIComponent(voterToken)}; Path=/; Max-Age=31536000; SameSite=Lax${secureCookie}`,
          });
        }

        // Retry on conflict
        await new Promise((resolve) => setTimeout(resolve, Math.min(40, 2 ** attempt) + Math.random() * 8));
      }

      return json({ error: "conflict_retry_exhausted" }, 409);
    } catch (error) {
      console.error("Freshmark vote failed", error);
      return json({ error: "unavailable" }, 503);
    }
  }

  return json({ error: "method_not_allowed" }, 405);
}

export const config = {
  path: "/api/poll",
};
