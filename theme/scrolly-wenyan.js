/**
 * Apple-style Scroll-Driven Xuan-Scroll Ink-Theater ("宣卷墨戏 · 舆图漫游")
 * Lazy-loaded interactive module for Freshmark posts ([data-xuan-scrolly]).
 * Supports vertical page scroll (touch swipe / mouse wheel / trackpad), inertial damping,
 * chapter quick-jump pills, optional auto-cruise, and direct wheel/touch fullscreen theater.
 */

const PAL = {
  paperHi: "#F4ECDC",
  paperMid: "#EAE0CA",
  paperLo: "#DDD0B6",
  ink: "#1B1D1F",
  inkSoft: "#3C3F42",
  cinnabar: "#C53A27",
  cinnabarBg: "#F9E3DD",
  azurite: "#185770",
  azuriteBg: "#DCECEF",
  ochre: "#B4771B",
  ochreBg: "#F7EAD2",
  bamboo: "#236B4D",
  bambooBg: "#DFEFE7",
  mulberry: "#8E2949",
};

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth01 = (t) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};
const quintic = (t) => {
  const x = clamp(t, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
};
const springEase = (t) => {
  const x = clamp(t, 0, 1);
  if (x === 0 || x === 1) return x;
  return 1 - Math.exp(-6.2 * x) * Math.cos(1.45 * Math.PI * x);
};

// Normalized 0..1 timeline beats (total virtual duration = 253s)
const TOTAL_DUR = 253.0;
const BEATS = [
  {
    id: "b01_hook",
    short: "序",
    act: "卷首 · 朝堂上的两声笑",
    station: 0,
    start: 0.0,
    end: 25.0,
    subs: [
      [0.00, 0.25, "北宋朝堂上，大将曹彬刚灭了南唐，献俘归来。"],
      [0.25, 0.50, "宋太祖却突然反悔，收回了许诺给他的最高头衔「使相」。"],
      [0.50, 0.76, "奇怪的是：副帅潘美偷看曹彬微微一笑，宋太祖问明缘由，竟也哈哈大笑！"],
      [0.76, 1.00, "这两声笑藏着怎样的玄机？上下滑动，漫游《宋史·曹彬列传》八大讲学驿站。"],
    ],
  },
  {
    id: "b02_wuyue",
    short: "壹",
    act: "壹 · 轻舟追礼与清廉变通",
    station: 1,
    start: 25.0,
    end: 55.0,
    subs: [
      [0.00, 0.26, "曹彬周岁抓周：左手拿干戈、右手取礼器，最后抓起官印，预示儒将一生。"],
      [0.26, 0.52, "出使吴越办完公事即返，「私觌之礼，一无所受」——私下赠礼分毫不收。"],
      [0.52, 0.76, "吴越人驾小船连追四次送礼，曹彬心想：若死活不收，「是近名也」，倒像沽名钓誉了。"],
      [0.76, 1.00, "于是他「受而籍之衣柜，悉上送官」：收下礼单登记封存，回朝全数上交国库！"],
    ],
  },
  {
    id: "b03_words1",
    short: "贰",
    act: "贰 · 字词显微镜：实虚词与古今陷阱",
    station: 2,
    start: 55.0,
    end: 85.0,
    subs: [
      [0.00, 0.20, "镜头推近，看高考真题在这里埋下的三处核心字词考点："],
      [0.20, 0.46, "朱砂印词「籍」：本是名词账册，后接代词「之」，名词作动词，译为「登记造册」。"],
      [0.46, 0.72, "石青虚词「以」：「以百玩之具」是介词「把」；「以轻舟追遗之」则是介词「用、凭」。"],
      [0.72, 1.00, "高频陷阱「是近名也」：真题错项译成「得到好名声」，实则是「接近沽名钓誉」！"],
    ],
  },
  {
    id: "b04_neutral",
    short: "叁",
    act: "叁 · 后周皇亲的克己之道",
    station: 3,
    start: 85.0,
    end: 111.0,
    subs: [
      [0.00, 0.34, "视线转向汴京官场。早年宋太祖「典禁旅」——掌管禁军时，曹彬始终中立不倚。"],
      [0.34, 0.68, "非公事从不登门，「群居燕会，亦所罕预」——同僚宴饮极少参与（注意此处「预」=参与）。"],
      [0.68, 1.00, "太祖问他为何疏远自己，曹彬叩头：臣是后周皇室姻亲，恭谨守职尚怕出错，安敢妄自结交？"],
    ],
  },
  {
    id: "b05_jinling",
    short: "肆",
    act: "肆 · 金陵城下装病救苍生",
    station: 4,
    start: 111.0,
    end: 138.0,
    subs: [
      [0.00, 0.34, "开宝七年讨伐南唐，金陵城「垂克」——眼看将破，主帅曹彬却突然称病不起！"],
      [0.34, 0.68, "曹彬对探病诸将正色道：余疾非「药石」能愈，惟须诸公焚香立誓，破城绝不妄杀一人！"],
      [0.68, 1.00, "众将立誓，次日城破而百姓安然；李煜率百官请罪，曹彬「待以宾礼」，保全南唐君臣。"],
    ],
  },
  {
    id: "b06_laughs",
    short: "伍",
    act: "伍 · 使相之约与两声大笑",
    station: 5,
    start: 138.0,
    end: 178.0,
    subs: [
      [0.00, 0.24, "出征前太祖许诺：克李煜当封「使相」！副帅潘美「预以为贺」——提前向他道喜。"],
      [0.24, 0.48, "真题第(1)题陷阱：前文「罕预」是参与，这里「预以为贺」在动词前作状语，是「预先、提前」！"],
      [0.48, 0.66, "当时曹彬却摇头预言：不会封的，因为太原北汉还没平定啊！"],
      [0.66, 0.84, "凯旋献俘时，太祖果然以「刘继元未下」暂缓使相；潘美一听，忍不住偷看曹彬微笑。"],
      [0.84, 1.00, "太祖「遽诘所以」（急问偷笑缘故），得知心思被曹彬猜透，亦哈哈大笑，赐钱二十万！"],
    ],
  },
  {
    id: "b07_history",
    short: "陆",
    act: "陆 · 知人论世：宋初权力天平",
    station: 6,
    start: 178.0,
    end: 207.0,
    subs: [
      [0.00, 0.34, "知人论世：经历五代武将夺权、黄袍加身，宋太祖深知统御大将的分寸。"],
      [0.34, 0.68, "「使相」是武将荣誉天花板；太原未平若先封到顶，诸将易生骄满，故留作悬赏、改赐重金。"],
      [0.68, 1.00, "曹彬身为后周旧臣，退朝笑言「好官亦不过多得钱耳」，主动谦退给足台阶，君臣相得。"],
    ],
  },
  {
    id: "b08_trap",
    short: "柒",
    act: "柒 · 文意排雷：防过度脑补",
    station: 7,
    start: 207.0,
    end: 233.0,
    subs: [
      [0.00, 0.34, "考场铁律：知人论世帮你通晓大局，做文意选择题却必须字字紧扣文本实证！"],
      [0.34, 0.68, "真题第(4)题 D 项说「宋太祖虽器重他，但心存戒备、有所防范」——典型过度脑补陷阱！"],
      [0.68, 1.00, "看原文实证：器重、大笑赐巨款、病重皇帝亲手调药、薨逝痛哭，全文毫无「猜忌防范」之据！"],
    ],
  },
  {
    id: "b09_synthesis",
    short: "终",
    act: "终章 · 全卷俯瞰与三阶通关法",
    station: 8,
    start: 233.0,
    end: 253.0,
    subs: [
      [0.00, 0.45, "镜头拉升俯瞰整幅宣卷舆图：八大驿站行迹贯通，五道高考真题全部迎刃而解！"],
      [0.45, 1.00, "记住三阶心法：字词看语法位置 · 文意抠原文实证 · 知人论世通人心。"],
    ],
  },
];

const STATIONS = [
  { id: 0, wx: 0,     wy: -120,  zoom: 0.98, rot: 0.0,  label: "卷首·双笑悬念" },
  { id: 1, wx: -2650, wy: -1550, zoom: 1.00, rot: -0.8, label: "壹·吴越追舟" },
  { id: 2, wx: -450,  wy: -2450, zoom: 1.00, rot: 0.4,  label: "贰·字词显微镜" },
  { id: 3, wx: 1950,  wy: -1650, zoom: 1.00, rot: -0.6, label: "叁·中立不倚" },
  { id: 4, wx: 3100,  wy: -80,   zoom: 1.00, rot: 0.7,  label: "肆·金陵装病" },
  { id: 5, wx: 2550,  wy: 1950,  zoom: 1.00, rot: -0.6, label: "伍·使相与两笑" },
  { id: 6, wx: -380,  wy: 2580,  zoom: 1.00, rot: 0.0,  label: "陆·知人论世" },
  { id: 7, wx: -2750, wy: 1550,  zoom: 1.00, rot: 0.6,  label: "柒·文意排雷" },
  { id: 8, wx: 0,     wy: 1220,  zoom: 0.97, rot: 0.0,  label: "终·全卷收束" },
];

function arcInterp(p0, p1, u, curvature = 0.21) {
  const dx = p1.wx - p0.wx;
  const dy = p1.wy - p0.wy;
  const mx = (p0.wx + p1.wx) * 0.5 - dy * curvature;
  const my = (p0.wy + p1.wy) * 0.5 + dx * curvature;
  const om = 1 - u;
  return {
    x: om * om * p0.wx + 2 * om * u * mx + u * u * p1.wx,
    y: om * om * p0.wy + 2 * om * u * my + u * u * p1.wy,
    vx: 2 * om * (mx - p0.wx) + 2 * u * (p1.wx - mx),
  };
}

function computeCamera(tSec, isPortrait) {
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

  const currSt = STATIONS[beat.station] || STATIONS[0];
  const prevSt = bi > 0 ? (STATIONS[BEATS[bi - 1].station] || STATIONS[0]) : currSt;

  // Slightly longer flight window (3.2s out of ~28s beat) so scroll-scrubbing feels luxuriously spatial!
  const flyDur = bi === 0 ? 0.01 : 3.4;
  let x = currSt.wx;
  let y = currSt.wy;
  let zoom = currSt.zoom;
  let rot = currSt.rot;

  const portraitStartOffset = (stIdx) => {
    if (!isPortrait) return 0;
    if (stIdx === 2) return -470;
    if (stIdx === 8) return -320;
    return -350;
  };
  const portraitEndOffset = (stIdx) => {
    if (!isPortrait) return 0;
    if (stIdx === 2) return 470;
    if (stIdx === 8) return 340;
    return 365;
  };

  if (bi > 0 && localT < flyDur) {
    const rawU = localT / flyDur;
    const uPos = quintic(rawU);
    const uSettle = springEase(rawU);
    const curvature = bi % 2 === 0 ? 0.21 : -0.21;
    const pStart = { wx: prevSt.wx + portraitEndOffset(prevSt.id), wy: prevSt.wy };
    const pEnd = { wx: currSt.wx + (bi === 8 ? 140 : portraitStartOffset(currSt.id)), wy: bi === 8 ? 90 : currSt.wy };
    const pos = arcInterp(pStart, pEnd, uPos, curvature);
    x = pos.x;
    y = pos.y;

    const endZ = bi === 8 ? (isPortrait ? 0.14 : 0.20) : currSt.zoom;
    const baseZ = lerp(prevSt.zoom, endZ, bi === 8 ? uPos : uSettle);
    const dip = bi === 8 ? 0 : Math.sin(Math.PI * clamp(rawU, 0, 1)) * 0.44;
    zoom = Math.max(0.14, baseZ * (1 - dip));

    const bank = clamp(pos.vx / 2500, -2.3, 2.3) * Math.sin(Math.PI * rawU);
    rot = lerp(prevSt.rot, currSt.rot, uPos) + bank;
  } else {
    const holdP = bi === 0 ? localP : clamp((localT - flyDur) / Math.max(0.5, bDur - flyDur), 0, 1);
    if (bi === 8) {
      // Finale Beat 9: Stay in grand panoramic map view first (0..0.38), then dive into synthesis scroll!
      const dive = quintic((holdP - 0.34) / 0.28);
      const overZ = isPortrait ? 0.14 : 0.20;
      x = lerp(140, isPortrait ? lerp(-320, 340, smooth01((holdP - 0.64) / 0.26)) : 0, dive);
      y = lerp(90, 1220, dive);
      zoom = lerp(overZ, 0.98, dive);
    } else if (isPortrait) {
      if (bi === 2) {
        // 3 columns pan on portrait mobile
        const s12 = quintic((holdP - 0.28) / 0.16);
        const s23 = quintic((holdP - 0.62) / 0.16);
        x += -470 + 470 * s12 + 470 * s23;
      } else {
        // 2 panes pan on portrait mobile: Left classical text -> Right stick-figure stage!
        const pan = quintic((holdP - 0.38) / 0.18);
        x += lerp(-350, 365, pan);
      }
    } else if (bi === 2) {
      const c1 = smooth01((holdP - 0.08) / 0.14) * (1 - smooth01((holdP - 0.40) / 0.14));
      const c2 = smooth01((holdP - 0.40) / 0.14) * (1 - smooth01((holdP - 0.68) / 0.14));
      const c3 = smooth01((holdP - 0.68) / 0.14) * (1 - smooth01((holdP - 0.94) / 0.06));
      x += -88 * c1 + 88 * c3;
      y += -8 * (c1 + c2 + c3);
      zoom *= 1.0 + 0.036 * (c1 + c2 + c3);
    } else {
      const toText = smooth01((holdP - 0.04) / 0.15) * (1 - smooth01((holdP - 0.38) / 0.16));
      const toStage = smooth01((holdP - 0.38) / 0.16) * (1 - smooth01((holdP - 0.84) / 0.14));
      x += -58 * toText + 68 * toStage;
      y += -10 * toText + 8 * toStage;
      zoom *= 1.0 + 0.036 * toText + 0.046 * toStage;
      rot += -0.28 * toText + 0.32 * toStage;
    }
  }

  return { x, y, zoom, rot, activeIdx: bi, localP, beat };
}

// =========================================================================
// BRUSH-INK STICK-FIGURE THEATER PRIMITIVES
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

function brushLine(ctx, x1, y1, x2, y2, w1 = 4.5, w2 = 3.2, color = PAL.ink, bend = 0) {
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
  ctx.rotate(-0.04);
  ctx.fillStyle = bg;
  roundRectPath(ctx, -size / 2, -size / 2, size, size, 4);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,248,238,0.88)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-size / 2 + 3.5, -size / 2 + 3.5, size - 7, size - 7);
  ctx.fillStyle = "#FFF9F0";
  ctx.font = `700 ${Math.round(size * 0.44)}px "Noto Serif CJK SC", "Songti SC", serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (text.length === 2) {
    ctx.fillText(text[0], 0, -size * 0.19);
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
  const fontSize = opts.fontSize || 15;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `700 ${fontSize}px "Noto Sans CJK SC", system-ui, sans-serif`;
  const lines = String(text).split("\n");
  let maxW = 0;
  for (const l of lines) maxW = Math.max(maxW, ctx.measureText(l).width);
  const padX = 14;
  const padY = 9;
  const lineH = fontSize + 6;
  const bw = maxW + padX * 2;
  const bh = lines.length * lineH + padY * 2 - 4;
  const bx = x - bw / 2;
  const by = y - bh / 2;

  ctx.fillStyle = bg;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.1;
  roundRectPath(ctx, bx, by, bw, bh, 10);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x - 6, by + bh - 1);
  ctx.lineTo(x, by + bh + 10);
  ctx.lineTo(x + 6, by + bh - 1);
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
  ctx.font = '700 13.5px "Noto Sans CJK SC", system-ui, sans-serif';
  const w = ctx.measureText(label).width + 16;
  ctx.fillStyle = bgColor || "rgba(27, 29, 31, 0.84)";
  roundRectPath(ctx, x - w / 2, y - 10, w, 22, 6);
  ctx.fill();
  ctx.fillStyle = "#FFF9F0";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x, y + 1);
  ctx.restore();
}

function drawStickActor(ctx, x, y, cfg = {}) {
  const scale = cfg.scale || 1.0;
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
    brushLine(ctx, -78, 8, -78, 32, 4, 4);
    brushLine(ctx, 78, 8, 78, 32, 4, 4);
    ctx.fillStyle = PAL.cinnabarBg;
    roundRectPath(ctx, -82, -30, 34, 15, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#D4E3E8";
    ctx.strokeStyle = PAL.azurite;
    ctx.lineWidth = 2.4;
    roundRectPath(ctx, -36, -34, 110, 24, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#FDF9F1";
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(-60, -42, 17.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = PAL.azurite;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-77, -48);
    ctx.lineTo(-43, -45);
    ctx.stroke();
    brushLine(ctx, -30, -28, -12, -52, 3.6, 3.0, color);
    ctx.restore();
    if (label) drawActorNameTag(ctx, x, y + 48 * scale, label, cfg.tagColor);
    return;
  }

  const hipX = pose === "bow" ? -8 : 0;
  const hipY = -46 + walkBob;
  const shoulderX = pose === "bow" ? 16 : (pose === "row" ? Math.sin(t * 5) * 10 : 0);
  const shoulderY = hipY - (pose === "bow" ? 36 : 46);
  const headX = shoulderX + (pose === "bow" ? 12 : 0);
  const headY = shoulderY - 24;

  ctx.fillStyle = "rgba(35, 28, 18, 0.10)";
  ctx.beginPath();
  ctx.ellipse(0, 4, 23, 5.5, 0, 0, Math.PI * 2);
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

  brushLine(ctx, shoulderX, shoulderY, hipX, hipY, 4.6, 4.0, color, pose === "bow" ? -0.12 : 0.03);
  brushLine(ctx, hipX, hipY, hipX - 11, -22, 4.0, 3.6, color);
  brushLine(ctx, hipX - 11, -22, hipX - 13, 0, 3.6, 3.2, color);
  brushLine(ctx, hipX, hipY, hipX + 12, -22, 4.0, 3.6, color);
  brushLine(ctx, hipX + 12, -22, hipX + 15, 0, 3.6, 3.2, color);

  if (pose === "cup_hands" || pose === "bow") {
    const hx = shoulderX + 24;
    const hy = shoulderY + (pose === "bow" ? 12 : 6) + Math.sin(t * 4) * 2;
    brushLine(ctx, shoulderX, shoulderY + 4, shoulderX + 12, hy + 8, 3.8, 3.4, color);
    brushLine(ctx, shoulderX + 12, hy + 8, hx, hy, 3.4, 3.4, color);
    brushLine(ctx, shoulderX, shoulderY + 4, hx, hy - 2, 3.6, 3.2, color);
    ctx.fillStyle = "#FDF9F1";
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(hx + 2, hy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (pose === "point") {
    brushLine(ctx, shoulderX, shoulderY + 4, shoulderX - 14, shoulderY + 24, 3.6, 3.0, color);
    const py = shoulderY - 6 + Math.sin(t * 5) * 2.5;
    brushLine(ctx, shoulderX, shoulderY + 4, shoulderX + 18, shoulderY - 2, 3.8, 3.4, color);
    brushLine(ctx, shoulderX + 18, shoulderY - 2, shoulderX + 35, py, 3.4, 2.8, color);
  } else if (pose === "row") {
    const rx = shoulderX + 18 + Math.sin(t * 5) * 11;
    const ry = shoulderY + 14;
    brushLine(ctx, shoulderX, shoulderY + 4, rx, ry, 3.8, 3.2, color);
    brushLine(ctx, rx - 10, ry - 18, rx + 22, ry + 42, 3.4, 4.6, "#7B4F28");
  } else if (pose === "cheer") {
    const wave = Math.sin(t * 6) * 5;
    brushLine(ctx, shoulderX, shoulderY + 4, shoulderX - 20, shoulderY - 18 + wave, 3.6, 3.0, color);
    brushLine(ctx, shoulderX, shoulderY + 4, shoulderX + 22, shoulderY - 20 - wave, 3.6, 3.0, color);
  } else if (pose === "swear") {
    brushLine(ctx, shoulderX, shoulderY + 4, shoulderX - 10, shoulderY + 22, 3.6, 3.0, color);
    brushLine(ctx, shoulderX, shoulderY + 4, shoulderX + 18, shoulderY + 2, 3.6, 3.2, color);
    brushLine(ctx, shoulderX + 18, shoulderY + 2, shoulderX + 22, shoulderY - 22, 3.2, 2.8, color);
  } else {
    brushLine(ctx, shoulderX, shoulderY + 4, shoulderX - 15, shoulderY + 25, 3.6, 3.0, color);
    brushLine(ctx, shoulderX, shoulderY + 4, shoulderX + 18, shoulderY + 18, 3.6, 3.0, color);
  }

  const headR = role === "baby" ? 18.5 : 17.2;
  ctx.fillStyle = "#FFFDF8";
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.arc(headX, headY, headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.1;
  if (expr === "side_eye") {
    const ls = -5;
    ctx.beginPath();
    ctx.arc(headX + ls - 3, headY - 2, 2.2, 0, Math.PI * 2);
    ctx.arc(headX + ls + 7, headY - 2, 2.2, 0, Math.PI * 2);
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
    ctx.arc(headX + 3, headY + 4, 6.2, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (expr === "solemn") {
    ctx.beginPath();
    ctx.arc(headX - 2, headY - 2, 2.0, 0, Math.PI * 2);
    ctx.arc(headX + 7, headY - 2, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(headX - 1, headY + 7);
    ctx.lineTo(headX + 7, headY + 7);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(headX - 1, headY - 2, 2.0, 0, Math.PI * 2);
    ctx.arc(headX + 8, headY - 2, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(headX, headY + 6);
    ctx.quadraticCurveTo(headX + 4, headY + 8.5, headX + 8, headY + 6);
    ctx.stroke();
  }

  if (role === "caobin" || role === "official") {
    ctx.fillStyle = PAL.ink;
    brushLine(ctx, headX - 33, headY - 15, headX + 33, headY - 15, 3.0, 3.0, PAL.ink);
    roundRectPath(ctx, headX - 12.5, headY - 27, 25, 13, 5);
    ctx.fill();
  } else if (role === "emperor") {
    ctx.fillStyle = "#24201C";
    roundRectPath(ctx, headX - 14, headY - 29, 28, 15, 7);
    ctx.fill();
    ctx.strokeStyle = PAL.ochre;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(headX - 10, headY - 24);
    ctx.lineTo(headX - 21, headY - 33);
    ctx.moveTo(headX + 10, headY - 24);
    ctx.lineTo(headX + 21, headY - 33);
    ctx.stroke();
    ctx.fillStyle = PAL.ochre;
    ctx.beginPath();
    ctx.arc(headX, headY - 21, 3.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (role === "panmei") {
    ctx.fillStyle = "#2E3236";
    ctx.beginPath();
    ctx.arc(headX, headY - 12, 15.5, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = PAL.cinnabar;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(headX, headY - 27);
    ctx.quadraticCurveTo(headX - 12, headY - 37, headX - 19, headY - 27);
    ctx.stroke();
  } else if (role === "liyu") {
    ctx.fillStyle = "#4A525D";
    roundRectPath(ctx, headX - 10, headY - 29, 20, 14, 4);
    ctx.fill();
  } else if (role === "baby") {
    ctx.fillStyle = PAL.cinnabar;
    ctx.beginPath();
    ctx.arc(headX, headY - 19, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  if (label) drawActorNameTag(ctx, x, y + 24 * scale, label, cfg.tagColor);
}

function clearStage(ctx, w, h, subtitleTag) {
  ctx.clearRect(0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "rgba(252, 247, 237, 0.90)");
  g.addColorStop(1, "rgba(239, 229, 210, 0.94)");
  ctx.fillStyle = g;
  roundRectPath(ctx, 4, 4, w - 8, h - 8, 14);
  ctx.fill();
  ctx.strokeStyle = "rgba(155, 118, 86, 0.42)";
  ctx.lineWidth = 1.8;
  ctx.stroke();

  if (subtitleTag) {
    ctx.save();
    ctx.font = '700 13.5px "Noto Serif CJK SC", "Songti SC", serif';
    const tw = ctx.measureText(subtitleTag).width + 22;
    ctx.fillStyle = "rgba(197, 58, 39, 0.11)";
    ctx.strokeStyle = "rgba(197, 58, 39, 0.42)";
    ctx.lineWidth = 1.2;
    roundRectPath(ctx, 18, 16, tw, 26, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.cinnabar;
    ctx.textBaseline = "middle";
    ctx.fillText(subtitleTag, 29, 29);
    ctx.restore();
  }
}

const STAGES = {
  0(ctx, w, h, p, t) {
    clearStage(ctx, w, h, "水墨剧场 · 北宋开宝九年献俘大殿");
    brushLine(ctx, 40, h - 68, w - 40, h - 68, 3, 3, "rgba(27,29,31,0.28)");
    ctx.fillStyle = "rgba(180, 119, 27, 0.14)";
    ctx.fillRect(46, h - 108, 150, 40);
    brushLine(ctx, 46, h - 108, 196, h - 108, 3.5, 3.5, PAL.ochre);

    const laughPhase = smooth01((p - 0.42) / 0.18);
    drawStickActor(ctx, 120, h - 108, {
      role: "emperor", scale: 1.1, facing: 1,
      pose: laughPhase > 0.5 ? "cheer" : "point",
      expr: laughPhase > 0.5 ? "laugh" : "solemn",
      t, label: "宋太祖 赵匡胤", tagColor: PAL.ochre,
    });
    const retract = smooth01((p - 0.18) / 0.22);
    drawSeal(ctx, lerp(245, 168, retract), lerp(h - 195, h - 220, retract), 42, "使相", PAL.ochre);

    drawStickActor(ctx, 325, h - 68, {
      role: "panmei", scale: 1.04, facing: -1,
      pose: "stand", expr: p > 0.34 ? "side_eye" : "calm",
      t, label: "副帅 潘美", tagColor: PAL.cinnabar,
    });
    drawStickActor(ctx, 468, h - 68, {
      role: "caobin", scale: 1.04, facing: -1,
      pose: "bow", expr: "calm",
      t, label: "主帅 曹彬", tagColor: PAL.azurite,
    });
    if (p > 0.34) {
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = PAL.cinnabar;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(342, h - 160);
      ctx.lineTo(446, h - 152);
      ctx.stroke();
      ctx.restore();
      drawSpeechBubble(ctx, 330, h - 222, "（窃视微笑）\n真被曹公猜中了…", {
        alpha: smooth01((p - 0.34) / 0.14), accent: PAL.cinnabar, fontSize: 14.5,
      });
    }
    if (laughPhase > 0.3) {
      drawSpeechBubble(ctx, 132, h - 266, "哈哈大笑！\n赐钱二十万！", {
        alpha: smooth01((p - 0.48) / 0.14), accent: PAL.ochre, fontSize: 15,
      });
    }
  },

  1(ctx, w, h, p, t) {
    clearStage(ctx, w, h, "第一幕 · 周岁抓印 → 吴越轻舟四追 → 籍之衣柜");
    ctx.save();
    ctx.fillStyle = "rgba(255,252,244,0.80)";
    ctx.strokeStyle = "rgba(180,119,27,0.35)";
    ctx.lineWidth = 1.4;
    roundRectPath(ctx, 22, 52, w - 44, 94, 10);
    ctx.fill();
    ctx.stroke();
    drawStickActor(ctx, 112, 136, { role: "baby", scale: 0.66, pose: "cheer", expr: "laugh", t });
    ctx.font = '700 13.5px "Noto Serif CJK SC", serif';
    ctx.fillStyle = PAL.inkSoft;
    ctx.fillText("① 左手持干戈（武）  ② 右手持俎豆（礼）", 174, 88);
    ctx.fillStyle = PAL.cinnabar;
    ctx.fillText("③ 斯须取一印 → 儒将气象！", 174, 120);
    drawSeal(ctx, w - 66, 99, 44, "将印", PAL.cinnabar);
    ctx.restore();

    const waterY = h - 74;
    ctx.save();
    ctx.strokeStyle = PAL.azurite;
    ctx.lineWidth = 2.1;
    for (let row = 0; row < 2; row += 1) {
      ctx.globalAlpha = 0.34 - row * 0.12;
      ctx.beginPath();
      for (let x = 24; x < w - 24; x += 14) {
        const wy = waterY + row * 16 + Math.sin(x * 0.04 + t * 3.5 + row) * 4.2;
        if (x === 24) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
    ctx.restore();

    const chaseP = clamp((p - 0.20) / 0.46, 0, 1);
    const chaseCount = Math.min(4, Math.max(1, Math.floor(chaseP * 4.1) + 1));
    const boat1X = lerp(74, 174, smooth01(chaseP));
    const boat1Y = waterY - 4 + Math.sin(t * 3.5) * 2.5;
    ctx.fillStyle = "#8C5D34";
    ctx.beginPath();
    ctx.moveTo(boat1X - 56, boat1Y - 12);
    ctx.quadraticCurveTo(boat1X, boat1Y + 14, boat1X + 62, boat1Y - 14);
    ctx.closePath();
    ctx.fill();
    drawStickActor(ctx, boat1X - 14, boat1Y - 10, {
      role: "envoy", scale: 0.85, facing: 1, pose: "row", expr: "solemn",
      t, label: "吴越送礼使", tagColor: PAL.inkSoft,
    });
    ctx.fillStyle = PAL.ochre;
    ctx.fillRect(boat1X + 16, boat1Y - 33, 22, 19);

    if (p > 0.22 && p < 0.76) {
      drawSpeechBubble(ctx, boat1X + 14, boat1Y - 126, `追赠第 ${chaseCount} 次！\n请收私觌之礼`, {
        accent: PAL.ochre, fontSize: 13.5,
      });
    }

    const boat2X = 396;
    const boat2Y = waterY - 6 + Math.cos(t * 2.8) * 2.2;
    ctx.fillStyle = "#6B4526";
    ctx.beginPath();
    ctx.moveTo(boat2X - 86, boat2Y - 14);
    ctx.quadraticCurveTo(boat2X, boat2Y + 16, boat2X + 94, boat2Y - 16);
    ctx.closePath();
    ctx.fill();

    const acceptPhase = smooth01((p - 0.68) / 0.16);
    drawStickActor(ctx, boat2X - 24, boat2Y - 12, {
      role: "caobin", scale: 0.92,
      facing: acceptPhase > 0.5 ? 1 : -1,
      pose: acceptPhase > 0.5 ? "point" : "cup_hands",
      expr: "calm", t, label: "曹彬", tagColor: PAL.azurite,
    });

    const trunkX = boat2X + 42;
    const trunkY = boat2Y - 56;
    ctx.fillStyle = "#A97142";
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2.2;
    roundRectPath(ctx, trunkX - 25, trunkY, 50, 44, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#FFFDF8";
    ctx.font = '700 12.5px "Noto Sans CJK SC", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("衣柜", trunkX, trunkY + 34);

    if (p < 0.68) {
      drawSpeechBubble(ctx, boat2X - 18, boat2Y - 140, "终拒之 → 恐「近名」\n（像在沽名钓誉）", {
        alpha: smooth01((p - 0.44) / 0.14), accent: PAL.cinnabar, fontSize: 13.5,
      });
    } else {
      drawSpeechBubble(ctx, boat2X + 6, boat2Y - 144, "籍之衣柜（登记封存）\n回朝「悉上送官」！", {
        alpha: acceptPhase, accent: PAL.bamboo, fontSize: 14,
      });
      drawSeal(ctx, trunkX + 34, trunkY - 8, 38, "送官", PAL.bamboo);
    }
  },

  2(ctx, w, h, p, t) {
    clearStage(ctx, w, h, "");
    const cy = h - 18;
    brushLine(ctx, 24, cy, w - 24, cy, 2, 2, "rgba(27,29,31,0.20)");
    drawStickActor(ctx, w * 0.50, cy, { role: "caobin", scale: 0.60, facing: -1, pose: "point", expr: "solemn", t });
    const haloX = w * 0.21;
    const haloY = cy - 48;
    ctx.save();
    ctx.strokeStyle = PAL.mulberry;
    ctx.fillStyle = "rgba(142, 41, 73, 0.10)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(haloX, haloY, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.mulberry;
    ctx.font = '700 12px "Noto Serif CJK SC", serif';
    ctx.textAlign = "center";
    ctx.fillText("虚名光环", haloX, haloY + 4);
    brushLine(ctx, haloX - 18, haloY - 15, haloX + 18, haloY + 15, 3, 3, PAL.cinnabar);
    ctx.restore();

    const ledX = w * 0.79;
    const ledY = cy - 48;
    ctx.save();
    ctx.fillStyle = "#FFFDF6";
    ctx.strokeStyle = PAL.cinnabar;
    ctx.lineWidth = 2;
    roundRectPath(ctx, ledX - 34, ledY - 24, 68, 48, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.cinnabar;
    ctx.font = '700 12.5px "Noto Serif CJK SC", serif';
    ctx.textAlign = "center";
    ctx.fillText("礼单账册", ledX, ledY - 4);
    ctx.fillStyle = PAL.bamboo;
    ctx.font = '700 11.5px "Noto Sans CJK SC", sans-serif';
    ctx.fillText("籍=登记", ledX, ledY + 13);
    ctx.restore();
  },

  3(ctx, w, h, p, t) {
    clearStage(ctx, w, h, "第二幕 · 群居燕会罕预 vs 恭谨守位");
    const floorY = h - 66;
    brushLine(ctx, 30, floorY, w - 30, floorY, 3, 3, "rgba(27,29,31,0.25)");
    ctx.fillStyle = "rgba(27,29,31,0.08)";
    ctx.fillRect(256, 74, 8, floorY - 74);
    ctx.fillStyle = PAL.inkSoft;
    ctx.font = '700 13px "Noto Sans CJK SC", sans-serif';
    ctx.fillText("私宅宴饮（罕预）", 78, 76);
    ctx.fillStyle = PAL.azurite;
    ctx.fillText("公堂守职（中立不倚）", 318, 76);

    ctx.fillStyle = "#9C6B40";
    ctx.fillRect(92, floorY - 40, 82, 10);
    ctx.fillRect(104, floorY - 30, 8, 30);
    ctx.fillRect(156, floorY - 30, 8, 30);
    drawStickActor(ctx, 68, floorY, { role: "official", scale: 0.88, facing: 1, pose: "cheer", expr: "laugh", t });
    drawStickActor(ctx, 202, floorY, { role: "official", scale: 0.88, facing: -1, pose: "cup_hands", expr: "laugh", t: t + 1.2 });

    ctx.save();
    ctx.fillStyle = PAL.cinnabarBg;
    ctx.strokeStyle = PAL.cinnabar;
    ctx.lineWidth = 1.8;
    roundRectPath(ctx, 54, floorY - 176, 162, 34, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.cinnabar;
    ctx.font = '700 13.5px "Noto Sans CJK SC", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("曹彬：罕预（极少参与）", 135, floorY - 154);
    ctx.restore();

    drawStickActor(ctx, 336, floorY, { role: "emperor", scale: 1.02, facing: 1, pose: "point", expr: "calm", t, label: "宋太祖", tagColor: PAL.ochre });
    drawStickActor(ctx, 474, floorY, { role: "caobin", scale: 0.98, facing: -1, pose: "bow", expr: "solemn", t, label: "曹彬（周室亲）", tagColor: PAL.azurite });
    drawSpeechBubble(
      ctx,
      p < 0.56 ? 350 : 430,
      floorY - 188,
      p < 0.56 ? "非公事未尝造门！\n此人清正可重用" : "臣为后周皇室姻亲\n安敢妄有结交？",
      { accent: p < 0.56 ? PAL.ochre : PAL.azurite, fontSize: 13.5 }
    );
  },

  4(ctx, w, h, p, t) {
    clearStage(ctx, w, h, "第三幕 · 金陵城垂克：称疾立誓，不妄杀一人");
    const floorY = h - 64;
    brushLine(ctx, 24, floorY, w - 24, floorY, 3, 3, "rgba(27,29,31,0.26)");
    const phase2 = smooth01((p - 0.62) / 0.16);

    const wallX = 392;
    ctx.save();
    ctx.fillStyle = "#C9BCA6";
    ctx.strokeStyle = PAL.inkSoft;
    ctx.lineWidth = 2.4;
    ctx.fillRect(wallX, 118, 148, floorY - 118);
    ctx.strokeRect(wallX, 118, 148, floorY - 118);
    for (let bx = wallX; bx < wallX + 145; bx += 30) {
      ctx.fillRect(bx, 102, 18, 16);
      ctx.strokeRect(bx, 102, 18, 16);
    }
    ctx.fillStyle = phase2 > 0.5 ? "#EFE4CE" : "#5C432D";
    ctx.beginPath();
    ctx.arc(wallX + 74, floorY, 34, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.ink;
    ctx.font = '700 15.5px "Noto Serif CJK SC", serif';
    ctx.textAlign = "center";
    ctx.fillText("南唐·金陵城", wallX + 74, 150);
    ctx.restore();

    if (phase2 < 0.55) {
      drawStickActor(ctx, 134, floorY - 24, { role: "caobin", pose: "lie", scale: 0.94, t, label: "曹彬（忽称疾）", tagColor: PAL.azurite });
      const incX = 258;
      ctx.fillStyle = PAL.ochre;
      ctx.beginPath();
      ctx.arc(incX, floorY - 22, 13, 0, Math.PI);
      ctx.fill();
      ctx.strokeStyle = "rgba(197, 58, 39, 0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(incX, floorY - 30);
      ctx.bezierCurveTo(incX - 10, floorY - 55, incX + 10, floorY - 78, incX, floorY - 100);
      ctx.stroke();
      drawStickActor(ctx, 318, floorY, { role: "panmei", scale: 0.90, facing: -1, pose: "swear", expr: "solemn", t, label: "诸将焚香立誓", tagColor: PAL.cinnabar });
      drawStickActor(ctx, 368, floorY, { role: "panmei", scale: 0.84, facing: -1, pose: "swear", expr: "solemn", t: t + 0.6 });
      drawSpeechBubble(ctx, 165, floorY - 168, "余疾非药石能愈！\n须诸公誓：克城不妄杀一人！", { accent: PAL.cinnabar, fontSize: 14 });
    } else {
      drawStickActor(ctx, 215, floorY, { role: "caobin", scale: 1.02, facing: 1, pose: "cup_hands", expr: "calm", t, label: "曹彬（待以宾礼）", tagColor: PAL.bamboo });
      drawStickActor(ctx, 348, floorY, { role: "liyu", scale: 0.94, facing: -1, pose: "bow", expr: "solemn", t, label: "南唐后主 李煜", tagColor: PAL.inkSoft });
      drawSpeechBubble(ctx, 245, floorY - 196, "兵不血刃破金陵！\n李煜君臣百姓「卒赖保全」", { accent: PAL.bamboo, fontSize: 14.5 });
      drawSeal(ctx, 92, floorY - 120, 50, "仁恕", PAL.bamboo);
    }
  },

  5(ctx, w, h, p, t) {
    clearStage(ctx, w, h, "第四幕 · 出征前神预言 vs 献俘日两声笑");
    const floorY = h - 62;
    brushLine(ctx, 24, floorY, w - 24, floorY, 2.8, 2.8, "rgba(27,29,31,0.25)");
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = "rgba(180, 119, 27, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(238, 62);
    ctx.lineTo(238, floorY);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = PAL.ochre;
    ctx.font = '700 13.5px "Noto Serif CJK SC", serif';
    ctx.fillText("【出征前】预以为贺", 44, 76);
    drawStickActor(ctx, 66, floorY, { role: "panmei", scale: 0.86, facing: 1, pose: "cup_hands", expr: "laugh", t, label: "潘美", tagColor: PAL.cinnabar });
    drawStickActor(ctx, 172, floorY, { role: "caobin", scale: 0.88, facing: -1, pose: "point", expr: "calm", t, label: "曹彬", tagColor: PAL.azurite });
    drawSpeechBubble(ctx, 119, floorY - 172, p < 0.36 ? "潘美：提前道喜！" : "曹彬：太原未平尔！", {
      accent: p < 0.36 ? PAL.cinnabar : PAL.azurite, fontSize: 13.5,
    });

    ctx.fillStyle = PAL.cinnabar;
    ctx.font = '700 13.5px "Noto Serif CJK SC", serif';
    ctx.fillText("【凯旋日】窃视微笑 → 上亦大笑", 268, 76);
    const bigLaugh = smooth01((p - 0.76) / 0.14);
    drawStickActor(ctx, 294, floorY - 18, {
      role: "emperor", scale: 0.94, facing: 1,
      pose: bigLaugh > 0.4 ? "cheer" : "point",
      expr: bigLaugh > 0.4 ? "laugh" : "calm",
      t, label: "太祖", tagColor: PAL.ochre,
    });
    drawStickActor(ctx, 404, floorY, {
      role: "panmei", scale: 0.88, facing: 1,
      pose: "stand", expr: p > 0.50 ? "side_eye" : "calm",
      t, label: "潘美", tagColor: PAL.cinnabar,
    });
    drawStickActor(ctx, 514, floorY, { role: "caobin", scale: 0.88, facing: -1, pose: "bow", expr: "calm", t, label: "曹彬", tagColor: PAL.azurite });

    if (p >= 0.48 && p < 0.76) {
      drawSpeechBubble(ctx, 405, floorY - 178, "太祖：刘继元未下，姑少待之\n潘美：（偷瞄曹彬微笑）", { accent: PAL.cinnabar, fontSize: 13.5 });
    } else if (p >= 0.76) {
      drawSpeechBubble(ctx, 396, floorY - 186, "太祖大笑：果然瞒不过你！\n赐钱二十万贯！", { accent: PAL.ochre, fontSize: 13.5 });
      for (let ci = 0; ci < 5; ci += 1) {
        const cx = 468 + (ci - 2) * 16;
        const cy = floorY - 118 + Math.sin(t * 5 + ci) * 3;
        ctx.fillStyle = "#D99B26";
        ctx.strokeStyle = PAL.ink;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  },

  6(ctx, w, h, p, t) {
    clearStage(ctx, w, h, "知人论世 · 五代前车之鉴与宋初御将天平");
    const cx = w * 0.5;
    const baseY = h - 46;
    brushLine(ctx, cx, baseY, cx, 128, 5.2, 4.2, PAL.ink);
    ctx.fillStyle = PAL.ink;
    roundRectPath(ctx, cx - 46, baseY - 10, 92, 12, 4);
    ctx.fill();

    const tilt = -0.06 * smooth01((p - 0.25) / 0.35);
    ctx.save();
    ctx.translate(cx, 142);
    ctx.rotate(tilt);
    brushLine(ctx, -185, 0, 185, 0, 4.8, 4.8, PAL.ochre);

    brushLine(ctx, -175, 0, -175, 74, 2.2, 2.2, PAL.inkSoft);
    ctx.fillStyle = PAL.cinnabarBg;
    ctx.strokeStyle = PAL.cinnabar;
    ctx.lineWidth = 2;
    roundRectPath(ctx, -248, 74, 146, 86, 10);
    ctx.fill();
    ctx.stroke();
    drawSeal(ctx, -175, 104, 32, "使相", PAL.cinnabar);
    ctx.fillStyle = PAL.ink;
    ctx.font = '700 12.5px "Noto Sans CJK SC", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("北汉太原未下", -175, 136);
    ctx.fillStyle = PAL.cinnabar;
    ctx.fillText("留悬赏·防骄满", -175, 153);

    brushLine(ctx, 175, 0, 175, 74, 2.2, 2.2, PAL.inkSoft);
    ctx.fillStyle = PAL.bambooBg;
    ctx.strokeStyle = PAL.bamboo;
    roundRectPath(ctx, 102, 74, 146, 86, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.bamboo;
    ctx.font = '700 14.5px "Noto Serif CJK SC", serif';
    ctx.fillText("赐钱二十万", 175, 102);
    ctx.fillStyle = PAL.ink;
    ctx.font = '700 12.5px "Noto Sans CJK SC", sans-serif';
    ctx.fillText("“好官不过多得钱”", 175, 128);
    ctx.fillStyle = PAL.bamboo;
    ctx.fillText("谦退给台阶·善终", 175, 148);
    ctx.restore();

    drawStickActor(ctx, cx - 88, baseY, { role: "emperor", scale: 0.76, facing: 1, pose: "cup_hands", expr: "laugh", t });
    drawStickActor(ctx, cx + 88, baseY, { role: "caobin", scale: 0.76, facing: -1, pose: "bow", expr: "calm", t });
  },

  7(ctx, w, h, p, t) {
    clearStage(ctx, w, h, "文意实证 · 皇帝亲手调药痛哭 → 击碎「心存戒备」错项");
    const floorY = h - 62;
    brushLine(ctx, 28, floorY, w - 28, floorY, 2.8, 2.8, "rgba(27,29,31,0.24)");
    drawStickActor(ctx, 132, floorY - 22, { role: "caobin", pose: "lie", scale: 0.90, t, label: "晚年曹彬被疾", tagColor: PAL.azurite });
    drawStickActor(ctx, 256, floorY, { role: "emperor", scale: 0.96, facing: -1, pose: "cup_hands", expr: "solemn", t, label: "亲手和药·赐白金万两", tagColor: PAL.ochre });
    ctx.fillStyle = "#8B4513";
    ctx.beginPath();
    ctx.arc(218, floorY - 76, 10, 0, Math.PI);
    ctx.fill();

    const smash = smooth01((p - 0.30) / 0.18);
    ctx.save();
    ctx.translate(432, 186);
    ctx.rotate(smash * 0.05);
    ctx.fillStyle = "#FCEEEF";
    ctx.strokeStyle = PAL.mulberry;
    ctx.lineWidth = 2.4;
    roundRectPath(ctx, -106, -68, 212, 136, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.mulberry;
    ctx.font = '700 14.5px "Noto Sans CJK SC", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("高考第(4)题 D 项：", 0, -38);
    ctx.font = '700 15.5px "Noto Serif CJK SC", serif';
    ctx.fillText("“宋太祖虽器重他，", 0, -10);
    ctx.fillText("但心存戒备、有所防范”", 0, 16);
    if (smash > 0.1) {
      ctx.globalAlpha = smash;
      brushLine(ctx, -84, -44, 84, 40, 4.8, 4.8, PAL.cinnabar);
      brushLine(ctx, 84, -44, -84, 40, 4.8, 4.8, PAL.cinnabar);
      ctx.fillStyle = PAL.cinnabar;
      ctx.font = '900 16px "Noto Sans CJK SC", sans-serif';
      ctx.fillText("✕ 于文无据·过度脑补！", 0, 50);
    }
    ctx.restore();
  },
};

// =========================================================================
// STAGE DOM TEMPLATE (9 Song-Woodblock Stations)
// =========================================================================

const STAGE_HTML = `
<div class="xs-sticky" data-xs-sticky>
  <canvas class="xs-bg" data-xs-bg></canvas>
  <div class="xs-rig" data-xs-rig>

    <section class="xs-st" style="left:0px;top:-120px;">
      <div class="xs-st-head">
        <div class="xs-st-tg"><span class="xs-seal">2013 北京高考真题</span><h3>《宋史·曹彬列传》：朝堂上的两声神秘微笑</h3></div>
        <span class="xs-pill" style="color:#C53A27;background:#FCE7E2;">宣卷墨戏 · 字词 · 文意 · 知人论世</span>
      </div>
      <div class="xs-st-body">
        <div class="xs-wood">
          <div>
            <div class="xs-eyebrow">【开篇悬念 · 压轴第(5)题原句】</div>
            <p class="xs-quote">
              及还，献俘。上谓曰：“本授卿<span class="xs-zhuan">使相<sup>极品宰相衔</sup></span>，然刘继元未下，<span class="xs-xu">姑少待之<sup>暂且</sup></span>。”<br/>
              既闻此语，美<span class="xs-shi">窃视<sup>偷看</sup></span>彬微笑。上觉，<span class="xs-xu">遽诘所以<sup>急追问缘故</sup></span>，美不敢隐，遂以实对。上亦<span class="xs-shi">大笑<sup>知心解嘲</sup></span>，乃赐彬钱二十万。
            </p>
          </div>
          <div class="xs-notes">
            <div class="xs-chip xs-rev" data-st="0" data-at="0.06"><strong>第一阶 · 字词破译</strong><br/>实词活用（籍/典/预）、虚词（以/所以）、古今陷阱（近名）</div>
            <div class="xs-chip xu xs-rev" data-st="0" data-at="0.28"><strong>第二阶 · 文意脉络</strong><br/>廉不近名 → 仁不妄杀 → 谦不居功（紧扣文本防脑补）</div>
            <div class="xs-chip zhuan xs-rev" data-st="0" data-at="0.52" style="grid-column:span 2;"><strong>第三阶 · 知人论世</strong><br/>从五代骄兵悍将到宋太祖御将之术：为何收回「使相」，君臣却相视大笑？</div>
          </div>
          <div class="xs-cite"><span>馆藏：gaozhong-tiku MCP · paper_id=38651</span><span>↕ 上下滑屏 / 滚轮无级推进</span></div>
        </div>
        <div class="xs-cv-wrap"><canvas data-xs-cv="0" width="1160" height="1040"></canvas></div>
      </div>
    </section>

    <section class="xs-st" style="left:-2650px;top:-1550px;">
      <div class="xs-st-head">
        <div class="xs-st-tg"><span class="xs-seal">驿 · 壹</span><h3>周岁抓印与出使吴越：廉洁，但绝不沽名钓誉</h3></div>
        <span class="xs-pill" style="color:#185770;background:#DDEEEF;">叙事与字词初探</span>
      </div>
      <div class="xs-st-body">
        <div class="xs-wood">
          <p class="xs-quote xs-quote-sm">
            彬始生周岁，父母<span class="xs-xu">以<sup>介:把</sup></span>百玩之具罗于席，观其所取。彬左手持<span class="xs-zhuan">干戈<sup>兵器</sup></span>，右手持<span class="xs-zhuan">俎豆<sup>礼器</sup></span>，斯须取一印。<br/>
            五年，使吴越，致命<span class="xs-shi">讫<sup>完毕</sup></span>即还。<span class="xs-zhuan">私觌<sup>dí·私见</sup></span>之礼，一无所受。吴越人<span class="xs-xu">以<sup>介:用</sup></span>轻舟追<span class="xs-shi">遗<sup>wèi·赠送</sup></span>之，至于数四，彬犹不受。既而曰：“吾终拒之，<span class="xs-xu">是近名也<sup>接近追逐名声</sup></span>。”遂受而<span class="xs-shi">籍<sup>名→动:登记</sup></span>之衣柜，悉上送官。
          </p>
          <div class="xs-notes">
            <div class="xs-chip zhuan xs-rev" data-st="1" data-at="0.10"><strong>私觌（dí）</strong>：私下相见赠礼。公事办毕即返，分毫不取。</div>
            <div class="xs-chip ok xs-rev" data-st="1" data-at="0.54"><strong>处事变通（真题4A ✓）</strong>：拒收怕显得矫情邀名，收下造册全交国库！</div>
          </div>
          <div class="xs-cite"><span>《宋史·曹彬列传》第 1–2 段</span><span>品格：清廉务实 · 讲究分寸</span></div>
        </div>
        <div class="xs-cv-wrap"><canvas data-xs-cv="1" width="1160" height="1040"></canvas></div>
      </div>
    </section>

    <section class="xs-st" style="left:-450px;top:-2450px;">
      <div class="xs-st-head">
        <div class="xs-st-tg"><span class="xs-seal">驿 · 贰</span><h3>字词显微镜：一词多义、词类活用与古今陷阱</h3></div>
        <span class="xs-pill" style="color:#C53A27;background:#FCE7E2;">重点一 · 字词精析</span>
      </div>
      <div class="xs-lex-cols">
        <div class="xs-lex-card xs-rev" data-st="2" data-at="0.08" style="border-top:6px solid #C53A27;">
          <div class="xs-eyebrow">【朱砂实词印 · 真题(1)A】</div>
          <div class="xs-big-char" style="color:#C53A27;"><span>籍</span><small style="background:#FCE7E2;color:#C53A27;">名词活用作动词</small></div>
          <div style="font-size:17.5px;font-weight:700;">原句：“遂受而<span style="color:#C53A27;">籍</span>之衣柜”</div>
          <p class="xs-lex-desc"><strong>语法定位法</strong>：「籍」本义账簿；后紧接代词宾语<strong>「之」</strong>（代指礼物），与动词「受」并列，活用为动词：<strong>登记造册</strong>。</p>
          <div class="xs-chip ok" style="margin-top:auto;"><strong>课内迁移</strong>：《鸿门宴》“<strong>籍</strong>吏民，封府库”——完全同构！</div>
        </div>
        <div class="xs-lex-card xs-rev" data-st="2" data-at="0.36" style="border-top:6px solid #185770;">
          <div class="xs-eyebrow" style="color:#185770;">【石青虚词括 · 真题(2)A】</div>
          <div class="xs-big-char" style="color:#185770;"><span>以</span><small style="background:#DDEEEF;color:#185770;">介词语义辨析</small></div>
          <div class="xs-chip xu">① 父母<strong>以</strong>百玩之具罗于席<br/>→ <strong>介词：把、拿</strong>（引进处置对象）</div>
          <div class="xs-chip xu">② 吴越人<strong>以</strong>轻舟追遗之<br/>→ <strong>介词：用、凭借</strong>（引进工具方式）</div>
          <p class="xs-lex-desc" style="margin-top:auto;"><strong>秒判口诀</strong>：后接「被摆放物品」译为<strong>把</strong>；后接「船只/工具」译为<strong>用、凭</strong>。</p>
        </div>
        <div class="xs-lex-card xs-rev" data-st="2" data-at="0.64" style="border-top:6px solid #1F684A;">
          <div class="xs-eyebrow" style="color:#8E2949;">【真题排雷笺 · 真题(3)B 答案】</div>
          <div class="xs-big-char" style="font-size:34px;color:#1B1D1F;">“是<span style="color:#C53A27;">近名</span>也”</div>
          <div class="xs-chip trap"><span class="xs-slash">✕ 高考错项：就会得到好的名声</span><br/><small>误把“近名”当褒义结果，颠倒收礼动机</small></div>
          <div class="xs-chip ok"><strong>✓ 语境正训：这是接近沽名钓誉啊！</strong><br/><small>「是…也」表判断；「近名」指追逐虚名</small></div>
          <div style="height:122px;margin-top:auto;"><canvas data-xs-cv="2" width="760" height="244"></canvas></div>
        </div>
      </div>
    </section>

    <section class="xs-st" style="left:1950px;top:-1650px;">
      <div class="xs-st-head">
        <div class="xs-st-tg"><span class="xs-seal">驿 · 叁</span><h3>中立不倚与“罕预燕会”：后周皇亲的自律边界</h3></div>
        <span class="xs-pill" style="color:#A96B12;background:#F9ECCE;">伏笔字词 ·「罕预」= 极少参与</span>
      </div>
      <div class="xs-st-body">
        <div class="xs-wood">
          <p class="xs-quote">
            初，太祖<span class="xs-shi">典<sup>掌管·统领</sup></span>禁旅，彬中立不倚，非公事未尝<span class="xs-shi">造门<sup>登门拜访</sup></span>，群居燕会，亦所<span class="xs-shi">罕预<sup>极少参与!</sup></span>，由是器重焉。<br/>
            建隆二年，自平阳召归，谓曰：“我<span class="xs-zhuan">畴昔<sup>往日</sup></span>常欲亲汝，汝<span class="xs-xu">何故<sup>什么缘故</sup></span>疏我？”彬顿首谢曰：“臣为<span class="xs-zhuan">周室亲<sup>后周皇室姻亲</sup></span>，复忝内职，靖恭守位，犹恐获过，安敢妄有结交？”
          </p>
          <div class="xs-notes">
            <div class="xs-chip xs-rev" data-st="3" data-at="0.12"><strong>真题(1)B「太祖典禁旅」</strong>：「典」= 主管、掌管（正确 ✓）。</div>
            <div class="xs-chip trap xs-rev" data-st="3" data-at="0.40"><strong>重要伏笔「亦所罕预」</strong>：这里的「预」才是<strong>参与</strong>！命题人正拿它去套后文的「预以为贺」！</div>
          </div>
          <div class="xs-cite"><span>《宋史·曹彬列传》第 3 段</span><span>知人线索：曹彬姨母为后周太祖张贵妃</span></div>
        </div>
        <div class="xs-cv-wrap"><canvas data-xs-cv="3" width="1160" height="1040"></canvas></div>
      </div>
    </section>

    <section class="xs-st" style="left:3100px;top:-80px;">
      <div class="xs-st-head">
        <div class="xs-st-tg"><span class="xs-seal">驿 · 肆</span><h3>金陵城下“忽称疾”：一炷香立誓，救活满城百姓</h3></div>
        <span class="xs-pill" style="color:#1F684A;background:#DFEFE7;">重点二 · 文意与人物塑造</span>
      </div>
      <div class="xs-st-body">
        <div class="xs-wood">
          <p class="xs-quote xs-quote-sm">
            开宝七年，将伐江南。长围中，彬每<span class="xs-shi">缓师<sup>放缓攻势</sup></span>，冀煜归服。城<span class="xs-shi">垂克<sup>将要攻克</sup></span>，彬忽称疾不视事，诸将皆来问疾。彬曰：“余之疾非<span class="xs-zhuan">药石<sup>汤药针石</sup></span>所能愈，惟须诸公诚心自誓，<span class="xs-xu">以<sup>在…时</sup></span>克城之日，不妄杀一人，则自愈矣。”<br/>
            诸将许诺。明日，稍愈。又明日，城陷。煜与百余人诣军门请罪，彬慰安之，<span class="xs-xu">待以宾礼<sup>状语后置</sup></span>，请煜入宫<span class="xs-shi">治装<sup>收拾行装</sup></span>……煜之君臣，卒赖保全。
          </p>
          <div class="xs-notes">
            <div class="xs-chip ok xs-rev" data-st="4" data-at="0.20"><strong>仁心统帅（真题4C ✓）</strong>：借称病约束骄兵悍将，避免破城屠戮。</div>
            <div class="xs-chip zhuan xs-rev" data-st="4" data-at="0.58"><strong>识人之明</strong>：断定李煜“素懦无断，必不能自引决（自尽）”，保全亡国君臣尊严。</div>
          </div>
          <div class="xs-cite"><span>《宋史·曹彬列传》第 4 段</span><span>文意核心：军事大功之上，更有仁恕大德</span></div>
        </div>
        <div class="xs-cv-wrap"><canvas data-xs-cv="4" width="1160" height="1040"></canvas></div>
      </div>
    </section>

    <section class="xs-st" style="left:2550px;top:1950px;">
      <div class="xs-st-head">
        <div class="xs-st-tg"><span class="xs-seal">驿 · 伍</span><h3>「预以为贺」满分陷阱与朝堂君臣两声笑</h3></div>
        <span class="xs-pill" style="color:#C53A27;background:#FCE7E2;">真题(1)C + 压轴第(5)题破局</span>
      </div>
      <div class="xs-st-body">
        <div class="xs-wood">
          <p class="xs-quote xs-quote-sm">
            初，<span class="xs-xu">彬之总师也<sup>主谓取独</sup></span>，太祖谓曰：“<span class="xs-shi">俟<sup>等到</sup></span>克李煜，当以卿为<span class="xs-zhuan">使相<sup>极品荣衔</sup></span>。”副帅潘美<span class="xs-shi">预<sup>预先·提前!</sup></span>以为贺。彬曰：“不然……吾何功哉，况使相极品乎！”美曰：“何谓也？”彬曰：“太原未平尔。”<br/>
            及还，献俘。上谓曰：“本授卿使相，然刘继元未下，姑少待之。”既闻此语，美<span class="xs-shi">窃视彬微笑<sup>第一笑</sup></span>。上觉，<span class="xs-xu">遽诘所以<sup>追问缘故</sup></span>，美不敢隐，遂以实对。<span class="xs-shi">上亦大笑<sup>第二笑</sup></span>，乃赐彬钱二十万。
          </p>
          <div class="xs-notes">
            <div class="xs-chip trap xs-rev" data-st="5" data-at="0.16"><strong>真题(1)C 答案锁定</strong>：「预以为贺」的「预」作状语 = <strong>预先、提前</strong>（错项套前文“罕预”译为<span class="xs-slash">参与 ✕</span>）！</div>
            <div class="xs-chip ok xs-rev" data-st="5" data-at="0.55"><strong>压轴(5)两处笑</strong>：①潘美笑曹彬神预言成真；②太祖笑心思被看穿而自我解嘲，赐巨款补偿！</div>
          </div>
          <div class="xs-cite"><span>《宋史·曹彬列传》第 5 段</span><span>同篇一词多义：罕预（参与）≠ 预以为贺（预先）</span></div>
        </div>
        <div class="xs-cv-wrap"><canvas data-xs-cv="5" width="1160" height="1040"></canvas></div>
      </div>
    </section>

    <section class="xs-st" style="left:-380px;top:2580px;">
      <div class="xs-st-head">
        <div class="xs-st-tg"><span class="xs-seal">驿 · 陆</span><h3>知人论世：从五代乱世看懂宋太祖的“使相天平”</h3></div>
        <span class="xs-pill" style="color:#A96B12;background:#F9ECCE;">重点三 · 知人论世深度拆解</span>
      </div>
      <div class="xs-st-body">
        <div class="xs-wood">
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div class="xs-chip zhuan xs-rev" data-st="6" data-at="0.08"><strong>① 论世·五代宿疾与北宋国策</strong><br/>五代十国“兵强马壮者为天子”，宋太祖亦由殿前都点检黄袍加身。宋初严控武人权位，<strong>「使相」</strong>（节度使兼宰相衔）是武将至高荣誉天花板。</div>
            <div class="xs-chip xs-rev" data-st="6" data-at="0.36"><strong>② 知帝·为何拿“太原未平”暂缓授印？</strong><br/>开宝九年南唐虽灭，北方强敌<strong>北汉（太原刘继元）与契丹</strong>仍在。若主帅封赏到顶，诸将易生骄满懈怠；留住「使相」悬赏、改赐二十万实惠重金，正是激励权衡！</div>
            <div class="xs-chip ok xs-rev" data-st="6" data-at="0.64"><strong>③ 知人·曹彬“好官不过多得钱耳”的大智慧</strong><br/>身为后周旧臣，战前归功“仗天威、遵庙谟”，退朝笑言“人生何必使相，好官亦不过多得钱尔”——用幽默谦退化解封赏落差，君臣皆大欢喜！</div>
          </div>
          <div class="xs-cite"><span>历史坐标：公元 975–976 年（开宝八年至九年）</span><span>处世哲学：功成弗居 · 君臣默契</span></div>
        </div>
        <div class="xs-cv-wrap"><canvas data-xs-cv="6" width="1160" height="1040"></canvas></div>
      </div>
    </section>

    <section class="xs-st" style="left:-2750px;top:1550px;">
      <div class="xs-st-head">
        <div class="xs-st-tg"><span class="xs-seal">驿 · 柒</span><h3>高考文意题铁律：知人论世 ≠ 脱离文本过度脑补！</h3></div>
        <span class="xs-pill" style="color:#8E2949;background:#FCE9EE;">真题第(4)题 D 项致命排雷</span>
      </div>
      <div class="xs-st-body">
        <div class="xs-wood">
          <p class="xs-quote">
            咸平二年，被疾。上<span class="xs-shi">趣驾临问<sup>急忙乘辇探视</sup></span>，<span class="xs-shi">手为和药<sup>亲手调药</sup></span>，<span class="xs-xu">仍<sup>又·并且</sup></span>赐白金万两。六月薨，年六十九。上临<span class="xs-xu">哭之恸<sup>哭得极其悲痛</sup></span>。
          </p>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="xs-chip trap xs-rev" data-st="7" data-at="0.22"><strong>✕ 真题(4)D 错项</strong>：“宋太祖虽然器重他，但是又<strong>心存戒备，并有所防范</strong>。”（凭“杯酒释兵权”印象脑补必错！）</div>
            <div class="xs-chip ok xs-rev" data-st="7" data-at="0.52"><strong>✓ 文本实证裁决</strong>：暂缓使相是为平定太原的大局激励；纵观全文，从「由是器重」到「大笑赐钱二十万」，再到「手为和药、临哭之恸」，始终恩遇极隆，“戒备防范”属<strong>无中生有</strong>！</div>
          </div>
          <div class="xs-cite"><span>《宋史·曹彬列传》末段 · 真题(1)D「仍：又」✓</span><span>考场铁律：背景助理解，选项看实证</span></div>
        </div>
        <div class="xs-cv-wrap"><canvas data-xs-cv="7" width="1160" height="1040"></canvas></div>
      </div>
    </section>

    <section class="xs-st" style="left:0px;top:1220px;border-color:#C53A27;border-width:3px;">
      <div class="xs-st-head">
        <div class="xs-st-tg"><span class="xs-seal">终 章</span><h3>《宋史·曹彬列传》真题全解与文言文三阶通关法</h3></div>
        <span class="xs-pill" style="color:#1F684A;background:#DFEFE7;">2013 北京高考真题 · 满分复盘</span>
      </div>
      <div class="xs-st-body">
        <div class="xs-wood" style="justify-content:center;gap:9px;">
          <div class="xs-eyebrow">【五道高考真题 · 秒杀复盘清单】</div>
          <div class="xs-chip ok"><strong>(1) 实词选错 → C</strong>：「预以为贺」之「预」为<strong>预先、提前</strong>（非“参与”，与前文“罕预”区分）。</div>
          <div class="xs-chip xu"><strong>(2) 虚词辨析 → 以 / 之</strong>：「以百玩」= 把 vs「以轻舟」= 用；「彬之总师」= 取独 vs「哭之恸」= 得。</div>
          <div class="xs-chip ok"><strong>(3) 文句选错 → B</strong>：「是近名也」= <strong>这是接近沽名钓誉</strong>（非“得到好名声”）。</div>
          <div class="xs-chip trap"><strong>(4) 文意选错 → D</strong>：“宋太祖对曹彬心存戒备、有所防范”属<strong>脱离文本过度脑补</strong>。</div>
          <div class="xs-chip zhuan"><strong>(5) 主观「两处笑」</strong>：①潘美笑曹彬精准预言太祖缓授使相；②太祖笑心思被看破自我解嘲，赐钱补偿。</div>
        </div>
        <div class="xs-wood" style="background:linear-gradient(180deg,#FFFDF7,#F6ECDA);justify-content:space-around;">
          <div style="font-size:21px;font-weight:900;text-align:center;color:#1B1D1F;">文言文阅读 · 三阶心法</div>
          <div class="xs-chip"><strong>壹 · 字词看语法位置</strong><br/>代词「之」前名作动（籍之），动词前作状语（预以为贺）。</div>
          <div class="xs-chip xu"><strong>贰 · 文意抠原文实证</strong><br/>因果动机核对上下文（拒礼怕近名），绝不凭印象添戏。</div>
          <div class="xs-chip zhuan"><strong>叁 · 知人论世通人心</strong><br/>懂五代宋初兵权制度，方知曹彬「廉、仁、谦」的千古风骨。</div>
        </div>
      </div>
    </section>

  </div>

  <!-- Top HUD -->
  <div class="xs-hud-top">
    <div class="xs-hud-left">
      <div class="xs-act-pill"><span class="xs-dot"></span><span data-xs-act>卷首 · 朝堂上的两声笑</span></div>
      <div class="xs-legend">
        <span><i style="background:#C53A27"></i>朱印:实词/活用</span>
        <span><i style="background:#185770"></i>石青:虚词/句式</span>
        <span><i style="background:#A96B12"></i>泥金:字音/专名</span>
        <span><i style="background:#1F684A"></i>竹青/黛紫:排雷</span>
      </div>
    </div>
    <div class="xs-hud-right">
      <canvas class="xs-minimap" data-xs-mm width="320" height="204"></canvas>
      <button type="button" class="xs-ctrl-btn" data-xs-fs aria-label="切换全屏剧场" title="全屏剧场（滚轮/触控直接推进）">⤢ 全屏</button>
    </div>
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
  pctx.strokeStyle = "rgba(130, 102, 70, 0.09)";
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
  pctx.strokeStyle = "rgba(176, 128, 92, 0.075)";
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
  const rig = host.querySelector("[data-xs-rig]");
  const actEl = host.querySelector("[data-xs-act]");
  const subEl = host.querySelector("[data-xs-sub]");
  const pctEl = host.querySelector("[data-xs-pct]");
  const barEl = host.querySelector("[data-xs-bar]");
  const playBtn = host.querySelector("[data-xs-play]");
  const fsBtn = host.querySelector("[data-xs-fs]");
  const chaptersWrap = host.querySelector("[data-xs-chapters]");
  const mmCanvas = host.querySelector("[data-xs-mm]");
  const mmCtx = mmCanvas.getContext("2d");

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
  let stageH = 600;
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
    stageH = Math.max(360, rect.height);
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

  function renderBackground(cam, fitScale) {
    bgCtx.save();
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (paperPattern) {
      bgCtx.fillStyle = paperPattern;
      bgCtx.fillRect(0, 0, stageW, stageH);
    } else {
      bgCtx.fillStyle = PAL.paperMid;
      bgCtx.fillRect(0, 0, stageW, stageH);
    }
    // Soft radial vignette
    const grad = bgCtx.createRadialGradient(stageW * 0.5, stageH * 0.46, 60, stageW * 0.5, stageH * 0.5, Math.max(stageW, stageH) * 0.72);
    grad.addColorStop(0, "rgba(255, 250, 240, 0.42)");
    grad.addColorStop(1, "rgba(198, 178, 146, 0.28)");
    bgCtx.fillStyle = grad;
    bgCtx.fillRect(0, 0, stageW, stageH);

    // 2 Parallax Ink-Wash Mountain Planes
    const mounts = [
      { depth: 0.12, yRatio: 0.36, alpha: 0.065, amp: 52, freq: 0.0022, phase: 0.5 },
      { depth: 0.22, yRatio: 0.72, alpha: 0.055, amp: 44, freq: 0.0028, phase: 2.1 },
    ];
    for (const m of mounts) {
      const ox = -cam.x * m.depth * fitScale;
      const oy = -cam.y * m.depth * 0.4 * fitScale;
      bgCtx.fillStyle = `rgba(34, 48, 56, ${m.alpha})`;
      bgCtx.beginPath();
      bgCtx.moveTo(0, stageH);
      for (let sx = -24; sx <= stageW + 24; sx += 24) {
        const wx = sx - ox;
        const my = stageH * m.yRatio + oy + Math.sin(wx * m.freq + m.phase) * m.amp + Math.cos(wx * m.freq * 2.3) * (m.amp * 0.36);
        bgCtx.lineTo(sx, my);
      }
      bgCtx.lineTo(stageW, stageH);
      bgCtx.closePath();
      bgCtx.fill();
    }

    // World-space curved ink voyage trails
    const effZoom = cam.zoom * fitScale;
    bgCtx.save();
    bgCtx.translate(stageW * 0.5, stageH * 0.465);
    bgCtx.scale(effZoom, effZoom);
    bgCtx.rotate((cam.rot * Math.PI) / 180);
    bgCtx.translate(-cam.x, -cam.y);

    bgCtx.strokeStyle = "rgba(180, 119, 27, 0.14)";
    bgCtx.lineWidth = 3;
    for (const rad of [650, 1950, 3200]) {
      bgCtx.beginPath();
      bgCtx.arc(0, 0, rad, 0, Math.PI * 2);
      bgCtx.stroke();
    }

    for (let i = 0; i < STATIONS.length - 1; i += 1) {
      const a = STATIONS[i];
      const b = STATIONS[i + 1];
      const curv = i % 2 === 0 ? 0.21 : -0.21;
      const visited = i < cam.activeIdx;
      const current = i === cam.activeIdx - 1;
      bgCtx.save();
      bgCtx.strokeStyle = visited
        ? (current ? "rgba(197, 58, 39, 0.48)" : "rgba(24, 87, 112, 0.32)")
        : "rgba(120, 98, 72, 0.18)";
      bgCtx.lineWidth = current ? 8.5 : 5;
      bgCtx.setLineDash([18, 14]);
      bgCtx.beginPath();
      for (let s = 0; s <= 26; s += 1) {
        const pt = arcInterp(a, b, s / 26, curv);
        if (s === 0) bgCtx.moveTo(pt.x, pt.y);
        else bgCtx.lineTo(pt.x, pt.y);
      }
      bgCtx.stroke();
      bgCtx.restore();
    }
    bgCtx.restore();
    bgCtx.restore();
  }

  function renderMiniMap(cam) {
    const W = 160;
    const H = 102;
    mmCtx.save();
    mmCtx.setTransform(2, 0, 0, 2, 0, 0);
    mmCtx.clearRect(0, 0, W, H);
    mmCtx.fillStyle = "rgba(247, 240, 225, 0.92)";
    mmCtx.strokeStyle = "rgba(140, 102, 68, 0.55)";
    mmCtx.lineWidth = 1.4;
    roundRectPath(mmCtx, 2, 2, W - 4, H - 4, 8);
    mmCtx.fill();
    mmCtx.stroke();

    const toMX = (wx) => W * 0.5 + (wx / 8200) * (W - 24);
    const toMY = (wy) => H * 0.5 + (wy / 6200) * (H - 22);

    mmCtx.strokeStyle = "rgba(24, 87, 112, 0.38)";
    mmCtx.lineWidth = 1.3;
    mmCtx.beginPath();
    for (let i = 0; i < STATIONS.length - 1; i += 1) {
      const a = STATIONS[i];
      const b = STATIONS[i + 1];
      const curv = i % 2 === 0 ? 0.21 : -0.21;
      for (let s = 0; s <= 8; s += 1) {
        const pt = arcInterp(a, b, s / 8, curv);
        const mx = toMX(pt.x);
        const my = toMY(pt.y);
        if (i === 0 && s === 0) mmCtx.moveTo(mx, my);
        else mmCtx.lineTo(mx, my);
      }
    }
    mmCtx.stroke();

    for (let i = 0; i < STATIONS.length; i += 1) {
      const st = STATIONS[i];
      mmCtx.fillStyle = i === cam.beat.station ? PAL.cinnabar : i <= cam.activeIdx ? PAL.ochre : "rgba(90,75,60,0.34)";
      mmCtx.beginPath();
      mmCtx.arc(toMX(st.wx), toMY(st.wy), i === cam.beat.station ? 3.8 : 2.5, 0, Math.PI * 2);
      mmCtx.fill();
    }

    const vw = clamp((1700 / Math.max(0.18, cam.zoom) / 8200) * (W - 24), 12, W - 8);
    const vh = clamp((960 / Math.max(0.18, cam.zoom) / 6200) * (H - 22), 8, H - 8);
    mmCtx.strokeStyle = PAL.cinnabar;
    mmCtx.fillStyle = "rgba(197, 58, 39, 0.14)";
    mmCtx.lineWidth = 1.6;
    roundRectPath(mmCtx, toMX(cam.x) - vw / 2, toMY(cam.y) - vh / 2, vw, vh, 3);
    mmCtx.fill();
    mmCtx.stroke();

    mmCtx.fillStyle = PAL.inkSoft;
    mmCtx.font = '700 9px "Noto Sans CJK SC", sans-serif';
    mmCtx.fillText("舆图视口 · VIEWPOINT", 9, 13);
    mmCtx.restore();
  }

  function renderAt(p) {
    const tSec = clamp(p, 0, 1) * (TOTAL_DUR - 0.02);
    const isPortrait = stageW / stageH < 1.06;
    const cam = computeCamera(tSec, isPortrait);

    const fitScale = isPortrait
      ? (cam.beat.station === 2
          ? Math.min((stageW - 18) / 540, (stageH - 164) / 770)
          : Math.min((stageW - 18) / 780, (stageH - 164) / 770))
      : Math.min((stageW - 36) / 1510, (stageH - 146) / 775);

    const effZoom = cam.zoom * fitScale;

    renderBackground(cam, fitScale);

    rig.style.transform =
      `translate(${(stageW * 0.5).toFixed(1)}px, ${(stageH * 0.462).toFixed(1)}px) ` +
      `scale(${effZoom.toFixed(5)}) rotate(${cam.rot.toFixed(3)}deg) ` +
      `translate(${(-cam.x).toFixed(1)}px, ${(-cam.y).toFixed(1)}px)`;

    actEl.textContent = cam.beat.act;
    pctEl.textContent = `${Math.round(p * 100)}%`;
    barEl.style.transform = `scaleX(${clamp(p, 0, 1).toFixed(4)})`;

    chapterBtns.forEach((btn, idx) => {
      btn.classList.toggle("is-active", idx === cam.activeIdx);
    });

    renderMiniMap(cam);

    const activeSt = cam.beat.station;
    for (const el of revealItems) {
      const st = Number(el.dataset.st);
      const at = Number(el.dataset.at || 0);
      const on = st < activeSt || activeSt === 8 || (st === activeSt && cam.localP >= at);
      const focus = st === activeSt && cam.localP >= at && cam.localP < at + 0.26;
      el.classList.toggle("is-on", on);
      el.classList.toggle("is-focus", focus);
    }

    // Only redraw active + neighbor canvases for blazing-fast 60/120fps performance
    for (let i = 0; i <= 7; i += 1) {
      const entry = stageCanvases[i];
      if (!entry) continue;
      if (activeSt !== 8 && Math.abs(i - activeSt) > 1 && tSec > 0.5) continue;
      const sp = i === activeSt ? cam.localP : (i < activeSt || activeSt === 8 ? 0.85 : 0.22);
      entry.ctx.save();
      entry.ctx.setTransform(2, 0, 0, 2, 0, 0);
      STAGES[i](entry.ctx, entry.lw, entry.lh, sp, tSec);
      entry.ctx.restore();
    }

    // Subtitle lookup
    let line = cam.beat.subs[cam.beat.subs.length - 1][2];
    for (const [s0, s1, txt] of cam.beat.subs) {
      if (cam.localP >= s0 && cam.localP <= s1 + 0.001) {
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
      // Smooth 46-second full cruise (user wheel/touch immediately pauses cruise and takes manual control!)
      const next = targetP + dt / 48.0;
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

  // Initial draw of all 8 stage canvases so panoramic overview is populated
  targetP = readPageScrollProgress();
  smoothP = targetP;
  for (let i = 0; i <= 7; i += 1) {
    const entry = stageCanvases[i];
    if (entry) {
      entry.ctx.save();
      entry.ctx.setTransform(2, 0, 0, 2, 0, 0);
      STAGES[i](entry.ctx, entry.lw, entry.lh, 0.72, 2.0);
      entry.ctx.restore();
    }
  }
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
      targetP = clamp(targetP + e.deltaY * 0.00028, 0, 1);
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
    const deltaP = dy / Math.max(1200, stageH * 3.8);
    targetP = clamp(targetP + deltaP, 0, 1);
    touchVelocity = deltaP * 28;
    kickLoop();
  }, { passive: false, signal });

  chaptersWrap.addEventListener("click", (e) => {
    const btn = e.target.closest(".xs-ch-btn");
    if (!btn) return;
    setAutoPlay(false);
    const idx = Number(btn.dataset.idx || 0);
    const b = BEATS[idx] || BEATS[0];
    const midStart = (b.start + (idx === 0 ? 0.5 : 3.6)) / TOTAL_DUR;
    jumpToProgress(midStart, true);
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
      targetP = clamp(targetP + 0.035, 0, 1);
      kickLoop();
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      setAutoPlay(false);
      targetP = clamp(targetP - 0.035, 0, 1);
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
