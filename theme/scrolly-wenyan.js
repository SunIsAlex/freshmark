/**
 * Apple-style Scroll-Driven Xuan-Scroll Ink-Theater (v2 — Upright Large-Text + Exam Solutions)
 * Lazy-loaded interactive module for Freshmark posts ([data-xuan-scrolly]).
 * Strictly upright (0°), responsive large typography, stick-figure historical stages,
 * and full 2013 Beijing Gaokao 5-question walkthrough controlled by wheel/touch scroll.
 */

const PAL = {
  paperHi: "#F6EFE0",
  paperMid: "#ECE2CC",
  paperLo: "#DFD2B8",
  ink: "#1B1D1F",
  inkSoft: "#3C3F42",
  cinnabar: "#C53A27",
  cinnabarBg: "#FCE7E2",
  azurite: "#185770",
  azuriteBg: "#DDEEEF",
  ochre: "#A96B12",
  ochreBg: "#F9ECCE",
  bamboo: "#1F684A",
  bambooBg: "#DFEFE7",
  mulberry: "#8E2949",
};

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth01 = (t) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};
const easeOutCubic = (t) => {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 3);
};

// 12-Beat Timeline (aligned with video v2, total virtual duration = 336s)
const TOTAL_DUR = 336.0;
const BEATS = [
  {
    id: "b01_hook",
    short: "序",
    act: "卷首 · 朝堂上的两声笑",
    station: 0,
    start: 0.0,
    end: 26.0,
    subs: [
      [0.00, 0.25, "北宋朝堂上，大将曹彬刚灭了南唐，献俘归来。"],
      [0.25, 0.50, "宋太祖却突然反悔，收回了许诺给他的最高头衔「使相」。"],
      [0.50, 0.76, "奇怪的是：副帅潘美偷看曹彬微微一笑，宋太祖问明缘由，竟也哈哈大笑！"],
      [0.76, 1.00, "上下滑屏或滚轮推进：打通字词、文意、知人论世与2013北京高考五题全解。"],
    ],
  },
  {
    id: "b02_wuyue",
    short: "壹",
    act: "壹 · 轻舟追礼与清廉变通",
    station: 1,
    start: 26.0,
    end: 56.0,
    subs: [
      [0.00, 0.26, "曹彬周岁抓周：左手持干戈、右手持俎豆，最后抓起官印，预示儒将一生。"],
      [0.26, 0.52, "出使吴越办完公事即返，「私觌之礼，一无所受」——私下赠礼分毫不收。"],
      [0.52, 0.76, "吴越人驾轻舟连追四次送礼，曹彬想：若死活不收，「是近名也」，倒像沽名钓誉。"],
      [0.76, 1.00, "于是他「受而籍之衣柜，悉上送官」：收下礼单登记封存，回朝全数上交国库！"],
    ],
  },
  {
    id: "b03_words1",
    short: "贰",
    act: "贰 · 字词显微镜：籍 / 以 / 近名",
    station: 2,
    start: 56.0,
    end: 84.0,
    subs: [
      [0.00, 0.20, "先看高考真题在这里埋下的三处核心字词考点："],
      [0.20, 0.46, "朱砂印词「籍」：本是名词账册，后接代词「之」，名词作动词，译为「登记造册」。"],
      [0.46, 0.72, "石青虚词「以」：「以百玩之具」与「以轻舟追遗之」均为介词「用、拿」，真题中属同一用法。"],
      [0.72, 1.00, "高频陷阱「是近名也」：错项译成「得到好名声」，实则是「接近沽名钓誉」！"],
    ],
  },
  {
    id: "b04_neutral",
    short: "叁",
    act: "叁 · 后周皇亲的克己之道",
    station: 3,
    start: 84.0,
    end: 110.0,
    subs: [
      [0.00, 0.34, "早年宋太祖「典禁旅」——掌管禁军时，曹彬始终中立不倚。"],
      [0.34, 0.68, "非公事从不登门，「群居燕会，亦所罕预」——同僚宴饮极少参与（注意此处「预」=参与）。"],
      [0.68, 1.00, "太祖问他为何疏远自己，曹彬叩头：臣是后周皇室姻亲，恭谨守职尚怕出错，安敢妄自结交？"],
    ],
  },
  {
    id: "b05_jinling",
    short: "肆",
    act: "肆 · 金陵城下装病救苍生",
    station: 4,
    start: 110.0,
    end: 138.0,
    subs: [
      [0.00, 0.34, "开宝七年讨伐南唐，金陵城「垂克」——眼看将破，主帅曹彬却突然称病不起！"],
      [0.34, 0.68, "曹彬正色道：余疾非「药石」能愈，惟须诸公焚香立誓，破城绝不妄杀一人！"],
      [0.68, 1.00, "众将立誓，次日城破而百姓安然；李煜率百官请罪，曹彬「待以宾礼」，保全南唐君臣。"],
    ],
  },
  {
    id: "b06_laughs",
    short: "伍",
    act: "伍 · 使相之约与两声大笑",
    station: 5,
    start: 138.0,
    end: 174.0,
    subs: [
      [0.00, 0.24, "出征前太祖许诺：克李煜当封「使相」！副帅潘美「预以为贺」——提前向他道喜。"],
      [0.24, 0.48, "真题第(1)题陷阱：前文「罕预」是参与，这里「预以为贺」作状语，是「预先、提前」！"],
      [0.48, 0.66, "当时曹彬却摇头预言：不会封的，因为太原北汉还没平定啊！"],
      [0.66, 0.84, "凯旋献俘时，太祖果然以「刘继元未下」暂缓使相；潘美忍不住偷看曹彬微笑。"],
      [0.84, 1.00, "太祖「遽诘所以」得知心思被曹彬猜透，亦哈哈大笑，赐钱二十万！"],
    ],
  },
  {
    id: "b07_history",
    short: "陆",
    act: "陆 · 知人论世：宋初权力天平",
    station: 6,
    start: 174.0,
    end: 202.0,
    subs: [
      [0.00, 0.34, "知人论世：经历五代武将夺权、黄袍加身，宋太祖深知统御大将的分寸。"],
      [0.34, 0.68, "「使相」是武将荣誉天花板；太原未平若先封到顶，诸将易骄满懈怠，故留作悬赏、改赐重金。"],
      [0.68, 1.00, "曹彬退朝笑言「好官亦不过多得钱耳」，主动谦退给足台阶，君臣相得。"],
    ],
  },
  {
    id: "b08_trap",
    short: "柒",
    act: "柒 · 晚年恩遇与文意排雷铁律",
    station: 7,
    start: 202.0,
    end: 228.0,
    subs: [
      [0.00, 0.34, "考场铁律：知人论世帮你通晓大局，做文意选择题却必须字字紧扣文本实证！"],
      [0.34, 0.68, "看文章结尾：曹彬晚年病重，皇帝「趣驾临问、手为和药、仍赐白金万两」，薨逝后「临哭之恸」。"],
      [0.68, 1.00, "所以凡是说皇帝对曹彬「心存戒备、有所防范」的选项，都是脱离文本的过度脑补！"],
    ],
  },
  {
    id: "b09_exam_q1q2",
    short: "题①",
    act: "试题解答 ① · 第(1)题实词 & 第(2)题虚词",
    station: 8,
    start: 228.0,
    end: 260.0,
    subs: [
      [0.00, 0.24, "进入真题实战！第(1)题：A籍=登记造册、B典=掌管、D仍=又/并且，全部正确。"],
      [0.24, 0.54, "唯有C项「预以为贺」错译成「参与」，应为「预先、提前」，果断锁定选 C！"],
      [0.54, 0.76, "第(2)题虚词选不同：A组「以」均为介词「用、拿」，B组「所」、C组「何」均相同。"],
      [0.76, 1.00, "唯有D组「彬之总师」是主谓取独助词，「上临哭之恸」的「之」是人称代词「他」，果断选 D！"],
    ],
  },
  {
    id: "b10_exam_q3q4",
    short: "题②",
    act: "试题解答 ② · 第(3)题文句 & 第(4)题文意",
    station: 9,
    start: 260.0,
    end: 290.0,
    subs: [
      [0.00, 0.25, "第(3)题文句选错：A致命讫即还、C入宫治装、D遽诘所以，均准确贴合原文。"],
      [0.25, 0.52, "B项「是近名也」错译为「就会得到好名声」，实为「接近沽名钓誉」，锁定选 B！"],
      [0.52, 0.76, "第(4)题文意选错：A清廉变通、B中立不倚、C装病救民礼待李煜，皆有实证。"],
      [0.76, 1.00, "D项凭空添出「宋太祖心存戒备、有所防范」，属无中生有过度脑补，稳稳选 D！"],
    ],
  },
  {
    id: "b11_exam_q5",
    short: "题③",
    act: "试题解答 ③ · 第(5)题主观压轴满分模板（4分）",
    station: 10,
    start: 290.0,
    end: 318.0,
    subs: [
      [0.00, 0.24, "攻克4分压轴主观题：分别简述「美窃视彬微笑」与「上亦大笑」两处笑的缘由。"],
      [0.24, 0.54, "第一笑（2分）：曹彬战前预言「太原未平」暂缓封相，献俘果真应验，潘美佩服其料事如神而会心微笑。"],
      [0.54, 0.82, "第二笑（2分）：太祖得知心思被曹彬猜中，既有自我解嘲又赏识君臣默契，随后赐钱二十万补偿。"],
      [0.82, 1.00, "高分答题公式：【前情回扣】＋【现场触发】＋【心理剖析】＝ 4 分稳拿！"],
    ],
  },
  {
    id: "b12_summary",
    short: "终",
    act: "终章 · 三阶通关法与全卷收束",
    station: 11,
    start: 318.0,
    end: 336.0,
    subs: [
      [0.00, 0.50, "三阶通关法一图掌握：字词辨位置定词性，文意查实证防脑补，论世通制度懂人心。"],
      [0.50, 1.00, "记住廉不近名、仁不妄杀、功成不居的儒将曹彬——向上可回看任意一幕或真题精解。"],
    ],
  },
];

function computeTimeline(tSec) {
  let bi = 0;
  for (let i = 0; i < BEATS.length; i += 1) {
    if (tSec >= BEATS[i].start && (i === BEATS.length - 1 || tSec < BEATS[i + 1].start)) {
      bi = i;
      break;
    }
  }
  const beat = BEATS[bi];
  const bDur = Math.max(0.1, beat.end - beat.start);
  const localT = clamp(tSec - beat.start, 0, bDur);
  const localP = localT / bDur;
  const transDur = bi === 0 ? 0.01 : 1.15;
  const transU = bi === 0 ? 1 : easeOutCubic(localT / transDur);
  return {
    activeIdx: bi,
    prevIdx: Math.max(0, bi - 1),
    transU,
    localP,
    beat,
  };
}

// =========================================================================
// BRUSH-INK STICK-FIGURE THEATER PRIMITIVES (Large, Crisp Typography)
// =========================================================================

function roundRectPath(ctx, x, y, w, h, r) {
  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  const rad = Array.isArray(r) ? r[0] : r;
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function brushLine(ctx, x1, y1, x2, y2, w1 = 4.8, w2 = 3.6, color = PAL.ink, bend = 0) {
  const mx = (x1 + x2) * 0.5 - (y2 - y1) * bend;
  const my = (y1 + y2) * 0.5 + (x2 - x1) * bend;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = (w1 + w2) * 0.5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(mx, my, x2, y2);
  ctx.stroke();
  ctx.restore();
}

function drawSeal(ctx, x, y, size, text, bg = PAL.cinnabar) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = bg;
  roundRectPath(ctx, -size / 2, -size / 2, size, size, 6);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,248,238,0.9)";
  ctx.lineWidth = 2;
  ctx.strokeRect(-size / 2 + 4, -size / 2 + 4, size - 8, size - 8);
  ctx.fillStyle = "#FFF9F0";
  ctx.font = `900 ${Math.round(size * 0.43)}px "Noto Serif CJK SC", "Songti SC", serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (text.length === 2) {
    ctx.fillText(text[0], 0, -size * 0.20);
    ctx.fillText(text[1], 0, size * 0.21);
  } else {
    ctx.fillText(text, 0, 1);
  }
  ctx.restore();
}

function drawSpeechBubble(ctx, x, y, text, opts = {}) {
  const alpha = opts.alpha !== undefined ? opts.alpha : 1;
  if (alpha <= 0.01) return;
  const accent = opts.accent || PAL.ink;
  const bg = opts.bg || "#FFFDF8";
  const fontSize = opts.fontSize || 22;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `700 ${fontSize}px "Noto Sans CJK SC", system-ui, sans-serif`;
  const lines = String(text).split("\n");
  let maxW = 0;
  for (const l of lines) maxW = Math.max(maxW, ctx.measureText(l).width);
  const padX = 18;
  const padY = 12;
  const lineH = fontSize + 8;
  const bw = maxW + padX * 2;
  const bh = lines.length * lineH + padY * 2 - 5;
  const bx = x - bw / 2;
  const by = y - bh / 2;

  ctx.fillStyle = bg;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.6;
  roundRectPath(ctx, bx, by, bw, bh, 12);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x - 8, by + bh - 1);
  ctx.lineTo(x, by + bh + 11);
  ctx.lineTo(x + 8, by + bh - 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((l, idx) => {
    ctx.fillText(l, x, by + padY + idx * lineH + fontSize * 0.48);
  });
  ctx.restore();
}

function drawActorNameTag(ctx, x, y, label, bgColor) {
  ctx.save();
  ctx.font = '700 18.5px "Noto Sans CJK SC", system-ui, sans-serif';
  const w = ctx.measureText(label).width + 22;
  ctx.fillStyle = bgColor || "rgba(27, 29, 31, 0.88)";
  roundRectPath(ctx, x - w / 2, y - 14, w, 29, 8);
  ctx.fill();
  ctx.fillStyle = "#FFF9F0";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x, y + 1);
  ctx.restore();
}

function drawStickActor(ctx, x, y, cfg = {}) {
  const scale = cfg.scale || 1.15;
  const facing = cfg.facing || 1;
  const role = cfg.role || "caobin";
  const expr = cfg.expr || "calm";
  const pose = cfg.pose || "stand";
  const t = cfg.t || 0;
  const label = cfg.label || "";
  const color = cfg.color || PAL.ink;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * facing, scale);

  const walkBob = Math.sin(t * 2.4) * -1.5;

  if (pose === "lie") {
    ctx.fillStyle = "#DFCDAE";
    ctx.strokeStyle = PAL.inkSoft;
    ctx.lineWidth = 3;
    roundRectPath(ctx, -90, -16, 180, 24, 5);
    ctx.fill();
    ctx.stroke();
    brushLine(ctx, -78, 8, -78, 32, 4.2, 4.2);
    brushLine(ctx, 78, 8, 78, 32, 4.2, 4.2);
    ctx.fillStyle = PAL.cinnabarBg;
    roundRectPath(ctx, -82, -30, 34, 15, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#D4E3E8";
    ctx.strokeStyle = PAL.azurite;
    ctx.lineWidth = 2.6;
    roundRectPath(ctx, -36, -34, 110, 24, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#FDF9F1";
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(-60, -42, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = PAL.azurite;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-77, -48);
    ctx.lineTo(-43, -45);
    ctx.stroke();
    brushLine(ctx, -30, -28, -12, -52, 4.0, 3.2, color);
    ctx.restore();
    if (label) drawActorNameTag(ctx, x, y + 52 * scale, label, cfg.tagColor);
    return;
  }

  const hipX = pose === "bow" ? -8 : 0;
  const hipY = -46 + walkBob;
  const shoulderX = pose === "bow" ? 16 : (pose === "row" ? Math.sin(t * 5) * 10 : 0);
  const shoulderY = hipY - (pose === "bow" ? 36 : 46);
  const headX = shoulderX + (pose === "bow" ? 12 : 0);
  const headY = shoulderY - 24;

  ctx.fillStyle = "rgba(35, 28, 18, 0.11)";
  ctx.beginPath();
  ctx.ellipse(0, 4, 24, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle =
    role === "emperor" ? "rgba(180, 119, 27, 0.18)" :
    role === "caobin" ? "rgba(24, 87, 112, 0.14)" :
    role === "panmei" ? "rgba(197, 58, 39, 0.13)" :
    "rgba(27, 29, 31, 0.08)";
  ctx.beginPath();
  ctx.moveTo(shoulderX - 11, shoulderY + 4);
  ctx.lineTo(shoulderX + 12, shoulderY + 4);
  ctx.lineTo(hipX + 18, hipY + 14);
  ctx.lineTo(hipX - 17, hipY + 14);
  ctx.closePath();
  ctx.fill();

  brushLine(ctx, shoulderX, shoulderY, hipX, hipY, 4.8, 4.2, color, pose === "bow" ? -0.12 : 0.03);
  brushLine(ctx, hipX, hipY, hipX - 11, -22, 4.2, 3.8, color);
  brushLine(ctx, hipX - 11, -22, hipX - 13, 0, 3.8, 3.2, color);
  brushLine(ctx, hipX, hipY, hipX + 12, -22, 4.2, 3.8, color);
  brushLine(ctx, hipX + 12, -22, hipX + 15, 0, 3.8, 3.2, color);

  if (pose === "cup_hands" || pose === "bow") {
    const hx = shoulderX + 24;
    const hy = shoulderY + (pose === "bow" ? 12 : 6) + Math.sin(t * 4) * 2;
    brushLine(ctx, shoulderX, shoulderY + 4, shoulderX + 12, hy + 8, 4.0, 3.5, color);
    brushLine(ctx, shoulderX + 12, hy + 8, hx, hy, 3.5, 3.5, color);
    brushLine(ctx, shoulderX, shoulderY + 4, hx, hy - 2, 3.8, 3.4, color);
    ctx.fillStyle = "#FDF9F1";
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(hx + 2, hy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (pose === "point") {
    brushLine(ctx, shoulderX, shoulderY + 4, shoulderX - 14, shoulderY + 24, 3.8, 3.2, color);
    const py = shoulderY - 6 + Math.sin(t * 5) * 2.5;
    brushLine(ctx, shoulderX, shoulderY + 4, shoulderX + 18, shoulderY - 2, 4.0, 3.5, color);
    brushLine(ctx, shoulderX + 18, shoulderY - 2, shoulderX + 35, py, 3.5, 2.8, color);
  } else if (pose === "row") {
    const rx = shoulderX + 18 + Math.sin(t * 5) * 11;
    const ry = shoulderY + 14;
    brushLine(ctx, shoulderX, shoulderY + 4, rx, ry, 4.0, 3.4, color);
    brushLine(ctx, rx - 10, ry - 18, rx + 22, ry + 42, 3.6, 4.8, "#7B4F28");
  } else if (pose === "cheer") {
    const wave = Math.sin(t * 6) * 5;
    brushLine(ctx, shoulderX, shoulderY + 4, shoulderX - 20, shoulderY - 18 + wave, 3.8, 3.2, color);
    brushLine(ctx, shoulderX, shoulderY + 4, shoulderX + 22, shoulderY - 20 - wave, 3.8, 3.2, color);
  } else if (pose === "swear") {
    brushLine(ctx, shoulderX, shoulderY + 4, shoulderX - 10, shoulderY + 22, 3.8, 3.2, color);
    brushLine(ctx, shoulderX, shoulderY + 4, shoulderX + 18, shoulderY + 2, 3.8, 3.4, color);
    brushLine(ctx, shoulderX + 18, shoulderY + 2, shoulderX + 22, shoulderY - 22, 3.4, 3.0, color);
  } else {
    brushLine(ctx, shoulderX, shoulderY + 4, shoulderX - 15, shoulderY + 25, 3.8, 3.2, color);
    brushLine(ctx, shoulderX, shoulderY + 4, shoulderX + 18, shoulderY + 18, 3.8, 3.2, color);
  }

  const headR = role === "baby" ? 18.5 : 17.5;
  ctx.fillStyle = "#FFFDF8";
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.arc(headX, headY, headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.2;
  if (expr === "side_eye") {
    const ls = -5;
    ctx.beginPath();
    ctx.arc(headX + ls - 3, headY - 2, 2.3, 0, Math.PI * 2);
    ctx.arc(headX + ls + 7, headY - 2, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(headX - 8, headY - 8);
    ctx.quadraticCurveTo(headX - 3, headY - 12, headX + 1, headY - 8);
    ctx.moveTo(headX - 3, headY + 6);
    ctx.quadraticCurveTo(headX + 4, headY + 11, headX + 9, headY + 4);
    ctx.stroke();
  } else if (expr === "laugh") {
    ctx.beginPath();
    ctx.moveTo(headX - 8, headY - 2);
    ctx.quadraticCurveTo(headX - 4, headY - 7, headX, headY - 2);
    ctx.moveTo(headX + 3, headY - 2);
    ctx.quadraticCurveTo(headX + 7, headY - 7, headX + 11, headY - 2);
    ctx.stroke();
    ctx.fillStyle = PAL.cinnabar;
    ctx.beginPath();
    ctx.arc(headX + 3, headY + 4, 6.4, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (expr === "solemn") {
    ctx.beginPath();
    ctx.arc(headX - 2, headY - 2, 2.1, 0, Math.PI * 2);
    ctx.arc(headX + 7, headY - 2, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(headX - 1, headY + 7);
    ctx.lineTo(headX + 7, headY + 7);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(headX - 1, headY - 2, 2.1, 0, Math.PI * 2);
    ctx.arc(headX + 8, headY - 2, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(headX, headY + 6);
    ctx.quadraticCurveTo(headX + 4, headY + 8.5, headX + 8, headY + 6);
    ctx.stroke();
  }

  if (role === "caobin" || role === "official") {
    ctx.fillStyle = PAL.ink;
    brushLine(ctx, headX - 34, headY - 15, headX + 34, headY - 15, 3.2, 3.2, PAL.ink);
    roundRectPath(ctx, headX - 13, headY - 27, 26, 13, 5);
    ctx.fill();
  } else if (role === "emperor") {
    ctx.fillStyle = "#24201C";
    roundRectPath(ctx, headX - 14, headY - 29, 28, 15, 7);
    ctx.fill();
    ctx.strokeStyle = PAL.ochre;
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(headX - 10, headY - 24);
    ctx.lineTo(headX - 22, headY - 34);
    ctx.moveTo(headX + 10, headY - 24);
    ctx.lineTo(headX + 22, headY - 34);
    ctx.stroke();
    ctx.fillStyle = PAL.ochre;
    ctx.beginPath();
    ctx.arc(headX, headY - 21, 3.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (role === "panmei") {
    ctx.fillStyle = "#2E3236";
    ctx.beginPath();
    ctx.arc(headX, headY - 12, 16, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = PAL.cinnabar;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(headX, headY - 28);
    ctx.quadraticCurveTo(headX - 12, headY - 38, headX - 20, headY - 28);
    ctx.stroke();
  } else if (role === "liyu") {
    ctx.fillStyle = "#4A525D";
    roundRectPath(ctx, headX - 10, headY - 30, 20, 15, 4);
    ctx.fill();
  } else if (role === "baby") {
    ctx.fillStyle = PAL.cinnabar;
    ctx.beginPath();
    ctx.arc(headX, headY - 20, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  if (label) drawActorNameTag(ctx, x, y + 28 * scale, label, cfg.tagColor);
}

function clearStage(ctx, w, h, subtitleTag) {
  ctx.clearRect(0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "rgba(253, 249, 240, 0.94)");
  g.addColorStop(1, "rgba(241, 232, 214, 0.96)");
  ctx.fillStyle = g;
  roundRectPath(ctx, 4, 4, w - 8, h - 8, 16);
  ctx.fill();
  ctx.strokeStyle = "rgba(155, 118, 86, 0.45)";
  ctx.lineWidth = 2.2;
  ctx.stroke();

  if (subtitleTag) {
    ctx.save();
    ctx.font = '800 20px "Noto Serif CJK SC", "Songti SC", serif';
    const tw = ctx.measureText(subtitleTag).width + 28;
    ctx.fillStyle = "rgba(197, 58, 39, 0.12)";
    ctx.strokeStyle = "rgba(197, 58, 39, 0.45)";
    ctx.lineWidth = 1.6;
    roundRectPath(ctx, 22, 18, tw, 36, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.cinnabar;
    ctx.textBaseline = "middle";
    ctx.fillText(subtitleTag, 36, 36);
    ctx.restore();
  }
}

// Logical stage canvas = 800 x 660 (rendered at 2x HiDPI: 1600 x 1320)
const STAGES = {
  0(ctx, w, h, p, t) {
    clearStage(ctx, w, h, "水墨剧场 · 北宋开宝九年献俘大殿");
    const floorY = h - 92;
    brushLine(ctx, 42, floorY, w - 42, floorY, 3.6, 3.6, "rgba(27,29,31,0.28)");
    ctx.fillStyle = "rgba(180, 119, 27, 0.15)";
    ctx.fillRect(48, floorY - 52, 200, 52);
    brushLine(ctx, 48, floorY - 52, 248, floorY - 52, 4, 4, PAL.ochre);

    const laughPhase = smooth01((p - 0.44) / 0.18);
    drawStickActor(ctx, 148, floorY - 52, {
      role: "emperor", scale: 1.40, facing: 1,
      pose: laughPhase > 0.5 ? "cheer" : "point",
      expr: laughPhase > 0.5 ? "laugh" : "solemn",
      t, label: "宋太祖 赵匡胤", tagColor: PAL.ochre,
    });
    const retract = smooth01((p - 0.18) / 0.22);
    drawSeal(ctx, lerp(338, 224, retract), lerp(floorY - 190, floorY - 220, retract), 56, "使相", PAL.ochre);

    drawStickActor(ctx, 452, floorY, {
      role: "panmei", scale: 1.34, facing: -1,
      pose: "stand", expr: p > 0.36 ? "side_eye" : "calm",
      t, label: "副帅 潘美", tagColor: PAL.cinnabar,
    });
    drawStickActor(ctx, 646, floorY, {
      role: "caobin", scale: 1.34, facing: -1,
      pose: "bow", expr: "calm",
      t, label: "主帅 曹彬", tagColor: PAL.azurite,
    });
    if (p > 0.36) {
      ctx.save();
      ctx.setLineDash([7, 7]);
      ctx.strokeStyle = PAL.cinnabar;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(476, floorY - 140);
      ctx.lineTo(614, floorY - 130);
      ctx.stroke();
      ctx.restore();
      drawSpeechBubble(ctx, 510, floorY - 266, "（窃视微笑）\n真被曹公猜中了…", {
        alpha: smooth01((p - 0.36) / 0.12), accent: PAL.cinnabar, fontSize: 22,
      });
    }
    if (laughPhase > 0.25) {
      drawSpeechBubble(ctx, 178, floorY - 310, "哈哈大笑！\n赐钱二十万！", {
        alpha: smooth01((p - 0.50) / 0.12), accent: PAL.ochre, fontSize: 22.5,
      });
    }
  },

  1(ctx, w, h, p, t) {
    clearStage(ctx, w, h, "第一幕 · 周岁抓印 → 轻舟四追 → 籍之衣柜");
    ctx.save();
    ctx.fillStyle = "rgba(255,252,244,0.88)";
    ctx.strokeStyle = "rgba(180,119,27,0.4)";
    ctx.lineWidth = 1.8;
    roundRectPath(ctx, 24, 68, w - 48, 118, 12);
    ctx.fill();
    ctx.stroke();
    drawStickActor(ctx, 118, 172, { role: "baby", scale: 0.84, pose: "cheer", expr: "laugh", t });
    ctx.font = '700 20.5px "Noto Serif CJK SC", serif';
    ctx.fillStyle = PAL.inkSoft;
    ctx.fillText("① 左手持干戈（武）   ② 右手持俎豆（礼）", 192, 112);
    ctx.fillStyle = PAL.cinnabar;
    ctx.font = '900 22px "Noto Serif CJK SC", serif';
    ctx.fillText("③ 斯须取一印 → 儒将气象！", 192, 152);
    drawSeal(ctx, w - 76, 127, 56, "将印", PAL.cinnabar);
    ctx.restore();

    const waterY = h - 92;
    ctx.save();
    ctx.strokeStyle = PAL.azurite;
    ctx.lineWidth = 2.8;
    for (let row = 0; row < 2; row += 1) {
      ctx.globalAlpha = 0.35 - row * 0.12;
      ctx.beginPath();
      for (let x = 28; x < w - 28; x += 16) {
        const wy = waterY + row * 18 + Math.sin(x * 0.032 + t * 3.5 + row) * 5;
        if (x === 28) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
    ctx.restore();

    const chaseP = clamp((p - 0.22) / 0.45, 0, 1);
    const chaseCount = Math.min(4, Math.max(1, Math.floor(chaseP * 4.2) + 1));
    const boat1X = lerp(110, 238, smooth01(chaseP));
    const boat1Y = waterY - 4 + Math.sin(t * 3.5) * 3;
    ctx.fillStyle = "#8C5D34";
    ctx.beginPath();
    ctx.moveTo(boat1X - 78, boat1Y - 16);
    ctx.quadraticCurveTo(boat1X, boat1Y + 18, boat1X + 86, boat1Y - 18);
    ctx.closePath();
    ctx.fill();
    drawStickActor(ctx, boat1X - 18, boat1Y - 14, {
      role: "envoy", scale: 1.10, facing: 1, pose: "row", expr: "solemn",
      t, label: "吴越送礼使", tagColor: PAL.inkSoft,
    });
    ctx.fillStyle = PAL.ochre;
    ctx.fillRect(boat1X + 24, boat1Y - 44, 32, 26);

    if (p > 0.22 && p < 0.78) {
      drawSpeechBubble(ctx, boat1X + 18, boat1Y - 190, `追赠第 ${chaseCount} 次！\n请收私觌之礼`, {
        accent: PAL.ochre, fontSize: 21,
      });
    }

    const boat2X = 562;
    const boat2Y = waterY - 6 + Math.cos(t * 2.8) * 2.5;
    ctx.fillStyle = "#6B4526";
    ctx.beginPath();
    ctx.moveTo(boat2X - 122, boat2Y - 18);
    ctx.quadraticCurveTo(boat2X, boat2Y + 20, boat2X + 132, boat2Y - 20);
    ctx.closePath();
    ctx.fill();

    const acceptPhase = smooth01((p - 0.66) / 0.16);
    drawStickActor(ctx, boat2X - 34, boat2Y - 16, {
      role: "caobin", scale: 1.20,
      facing: acceptPhase > 0.5 ? 1 : -1,
      pose: acceptPhase > 0.5 ? "point" : "cup_hands",
      expr: "calm", t, label: "曹彬", tagColor: PAL.azurite,
    });

    const trunkX = boat2X + 58;
    const trunkY = boat2Y - 76;
    ctx.fillStyle = "#A97142";
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2.6;
    roundRectPath(ctx, trunkX - 36, trunkY, 72, 62, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#FFFDF8";
    ctx.font = '800 18px "Noto Sans CJK SC", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("衣柜", trunkX, trunkY + 50);

    if (p < 0.66) {
      drawSpeechBubble(ctx, boat2X - 16, boat2Y - 208, "终拒之 → 恐「近名」\n（像在沽名钓誉）", {
        alpha: smooth01((p - 0.42) / 0.12), accent: PAL.cinnabar, fontSize: 21,
      });
    } else {
      drawSpeechBubble(ctx, boat2X + 4, boat2Y - 212, "籍之衣柜（登记封存）\n回朝「悉上送官」！", {
        alpha: acceptPhase, accent: PAL.bamboo, fontSize: 21.5,
      });
      drawSeal(ctx, trunkX + 46, trunkY - 12, 52, "送官", PAL.bamboo);
    }
  },

  2(ctx, w, h, p, t) {
    clearStage(ctx, w, h, "");
    const cy = h - 20;
    brushLine(ctx, 20, cy, w - 20, cy, 2.4, 2.4, "rgba(27,29,31,0.22)");
    drawStickActor(ctx, w * 0.50, cy, { role: "caobin", scale: 0.72, facing: -1, pose: "point", expr: "solemn", t });
    const haloX = w * 0.21;
    const haloY = cy - 52;
    ctx.save();
    ctx.strokeStyle = PAL.mulberry;
    ctx.fillStyle = "rgba(142, 41, 73, 0.10)";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(haloX, haloY, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.mulberry;
    ctx.font = '800 15px "Noto Serif CJK SC", serif';
    ctx.textAlign = "center";
    ctx.fillText("虚名光环", haloX, haloY + 5);
    brushLine(ctx, haloX - 22, haloY - 20, haloX + 22, haloY + 20, 3.4, 3.4, PAL.cinnabar);
    ctx.restore();

    const ledX = w * 0.79;
    const ledY = cy - 52;
    ctx.save();
    ctx.fillStyle = "#FFFDF6";
    ctx.strokeStyle = PAL.cinnabar;
    ctx.lineWidth = 2.4;
    roundRectPath(ctx, ledX - 44, ledY - 28, 88, 56, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.cinnabar;
    ctx.font = '800 15.5px "Noto Serif CJK SC", serif';
    ctx.textAlign = "center";
    ctx.fillText("礼单账册", ledX, ledY - 5);
    ctx.fillStyle = PAL.bamboo;
    ctx.font = '800 14.5px "Noto Sans CJK SC", sans-serif';
    ctx.fillText("籍=登记", ledX, ledY + 16);
    ctx.restore();
  },

  3(ctx, w, h, p, t) {
    clearStage(ctx, w, h, "第二幕 · 群居燕会罕预 vs 恭谨守位");
    const floorY = h - 88;
    brushLine(ctx, 36, floorY, w - 36, floorY, 3.4, 3.4, "rgba(27,29,31,0.26)");
    ctx.fillStyle = "rgba(27,29,31,0.09)";
    ctx.fillRect(352, 92, 10, floorY - 92);
    ctx.fillStyle = PAL.inkSoft;
    ctx.font = '800 20px "Noto Sans CJK SC", sans-serif';
    ctx.fillText("私宅宴饮（罕预）", 96, 106);
    ctx.fillStyle = PAL.azurite;
    ctx.fillText("公堂守职（中立不倚）", 456, 106);

    ctx.fillStyle = "#9C6B40";
    ctx.fillRect(126, floorY - 52, 108, 12);
    ctx.fillRect(140, floorY - 40, 10, 40);
    ctx.fillRect(210, floorY - 40, 10, 40);
    drawStickActor(ctx, 92, floorY, { role: "official", scale: 1.16, facing: 1, pose: "cheer", expr: "laugh", t });
    drawStickActor(ctx, 276, floorY, { role: "official", scale: 1.16, facing: -1, pose: "cup_hands", expr: "laugh", t: t + 1.2 });

    ctx.save();
    ctx.fillStyle = PAL.cinnabarBg;
    ctx.strokeStyle = PAL.cinnabar;
    ctx.lineWidth = 2.4;
    roundRectPath(ctx, 48, floorY - 252, 268, 48, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.cinnabar;
    ctx.font = '800 20px "Noto Sans CJK SC", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("曹彬：罕预（极少参与）", 182, floorY - 221);
    ctx.restore();

    drawStickActor(ctx, 466, floorY, {
      role: "emperor", scale: 1.30, facing: 1, pose: "point", expr: "calm",
      t, label: "宋太祖（器重）", tagColor: PAL.ochre,
    });
    drawStickActor(ctx, 666, floorY, {
      role: "caobin", scale: 1.26, facing: -1, pose: "bow", expr: "solemn",
      t, label: "曹彬（周室亲）", tagColor: PAL.azurite,
    });
    if (p < 0.56) {
      drawSpeechBubble(ctx, 515, floorY - 258, "非公事未尝造门！\n此人清正可重用", {
        alpha: smooth01((p - 0.10) / 0.14), accent: PAL.ochre, fontSize: 21,
      });
    } else {
      drawSpeechBubble(ctx, 586, floorY - 258, "臣为后周皇室姻亲\n靖恭守位，安敢妄有结交？", {
        alpha: smooth01((p - 0.56) / 0.14), accent: PAL.azurite, fontSize: 20.5,
      });
    }
  },

  4(ctx, w, h, p, t) {
    clearStage(ctx, w, h, "第三幕 · 金陵城垂克：称疾立誓，不妄杀一人");
    const floorY = h - 86;
    brushLine(ctx, 32, floorY, w - 32, floorY, 3.4, 3.4, "rgba(27,29,31,0.26)");
    const phase2 = smooth01((p - 0.64) / 0.16);
    const wallX = 548;
    ctx.save();
    ctx.fillStyle = "#C9BCA6";
    ctx.strokeStyle = PAL.inkSoft;
    ctx.lineWidth = 2.8;
    ctx.fillRect(wallX, 146, 206, floorY - 146);
    ctx.strokeRect(wallX, 146, 206, floorY - 146);
    for (let bx = wallX; bx < wallX + 195; bx += 40) {
      ctx.fillRect(bx, 124, 24, 22);
      ctx.strokeRect(bx, 124, 24, 22);
    }
    ctx.fillStyle = phase2 > 0.5 ? "#EFE4CE" : "#5C432D";
    ctx.beginPath();
    ctx.arc(wallX + 103, floorY, 46, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.ink;
    ctx.font = '800 22px "Noto Serif CJK SC", serif';
    ctx.textAlign = "center";
    ctx.fillText("南唐·金陵城", wallX + 103, 190);
    ctx.restore();

    if (phase2 < 0.55) {
      drawStickActor(ctx, 184, floorY - 30, {
        role: "caobin", pose: "lie", scale: 1.22, t, label: "主帅曹彬（忽称疾）", tagColor: PAL.azurite,
      });
      const incX = 352;
      ctx.fillStyle = PAL.ochre;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(incX, floorY - 28, 18, 0, Math.PI);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "rgba(197, 58, 39, 0.58)";
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(incX, floorY - 40);
      ctx.bezierCurveTo(incX - 14, floorY - 78, incX + 14, floorY - 110, incX, floorY - 142);
      ctx.stroke();
      drawStickActor(ctx, 434, floorY, {
        role: "panmei", scale: 1.18, facing: -1, pose: "swear", expr: "solemn",
        t, label: "诸将立誓", tagColor: PAL.cinnabar,
      });
      drawStickActor(ctx, 502, floorY, { role: "panmei", scale: 1.10, facing: -1, pose: "swear", expr: "solemn", t: t + 0.6 });
      drawSpeechBubble(ctx, 220, floorY - 268, "余疾非药石能愈！\n须诸公誓：克城不妄杀一人！", {
        alpha: smooth01((p - 0.14) / 0.14), accent: PAL.cinnabar, fontSize: 21.5,
      });
    } else {
      drawStickActor(ctx, 286, floorY, {
        role: "caobin", scale: 1.34, facing: 1, pose: "cup_hands", expr: "calm",
        t, label: "曹彬（待以宾礼）", tagColor: PAL.bamboo,
      });
      drawStickActor(ctx, 476, floorY, {
        role: "liyu", scale: 1.24, facing: -1, pose: "bow", expr: "solemn",
        t, label: "南唐后主 李煜", tagColor: PAL.inkSoft,
      });
      drawSpeechBubble(ctx, 324, floorY - 270, "兵不血刃破金陵！\n李煜君臣百姓「卒赖保全」", {
        alpha: smooth01((p - 0.66) / 0.14), accent: PAL.bamboo, fontSize: 22,
      });
      drawSeal(ctx, 118, floorY - 154, 66, "仁恕", PAL.bamboo);
    }
  },

  5(ctx, w, h, p, t) {
    clearStage(ctx, w, h, "第四幕 · 出征前神预言 vs 献俘日两声笑");
    const floorY = h - 84;
    brushLine(ctx, 32, floorY, w - 32, floorY, 3.2, 3.2, "rgba(27,29,31,0.25)");
    ctx.save();
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = "rgba(180, 119, 27, 0.58)";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(328, 82);
    ctx.lineTo(328, floorY);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = PAL.ochre;
    ctx.font = '800 21px "Noto Serif CJK SC", serif';
    ctx.fillText("【出征前】预以为贺", 60, 102);

    drawStickActor(ctx, 94, floorY, { role: "panmei", scale: 1.12, facing: 1, pose: "cup_hands", expr: "laugh", t, label: "潘美", tagColor: PAL.cinnabar });
    drawStickActor(ctx, 236, floorY, { role: "caobin", scale: 1.14, facing: -1, pose: "point", expr: "calm", t, label: "曹彬", tagColor: PAL.azurite });
    drawSpeechBubble(ctx, 168, floorY - 246, p < 0.36 ? "潘美：提前道喜！" : "曹彬：太原未平尔！", {
      accent: p < 0.36 ? PAL.cinnabar : PAL.azurite, fontSize: 21,
    });

    ctx.fillStyle = PAL.cinnabar;
    ctx.font = '800 21px "Noto Serif CJK SC", serif';
    ctx.fillText("【凯旋日】窃视微笑 → 上亦大笑", 368, 102);

    const bigLaugh = smooth01((p - 0.76) / 0.14);
    drawStickActor(ctx, 408, floorY - 24, {
      role: "emperor", scale: 1.22, facing: 1,
      pose: bigLaugh > 0.4 ? "cheer" : "point",
      expr: bigLaugh > 0.4 ? "laugh" : "calm",
      t, label: "太祖", tagColor: PAL.ochre,
    });
    drawStickActor(ctx, 560, floorY, {
      role: "panmei", scale: 1.14, facing: 1, pose: "stand",
      expr: p > 0.52 ? "side_eye" : "calm",
      t, label: "潘美", tagColor: PAL.cinnabar,
    });
    drawStickActor(ctx, 704, floorY, {
      role: "caobin", scale: 1.14, facing: -1, pose: "bow", expr: "calm",
      t, label: "曹彬", tagColor: PAL.azurite,
    });

    if (p >= 0.48 && p < 0.76) {
      drawSpeechBubble(ctx, 560, floorY - 252, "太祖：刘继元未下，姑少待之\n潘美：（偷瞄曹彬微笑）", {
        accent: PAL.cinnabar, fontSize: 20.5,
      });
    } else if (p >= 0.76) {
      drawSpeechBubble(ctx, 554, floorY - 260, "太祖大笑：果然瞒不过你！\n赐钱二十万贯！", {
        accent: PAL.ochre, fontSize: 21,
      });
      for (let ci = 0; ci < 5; ci += 1) {
        const cx = 640 + (ci - 2) * 22;
        const cy = floorY - 160 + Math.sin(t * 5 + ci) * 5;
        ctx.fillStyle = "#D99B26";
        ctx.strokeStyle = PAL.ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = PAL.paperHi;
        ctx.fillRect(cx - 3.5, cy - 3.5, 7, 7);
      }
    }
  },

  6(ctx, w, h, p, t) {
    clearStage(ctx, w, h, "知人论世 · 五代前车之鉴与宋初御将天平");
    const cx = w * 0.5;
    const baseY = h - 62;
    brushLine(ctx, cx, baseY, cx, 146, 6.5, 5.5, PAL.ink);
    ctx.fillStyle = PAL.ink;
    roundRectPath(ctx, cx - 64, baseY - 14, 128, 16, 6);
    ctx.fill();

    const tilt = Math.sin(t * 1.8) * 0.045 - 0.055 * smooth01((p - 0.3) / 0.3);
    ctx.save();
    ctx.translate(cx, 164);
    ctx.rotate(tilt);
    brushLine(ctx, -250, 0, 250, 0, 6.5, 6.5, PAL.ochre);

    brushLine(ctx, -236, 0, -236, 86, 3, 3, PAL.inkSoft);
    ctx.fillStyle = PAL.cinnabarBg;
    ctx.strokeStyle = PAL.cinnabar;
    ctx.lineWidth = 2.8;
    roundRectPath(ctx, -348, 86, 224, 124, 12);
    ctx.fill();
    ctx.stroke();
    drawSeal(ctx, -236, 126, 46, "使相", PAL.cinnabar);
    ctx.fillStyle = PAL.ink;
    ctx.font = '800 19.5px "Noto Sans CJK SC", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("北汉太原未下", -236, 174);
    ctx.fillStyle = PAL.cinnabar;
    ctx.fillText("留悬赏 · 防骄满", -236, 199);

    brushLine(ctx, 236, 0, 236, 86, 3, 3, PAL.inkSoft);
    ctx.fillStyle = PAL.bambooBg;
    ctx.strokeStyle = PAL.bamboo;
    ctx.lineWidth = 2.8;
    roundRectPath(ctx, 124, 86, 224, 124, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.bamboo;
    ctx.font = '900 22px "Noto Serif CJK SC", serif';
    ctx.fillText("赐钱二十万", 236, 126);
    ctx.fillStyle = PAL.ink;
    ctx.font = '700 19px "Noto Sans CJK SC", sans-serif';
    ctx.fillText("“好官不过多得钱”", 236, 162);
    ctx.fillStyle = PAL.bamboo;
    ctx.fillText("谦退给台阶 · 善终", 236, 194);
    ctx.restore();

    drawStickActor(ctx, cx - 122, baseY, { role: "emperor", scale: 1.05, facing: 1, pose: "cup_hands", expr: "laugh", t });
    drawStickActor(ctx, cx + 122, baseY, { role: "caobin", scale: 1.05, facing: -1, pose: "bow", expr: "calm", t });
  },

  7(ctx, w, h, p, t) {
    clearStage(ctx, w, h, "文意实证 · 皇帝亲手调药痛哭 → 击碎「心存戒备」错项");
    const floorY = h - 84;
    brushLine(ctx, 36, floorY, w - 36, floorY, 3.2, 3.2, "rgba(27,29,31,0.24)");
    drawStickActor(ctx, 174, floorY - 28, {
      role: "caobin", pose: "lie", scale: 1.18, t, label: "晚年曹彬被疾", tagColor: PAL.azurite,
    });
    drawStickActor(ctx, 356, floorY, {
      role: "emperor", scale: 1.26, facing: -1, pose: "cup_hands", expr: "solemn",
      t, label: "亲手和药·赐白金万两", tagColor: PAL.ochre,
    });
    ctx.fillStyle = "#8B4513";
    ctx.beginPath();
    ctx.arc(302, floorY - 102, 15, 0, Math.PI);
    ctx.fill();

    const smash = smooth01((p - 0.36) / 0.16);
    ctx.save();
    ctx.translate(602, 236);
    ctx.fillStyle = "#FCEEEF";
    ctx.strokeStyle = PAL.mulberry;
    ctx.lineWidth = 3;
    roundRectPath(ctx, -156, -98, 312, 196, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.mulberry;
    ctx.font = '800 21px "Noto Sans CJK SC", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("高考第(4)题 D 项：", 0, -54);
    ctx.font = '800 23px "Noto Serif CJK SC", serif';
    ctx.fillText("“宋太祖虽器重他，", 0, -14);
    ctx.fillText("但心存戒备、有所防范”", 0, 22);
    if (smash > 0.1) {
      ctx.globalAlpha = smash;
      brushLine(ctx, -124, -66, 124, 58, 6.5, 6.5, PAL.cinnabar);
      brushLine(ctx, 124, -66, -124, 58, 6.5, 6.5, PAL.cinnabar);
      ctx.fillStyle = PAL.cinnabar;
      ctx.font = '900 23px "Noto Sans CJK SC", sans-serif';
      ctx.fillText("✕ 于文无据 · 过度脑补！", 0, 74);
    }
    ctx.restore();
  },
};

// =========================================================================
// UPRIGHT RESPONSIVE STAGE MARKUP (12 Full Cards including Q1–Q5 Walkthrough)
// =========================================================================

const STAGE_HTML = `
<div class="xs-sticky" data-xs-sticky>
  <canvas class="xs-bg" data-xs-bg></canvas>

  <!-- Top HUD -->
  <div class="xs-hud-top">
    <div class="xs-hud-left">
      <div class="xs-act-pill"><span class="xs-dot"></span><span data-xs-act>卷首 · 朝堂上的两声笑</span></div>
      <div class="xs-legend">
        <span><i style="background:#C53A27"></i>朱印:实词/活用</span>
        <span><i style="background:#185770"></i>石青:虚词/句式</span>
        <span><i style="background:#A96B12"></i>泥金:字音/专名</span>
        <span><i style="background:#1F684A"></i>竹青/黛紫:真题排雷</span>
      </div>
    </div>
    <div class="xs-hud-right">
      <span class="xs-step-pill" data-xs-step>1 / 12</span>
      <button type="button" class="xs-ctrl-btn" data-xs-fs aria-label="切换全屏剧场" title="全屏剧场（滚轮/触控直接推进）">⤢ 全屏</button>
    </div>
  </div>

  <!-- Portrait Mobile Sub-Pane Switcher (hidden on desktop) -->
  <div class="xs-pane-bar" data-xs-panes></div>

  <!-- Strictly Upright 0° Responsive Slide Deck -->
  <div class="xs-deck" data-xs-deck>

    <!-- 0: 卷首 -->
    <section class="xs-st" data-xs-st="0">
      <div class="xs-st-head">
        <div class="xs-st-tg"><span class="xs-seal">2013 北京高考</span><h3>《宋史·曹彬列传》：朝堂上的两声神秘微笑</h3></div>
        <span class="xs-pill" style="color:#C53A27;background:#FCE7E2;">字词 · 文意 · 论世 · 真题</span>
      </div>
      <div class="xs-st-body">
        <div class="xs-wood">
          <div>
            <div class="xs-eyebrow">【开篇悬念 · 压轴第(5)题原句】</div>
            <p class="xs-quote">
              及还，献俘。上谓曰：“本授卿<span class="xs-zhuan">使相<sup>极品宰相衔</sup></span>，然刘继元未下，<span class="xs-xu">姑少待之<sup>暂且</sup></span>。”
              美<span class="xs-shi">窃视<sup>偷看</sup></span>彬微笑。上觉，<span class="xs-xu">遽诘所以<sup>急追问缘故</sup></span>，美以实对。上亦<span class="xs-shi">大笑<sup>知心解嘲</sup></span>，乃赐彬钱二十万。
            </p>
          </div>
          <div class="xs-stack">
            <div class="xs-chip xs-rev" data-st="0" data-at="0.10"><strong>一 · 字词破译</strong>：实词活用（籍/典/预）、虚词（以/之）、古今陷阱（近名）</div>
            <div class="xs-chip xu xs-rev" data-st="0" data-at="0.34"><strong>二 · 文意论世</strong>：廉不近名 → 仁不妄杀 → 宋初御将天平（紧扣文本）</div>
            <div class="xs-chip ok xs-rev" data-st="0" data-at="0.60"><strong>三 · 五题精解</strong>：第 (1)–(4) 题逐项排雷 + 第 (5) 题主观满分模板</div>
          </div>
        </div>
        <div class="xs-cv-wrap"><canvas data-xs-cv="0" width="1600" height="1320"></canvas></div>
      </div>
    </section>

    <!-- 1: 壹·吴越 -->
    <section class="xs-st" data-xs-st="1">
      <div class="xs-st-head">
        <div class="xs-st-tg"><span class="xs-seal">第 壹 幕</span><h3>周岁抓印与出使吴越：廉洁，但绝不沽名钓誉</h3></div>
        <span class="xs-pill" style="color:#185770;background:#DDEEEF;">叙事与字词初探</span>
      </div>
      <div class="xs-st-body">
        <div class="xs-wood">
          <p class="xs-quote xs-quote-md">
            彬始生周岁，父母<span class="xs-xu">以<sup>介:用/拿</sup></span>百玩之具罗于席，左手持<span class="xs-zhuan">干戈<sup>兵器</sup></span>，右手持<span class="xs-zhuan">俎豆<sup>礼器</sup></span>，斯须取一印。<br/>
            使吴越，致命<span class="xs-shi">讫<sup>完毕</sup></span>即还，<span class="xs-zhuan">私觌<sup>dí·私见</sup></span>之礼一无所受。吴越人<span class="xs-xu">以<sup>介:用/拿</sup></span>轻舟追<span class="xs-shi">遗<sup>wèi·赠</sup></span>之，至于数四。彬曰：“吾终拒之，<span class="xs-xu">是近名也<sup>接近追名</sup></span>。”遂受而<span class="xs-shi">籍<sup>名→动:登记</sup></span>之衣柜，悉上送官。
          </p>
          <div class="xs-stack">
            <div class="xs-chip zhuan xs-rev" data-st="1" data-at="0.14"><strong>私觌（dí）</strong>：私下相见的赠礼。公事办毕即返，分毫不取。</div>
            <div class="xs-chip ok xs-rev" data-st="1" data-at="0.54"><strong>清廉且变通（第4题A ✓）</strong>：怕死拒显得沽名钓誉，收下造册全交国库！</div>
          </div>
        </div>
        <div class="xs-cv-wrap"><canvas data-xs-cv="1" width="1600" height="1320"></canvas></div>
      </div>
    </section>

    <!-- 2: 贰·字词显微镜 -->
    <section class="xs-st" data-xs-st="2">
      <div class="xs-st-head">
        <div class="xs-st-tg"><span class="xs-seal">第 贰 幕</span><h3>字词显微镜：词类活用、虚词辨析与古今陷阱</h3></div>
        <span class="xs-pill" style="color:#C53A27;background:#FCE7E2;">重点一 · 字词精析</span>
      </div>
      <div class="xs-lex-cols">
        <div class="xs-lex-card xs-rev" data-st="2" data-at="0.10" style="border-top:5px solid #C53A27;">
          <div class="xs-eyebrow">【朱砂实词印 · 真题(1)A】</div>
          <div class="xs-big-char" style="color:#C53A27;">籍 <small style="background:#FCE7E2;">名作动</small></div>
          <div class="xs-lex-quote">原句：“遂受而<strong style="color:#C53A27;">籍</strong>之衣柜”</div>
          <p class="xs-lex-desc">后接代词宾语<strong>「之」</strong>，与动词「受」并列，故名词活用作动词：<strong>登记造册</strong>。</p>
          <div class="xs-chip ok" style="margin-top:auto;"><strong>课内迁移</strong>：《鸿门宴》“<strong>籍</strong>吏民，封府库”！</div>
        </div>
        <div class="xs-lex-card xs-rev" data-st="2" data-at="0.38" style="border-top:5px solid #185770;">
          <div class="xs-eyebrow" style="color:#185770;">【石青虚词括 · 真题(2)A】</div>
          <div class="xs-big-char" style="color:#185770;">以 <small style="background:#DDEEEF;">介词辨析</small></div>
          <div class="xs-chip xu">① <strong>以</strong>百玩之具罗于席 → <strong>用、拿</strong>（摆放物品）</div>
          <div class="xs-chip xu">② <strong>以</strong>轻舟追遗之 → <strong>用、拿</strong>（驾舟追赠）</div>
          <p class="xs-lex-desc" style="margin-top:auto;">两句均作介词<strong>「用、拿」</strong>，真题(2)A 用法<strong>相同 ✓</strong>！</p>
        </div>
        <div class="xs-lex-card xs-rev" data-st="2" data-at="0.64" style="border-top:5px solid #1F684A;">
          <div class="xs-eyebrow" style="color:#8E2949;">【排雷笺 · 真题(3)B 答案】</div>
          <div class="xs-big-char" style="font-size:clamp(24px,2.2vw,34px);color:#1B1D1F;">“是<span style="color:#C53A27;">近名</span>也”</div>
          <div class="xs-chip trap"><span class="xs-slash">✕ 错项：就会得到好的名声</span></div>
          <div class="xs-chip ok"><strong>✓ 正训：这是接近沽名钓誉！</strong></div>
          <div class="xs-mini-cv"><canvas data-xs-cv="2" width="1040" height="310"></canvas></div>
        </div>
      </div>
    </section>

    <!-- 3: 叁·中立不倚 -->
    <section class="xs-st" data-xs-st="3">
      <div class="xs-st-head">
        <div class="xs-st-tg"><span class="xs-seal">第 叁 幕</span><h3>中立不倚与“罕预燕会”：后周皇亲的自律边界</h3></div>
        <span class="xs-pill" style="color:#A96B12;background:#F9ECCE;">伏笔 ·「罕预」= 极少参与</span>
      </div>
      <div class="xs-st-body">
        <div class="xs-wood">
          <p class="xs-quote xs-quote-md">
            初，太祖<span class="xs-shi">典<sup>掌管</sup></span>禁旅，彬中立不倚，非公事未尝<span class="xs-shi">造门<sup>登门</sup></span>，群居燕会，亦所<span class="xs-shi">罕预<sup>极少参与!</sup></span>，由是器重焉。<br/>
            谓曰：“我<span class="xs-zhuan">畴昔<sup>往日</sup></span>常欲亲汝，汝<span class="xs-xu">何故<sup>什么缘故</sup></span>疏我？”彬曰：“臣为<span class="xs-zhuan">周室亲<sup>后周姻亲</sup></span>，靖恭守位，安敢妄有结交？”
          </p>
          <div class="xs-stack">
            <div class="xs-chip xs-rev" data-st="3" data-at="0.16"><strong>真题(1)B「典禁旅」</strong>：「典」= 主管、掌管（正确 ✓）。</div>
            <div class="xs-chip trap xs-rev" data-st="3" data-at="0.46"><strong>核心伏笔「罕预」</strong>：此处「预」才是<strong>参与</strong>！谨防命题人套用到后文「预以为贺」！</div>
          </div>
        </div>
        <div class="xs-cv-wrap"><canvas data-xs-cv="3" width="1600" height="1320"></canvas></div>
      </div>
    </section>

    <!-- 4: 肆·金陵装病 -->
    <section class="xs-st" data-xs-st="4">
      <div class="xs-st-head">
        <div class="xs-st-tg"><span class="xs-seal">第 肆 幕</span><h3>金陵城下“忽称疾”：焚香立誓，救活满城百姓</h3></div>
        <span class="xs-pill" style="color:#1F684A;background:#DFEFE7;">重点二 · 文意与人物</span>
      </div>
      <div class="xs-st-body">
        <div class="xs-wood">
          <p class="xs-quote xs-quote-md">
            城<span class="xs-shi">垂克<sup>将要攻克</sup></span>，彬忽称疾不视事。彬曰：“余之疾非<span class="xs-zhuan">药石<sup>汤药针石</sup></span>所能愈，惟须诸公诚心自誓，<span class="xs-xu">以<sup>在…时</sup></span>克城之日，不妄杀一人，则自愈矣。”<br/>
            诸将许诺，城陷。煜诣军门请罪，彬<span class="xs-xu">待以宾礼<sup>状语后置</sup></span>，请煜入宫<span class="xs-shi">治装<sup>收拾行装</sup></span>……煜之君臣，卒赖保全。
          </p>
          <div class="xs-stack">
            <div class="xs-chip ok xs-rev" data-st="4" data-at="0.22"><strong>仁心统帅（真题4C ✓）</strong>：借称病约束骄兵，破城不妄杀一人。</div>
            <div class="xs-chip zhuan xs-rev" data-st="4" data-at="0.60"><strong>识人之明</strong>：断定李煜“素懦无断，必不能自引决”，以宾礼保全亡国君臣。</div>
          </div>
        </div>
        <div class="xs-cv-wrap"><canvas data-xs-cv="4" width="1600" height="1320"></canvas></div>
      </div>
    </section>

    <!-- 5: 伍·使相与两笑 -->
    <section class="xs-st" data-xs-st="5">
      <div class="xs-st-head">
        <div class="xs-st-tg"><span class="xs-seal">第 伍 幕</span><h3>「预以为贺」满分陷阱与朝堂君臣两声笑</h3></div>
        <span class="xs-pill" style="color:#C53A27;background:#FCE7E2;">真题(1)C + 压轴第(5)题</span>
      </div>
      <div class="xs-st-body">
        <div class="xs-wood">
          <p class="xs-quote xs-quote-md">
            初，<span class="xs-xu">彬之总师也<sup>主谓取独</sup></span>，太祖曰：“<span class="xs-shi">俟<sup>等到</sup></span>克李煜，当以卿为<span class="xs-zhuan">使相<sup>极品荣衔</sup></span>。”潘美<span class="xs-shi">预<sup>预先·提前!</sup></span>以为贺。彬曰：“太原未平尔。”<br/>
            及还，上曰：“刘继元未下，姑少待之。”美<span class="xs-shi">窃视彬微笑<sup>第一笑</sup></span>。上<span class="xs-xu">遽诘所以<sup>急追问缘故</sup></span>，美以实对。<span class="xs-shi">上亦大笑<sup>第二笑</sup></span>，赐钱二十万。
          </p>
          <div class="xs-stack">
            <div class="xs-chip trap xs-rev" data-st="5" data-at="0.18"><strong>真题(1)C 陷阱</strong>：「预以为贺」之「预」作状语 = <strong>预先、提前</strong>（绝非<span class="xs-slash">参与 ✕</span>）！</div>
            <div class="xs-chip ok xs-rev" data-st="5" data-at="0.58"><strong>双笑伏笔</strong>：①潘美笑神预言成真；②太祖笑心思被看破自我解嘲并赐钱！</div>
          </div>
        </div>
        <div class="xs-cv-wrap"><canvas data-xs-cv="5" width="1600" height="1320"></canvas></div>
      </div>
    </section>

    <!-- 6: 陆·知人论世 -->
    <section class="xs-st" data-xs-st="6">
      <div class="xs-st-head">
        <div class="xs-st-tg"><span class="xs-seal">第 陆 幕</span><h3>知人论世：从五代乱世看懂宋太祖的“使相天平”</h3></div>
        <span class="xs-pill" style="color:#A96B12;background:#F9ECCE;">重点三 · 知人论世</span>
      </div>
      <div class="xs-st-body">
        <div class="xs-wood" style="background:#FFFDF8;">
          <div class="xs-stack">
            <div class="xs-chip zhuan xs-rev" data-st="6" data-at="0.08"><strong>① 论世 · 五代宿疾与宋初国策</strong><br/>五代武将拥兵自立，宋太祖深知统御分寸。<strong>「使相」</strong>（节度使兼宰相衔）是武将最高荣誉天花板。</div>
            <div class="xs-chip xs-rev" data-st="6" data-at="0.38"><strong>② 知帝 · 为何借“太原未平”缓授使相？</strong><br/>北汉（太原刘继元）尚存，若此刻封到顶，诸将易骄满懈怠；留使相作悬赏、改赐重金，是激励权衡！</div>
            <div class="xs-chip ok xs-rev" data-st="6" data-at="0.68"><strong>③ 知人 · 曹彬“好官不过多得钱耳”的智慧</strong><br/>战前不居功、退朝自谦要钱，用幽默给足皇帝台阶，成就君臣善终佳话！</div>
          </div>
        </div>
        <div class="xs-cv-wrap"><canvas data-xs-cv="6" width="1600" height="1320"></canvas></div>
      </div>
    </section>

    <!-- 7: 柒·晚年恩遇与排雷 -->
    <section class="xs-st" data-xs-st="7">
      <div class="xs-st-head">
        <div class="xs-st-tg"><span class="xs-seal">第 柒 幕</span><h3>高考文意题铁律：知人论世 ≠ 脱离文本过度脑补！</h3></div>
        <span class="xs-pill" style="color:#8E2949;background:#FCE9EE;">晚年实证 · 拒绝脑补</span>
      </div>
      <div class="xs-st-body">
        <div class="xs-wood">
          <p class="xs-quote">
            咸平二年，被疾。上<span class="xs-shi">趣驾临问<sup>急乘辇探视</sup></span>，<span class="xs-shi">手为和药<sup>亲手调药</sup></span>，<span class="xs-xu">仍<sup>又·并且</sup></span>赐白金万两。六月薨，年六十九。上临哭<span class="xs-xu">之<sup>代词:他(曹彬)</sup></span>恸。
          </p>
          <div class="xs-stack">
            <div class="xs-chip trap xs-rev" data-st="7" data-at="0.22"><strong>✕ 脑补误区</strong>：凭“杯酒释兵权”印象，误选“宋太祖对曹彬心存戒备、有所防范”！</div>
            <div class="xs-chip ok xs-rev" data-st="7" data-at="0.54"><strong>✓ 文本铁证</strong>：从「器重」→「大笑赐钱」→「手为和药、临哭之恸」，全文恩遇极隆，毫无猜忌！</div>
          </div>
        </div>
        <div class="xs-cv-wrap"><canvas data-xs-cv="7" width="1600" height="1320"></canvas></div>
      </div>
    </section>

    <!-- 8: 试题解答① · Q1 & Q2 -->
    <section class="xs-st xs-exam-st" data-xs-st="8">
      <div class="xs-st-head">
        <div class="xs-st-tg"><span class="xs-seal">试题解答 ①</span><h3>2013 北京高考真题精解：第 (1) 题实词 & 第 (2) 题虚词</h3></div>
        <span class="xs-pill" style="color:#C53A27;background:#FCE7E2;">选择题逐项排雷（6分）</span>
      </div>
      <div class="xs-exam-cols">
        <div class="xs-exam-box">
          <div class="xs-exam-head">
            <div class="xs-exam-title">第(1)题：实词解释不正确的一项（3分）</div>
            <span class="xs-ans-stamp xs-rev" data-st="8" data-at="0.46">答案：C</span>
          </div>
          <div class="xs-opt is-ok xs-rev" data-st="8" data-at="0.14">
            <span><strong>A.</strong> 遂受而<strong>籍</strong>之衣柜（登记造册）</span><em class="xs-tag ok">✓ 正确</em>
          </div>
          <div class="xs-opt is-ok xs-rev" data-st="8" data-at="0.22">
            <span><strong>B.</strong> 太祖<strong>典</strong>禁旅（主管，掌管）</span><em class="xs-tag ok">✓ 正确</em>
          </div>
          <div class="xs-opt is-wrong xs-rev" data-st="8" data-at="0.40">
            <span><strong>C.</strong> 副帅潘美<strong>预</strong>以为贺（<span class="xs-slash">参与，加入</span>）<br/><strong style="color:#C53A27;">→ 正解：预先、提前（作状语，区别于“罕预”）</strong></span>
            <em class="xs-tag err">✕ 选 C</em>
          </div>
          <div class="xs-opt is-ok xs-rev" data-st="8" data-at="0.30">
            <span><strong>D.</strong> <strong>仍</strong>赐白金万两（又，并且）</span><em class="xs-tag ok">✓ 正确</em>
          </div>
        </div>

        <div class="xs-exam-box">
          <div class="xs-exam-head">
            <div class="xs-exam-title">第(2)题：虚词意义用法不相同的一项（3分）</div>
            <span class="xs-ans-stamp xs-rev" data-st="8" data-at="0.80">答案：D</span>
          </div>
          <div class="xs-opt is-ok xs-rev" data-st="8" data-at="0.56">
            <span><strong>A. 以</strong>：<strong>以</strong>百玩之具 / <strong>以</strong>轻舟（均作介词：用、拿）</span><em class="xs-tag ok">✓ 相同</em>
          </div>
          <div class="xs-opt is-ok xs-rev" data-st="8" data-at="0.62">
            <span><strong>B. 所</strong>：观其<strong>所</strong>取 / 一无<strong>所</strong>受（均为所字结构）</span><em class="xs-tag ok">✓ 相同</em>
          </div>
          <div class="xs-opt is-ok xs-rev" data-st="8" data-at="0.68">
            <span><strong>C. 何</strong>：汝<strong>何</strong>故疏我 / 吾<strong>何</strong>功哉（疑问：什么）</span><em class="xs-tag ok">✓ 相同</em>
          </div>
          <div class="xs-opt is-wrong xs-rev" data-st="8" data-at="0.76">
            <span><strong>D. 之</strong>：彬<strong>之</strong>总师也（助词：取独） vs 哭<strong>之</strong>恸（代词：他）<br/><strong style="color:#C53A27;">→ 助词 ≠ 代词（典出《论语》“子哭之恸”）</strong></span>
            <em class="xs-tag err">✕ 选 D</em>
          </div>
        </div>
      </div>
    </section>

    <!-- 9: 试题解答② · Q3 & Q4 -->
    <section class="xs-st xs-exam-st" data-xs-st="9">
      <div class="xs-st-head">
        <div class="xs-st-tg"><span class="xs-seal">试题解答 ②</span><h3>2013 北京高考真题精解：第 (3) 题文句 & 第 (4) 题文意</h3></div>
        <span class="xs-pill" style="color:#C53A27;background:#FCE7E2;">文意理解排雷（6分）</span>
      </div>
      <div class="xs-exam-cols">
        <div class="xs-exam-box">
          <div class="xs-exam-head">
            <div class="xs-exam-title">第(3)题：文句解释不符合文意（3分）</div>
            <span class="xs-ans-stamp xs-rev" data-st="9" data-at="0.34">答案：B</span>
          </div>
          <div class="xs-opt is-ok xs-rev" data-st="9" data-at="0.10">
            <span><strong>A.</strong> 使吴越，致命讫即还（传达旨意完毕即返回）</span><em class="xs-tag ok">✓ 正确</em>
          </div>
          <div class="xs-opt is-wrong xs-rev" data-st="9" data-at="0.28">
            <span><strong>B.</strong> 吾终拒之，是近名也（<span class="xs-slash">就会得到好名声</span>）<br/><strong style="color:#C53A27;">→ 正解：这是接近沽名钓誉（追求虚名）！</strong></span>
            <em class="xs-tag err">✕ 选 B</em>
          </div>
          <div class="xs-opt is-ok xs-rev" data-st="9" data-at="0.16">
            <span><strong>C.</strong> 请煜入宫治装（请李煜入宫收拾行装）</span><em class="xs-tag ok">✓ 正确</em>
          </div>
          <div class="xs-opt is-ok xs-rev" data-st="9" data-at="0.22">
            <span><strong>D.</strong> 上觉，遽诘所以（急忙追问其中的缘故）</span><em class="xs-tag ok">✓ 正确</em>
          </div>
        </div>

        <div class="xs-exam-box">
          <div class="xs-exam-head">
            <div class="xs-exam-title">第(4)题：文意分析不符合文意（3分）</div>
            <span class="xs-ans-stamp xs-rev" data-st="9" data-at="0.78">答案：D</span>
          </div>
          <div class="xs-opt is-ok xs-rev" data-st="9" data-at="0.54">
            <span><strong>A.</strong> 拒借公务谋私，处事变通、收礼如数上交</span><em class="xs-tag ok">✓ 正确</em>
          </div>
          <div class="xs-opt is-ok xs-rev" data-st="9" data-at="0.60">
            <span><strong>B.</strong> 中立不倚，不巴结太祖也不结党，深得赏识</span><em class="xs-tag ok">✓ 正确</em>
          </div>
          <div class="xs-opt is-ok xs-rev" data-st="9" data-at="0.66">
            <span><strong>C.</strong> 称病迫诸将誓不妄杀，以宾礼尊重降者李煜</span><em class="xs-tag ok">✓ 正确</em>
          </div>
          <div class="xs-opt is-wrong xs-rev" data-st="9" data-at="0.74">
            <span><strong>D.</strong> 宋太祖虽器重他，<span class="xs-slash">但又心存戒备、有所防范</span><br/><strong style="color:#C53A27;">→ 错因：无中生有！全文始终君臣相知、恩遇极隆</strong></span>
            <em class="xs-tag err">✕ 选 D</em>
          </div>
        </div>
      </div>
    </section>

    <!-- 10: 试题解答③ · Q5 主观压轴 -->
    <section class="xs-st xs-exam-st" data-xs-st="10" style="border-color:#1F684A;">
      <div class="xs-st-head">
        <div class="xs-st-tg"><span class="xs-seal" style="background:#1F684A;">试题解答 ③</span><h3>第 (5) 题主观压轴满分拆解：两处“笑”的踩分模板</h3></div>
        <span class="xs-pill" style="color:#1F684A;background:#DFEFE7;">主观简答题（4分）</span>
      </div>
      <div class="xs-rubric-q">【原题设问】文中第 5 段写道「美窃视彬微笑」「上亦大笑」，请分别简述两处“笑”的缘由。（4 分）</div>
      <div class="xs-exam-cols">
        <div class="xs-exam-box xs-rev" data-st="10" data-at="0.22" style="border-top:5px solid #C53A27;">
          <div class="xs-exam-head">
            <div class="xs-exam-title" style="color:#C53A27;">第一笑 ·「美窃视彬微笑」</div>
            <span class="xs-ans-stamp">2 分</span>
          </div>
          <div class="xs-chip"><strong>① 前情回扣</strong>：出征前太祖许诺封使相，潘美提前道贺，曹彬预言<strong>“太原未平”不会封相</strong>。</div>
          <div class="xs-chip xu"><strong>② 现场印证</strong>：献俘时太祖果然以“刘继元未下”暂缓封相，完全被曹彬说中。</div>
          <div class="xs-chip ok"><strong>③ 标答核心</strong>：潘美见预言应验，佩服曹彬<strong>料事如神</strong>而会心微笑。</div>
        </div>

        <div class="xs-exam-box xs-rev" data-st="10" data-at="0.54" style="border-top:5px solid #A96B12;">
          <div class="xs-exam-head">
            <div class="xs-exam-title" style="color:#A96B12;">第二笑 ·「上亦大笑」</div>
            <span class="xs-ans-stamp" style="background:#A96B12;">2 分</span>
          </div>
          <div class="xs-chip zhuan"><strong>① 现场触发</strong>：太祖察觉偷笑，急忙追问缘故，潘美如实以对。</div>
          <div class="xs-chip"><strong>② 标答核心</strong>：太祖得知心思早被曹彬猜中，既有<strong>自我解嘲</strong>，又<strong>赏识君臣默契</strong>。</div>
          <div class="xs-chip ok"><strong>③ 结果补偿</strong>：大笑化解尴尬，随后<strong>赐钱二十万补偿</strong>。</div>
        </div>
      </div>
      <div class="xs-formula xs-rev" data-st="10" data-at="0.80">
        满分公式：<span>【前情回扣】</span>＋<span>【现场触发】</span>＋<span>【心理剖析】</span> ＝ 分点作答，4 分稳拿！
      </div>
    </section>

    <!-- 11: 终章 -->
    <section class="xs-st xs-exam-st" data-xs-st="11" style="border-color:#C53A27;">
      <div class="xs-st-head">
        <div class="xs-st-tg"><span class="xs-seal">终 章</span><h3>《宋史·曹彬列传》满分答卷与文言文三阶通关法</h3></div>
        <span class="xs-pill" style="color:#1F684A;background:#DFEFE7;">一图速记 · 高考通关</span>
      </div>
      <div class="xs-exam-cols">
        <div class="xs-exam-box" style="justify-content:center;">
          <div class="xs-exam-title" style="color:#C53A27;">【五道高考真题 · 终极答案速览】</div>
          <div class="xs-chip ok"><strong>(1) 实词选错 → C</strong>：「预以为贺」之「预」= 预先、提前（≠ 罕预“参与”）。</div>
          <div class="xs-chip xu"><strong>(2) 虚词选不同 → D</strong>：「彬之总师」（助词取独）≠「哭之恸」（代词：他）；A 项「以」均为介词“用/拿”。</div>
          <div class="xs-chip ok"><strong>(3) 文句选错 → B</strong>：「是近名也」= 接近沽名钓誉（≠ 得到好名声）。</div>
          <div class="xs-chip trap"><strong>(4) 文意选错 → D</strong>：“心存戒备、有所防范”属脱离文本过度脑补。</div>
          <div class="xs-chip zhuan"><strong>(5) 两处“笑”</strong>：潘美笑神预言成真；太祖笑心思被看破自我解嘲并赐钱。</div>
        </div>
        <div class="xs-exam-box" style="background:linear-gradient(180deg,#FFFDF7,#F6ECDA);justify-content:space-around;">
          <div class="xs-exam-title" style="text-align:center;font-size:clamp(19px,1.8vw,26px);">文言文阅读 · 三阶心法</div>
          <div class="xs-chip"><strong>壹 · 字词看语法位置</strong><br/>代词「之」前名作动（籍之），动词前作状语（预以为贺）。</div>
          <div class="xs-chip xu"><strong>贰 · 文意抠原文实证</strong><br/>因果动机核对上下文（拒礼怕近名），绝不凭印象脑补添戏。</div>
          <div class="xs-chip zhuan"><strong>叁 · 知人论世通人心</strong><br/>懂五代宋初兵权制度，方知曹彬「廉、仁、谦」的千古风骨。</div>
        </div>
      </div>
    </section>

  </div>

  <!-- Bottom Narrative Caption + Apple Scrolly Dock -->
  <div class="xs-hud-bottom">
    <div class="xs-caption" data-xs-sub>北宋朝堂上，大将曹彬刚灭了南唐，献俘归来。</div>
    <div class="xs-dock">
      <button type="button" class="xs-play-btn" data-xs-play aria-label="自动巡航开关">▶ 巡航</button>
      <div class="xs-chapters" data-xs-chapters></div>
      <span class="xs-pct" data-xs-pct>0%</span>
    </div>
    <div class="xs-progress-rail"><div class="xs-progress-fill" data-xs-bar></div></div>
  </div>
</div>
`;

// =========================================================================
// MOUNT & LIFECYCLE CONTROLLER
// =========================================================================

function createPaperTile() {
  const tile = document.createElement("canvas");
  tile.width = 512;
  tile.height = 512;
  const pctx = tile.getContext("2d");
  pctx.fillStyle = PAL.paperMid;
  pctx.fillRect(0, 0, 512, 512);
  let seed = 1096;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  pctx.strokeStyle = "rgba(130, 102, 70, 0.085)";
  pctx.lineWidth = 1;
  for (let i = 0; i < 160; i += 1) {
    const fx = rand() * 512;
    const fy = rand() * 512;
    const len = 10 + rand() * 26;
    const ang = rand() * Math.PI * 2;
    pctx.beginPath();
    pctx.moveTo(fx, fy);
    pctx.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
    pctx.stroke();
  }
  pctx.strokeStyle = "rgba(176, 128, 92, 0.07)";
  for (let x = 32; x < 512; x += 64) {
    pctx.beginPath();
    pctx.moveTo(x, 0);
    pctx.lineTo(x, 512);
    pctx.stroke();
  }
  return tile;
}

export function mountXuanScrolly(host) {
  if (!host) return () => {};
  host.innerHTML = STAGE_HTML;

  const sticky = host.querySelector("[data-xs-sticky]");
  const bgCanvas = host.querySelector("[data-xs-bg]");
  const bgCtx = bgCanvas.getContext("2d");
  const actEl = host.querySelector("[data-xs-act]");
  const stepEl = host.querySelector("[data-xs-step]");
  const subEl = host.querySelector("[data-xs-sub]");
  const pctEl = host.querySelector("[data-xs-pct]");
  const barEl = host.querySelector("[data-xs-bar]");
  const playBtn = host.querySelector("[data-xs-play]");
  const fsBtn = host.querySelector("[data-xs-fs]");
  const chaptersWrap = host.querySelector("[data-xs-chapters]");
  const paneBar = host.querySelector("[data-xs-panes]");

  const PANE_DEFS = {
    0: { splits: [0.46], labels: ["① 原文与考点", "② 火柴人剧场"] },
    1: { splits: [0.46], labels: ["① 原文与字词", "② 追舟剧场"] },
    2: { splits: [0.34, 0.67], labels: ["① 籍·名作动", "② 以·用/拿", "③ 是近名也"] },
    3: { splits: [0.46], labels: ["① 原文与伏笔", "② 官场剧场"] },
    4: { splits: [0.46], labels: ["① 原文与仁心", "② 金陵剧场"] },
    5: { splits: [0.46], labels: ["① 原文与陷阱", "② 两笑剧场"] },
    6: { splits: [0.46], labels: ["① 知人论世", "② 御将天平"] },
    7: { splits: [0.46], labels: ["① 晚年铁证", "② 排雷剧场"] },
    8: { splits: [0.50], labels: ["① 第(1)题·实词", "② 第(2)题·虚词"] },
    9: { splits: [0.50], labels: ["① 第(3)题·文句", "② 第(4)题·文意"] },
    10: { splits: [0.50], labels: ["① 第一笑·潘美", "② 第二笑·太祖"] },
    11: { splits: [0.50], labels: ["① 五题答案", "② 三阶心法"] },
  };
  let renderedPaneStation = -1;
  let lastCenteredIdx = -1;

  function computePaneIdx(stIdx, localP) {
    const def = PANE_DEFS[stIdx];
    if (!def) return 0;
    let idx = 0;
    for (const s of def.splits) {
      if (localP >= s) idx += 1;
    }
    return idx;
  }

  function syncPaneBar(stIdx, paneIdx) {
    const def = PANE_DEFS[stIdx];
    if (!def) return;
    if (renderedPaneStation !== stIdx) {
      renderedPaneStation = stIdx;
      paneBar.innerHTML = "";
      def.labels.forEach((lbl, idx) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "xs-pane-btn";
        b.textContent = lbl;
        b.dataset.paneTarget = String(idx);
        paneBar.appendChild(b);
      });
    }
    Array.from(paneBar.children).forEach((b, idx) => {
      b.classList.toggle("is-active", idx === paneIdx);
    });
  }

  const stationEls = BEATS.map((_, idx) => host.querySelector(`[data-xs-st="${idx}"]`));

  const chapterBtns = BEATS.map((b, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "xs-ch-btn";
    btn.textContent = b.short;
    btn.title = b.act;
    btn.dataset.idx = String(idx);
    chaptersWrap.appendChild(btn);
    return btn;
  });

  const stageCanvases = {};
  for (let i = 0; i <= 7; i += 1) {
    const cv = host.querySelector(`[data-xs-cv="${i}"]`);
    if (cv) {
      stageCanvases[i] = { cv, ctx: cv.getContext("2d"), lw: cv.width / 2, lh: cv.height / 2 };
    }
  }
  const revealItems = Array.from(host.querySelectorAll(".xs-rev"));
  const paperPattern = bgCtx.createPattern(createPaperTile(), "repeat");

  const ac = new AbortController();
  const { signal } = ac;

  let stageW = 960;
  let stageH = 640;
  let dpr = 1;
  let targetP = 0;
  let smoothP = 0;
  let rafId = 0;
  let autoPlay = false;
  let isFullscreen = false;
  let lastFrameTs = 0;
  let touchLastY = 0;
  let touchVelocity = 0;

  function syncCanvasSize() {
    const rect = sticky.getBoundingClientRect();
    stageW = Math.max(280, rect.width);
    stageH = Math.max(380, rect.height);
    sticky.dataset.xsMobile = stageW < 820 ? "1" : "0";
    dpr = Math.min(2, window.devicePixelRatio || 1);
    bgCanvas.width = Math.round(stageW * dpr);
    bgCanvas.height = Math.round(stageH * dpr);
    renderAt(smoothP);
  }

  function readPageScrollProgress() {
    if (isFullscreen) return targetP;
    const rect = host.getBoundingClientRect();
    const stickyTop = parseFloat(getComputedStyle(sticky).top) || 68;
    const travel = Math.max(1, rect.height - stageH);
    return clamp((stickyTop - rect.top) / travel, 0, 1);
  }

  function jumpToProgress(nextP, smoothScroll = true) {
    const clamped = clamp(nextP, 0, 1);
    targetP = clamped;
    if (!isFullscreen) {
      const rect = host.getBoundingClientRect();
      const stickyTop = parseFloat(getComputedStyle(sticky).top) || 68;
      const travel = Math.max(1, rect.height - stageH);
      const docTop = window.scrollY + rect.top - stickyTop + clamped * travel;
      window.scrollTo({ top: docTop, behavior: smoothScroll ? "smooth" : "auto" });
    }
    kickLoop();
  }

  function renderBackground(progress01) {
    bgCtx.save();
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bgCtx.fillStyle = paperPattern || PAL.paperMid;
    bgCtx.fillRect(0, 0, stageW, stageH);

    const grad = bgCtx.createRadialGradient(stageW * 0.5, stageH * 0.46, 50, stageW * 0.5, stageH * 0.5, Math.max(stageW, stageH) * 0.72);
    grad.addColorStop(0, "rgba(255, 250, 240, 0.42)");
    grad.addColorStop(1, "rgba(198, 178, 146, 0.25)");
    bgCtx.fillStyle = grad;
    bgCtx.fillRect(0, 0, stageW, stageH);

    const drift = progress01 * 480;
    const mounts = [
      { depth: 0.3, yRatio: 0.40, alpha: 0.055, amp: 44, freq: 0.0024, phase: 0.5 },
      { depth: 0.6, yRatio: 0.76, alpha: 0.048, amp: 36, freq: 0.0030, phase: 2.1 },
    ];
    for (const m of mounts) {
      const ox = -drift * m.depth;
      bgCtx.fillStyle = `rgba(34, 48, 56, ${m.alpha})`;
      bgCtx.beginPath();
      bgCtx.moveTo(0, stageH);
      for (let sx = -24; sx <= stageW + 24; sx += 24) {
        const wx = sx - ox;
        const my = stageH * m.yRatio + Math.sin(wx * m.freq + m.phase) * m.amp + Math.cos(wx * m.freq * 2.3) * (m.amp * 0.35);
        bgCtx.lineTo(sx, my);
      }
      bgCtx.lineTo(stageW, stageH);
      bgCtx.closePath();
      bgCtx.fill();
    }
    bgCtx.restore();
  }

  function renderAt(p) {
    const progress01 = clamp(p, 0, 1);
    const tSec = progress01 * (TOTAL_DUR - 0.02);
    const tl = computeTimeline(tSec);
    const activeSt = tl.beat.station;
    const prevSt = tl.activeIdx > 0 ? BEATS[tl.prevIdx].station : activeSt;
    const isTransitioning = tl.activeIdx > 0 && tl.transU < 0.999;

    renderBackground(progress01);

    // Strictly upright (0°), sequential fade-out -> fade-in (zero overlapping double-exposed text!)
    for (let i = 0; i < stationEls.length; i += 1) {
      const el = stationEls[i];
      if (!el) continue;
      if (isTransitioning) {
        if (tl.transU < 0.38 && i === prevSt) {
          const outU = tl.transU / 0.38;
          el.style.visibility = "visible";
          el.style.opacity = (1 - outU).toFixed(4);
          el.style.transform = `translate3d(0px, ${(-outU * 24).toFixed(2)}px, 0px)`;
          el.style.zIndex = "3";
          el.style.pointerEvents = "none";
        } else if (tl.transU >= 0.38 && i === activeSt) {
          const inU = (tl.transU - 0.38) / 0.62;
          el.style.visibility = "visible";
          el.style.opacity = inU.toFixed(4);
          el.style.transform = `translate3d(0px, ${((1 - inU) * 24).toFixed(2)}px, 0px)`;
          el.style.zIndex = "3";
          el.style.pointerEvents = "auto";
        } else {
          el.style.visibility = "hidden";
          el.style.opacity = "0";
          el.style.transform = "translate3d(0px, 0px, 0px)";
          el.style.zIndex = "1";
          el.style.pointerEvents = "none";
        }
      } else if (i === activeSt) {
        el.style.visibility = "visible";
        el.style.opacity = "1";
        el.style.transform = "translate3d(0px, 0px, 0px)";
        el.style.zIndex = "3";
        el.style.pointerEvents = "auto";
      } else {
        el.style.visibility = "hidden";
        el.style.opacity = "0";
        el.style.transform = "translate3d(0px, 0px, 0px)";
        el.style.zIndex = "1";
        el.style.pointerEvents = "none";
      }
    }

    const isMobile = stageW < 820;
    const paneIdx = isMobile ? computePaneIdx(activeSt, tl.localP) : 0;
    if (isMobile) {
      syncPaneBar(activeSt, paneIdx);
    }
    if (stationEls[activeSt]) {
      stationEls[activeSt].dataset.pane = String(paneIdx);
    }

    actEl.textContent = tl.beat.act;
    stepEl.textContent = `${activeSt + 1} / ${BEATS.length}`;
    pctEl.textContent = `${Math.round(progress01 * 100)}%`;
    barEl.style.transform = `scaleX(${progress01.toFixed(4)})`;

    chapterBtns.forEach((btn, idx) => {
      btn.classList.toggle("is-active", idx === tl.activeIdx);
    });
    if (lastCenteredIdx !== tl.activeIdx) {
      lastCenteredIdx = tl.activeIdx;
      const activeBtn = chapterBtns[tl.activeIdx];
      if (activeBtn && chaptersWrap.scrollWidth > chaptersWrap.clientWidth) {
        const targetLeft = activeBtn.offsetLeft - (chaptersWrap.clientWidth - activeBtn.offsetWidth) * 0.5;
        chaptersWrap.scrollLeft = Math.max(0, targetLeft);
      }
    }

    for (const el of revealItems) {
      const st = Number(el.dataset.st);
      const at = Number(el.dataset.at || 0);
      const on = st < activeSt || activeSt === BEATS.length - 1 || (st === activeSt && tl.localP >= at);
      const focus = st === activeSt && tl.localP >= at && tl.localP < at + 0.28;
      el.classList.toggle("is-on", on);
      el.classList.toggle("is-focus", focus);
    }

    for (let i = 0; i <= 7; i += 1) {
      if (i !== activeSt && !(isTransitioning && i === prevSt)) continue;
      const entry = stageCanvases[i];
      if (!entry) continue;
      // On mobile portrait, play the full stick-figure drama across Pane 1 (localP 0.46..1.0)!
      const sp = i === activeSt
        ? (isMobile && i !== 2 ? clamp((tl.localP - 0.46) / 0.54, 0.06, 1) : tl.localP)
        : 0.9;
      entry.ctx.save();
      entry.ctx.setTransform(2, 0, 0, 2, 0, 0);
      STAGES[i](entry.ctx, entry.lw, entry.lh, sp, tSec);
      entry.ctx.restore();
    }

    let line = tl.beat.subs[tl.beat.subs.length - 1][2];
    for (const [s0, s1, txt] of tl.beat.subs) {
      if (tl.localP >= s0 && tl.localP <= s1 + 0.001) {
        line = txt;
        break;
      }
    }
    subEl.innerHTML = line.replace(/「([^」]+)」/g, '<span class="xs-kw">「$1」</span>');
  }

  function tick(now) {
    rafId = 0;
    const dt = lastFrameTs ? Math.min(0.06, (now - lastFrameTs) / 1000) : 0.016;
    lastFrameTs = now;

    if (autoPlay) {
      const next = targetP + dt / 58.0;
      if (next >= 1) {
        targetP = 1;
        setAutoPlay(false);
      } else {
        targetP = next;
        if (!isFullscreen) {
          const rect = host.getBoundingClientRect();
          const stickyTop = parseFloat(getComputedStyle(sticky).top) || 68;
          const travel = Math.max(1, rect.height - stageH);
          window.scrollTo(0, window.scrollY + rect.top - stickyTop + targetP * travel);
        }
      }
    } else if (isFullscreen && Math.abs(touchVelocity) > 0.0001) {
      targetP = clamp(targetP + touchVelocity * dt, 0, 1);
      touchVelocity *= Math.pow(0.06, dt);
    } else if (!isFullscreen) {
      targetP = readPageScrollProgress();
    }

    const diff = targetP - smoothP;
    if (Math.abs(diff) > 0.00005) {
      smoothP += diff * (1 - Math.exp(-13 * dt));
      renderAt(smoothP);
      kickLoop();
    } else if (autoPlay || (isFullscreen && Math.abs(touchVelocity) > 0.0001)) {
      renderAt(targetP);
      kickLoop();
    } else {
      smoothP = targetP;
      renderAt(smoothP);
      lastFrameTs = 0;
    }
  }

  function kickLoop() {
    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  function setAutoPlay(on) {
    autoPlay = on;
    playBtn.textContent = on ? "⏸ 暂停" : "▶ 巡航";
    playBtn.classList.toggle("is-playing", on);
    if (on) {
      if (smoothP >= 0.995) {
        smoothP = 0;
        targetP = 0;
      }
      kickLoop();
    }
  }

  function setFullscreen(on) {
    isFullscreen = on;
    host.classList.toggle("is-fullscreen", on);
    document.documentElement.classList.toggle("xs-fs-lock", on);
    fsBtn.textContent = on ? "✕ 退出" : "⤢ 全屏";
    syncCanvasSize();
    if (!on) {
      jumpToProgress(smoothP, false);
    }
  }

  targetP = readPageScrollProgress();
  smoothP = targetP;
  syncCanvasSize();

  const ro = new ResizeObserver(() => syncCanvasSize());
  ro.observe(sticky);

  window.addEventListener("scroll", () => {
    if (!isFullscreen && !autoPlay) {
      targetP = readPageScrollProgress();
      kickLoop();
    }
  }, { passive: true, signal });

  window.addEventListener("wheel", (e) => {
    if (autoPlay) setAutoPlay(false);
    if (isFullscreen) {
      e.preventDefault();
      targetP = clamp(targetP + e.deltaY * 0.00026, 0, 1);
      kickLoop();
    }
  }, { passive: false, signal });

  sticky.addEventListener("touchstart", (e) => {
    if (autoPlay && !e.target.closest("button")) setAutoPlay(false);
    if (isFullscreen && e.touches.length === 1) {
      touchLastY = e.touches[0].clientY;
      touchVelocity = 0;
    }
  }, { passive: true, signal });

  sticky.addEventListener("touchmove", (e) => {
    if (!isFullscreen || e.touches.length !== 1) return;
    e.preventDefault();
    const y = e.touches[0].clientY;
    const dy = touchLastY - y;
    touchLastY = y;
    const deltaP = dy / Math.max(1200, stageH * 4.2);
    targetP = clamp(targetP + deltaP, 0, 1);
    touchVelocity = deltaP * 26;
    kickLoop();
  }, { passive: false, signal });

  chaptersWrap.addEventListener("click", (e) => {
    const btn = e.target.closest(".xs-ch-btn");
    if (!btn) return;
    setAutoPlay(false);
    const idx = Number(btn.dataset.idx || 0);
    const b = BEATS[idx] || BEATS[0];
    const targetSec = b.start + (idx === 0 ? 0.5 : 2.6);
    jumpToProgress(targetSec / TOTAL_DUR, true);
  }, { signal });

  paneBar.addEventListener("click", (e) => {
    const btn = e.target.closest(".xs-pane-btn");
    if (!btn) return;
    setAutoPlay(false);
    const targetPane = Number(btn.dataset.paneTarget || 0);
    const curSec = clamp(smoothP, 0, 1) * (TOTAL_DUR - 0.02);
    const tl = computeTimeline(curSec);
    const b = tl.beat;
    const def = PANE_DEFS[b.station];
    if (!def) return;
    const startFrac = targetPane === 0 ? 0.14 : (def.splits[targetPane - 1] + 0.08);
    const targetSec = b.start + (b.end - b.start) * clamp(startFrac, 0.05, 0.94);
    jumpToProgress(targetSec / TOTAL_DUR, true);
  }, { signal });

  playBtn.addEventListener("click", () => setAutoPlay(!autoPlay), { signal });
  fsBtn.addEventListener("click", () => setFullscreen(!isFullscreen), { signal });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isFullscreen) {
      setFullscreen(false);
      return;
    }
    if (!isFullscreen) return;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      e.preventDefault();
      setAutoPlay(false);
      targetP = clamp(targetP + 0.032, 0, 1);
      kickLoop();
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      setAutoPlay(false);
      targetP = clamp(targetP - 0.032, 0, 1);
      kickLoop();
    } else if (e.key === " ") {
      e.preventDefault();
      setAutoPlay(!autoPlay);
    }
  }, { signal });

  return () => {
    ac.abort();
    ro.disconnect();
    if (rafId) cancelAnimationFrame(rafId);
    document.documentElement.classList.remove("xs-fs-lock");
  };
}
