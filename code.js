// Hangul Typer
// 선택한 텍스트에 커서와 함께 타이핑 애니메이션을 Figma Motion 키프레임으로 만들어 줍니다.
// 한글은 실제 키보드 입력처럼 자음, 모음, 받침 순서로 조합되며 보입니다.
// License: MIT

var PLUGIN_KEY = 'hangulTyper';

// ---------------------------------------------------------------------------
// 한글 조합
// ---------------------------------------------------------------------------
var CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
var JUNG = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ'];
var JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
var VOWEL_SPLIT = { 'ㅘ': ['ㅗ', 'ㅏ'], 'ㅙ': ['ㅗ', 'ㅐ'], 'ㅚ': ['ㅗ', 'ㅣ'], 'ㅝ': ['ㅜ', 'ㅓ'], 'ㅞ': ['ㅜ', 'ㅔ'], 'ㅟ': ['ㅜ', 'ㅣ'], 'ㅢ': ['ㅡ', 'ㅣ'] };
var FINAL_SPLIT = { 'ㄳ': ['ㄱ', 'ㅅ'], 'ㄵ': ['ㄴ', 'ㅈ'], 'ㄶ': ['ㄴ', 'ㅎ'], 'ㄺ': ['ㄹ', 'ㄱ'], 'ㄻ': ['ㄹ', 'ㅁ'], 'ㄼ': ['ㄹ', 'ㅂ'], 'ㄽ': ['ㄹ', 'ㅅ'], 'ㄾ': ['ㄹ', 'ㅌ'], 'ㄿ': ['ㄹ', 'ㅍ'], 'ㅀ': ['ㄹ', 'ㅎ'], 'ㅄ': ['ㅂ', 'ㅅ'] };

function composeSyllable(l, v, t) {
  return String.fromCharCode(0xAC00 + (l * 21 + v) * 28 + (t || 0));
}

function decomposeSyllable(ch) {
  if (!ch || ch.length !== 1) return null;
  var c = ch.charCodeAt(0) - 0xAC00;
  if (c < 0 || c > 11171) return null;
  return { l: Math.floor(c / 588), v: Math.floor((c % 588) / 28), t: c % 28 };
}

// 받침 t(인덱스)에 자음을 더해 겹받침이 되면 새 인덱스, 아니면 -1
function combineFinal(t, consonant) {
  var cur = JONG[t];
  for (var k in FINAL_SPLIT) {
    if (FINAL_SPLIT[k][0] === cur && FINAL_SPLIT[k][1] === consonant) return JONG.indexOf(k);
  }
  return -1;
}

// 타이핑 단계 만들기
// 각 단계는 { k, tail } 형태입니다.
//   k: 원본 텍스트에서 완성되어 보이는 앞쪽 글자 수
//   tail: 그 뒤에 덧붙여 보이는 조합 중인 글자 (없으면 '')
// mode: 'jamo' (한글 조합) | 'char' (한 글자씩)
function buildStages(units, mode) {
  var stages = [];
  var n = units.length;
  var i;
  for (i = 0; i < n; i++) {
    var d = mode === 'jamo' ? decomposeSyllable(units[i]) : null;
    if (!d) {
      stages.push({ k: i + 1, tail: '' });
      continue;
    }
    var prev = i > 0 ? decomposeSyllable(units[i - 1]) : null;
    var L = CHO[d.l];

    // 1) 초성 입력: 앞 글자의 받침으로 먼저 붙는 현상(도깨비불)까지 재현
    var attached = false;
    if (prev) {
      if (prev.t === 0) {
        var ti = JONG.indexOf(L);
        if (ti > 0) {
          stages.push({ k: i - 1, tail: composeSyllable(prev.l, prev.v, ti) });
          attached = true;
        }
      } else {
        var ci = combineFinal(prev.t, L);
        if (ci > 0) {
          stages.push({ k: i - 1, tail: composeSyllable(prev.l, prev.v, ci) });
          attached = true;
        }
      }
    }
    if (!attached) stages.push({ k: i, tail: L });

    // 2) 모음 입력 (겹모음은 두 번에 나눠 입력)
    var V = JUNG[d.v];
    if (VOWEL_SPLIT[V]) stages.push({ k: i, tail: composeSyllable(d.l, JUNG.indexOf(VOWEL_SPLIT[V][0]), 0) });
    if (d.t === 0) {
      stages.push({ k: i + 1, tail: '' });
      continue;
    }
    stages.push({ k: i, tail: composeSyllable(d.l, d.v, 0) });

    // 3) 받침 입력 (겹받침은 두 번에 나눠 입력)
    var T = JONG[d.t];
    if (FINAL_SPLIT[T]) stages.push({ k: i, tail: composeSyllable(d.l, d.v, JONG.indexOf(FINAL_SPLIT[T][0])) });
    stages.push({ k: i + 1, tail: '' });
  }
  return stages;
}

// ---------------------------------------------------------------------------
// 유틸
// ---------------------------------------------------------------------------
function round3(x) {
  return Math.round(x * 1000) / 1000;
}

function hashString(s) {
  var h = 2166136261;
  for (var i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex) {
  var h = String(hex || '').replace('#', '').trim();
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
  return { r: parseInt(h.slice(0, 2), 16) / 255, g: parseInt(h.slice(2, 4), 16) / 255, b: parseInt(h.slice(4, 6), 16) / 255 };
}

function holdKey(t, v) {
  return { timelinePosition: round3(t), easing: { type: 'HOLD' }, value: { type: 'FLOAT', value: v } };
}

// 같은 시점 키프레임은 뒤의 값으로 덮어쓰고, 시간순으로 정리
function normalizeKeys(keys) {
  var map = {};
  var order = [];
  for (var i = 0; i < keys.length; i++) {
    var p = keys[i].timelinePosition;
    if (!(p in map)) order.push(p);
    map[p] = keys[i];
  }
  order.sort(function (a, b) { return a - b; });
  var out = [];
  for (var j = 0; j < order.length; j++) {
    var k = map[order[j]];
    if (out.length && out[out.length - 1].value.value === k.value.value) continue;
    out.push(k);
  }
  return out;
}

function findRoot(node) {
  var n = node;
  while (n && n.type !== 'PAGE' && n.type !== 'DOCUMENT') {
    if (n.getPluginData && n.getPluginData(PLUGIN_KEY) === 'root') return n;
    n = n.parent;
  }
  return null;
}

function findSource(root) {
  return root.findOne(function (n) { return n.type === 'TEXT' && n.getPluginData(PLUGIN_KEY) === 'source'; });
}

function insideInstance(node) {
  var n = node.parent;
  while (n && n.type !== 'PAGE') {
    if (n.type === 'INSTANCE') return true;
    n = n.parent;
  }
  return false;
}

async function loadFontsOf(textNode) {
  var len = textNode.characters.length;
  var fonts = len ? textNode.getRangeAllFontNames(0, len) : [textNode.fontName];
  for (var i = 0; i < fonts.length; i++) await figma.loadFontAsync(fonts[i]);
}

// ---------------------------------------------------------------------------
// 효과 지우기 (원래 텍스트로 되돌리기)
// ---------------------------------------------------------------------------
function unwrap(root) {
  var src = findSource(root);
  var parent = root.parent;
  if (!src || !parent) {
    root.remove();
    return null;
  }
  var idx = parent.children.indexOf(root);
  var meta = {};
  try { meta = JSON.parse(root.getPluginData('meta') || '{}'); } catch (e) { meta = {}; }
  var x = root.x;
  var y = root.y;
  var wasAbsolute = 'layoutPositioning' in root && root.layoutPositioning === 'ABSOLUTE';
  parent.insertChild(idx, src);
  if (wasAbsolute) src.layoutPositioning = 'ABSOLUTE';
  src.x = x;
  src.y = y;
  if (meta.constraints) {
    try { src.constraints = meta.constraints; } catch (e) { /* 무시 */ }
  }
  src.setPluginData(PLUGIN_KEY, '');
  root.remove();
  return src;
}

// ---------------------------------------------------------------------------
// 타이핑 애니메이션 만들기
// ---------------------------------------------------------------------------
// 사용자가 고르는 것: 입력 방식, 배속, 체크박스 3개. 나머지는 고정값.
var DEFAULTS = {
  mode: 'jamo',
  speed: 1,
  humanize: true,
  cursor: true,
  hideCursorAtEnd: false
};
var BASE_INTERVAL = { jamo: 0.08, char: 0.12 };
var FIXED = {
  startDelay: 0.6,
  endHold: 1.5,
  spacePause: 0.06,
  cursorWidth: 2,
  cursorHeight: 1.15,
  cursorColor: '',
  blink: 0.5
};

function mergeOptions(o) {
  o = o || {};
  var mode = o.mode === 'char' ? 'char' : 'jamo';
  var speed = Number(o.speed) > 0 ? Number(o.speed) : 1;
  return {
    mode: mode,
    speed: speed,
    humanize: o.humanize === undefined ? DEFAULTS.humanize : !!o.humanize,
    cursor: o.cursor === undefined ? DEFAULTS.cursor : !!o.cursor,
    hideCursorAtEnd: !!o.hideCursorAtEnd,
    interval: BASE_INTERVAL[mode] / speed,
    startDelay: FIXED.startDelay,
    endHold: FIXED.endHold,
    spacePause: FIXED.spacePause / speed,
    cursorWidth: FIXED.cursorWidth,
    cursorHeight: FIXED.cursorHeight,
    cursorColor: FIXED.cursorColor,
    blink: FIXED.blink
  };
}

async function build(src, rawOpts) {
  var o = mergeOptions(rawOpts);

  if (src.type !== 'TEXT') throw new Error('텍스트 레이어를 선택해 주세요.');
  if (insideInstance(src)) throw new Error('컴포넌트 인스턴스 안의 텍스트는 바로 쓸 수 없어요. 인스턴스를 분리(Detach)한 뒤 실행해 주세요.');
  if (Math.abs(src.rotation || 0) > 0.01) throw new Error('회전된 텍스트는 아직 지원하지 않아요.');
  if (src.hasMissingFont) throw new Error('이 파일에 없는 글꼴이 쓰였어요. 글꼴을 설치하거나 바꾼 뒤 실행해 주세요.');

  await loadFontsOf(src);

  var text = src.characters;
  if (!text.length) throw new Error('빈 텍스트예요.');
  if (/[\n\r\u2028\u2029]/.test(text)) throw new Error('지금은 한 줄 텍스트만 지원해요. 줄바꿈을 지우거나 줄마다 텍스트를 나눠 주세요.');

  var units = Array.from(text);
  var n = units.length;
  var offs = [0];
  for (var u = 0; u < n; u++) offs.push(offs[u] + units[u].length);

  // 1) 앞에서부터 k글자의 폭을 잰다 (글씨체, 자간, 섞인 스타일 그대로)
  //    피그마는 자동 너비에서 끝 공백을 빼고 계산하므로, 공백으로 끝나는 앞부분은
  //    뒤에 '.'을 잠깐 붙여 잰 뒤 '.' 하나의 폭을 빼서 구한다
  var meas = src.clone();
  meas.textAutoResize = 'WIDTH_AND_HEIGHT';
  var pw = new Array(n + 1);
  var lineH = meas.height;
  function dotWidthAt(unitIndex) {
    var d = src.clone();
    d.textAutoResize = 'WIDTH_AND_HEIGHT';
    if (offs[unitIndex + 1] < offs[n]) d.deleteCharacters(offs[unitIndex + 1], offs[n]);
    if (offs[unitIndex] > 0) d.deleteCharacters(0, offs[unitIndex]);
    var keep = offs[unitIndex + 1] - offs[unitIndex];
    d.insertCharacters(keep, '.', 'BEFORE');
    d.deleteCharacters(0, keep);
    var w = d.width;
    d.remove();
    return w;
  }
  function measureCurrent(k) {
    if (k === 0) return 0;
    if (!/\s/.test(units[k - 1])) return meas.width;
    meas.insertCharacters(offs[k], '.', 'BEFORE');
    var w = meas.width;
    meas.deleteCharacters(offs[k], offs[k] + 1);
    return w - dotWidthAt(k - 1);
  }
  pw[n] = measureCurrent(n);
  for (var k = n - 1; k >= 0; k--) {
    meas.deleteCharacters(offs[k], offs[k + 1]);
    pw[k] = measureCurrent(k);
  }
  meas.remove();
  var fullW = pw[n];

  var fixedWidth = src.textAutoResize === 'NONE' || src.textAutoResize === 'HEIGHT' || src.textAutoResize === 'TRUNCATE';
  if (fixedWidth && fullW > src.width + 1) {
    throw new Error('텍스트가 한 줄에 다 들어가지 않아요. 텍스트 상자를 넓히거나 자동 너비로 바꿔 주세요.');
  }
  var offset = 0;
  if (fixedWidth) {
    if (src.textAlignHorizontal === 'CENTER') offset = (src.width - fullW) / 2;
    else if (src.textAlignHorizontal === 'RIGHT') offset = src.width - fullW;
  }
  var offsetY = 0;
  if (src.height > lineH + 0.5) {
    if (src.textAlignVertical === 'CENTER') offsetY = (src.height - lineH) / 2;
    else if (src.textAlignVertical === 'BOTTOM') offsetY = src.height - lineH;
  }

  // 글자 크기와 색 (커서용)
  var segs = src.getStyledTextSegments(['fontSize', 'fills']);
  var fontSize = 0;
  var textColor = { r: 0, g: 0, b: 0 };
  var textOpacity = 1;
  var gotColor = false;
  for (var s = 0; s < segs.length; s++) {
    if (segs[s].fontSize > fontSize) fontSize = segs[s].fontSize;
    if (!gotColor && segs[s].fills) {
      for (var f = 0; f < segs[s].fills.length; f++) {
        var paint = segs[s].fills[f];
        if (paint.type === 'SOLID' && paint.visible !== false) {
          textColor = paint.color;
          textOpacity = paint.opacity === undefined ? 1 : paint.opacity;
          gotColor = true;
          break;
        }
      }
    }
  }
  if (!fontSize) fontSize = 16;

  // 2) 구조 만들기: 감싸는 프레임 > 보이는 영역 프레임(잘라내기) > 원본 텍스트
  var parent = src.parent;
  var index = parent.children.indexOf(src);
  var srcX = src.x;
  var srcY = src.y;
  var srcW = src.width;
  var srcH = src.height;
  var wasAbsolute = 'layoutPositioning' in src && src.layoutPositioning === 'ABSOLUTE';
  var parentIsAutoLayout = 'layoutMode' in parent && parent.layoutMode && parent.layoutMode !== 'NONE';
  var srcConstraints = src.constraints;

  var root = figma.createFrame();
  root.name = '타이핑 - ' + (text.length > 24 ? text.slice(0, 24) + '…' : text);
  root.fills = [];
  root.clipsContent = false;
  parent.insertChild(index, root);
  if (parentIsAutoLayout && wasAbsolute) root.layoutPositioning = 'ABSOLUTE';
  root.resizeWithoutConstraints(Math.max(0.01, srcW), Math.max(0.01, srcH));
  root.x = srcX;
  root.y = srcY;
  try { root.constraints = srcConstraints; } catch (e) { /* 무시 */ }

  var padX = Math.ceil(fontSize * 0.15);
  var padY = Math.ceil(fontSize * 0.4);
  var reveal = figma.createFrame();
  reveal.name = '보이는 영역';
  reveal.fills = [];
  reveal.clipsContent = true;
  root.appendChild(reveal);
  reveal.resizeWithoutConstraints(srcW + padX * 2, srcH + padY * 2);
  reveal.x = -padX;
  reveal.y = -padY;
  reveal.appendChild(src);
  if (wasAbsolute && 'layoutPositioning' in src) src.layoutPositioning = 'AUTO';
  src.x = padX;
  src.y = padY;
  src.constraints = { horizontal: 'MIN', vertical: 'MIN' };
  src.setPluginData(PLUGIN_KEY, 'source');

  // 3) 타이핑 단계와 시간
  var stages = buildStages(units, o.mode);
  var rand = mulberry32(hashString(text));
  var times = [];
  var t = o.startDelay;
  for (var si = 0; si < stages.length; si++) {
    times.push(round3(t));
    var step = o.interval;
    if (o.humanize) step = step * (0.55 + rand() * 0.9);
    // 띄어쓰기 앞뒤로 살짝 쉬기
    var shownChar = units[Math.max(0, stages[si].k - 1)];
    if (stages[si].tail === '' && /\s/.test(shownChar || '')) step += o.spacePause;
    t += step;
  }
  var typingEnd = times[times.length - 1];
  var total = round3(typingEnd + o.endHold);

  // 4) 조합 중인 글자(꼬리) 레이어
  var tailNodes = [];
  var tailWidth = new Array(stages.length);
  for (var ti2 = 0; ti2 < stages.length; ti2++) {
    var st = stages[ti2];
    tailWidth[ti2] = 0;
    if (!st.tail) continue;
    var idx = Math.min(st.k, n - 1);
    var tn = src.clone();
    root.appendChild(tn);
    tn.setPluginData(PLUGIN_KEY, 'tail');
    tn.textAutoResize = 'WIDTH_AND_HEIGHT';
    tn.textAlignHorizontal = 'LEFT';
    if (offs[idx + 1] < offs[n]) tn.deleteCharacters(offs[idx + 1], offs[n]);
    if (offs[idx] > 0) tn.deleteCharacters(0, offs[idx]);
    var keepLen = offs[idx + 1] - offs[idx];
    tn.insertCharacters(0, st.tail, 'AFTER');
    tn.deleteCharacters(st.tail.length, st.tail.length + keepLen);
    tn.name = '조합 ' + (tailNodes.length + 1) + ' (' + st.tail + ')';
    tn.x = offset + pw[st.k];
    tn.y = offsetY;
    tn.opacity = 0;
    tailWidth[ti2] = tn.width;
    var start = times[ti2];
    var end = ti2 + 1 < times.length ? times[ti2 + 1] : total;
    var keys = [];
    if (start > 0) keys.push(holdKey(0, 0));
    keys.push(holdKey(start, 1));
    keys.push(holdKey(end, 0));
    tn.applyManualKeyframeTrack({ type: 'PROPERTY', name: 'OPACITY' }, { baseValue: { type: 'FLOAT', value: 0 }, keyframes: normalizeKeys(keys) });
    tailNodes.push(tn);
  }

  // 5) 보이는 영역의 폭으로 원본 텍스트를 한 글자씩 드러내기
  var revealKeys = [];
  function revealW(kk) { return Math.max(0.01, padX + offset + pw[kk]); }
  if (times[0] > 0) revealKeys.push(holdKey(0, revealW(0)));
  for (var ri = 0; ri < stages.length; ri++) revealKeys.push(holdKey(times[ri], revealW(stages[ri].k)));
  reveal.applyManualKeyframeTrack({ type: 'PROPERTY', name: 'WIDTH' }, { baseValue: { type: 'FLOAT', value: reveal.width }, keyframes: normalizeKeys(revealKeys) });

  // 6) 커서
  var cursor = null;
  if (o.cursor) {
    var cColor = hexToRgb(o.cursorColor) || textColor;
    var cH = Math.round(fontSize * o.cursorHeight * 10) / 10;
    cursor = figma.createRectangle();
    cursor.name = '커서';
    cursor.setPluginData(PLUGIN_KEY, 'cursor');
    root.appendChild(cursor);
    cursor.resize(o.cursorWidth, cH);
    cursor.fills = [{ type: 'SOLID', color: cColor, opacity: hexToRgb(o.cursorColor) ? 1 : textOpacity }];
    var gap = Math.max(1, fontSize * 0.04);
    // 정지 화면에서는 커서가 문장 끝에 보이도록 두고, 이동은 끝 위치 기준의 상대값(TRANSLATION_X)으로 넣는다
    var endX = offset + fullW + gap;
    cursor.x = endX;
    cursor.y = offsetY + (lineH - cH) / 2;

    var moveKeys = [holdKey(0, offset + gap - endX)];
    for (var ci2 = 0; ci2 < stages.length; ci2++) {
      moveKeys.push(holdKey(times[ci2], offset + pw[stages[ci2].k] + tailWidth[ci2] + gap - endX));
    }
    cursor.applyManualKeyframeTrack({ type: 'PROPERTY', name: 'TRANSLATION_X' }, { baseValue: { type: 'FLOAT', value: 0 }, keyframes: normalizeKeys(moveKeys) });

    // 깜빡임: 타이핑 전과 후에만 깜빡이고, 입력 중에는 계속 보이기
    var blinkKeys = [];
    var on = true;
    for (var bt = 0; bt < times[0] - 0.0001; bt += o.blink) {
      blinkKeys.push(holdKey(bt, on ? 1 : 0));
      on = !on;
    }
    blinkKeys.push(holdKey(times[0], 1));
    if (o.hideCursorAtEnd) {
      blinkKeys.push(holdKey(typingEnd + o.blink, 0));
    } else {
      on = false;
      for (var at = typingEnd + o.blink; at < total - 0.0001; at += o.blink) {
        blinkKeys.push(holdKey(at, on ? 1 : 0));
        on = !on;
      }
    }
    cursor.applyManualKeyframeTrack({ type: 'PROPERTY', name: 'OPACITY' }, { baseValue: { type: 'FLOAT', value: 1 }, keyframes: normalizeKeys(blinkKeys) });
  }

  // 7) 타임라인 길이가 짧으면 늘리기
  var timelineInfo = null;
  try {
    var tls = root.timelines || [];
    if (tls.length) {
      timelineInfo = { id: tls[0].id, before: tls[0].duration };
      if (tls[0].duration < total) {
        root.setTimelineDuration(tls[0].id, Math.ceil(total * 10) / 10);
        timelineInfo.after = Math.ceil(total * 10) / 10;
      }
    }
  } catch (e) {
    timelineInfo = { error: String(e && e.message ? e.message : e) };
  }

  root.setPluginData(PLUGIN_KEY, 'root');
  root.setPluginData('meta', JSON.stringify({ options: o, constraints: srcConstraints, version: 1 }));

  return {
    root: root,
    stages: stages.length,
    tails: tailNodes.length,
    duration: total,
    timeline: timelineInfo
  };
}

// 선택한 노드(텍스트 또는 이미 만든 타이핑 묶음)에 적용
async function applyToNode(node, opts) {
  var root = findRoot(node);
  var src = node;
  if (root) {
    src = unwrap(root);
    if (!src) throw new Error('원본 텍스트를 찾지 못했어요.');
  }
  return build(src, opts);
}

function collectTargets(selection) {
  var seen = {};
  var out = [];
  for (var i = 0; i < selection.length; i++) {
    var node = selection[i];
    var root = findRoot(node);
    var key = root ? root.id : node.id;
    if (seen[key]) continue;
    if (root || node.type === 'TEXT') {
      seen[key] = true;
      out.push(root || node);
    }
  }
  return out;
}

function selectionInfo() {
  var sel = figma.currentPage.selection;
  var targets = collectTargets(sel);
  var items = [];
  for (var i = 0; i < targets.length; i++) {
    var tnode = targets[i];
    var applied = tnode.getPluginData(PLUGIN_KEY) === 'root';
    var src = applied ? findSource(tnode) : tnode;
    var opts = null;
    if (applied) {
      try { opts = JSON.parse(tnode.getPluginData('meta') || '{}').options || null; } catch (e) { opts = null; }
    }
    items.push({ text: src ? src.characters : '', applied: applied, options: opts });
  }
  return { type: 'selection', count: items.length, items: items, other: sel.length - items.length };
}

// ---------------------------------------------------------------------------
// 플러그인 UI 연결 (피그마에서 실행할 때만)
// ---------------------------------------------------------------------------
if (typeof __html__ !== 'undefined') {
  figma.showUI(__html__, { width: 260, height: 300, themeColors: true });

  figma.clientStorage.getAsync('options').then(function (saved) {
    figma.ui.postMessage({ type: 'options', options: saved || DEFAULTS });
    figma.ui.postMessage(selectionInfo());
  });

  figma.on('selectionchange', function () {
    figma.ui.postMessage(selectionInfo());
  });

  figma.ui.onmessage = async function (msg) {
    if (msg.type === 'apply') {
      var targets = collectTargets(figma.currentPage.selection);
      if (!targets.length) {
        figma.ui.postMessage({ type: 'result', ok: false, message: '텍스트 레이어를 먼저 선택해 주세요.' });
        return;
      }
      await figma.clientStorage.setAsync('options', msg.options);
      var roots = [];
      var errors = [];
      var last = null;
      for (var i = 0; i < targets.length; i++) {
        try {
          last = await applyToNode(targets[i], msg.options);
          roots.push(last.root);
        } catch (e) {
          errors.push(e && e.message ? e.message : String(e));
        }
      }
      if (roots.length) figma.currentPage.selection = roots;
      var message = roots.length
        ? roots.length + '개 텍스트에 타이핑 효과를 넣었어요. 길이 ' + last.duration.toFixed(1) + '초'
        : '';
      if (errors.length) message += (message ? '\n' : '') + errors.join('\n');
      figma.ui.postMessage({ type: 'result', ok: roots.length > 0, message: message });
      if (roots.length) figma.notify('타이핑 효과 적용 완료. 모션 타임라인에서 재생해 보세요.');
      figma.ui.postMessage(selectionInfo());
    } else if (msg.type === 'clear') {
      var sel = figma.currentPage.selection;
      var restored = [];
      var done = {};
      for (var j = 0; j < sel.length; j++) {
        var r = findRoot(sel[j]);
        if (r && !done[r.id]) {
          done[r.id] = true;
          var s = unwrap(r);
          if (s) restored.push(s);
        }
      }
      if (restored.length) figma.currentPage.selection = restored;
      figma.ui.postMessage({
        type: 'result',
        ok: restored.length > 0,
        message: restored.length ? restored.length + '개 텍스트를 원래대로 되돌렸어요.' : '타이핑 효과가 들어간 레이어를 선택해 주세요.'
      });
      figma.ui.postMessage(selectionInfo());
    } else if (msg.type === 'save-options') {
      await figma.clientStorage.setAsync('options', msg.options);
    } else if (msg.type === 'close') {
      figma.closePlugin();
    }
  };
}
