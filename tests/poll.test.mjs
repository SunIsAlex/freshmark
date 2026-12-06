import assert from "node:assert/strict";
import test from "node:test";
import { renderMarkdown, searchTextFromMarkdown, summaryFromBody } from "../lib/markdown.mjs";
import { parsePollBody, renderPolls } from "../lib/markdown-poll.mjs";
import pollHandler, { computeVoterHash, pollStorageKey } from "../netlify/functions/poll.mjs";
import { setStoreFactory } from "../netlify/lib/store.mjs";
import { createFileStoreFactory } from "../server/file-store.mjs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import path from "node:path";
import os from "node:os";

test("poll parser separates question, options, and reveal block", () => {
  const body = `
Which dimension does \`not...but\` primarily belong to?

- [ ] A. Importance contrast
- [x] B. Truth value / correction contrast
- [ ] C. Scope expansion contrast

:::reveal 答案与解析
The correct answer is **B**!
It negates the misconception and confirms the true fact.
:::
  `.trim();

  const parsed = parsePollBody(body);
  assert.equal(parsed.question, "Which dimension does `not...but` primarily belong to?");
  assert.equal(parsed.options.length, 3);
  assert.equal(parsed.options[0].text, "A. Importance contrast");
  assert.equal(parsed.options[0].isCorrect, false);
  assert.equal(parsed.options[1].text, "B. Truth value / correction contrast");
  assert.equal(parsed.options[1].isCorrect, true);
  assert.equal(parsed.revealTitle, "答案与解析");
  assert.ok(parsed.reveal?.includes("The correct answer is **B**!"));
});

test("poll parser keeps bold and italic question lines out of options", () => {
  const body = `
**Question 1:** *Choose the better fit:* "If you skip sleep, it ______ that you feel tired."

- [ ] A. goes without saying
- [x] B. stands to reason
- [ ] C. is a no-brainer
  `.trim();

  const parsed = parsePollBody(body);
  assert.equal(parsed.question, '**Question 1:** *Choose the better fit:* "If you skip sleep, it ______ that you feel tired."');
  assert.equal(parsed.options.length, 3);
  assert.equal(parsed.options[0].text, "A. goes without saying");
  assert.equal(parsed.options[1].isCorrect, true);
});

test("renderMarkdown renders interactive poll container and KaTeX math formulas", async () => {
  const source = `
# Quiz Post

Before the poll.

:::poll test-math-poll
What is the positive root of $x^2 - 9 = 0$?

- [ ] $x = 1$
- [x] $x = 3$
- [ ] $x = 9$

:::reveal 详细解析
Because $x^2 = 9$ and $x > 0$, we have $x = \\sqrt{9} = 3$.
:::
:::

After the poll.
  `.trim();

  const { html } = await renderMarkdown(source);

  assert.ok(html.includes('class="freshmark-poll"'));
  assert.ok(html.includes('data-poll-id="test-math-poll"'));
  assert.ok(html.includes('data-has-reveal="true"'));
  assert.ok(html.includes('data-correct-index="1"'));
  assert.ok(html.includes('class="poll-reveal" hidden aria-hidden="true"'));
  assert.ok(html.includes("详细解析"));
  // Math was transformed into KaTeX or math expression HTML
  assert.ok(html.includes("katex") || html.includes("math-expression"));
});

test("summaryFromBody strips poll container markers", () => {
  const body = `
:::poll intro-poll
What do you think?
- A
- B
:::

This is the real beginning of the article about English grammar.
  `.trim();

  const summary = summaryFromBody(body);
  assert.ok(!summary.includes(":::poll"));
  assert.ok(!summary.includes(":::"));
  assert.ok(summary.includes("This is the real beginning"));
});

test("poll API guarantees one-person-one-vote and hides percentages before voting", async () => {
  const temporaryDirectory = await mkdtemp(path.join(os.tmpdir(), "freshmark-poll-test-"));
  try {
    setStoreFactory(createFileStoreFactory(temporaryDirectory));

    const pollId = "test-blind-poll";
    const voter1 = "voter-token-alpha-123456";
    const voter2 = "voter-token-beta-987654";

    // 1. Initial GET before anyone votes: percentages are hidden
    const getRes1 = await pollHandler(new Request(`http://localhost/api/poll?id=${pollId}&voter=${voter1}`, {
      method: "GET",
    }));
    assert.equal(getRes1.status, 200);
    const getData1 = await getRes1.json();
    assert.equal(getData1.totalVotes, 0);
    assert.equal(getData1.hasVoted, false);
    assert.equal(getData1.percentages, undefined, "Blind test must NOT leak percentages to unvoted users");
    assert.equal(getData1.counts, undefined, "Blind test must NOT leak counts to unvoted users");

    // 2. Voter 1 submits vote for option 1
    const postRes1 = await pollHandler(new Request("http://localhost/api/poll", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        id: pollId,
        path: "/posts/test/",
        optionIndex: 1,
        voterToken: voter1,
      }),
    }));
    assert.equal(postRes1.status, 200);
    const postData1 = await postRes1.json();
    assert.equal(postData1.ok, true);
    assert.equal(postData1.totalVotes, 1);
    assert.deepEqual(postData1.percentages, [0, 100]);
    assert.equal(postData1.votedOption, 1);
    assert.ok(postRes1.headers.get("set-cookie")?.includes("fm_voter="));

    // 3. Voter 1 tries to vote again -> rejected as already_voted, count does not increase
    const postRes1Repeat = await pollHandler(new Request("http://localhost/api/poll", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        id: pollId,
        path: "/posts/test/",
        optionIndex: 0,
        voterToken: voter1,
      }),
    }));
    assert.equal(postRes1Repeat.status, 200);
    const repeatData = await postRes1Repeat.json();
    assert.equal(repeatData.ok, false);
    assert.equal(repeatData.error, "already_voted");
    assert.equal(repeatData.totalVotes, 1, "Duplicate vote must not increment total votes");
    assert.equal(repeatData.votedOption, 1, "Must retain originally recorded vote");

    // 4. Voter 2 checks GET before voting -> can see totalVotes=1, but percentages remain hidden
    const getRes2 = await pollHandler(new Request(`http://localhost/api/poll?id=${pollId}&voter=${voter2}`, {
      method: "GET",
    }));
    const getData2 = await getRes2.json();
    assert.equal(getData2.totalVotes, 1);
    assert.equal(getData2.hasVoted, false);
    assert.equal(getData2.percentages, undefined);

    // 5. Voter 2 submits vote for option 0 -> totalVotes becomes 2, percentages become 50% / 50%
    const postRes2 = await pollHandler(new Request("http://localhost/api/poll", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        id: pollId,
        path: "/posts/test/",
        optionIndex: 0,
        voterToken: voter2,
      }),
    }));
    const postData2 = await postRes2.json();
    assert.equal(postData2.ok, true);
    assert.equal(postData2.totalVotes, 2);
    assert.deepEqual(postData2.percentages, [50, 50]);

    // 6. Voter 1 checks GET now -> hasVoted is true, percentages are revealed
    const getRes1After = await pollHandler(new Request(`http://localhost/api/poll?id=${pollId}&voter=${voter1}`, {
      method: "GET",
    }));
    const getData1After = await getRes1After.json();
    assert.equal(getData1After.hasVoted, true);
    assert.deepEqual(getData1After.percentages, [50, 50]);
    assert.equal(getData1After.votedOption, 1);
  } finally {
    await rm(temporaryDirectory, { recursive: true, force: true });
  }
});

test("poll API handles concurrent votes without losing records", async () => {
  const temporaryDirectory = await mkdtemp(path.join(os.tmpdir(), "freshmark-poll-concurrent-"));
  try {
    setStoreFactory(createFileStoreFactory(temporaryDirectory));
    const pollId = "concurrent-poll";

    const voteCount = 8;
    const votes = Array.from({ length: voteCount }, (_, i) => pollHandler(new Request("http://localhost/api/poll", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        id: pollId,
        path: "/posts/test/",
        optionIndex: i % 2,
        voterToken: `voter-unique-${i}-token-xyz`,
      }),
    })));

    const results = await Promise.all(votes);
    for (const res of results) {
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.ok, true);
    }

    const finalGet = await pollHandler(new Request(`http://localhost/api/poll?id=${pollId}&voter=voter-unique-0-token-xyz`, {
      method: "GET",
    }));
    const finalData = await finalGet.json();
    assert.equal(finalData.totalVotes, voteCount);
    assert.deepEqual(finalData.counts, [voteCount / 2, voteCount / 2]);
  } finally {
    await rm(temporaryDirectory, { recursive: true, force: true });
  }
});

test("renderMarkdown wraps tables in scrollable .table-wrap and styles.css protects mobile polls/tables", async () => {
  const { html } = await renderMarkdown("| Col A | Col B |\n| --- | --- |\n| Alpha | Beta |");
  assert.match(html, /<div class="table-wrap" tabindex="0"><table>\s*<thead>/);
  assert.match(html, /<\/tbody>\s*<\/table>\s*<\/div>$/);

  const css = await readFile(new URL("../theme/styles.css", import.meta.url), "utf8");
  assert.match(css, /\.poll-option\s*\{[^}]*flex-wrap:\s*wrap/);
  assert.match(css, /\.poll-option-content\s*\{[^}]*overflow-wrap:\s*break-word/);
  assert.match(css, /\.prose\s+\.table-wrap\s*\{[^}]*overflow-x:\s*auto/);
  assert.match(css, /\.prose\s+th,\s*\.prose\s+td\s*\{[^}]*overflow-wrap:\s*break-word/);
});

test("hash anchor navigation settles content-visibility layout and protects anchor boxes", async () => {
  const css = await readFile(new URL("../theme/styles.css", import.meta.url), "utf8");
  assert.match(css, /\.prose\s*\[id\]\s*\{[^}]*scroll-margin-top:\s*92px/);
  assert.match(css, /\.prose\s+a\[id\]:empty\s*\{[^}]*display:\s*inline-block/);
  assert.match(css, /\.prose\[data-layout-settled\]\s*>\s*:nth-child\(n\+8\)\s*\{[^}]*content-visibility:\s*visible/);

  const app = await readFile(new URL("../theme/app.js", import.meta.url), "utf8");
  assert.match(app, /prose\.dataset\.layoutSettled\s*=\s*""/);
  assert.match(app, /scrollToHash\(url,\s*\{\s*push:\s*false,\s*behavior:\s*"auto"\s*\}\)/);
  assert.match(app, /scrollToHash\(initialUrl,\s*\{\s*push:\s*false,\s*behavior:\s*"auto"\s*\}\)/);
});

test("poll API survives malformed cookies, blocks cross-origin requests, and bounds optionCount", async () => {
  const temporaryDirectory = await mkdtemp(path.join(os.tmpdir(), "freshmark-poll-security-"));
  try {
    setStoreFactory(createFileStoreFactory(temporaryDirectory));

    const malformedGet = await pollHandler(new Request("http://localhost/api/poll?id=safe-poll", {
      method: "GET",
      headers: { cookie: "fm_voter=%E0%A4%A" },
    }));
    assert.equal(malformedGet.status, 200);

    const crossOriginPost = await pollHandler(new Request("http://localhost/api/poll", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://evil.example" },
      body: JSON.stringify({ id: "safe-poll", path: "/posts/test/", optionIndex: 0, voterToken: "voter-12345678" }),
    }));
    assert.equal(crossOriginPost.status, 403);

    const invalidPathPost = await pollHandler(new Request("http://localhost/api/poll", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: "safe-poll", path: "/about/", optionIndex: 0, voterToken: "voter-12345678" }),
    }));
    assert.equal(invalidPathPost.status, 400);

    const validVote = await pollHandler(new Request("http://localhost/api/poll", {
      method: "POST",
      headers: { "content-type": "application/json", cookie: "fm_voter=%E0%A4%A" },
      body: JSON.stringify({ id: "safe-poll", path: "/posts/test/", optionIndex: 1, optionCount: 3, voterToken: "voter-12345678" }),
    }));
    assert.equal(validVote.status, 200);
    const validData = await validVote.json();
    assert.deepEqual(validData.counts, [0, 1, 0]);

    const outOfBoundsVote = await pollHandler(new Request("http://localhost/api/poll", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: "safe-poll", path: "/posts/test/", optionIndex: 5, voterToken: "voter-87654321" }),
    }));
    assert.equal(outOfBoundsVote.status, 400);
  } finally {
    await rm(temporaryDirectory, { recursive: true, force: true });
  }
});

test("poll Markdown respects code fences, renders math in fence polls, isolates TOC headings, and supports English locale", async () => {
  const source = [
    "## Visible Section",
    "",
    "```markdown",
    ":::poll inside-code-fence",
    "Should stay literal code",
    "- A",
    "- B",
    ":::",
    "```",
    "",
    "```poll fence-math-poll",
    "Solve $y = 2x$ at $x = 3$:",
    "- [ ] $y = 5$",
    "- [x] $y = 6$",
    ":::reveal",
    "### Hidden Reveal Heading",
    "Substitute $x = 3$ to get $y = 6$.",
    ":::",
    "```",
  ].join("\n");

  const { html, headings } = await renderMarkdown(source, { locale: "en" });
  assert.deepEqual(headings.map((h) => h.text), ["Visible Section"], "hidden reveal headings must not leak into TOC");
  assert.doesNotMatch(html, /data-poll-id="inside-code-fence"/);
  assert.match(html, /:::poll inside-code-fence/);
  assert.match(html, /data-poll-id="fence-math-poll"/);
  assert.match(html, /aria-label="Poll options"/);
  assert.match(html, />Vote<\/button>/);
  assert.match(html, /0 participants/);
  assert.match(html, /Answer &amp; Explanation/);
  assert.match(html, /aria-label="y = 6"/);

  const searchText = searchTextFromMarkdown(":::poll my-secret-poll-id\nQuestion text\n- Option A\n- Option B\n:::");
  assert.doesNotMatch(searchText, /my-secret-poll-id|:::poll/);
  assert.match(searchText, /Question text/);
});
