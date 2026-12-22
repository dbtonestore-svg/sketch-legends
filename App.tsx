import { useCallback, useEffect, useRef, useState } from 'react';
/* Self-contained entry: App imports its own stylesheet so a standard
   React/Vite host renders the menu styled even if its main.tsx does not
   import index.css. (Bundlers dedupe this when the host also imports it.) */
const __CSS__ = '@import url(\'https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@400;500;600;700;800&display=swap\');\n@tailwind base;\n@tailwind components;\n@tailwind utilities;\n\n:root {\n  --bg: #f3ede0;\n  --surface: #fbf7ea;\n  --panel: rgba(251, 247, 234, 0.94);\n  --ink: #1e1e1e;\n  --muted: #6f6450;\n  --blue: #1d7fd1;\n  --red: #e0323f;\n  --gold: #c07f00;\n  --green: #2fae5f;\n}\nhtml, body { margin: 0; padding: 0; background: var(--bg); overscroll-behavior: none; }\nbody { touch-action: manipulation; }\n* { -webkit-tap-highlight-color: transparent; }\n/* Mobile buttons: no 300ms tap delay, no double-tap zoom */\nbutton, [role="button"] { touch-action: manipulation; }\nbutton, input, textarea, select { font-family: inherit; }\ninput, textarea, select { font-size: 16px; }\n/* Mobile frame: portrait phones keep a centred column (max 480px).\n   Landscape phones use the full landscape width — the game, HUD and\n   controls reflow for that width instead of staying a portrait column. */\n.px-mobile-frame { position: relative; height: 100%; width: 100%; overflow: clip; }\n@media (max-width: 820px) and (orientation: portrait), (pointer: coarse) and (max-width: 1024px) and (orientation: portrait) {\n  .px-mobile-frame { width: min(100%, 480px); margin: 0 auto; box-shadow: 0 0 0 2px #222; }\n  .px-mobile-frame .px-title-actions { flex-direction: column !important; }\n  .px-mobile-frame .px-mode-grid { grid-template-columns: 1fr !important; }\n  .px-mobile-frame .px-menu-hero-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }\n  .px-mobile-frame .px-keys { grid-template-columns: 1fr !important; }\n}\n@media (pointer: coarse) and (orientation: landscape) and (max-width: 950px) {\n  .px-mobile-frame { width: 100%; max-width: none; margin: 0; box-shadow: none; }\n  /* Landscape phone game chrome: keep the top strip slim, the bottom\n     controls low, and the training panel a narrow side column so the\n     field / hero in the middle stays visible. */\n  .px-game .px-touch-top { padding-top: 2px !important; padding-bottom: 2px !important; }\n  .px-game .px-touch-top .px-top-second { margin-top: 2px !important; }\n  .px-game .px-joy { width: 88px !important; height: 88px !important; }\n  .px-game .px-joy-knob { width: 52px !important; height: 52px !important; }\n  .px-game .px-touch-controls { padding-bottom: calc(max(0.5rem, env(safe-area-inset-bottom)) + 0.35rem) !important; }\n  .px-game .px-touch-controls .px-skill-btn { height: 44px !important; }\n  .px-game .px-touch-controls .px-attack-btn { height: 46px !important; width: 46px !important; }\n  .px-game .px-train-wrap { top: 62px !important; width: min(232px, 46vw) !important; }\n  .px-game .px-train-wrap .px-train-panel { max-height: 56dvh !important; }\n  .px-game .px-touch-top .px-minimap-touch { height: 32px !important; width: 56px !important; }\n}\n/* Skill / attack press feedback on touch: visible bounce + colour change */\n.px-skill-btn:active, .px-attack-btn:active { transform: scale(0.88); background: #ffd60a !important; }\n/* Menus / lobby on a landscape phone: keep forms scrollable above the keyboard */\n.px-scrollable-form { touch-action: pan-y; -webkit-overflow-scrolling: touch; }\n.px-scrollable-form input { touch-action: manipulation; }\n/* Skill button armed by a tap (tap again on the field to cast) */\n.skill-armed { outline: 3px solid #222 !important; box-shadow: 4px 4px 0 rgba(70,64,52,0.6), 0 0 0 4px rgba(255,214,10,0.85), 0 0 22px rgba(255,214,10,0.9) !important; }\nbody { font-family: \'Noto Sans Thai\', system-ui, -apple-system, \'Segoe UI\', Roboto, Arial, sans-serif; color: var(--ink); }\n.num { font-family: \'Noto Sans Thai\', system-ui, -apple-system, \'Segoe UI\', Roboto, Arial, sans-serif; font-weight: 600; letter-spacing: 0.02em; }\n.font-pixel { font-family: \'Noto Sans Thai\', system-ui, -apple-system, \'Segoe UI\', Roboto, Arial, sans-serif; font-weight: 700; letter-spacing: 0.04em; }\n.font-hand { font-family: \'Noto Sans Thai\', system-ui, -apple-system, \'Segoe UI\', Roboto, Arial, sans-serif; font-weight: 800; }\ncanvas { display: block; }\n/* game surface + all controls: no page scroll / pinch zoom / text select\n   while playing (viewport meta is set by the host shell) */\n.px-game, .px-game canvas, .px-game button {\n  touch-action: none;\n  user-select: none;\n  -webkit-user-select: none;\n  -webkit-touch-callout: none;\n}\n.px-img { image-rendering: auto; }\n\n/* ===== Hand-drawn notebook ink & marker UI =====\n   cream paper, 2px ink borders, slightly wobbly hand-drawn corners,\n   hard gray offset shadows like a cut-out paper label */\n.px-ui .keep-round, .px-ui .keep-round * { border-radius: 9999px !important; }\n.px-panel {\n  background: var(--panel) !important;\n  color: var(--ink);\n  border: 2px solid #222;\n  border-radius: 255px 14px 225px 14px / 14px 225px 14px 255px;\n  box-shadow: 4px 4px 0 rgba(70, 64, 52, 0.55);\n}\n.px-btn {\n  border: 2px solid #222;\n  border-radius: 225px 16px 255px 16px / 16px 255px 16px 225px;\n  box-shadow: 5px 5px 0 rgba(70, 64, 52, 0.6);\n  transition: transform 0.06s ease, box-shadow 0.06s ease, filter 0.12s ease;\n}\n.px-btn:hover:not(:disabled) { filter: brightness(1.05) saturate(1.08); }\n.px-btn:active:not(:disabled) {\n  transform: translate(4px, 4px);\n  box-shadow: 1px 1px 0 rgba(70, 64, 52, 0.6);\n}\n.px-menu button {\n  border: 2px solid #222;\n  border-radius: 255px 14px 225px 14px / 14px 225px 14px 255px;\n  box-shadow: 4px 4px 0 rgba(70, 64, 52, 0.5);\n  transition: transform 0.06s ease, box-shadow 0.06s ease, background 0.15s ease, filter 0.12s ease;\n}\n.px-menu button:active:not(:disabled) { transform: translate(3px, 3px); box-shadow: 1px 1px 0 rgba(70,64,52,0.5); }\n/* Main-menu headings / buttons use the sans-serif font (font only) */\n.px-menu { font-family: \'Noto Sans Thai\', system-ui, -apple-system, \'Segoe UI\', Roboto, Arial, sans-serif; }\n.px-game button:not(.keep-round):not(.skill-btn) {\n  border: 2px solid #222;\n  border-radius: 225px 12px 255px 12px / 12px 255px 12px 225px;\n  box-shadow: 3px 3px 0 rgba(70, 64, 52, 0.55);\n}\n.px-game button:not(.keep-round):not(.skill-btn):active:not(:disabled) {\n  transform: translate(2px, 2px);\n  box-shadow: 1px 1px 0 rgba(70, 64, 52, 0.55);\n}\n.skill-btn {\n  border-radius: 255px 16px 225px 16px / 16px 225px 16px 255px;\n}\n.px-grid {\n  background-image:\n    linear-gradient(rgba(110,150,190,0.22) 1px, transparent 1px),\n    linear-gradient(90deg, rgba(224,110,110,0.16) 1px, transparent 1px);\n  background-size: 100% 30px, 30px 100%;\n}\n.px-heading {\n  font-family: \'Noto Sans Thai\', system-ui, -apple-system, \'Segoe UI\', Roboto, Arial, sans-serif;\n  letter-spacing: 0.02em;\n  text-shadow: 2px 2px 0 rgba(245, 197, 66, 0.65);\n}\n.px-keys b { font-family: \'Noto Sans Thai\', system-ui, -apple-system, \'Segoe UI\', Roboto, Arial, sans-serif; font-size: 14px; color: var(--ink); }\n.title-logo {\n  font-family: \'Noto Sans Thai\', system-ui, -apple-system, \'Segoe UI\', Roboto, Arial, sans-serif;\n  letter-spacing: 0.03em;\n  text-shadow: 3px 3px 0 rgba(56, 182, 255, 0.55), -1px -1px 0 rgba(244,239,225,0.9);\n}\n.title-logo-gold {\n  font-family: \'Noto Sans Thai\', system-ui, -apple-system, \'Segoe UI\', Roboto, Arial, sans-serif;\n  letter-spacing: 0.05em;\n  text-shadow: 3px 3px 0 rgba(224, 50, 63, 0.45), -1px -1px 0 rgba(244,239,225,0.9);\n}\n\n/* Yellow announce banner: full opacity, then fade out after 3s and hide */\n@keyframes px-banner-fade {\n  0% { opacity: 1; visibility: visible; }\n  78% { opacity: 1; visibility: visible; }\n  100% { opacity: 0; visibility: hidden; }\n}\n.px-banner-fade { animation: px-banner-fade 3.8s ease forwards; }\n@keyframes pop-in { from { transform: scale(.92) rotate(-1deg); opacity: 0; } to { transform: scale(1) rotate(0); opacity: 1; } }\n.pop-in { animation: pop-in .25s ease-out; }\n@keyframes float-y { 0%,100% { transform: translateY(0) rotate(-0.6deg); } 50% { transform: translateY(-8px) rotate(0.6deg); } }\n.float-y { animation: float-y 3s ease-in-out infinite; }\n@keyframes px-blink { 0%, 55% { opacity: 1; } 56%, 100% { opacity: 0.2; } }\n.px-blink { animation: px-blink 1.15s steps(1) infinite; }\n/* Quick Buy deny feedback: brief red shake on the item card only */\n@keyframes px-qb-shake {\n  0%, 100% { transform: translateX(0); }\n  20% { transform: translateX(-7px); }\n  40% { transform: translateX(7px); }\n  60% { transform: translateX(-5px); }\n  80% { transform: translateX(5px); }\n}\n.px-qb-shake { animation: px-qb-shake 0.4s ease; }\n/* Shop: two fully separate scroll regions.\n   Category strip = horizontal only; item list = vertical only.\n   The game surface locks touch-action: none, so every shop control\n   opts back in explicitly — otherwise the ancestor\'s `none` would\n   swallow swipe gestures that start inside the shop. */\n.px-shop-panel { touch-action: auto !important; display: flex; flex-direction: column; max-height: 78dvh; margin-bottom: 8px; box-sizing: border-box; overflow: visible; }\n.px-shop-scroll { touch-action: none !important; overscroll-behavior: contain; overflow: hidden !important; scrollbar-width: none; flex: 1 1 auto; min-height: 0; padding-bottom: 24px; }\n.px-shop-scroll::-webkit-scrollbar { display: none; }\n.px-shop-cats { display: flex; flex-wrap: nowrap; touch-action: pan-x !important; overscroll-behavior-x: contain; -webkit-overflow-scrolling: touch; overflow-x: auto; overflow-y: hidden; scrollbar-width: auto; scrollbar-color: rgba(192,127,0,0.85) rgba(0,0,0,0.12); }\n.px-shop-cats::-webkit-scrollbar { height: 10px; }\n.px-shop-cats::-webkit-scrollbar-thumb { background: rgba(192,127,0,0.85); border-radius: 9999px; border: 1px solid #222; }\n.px-shop-cats::-webkit-scrollbar-track { background: rgba(0,0,0,0.12); border-radius: 9999px; }\n/* .px-game locks touch-action:none on buttons — that would block swipe\n   scrolling when the drag starts on a category/buy button, so the shop\n   controls opt back into panning (taps still work normally) */\n.px-shop-cats button { touch-action: pan-x manipulation !important; flex-shrink: 0; min-width: max-content; }\n.px-shop-scroll button { touch-action: manipulation !important; }\n.px-shop-arrow { touch-action: manipulation !important; }\n/* Training tool panel: its OWN scroll box. The .px-game surface locks\n   touch-action:none, so the panel opts back into vertical panning —\n   swipes that start on panel buttons must scroll the panel, never the\n   game map / joystick / skill buttons. */\n.px-train-scroll { touch-action: none !important; overscroll-behavior: contain; overflow: hidden !important; scrollbar-width: none; }\n.px-train-scroll::-webkit-scrollbar { display: none; }\n.px-train-scroll::-webkit-scrollbar { width: 12px; }\n.px-train-scroll::-webkit-scrollbar-thumb { background: rgba(29,127,209,0.9); border-radius: 9999px; border: 2px solid #222; }\n.px-train-scroll::-webkit-scrollbar-track { background: rgba(0,0,0,0.14); border-radius: 9999px; }\n.px-train-scroll button { touch-action: manipulation !important; }\n.px-train-panel { touch-action: auto !important; }\n.px-shop-scroll::-webkit-scrollbar { width: 10px; }\n.px-shop-scroll::-webkit-scrollbar-thumb { background: rgba(192,127,0,0.85); border-radius: 9999px; border: 1px solid #222; }\n.px-shop-scroll::-webkit-scrollbar-track { background: rgba(0,0,0,0.12); border-radius: 9999px; }\n/* Training panel, compact on phones: tighter padding / type, but every\n   button keeps a 44px+ touch target and buttons never sit edge-to-edge. */\n.px-train-panel { padding: 8px !important; font-size: 12px; line-height: 1.35; }\n.px-train-panel button { min-height: 44px; box-sizing: border-box; }\n.px-train-panel .grid { gap: 6px !important; }\n.px-train-qwer button { min-height: 52px; }\n/* Mobile HUD skill row: exactly one row, 4 equal QWER columns, no wrap,\n   no overlap with the joystick / attack button below it. */\n.px-skill-row { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }\n.px-skill-row > div { min-width: 0; }\n.px-skill-row .px-skill-btn { width: 100%; height: 46px; }\n/* ===== Portrait phone HUD rework (coarse pointer + portrait only) =====\n   Top zone stays <=15% of screen height: slim padding, one boss-timer\n   row that never wraps (horizontal scroll when expanded), 44px touch\n   targets kept even though the visuals are smaller. Landscape and\n   desktop rules above are untouched. */\n@media (pointer: coarse) and (orientation: portrait) {\n  .px-portrait-top { padding-top: 2px !important; padding-bottom: 2px !important; }\n  .px-portrait-top button { min-height: 44px; min-width: 44px; }\n  .px-portrait-top .px-top-second { margin-top: 2px !important; }\n  .px-portrait-bossrow { flex-wrap: nowrap !important; overflow-x: auto; overflow-y: hidden; scrollbar-width: none; }\n  .px-portrait-bossrow::-webkit-scrollbar { display: none; }\n  .px-portrait-bossrow > * { flex-shrink: 0; }\n}\n\n\n';
if (typeof document !== 'undefined' && !document.getElementById('sketch-legends-css')) { const s=document.createElement('style'); s.id='sketch-legends-css'; s.textContent=__CSS__; document.head.appendChild(s); }

import { io, type Socket } from 'socket.io-client';
import {
  Sword, Crosshair, Sparkles, Shield, Wind, Flame, Heart, Coins,
  Volume2, VolumeX, Lock, LockOpen, Play, RotateCcw, Trophy, Skull,
  ShoppingBag, X, Target, Home, Swords, Hammer, Zap, Ghost, HeartPulse,
  ShieldHalf, Gem, Shirt, Droplets, Footprints, Hourglass, Axe, ListOrdered, Waves, Radio, Scissors, Stamp,
  type LucideIcon,
} from 'lucide-react';
/* Round 1: no external image files at all — every visual is Canvas 2D code. */

/* ============================== sprites: chroma-key the white background ============================== */
interface Sprite { img: HTMLCanvasElement; flash: HTMLCanvasElement; aspect: number; face: 1 | -1; }
const SPRITES: Record<string, Sprite> = {};
let spritesPromise: Promise<void> | null = null;

function processSprite(url: string, face: 1 | -1, cropRight = 0): Promise<Sprite> {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = () => {
      try {
        /* sketch hero art sits on cream paper: flood-key the paper away.
           cropRight trims a neighbouring character fragment at the edge. */
        const srcW = im.naturalWidth * (1 - cropRight);
        const scale = Math.min(1, 512 / srcW);
        const w = Math.max(2, Math.round(srcW * scale));
        const h = Math.max(2, Math.round(im.naturalHeight * scale));
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const ctx = c.getContext('2d', { willReadFrequently: true })!;
        ctx.drawImage(im, 0, 0, srcW, im.naturalHeight, 0, 0, w, h);
        const data = ctx.getImageData(0, 0, w, h);
        const px = data.data;
        /* attached heroes are already transparent: draw alpha normally and
           only flood-key leftover cream/white paper (#f4efe1 / white) plus
           pale semi-transparent fringe at the silhouette edge. No
           multiply/screen, so hero colours never shift. */
        const keyable = (i: number) => {
          const r = px[i], g = px[i + 1], b = px[i + 2], a = px[i + 3];
          const mn = Math.min(r, g, b), mx = Math.max(r, g, b);
          return a < 16 || (mn > 205 && mx - mn < 36) || (a < 200 && mn > 165 && mx - mn < 40);
        };
        const seen = new Uint8Array(w * h);
        const stack: number[] = [];
        const push = (x: number, y: number) => {
          if (x < 0 || y < 0 || x >= w || y >= h) return;
          const p = y * w + x;
          if (seen[p]) return;
          seen[p] = 1;
          if (keyable(p * 4)) stack.push(p);
        };
        for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
        for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
        while (stack.length) {
          const p = stack.pop()!;
          const i = p * 4;
          const mn = Math.min(px[i], px[i + 1], px[i + 2]);
          /* transparent stays transparent (its RGB is often black — never
             resurrect it as an opaque rectangle); cream/white paper keys
             to 0, pale fringe fades proportionally */
          px[i + 3] = px[i + 3] < 16 ? 0
            : Math.round(px[i + 3] * Math.max(0, Math.min(1, (212 - mn) / 44)));
          const x = p % w, y = (p / w) | 0;
          push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1);
        }
        ctx.putImageData(data, 0, 0);
        let x0 = 0, y0 = 0, x1 = w - 1, y1 = h - 1;
        const rowDead = (y: number) => {
          let dead = 0;
          for (let x = 0; x < w; x += 2) {
            if (px[(y * w + x) * 4 + 3] < 14) dead++;
          }
          return dead >= Math.ceil(w / 2) - 1;
        };
        const colDead = (x: number) => {
          let dead = 0;
          for (let y = 0; y < h; y += 2) {
            if (px[(y * w + x) * 4 + 3] < 14) dead++;
          }
          return dead >= Math.ceil(h / 2) - 1;
        };
        while (y0 < y1 && rowDead(y0)) y0++;
        while (y1 > y0 && rowDead(y1)) y1--;
        while (x0 < x1 && colDead(x0)) x0++;
        while (x1 > x0 && colDead(x1)) x1--;
        let ax0 = x1, ay0 = y1, ax1 = x0, ay1 = y0;
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          if (px[(y * w + x) * 4 + 3] > 16) {
            if (x < ax0) ax0 = x; if (x > ax1) ax1 = x;
            if (y < ay0) ay0 = y; if (y > ay1) ay1 = y;
          }
        }
        if (ax1 < ax0) { ax0 = x0; ax1 = x1; ay0 = y0; ay1 = y1; }
        const cw = ax1 - ax0 + 1, ch = ay1 - ay0 + 1;
        const out = document.createElement('canvas'); out.width = cw; out.height = ch;
        out.getContext('2d')!.drawImage(c, ax0, ay0, cw, ch, 0, 0, cw, ch);
        resolve(makeSprite(out, face));
      } catch (e) { reject(e); }
    };
    im.onerror = reject;
    im.src = url;
  });
}
function makeSprite(img: HTMLCanvasElement, face: 1 | -1): Sprite {
  const flash = document.createElement('canvas'); flash.width = img.width; flash.height = img.height;
  const fctx = flash.getContext('2d')!;
  fctx.drawImage(img, 0, 0);
  fctx.globalCompositeOperation = 'source-in';
  fctx.fillStyle = '#ffffff'; fctx.fillRect(0, 0, img.width, img.height);
  return { img, flash, aspect: img.width / img.height, face };
}
/* swap the dominant glow colour so a hero can fight for the other team */
function recolor(src: Sprite, mode: 'toRed' | 'toBlue'): Sprite {
  const c = document.createElement('canvas');
  c.width = src.img.width; c.height = src.img.height;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(src.img, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height);
  const px = d.data;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 8) continue;
    const r = px[i], g = px[i + 1], b = px[i + 2];
    if (mode === 'toRed' && (b > r + 18 || g > r + 26)) {
      const mx = Math.max(g, b);
      px[i] = mx; px[i + 1] = Math.round(Math.min(g, b) * 0.55); px[i + 2] = Math.round(r * 0.6);
    } else if (mode === 'toBlue' && r > b + 18) {
      px[i] = Math.round(b * 0.55); px[i + 1] = Math.round(g * 0.8 + r * 0.25); px[i + 2] = r;
    }
  }
  ctx.putImageData(d, 0, 0);
  return makeSprite(c, src.face);
}
function loadSprites(): Promise<void> {
  /* stationery heroes are drawn in code; nothing to load */
  if (!spritesPromise) spritesPromise = Promise.resolve();
  return spritesPromise;
}
void processSprite; void recolor;

/* ============================== world: 3 lanes ============================== */
type Team = 'blue' | 'red' | 'neutral';
/* bot difficulty chosen before the match; applies to bots on BOTH teams */
type Difficulty = 'easy' | 'normal' | 'hard';
const DIFFICULTY_LABEL: Record<Difficulty, string> = { easy: 'ง่าย', normal: 'ปกติ', hard: 'ยาก' };
const DIFFICULTY_DESC: Record<Difficulty, string> = {
  easy: 'บอทตอบสนองช้า เดินพลาดบ่อย ตีคริปพลาดเยอะ ใช้สกิลไม่ค่อยโดน ไม่ค่อยลาสต์ฮิต ไม่ไล่ฆ่าไกล ถอยเร็วเมื่อเสียเปรียบ',
  normal: 'เล่นเหมือนคนทั่วไป ลาสต์ฮิตพอได้ ใช้สกิลโดนบ้าง ช่วยทีมบ้าง หนีเมื่อเสียเปรียบ แต่ยังพลาดได้',
  hard: 'ตอบสนองไว ลาสต์ฮิตแม่น ใช้สกิลคอมโบโดนบ่อย หลบสกิลได้บ้าง โฟกัสตัวบางก่อน ช่วยทีมไว ดันเลนและคุมมังกร/บารอนดีกว่า แต่ยังไม่โกง ไม่มองเห็นทั้งแมพ ไม่หลบได้ 100%',
};
type HeroKind = 'sword' | 'archer' | 'bluemage' | 'shield' | 'healer' | 'assassin' | 'hammer' | 'mage' | 'sling' | 'tape' | 'scissor' | 'stamp' | 'sharpener' | 'liquid' | 'glue';
type Kind = HeroKind | 'creep' | 'tower' | 'base' | 'jungle' | 'summon' | 'boss';

/* Hand-drawn notebook map, painted in Canvas 2D code (~16:9 world):
   blue throne bottom-left, red throne top-right, blue marker river
   running diagonally through the middle, crystal towers along the roads. */
const TOP_PAD = 0;
const WORLD_W = 6400, WORLD_H = 3600;
const FP = (fx: number, fy: number): [number, number] => [fx * WORLD_W, fy * WORLD_H];
let BLUE_HOME = { x: 0.185 * WORLD_W, y: 0.72 * WORLD_H };
let RED_HOME = { x: 0.825 * WORLD_W, y: 0.17 * WORLD_H };
let LANES: [number, number][][] = [
  /* top: up the left wall road, across the top wall to the red throne */
  [FP(0.185, 0.72), FP(0.155, 0.55), FP(0.145, 0.40), FP(0.20, 0.22), FP(0.32, 0.145),
   FP(0.50, 0.135), FP(0.64, 0.14), FP(0.74, 0.15), FP(0.825, 0.17)],
  /* mid: diagonal road through the centre, between the two river arms */
  [FP(0.185, 0.72), FP(0.32, 0.74), FP(0.42, 0.64), FP(0.50, 0.53), FP(0.58, 0.43),
   FP(0.67, 0.35), FP(0.75, 0.26), FP(0.825, 0.17)],
  /* bottom: right along the bottom wall, up the right-hand road */
  [FP(0.185, 0.72), FP(0.26, 0.86), FP(0.40, 0.895), FP(0.58, 0.89), FP(0.73, 0.865),
   FP(0.835, 0.79), FP(0.895, 0.62), FP(0.90, 0.45), FP(0.88, 0.30), FP(0.825, 0.17)],
];
let LANE_NAMES = ['เลนบน', 'เลนกลาง', 'เลนล่าง'];
/* ขนาดแผนที่จริง — ใช้ชื่อ mapWidth / mapHeight เป็นฐานเดียวของการ
   แปลงพิกัดสัดส่วน 0.0-1.0 ทุกจุด (ป่า, บอส, แม่น้ำ, มินิแมพ) */
const mapWidth = WORLD_W;
const mapHeight = WORLD_H;
/* สัดส่วน -> พิกัดจริง: realX = nx * mapWidth, realY = ny * mapHeight */
const toWorld = (nx: number, ny: number): [number, number] => [nx * mapWidth, ny * mapHeight];
/* สะท้อน 180 องศา: พิกัดฝั่งแดงเกิดจากสูตรนี้เท่านั้น ห้ามเขียนเลขฝั่งแดงแยก */
const mirrorNorm = (nx: number, ny: number): [number, number] => [1.0 - nx, 1.0 - ny];
/* บอสใหญ่: INKLORD (Baron) หลุมแม่น้ำฝั่งซ้ายบน ส่วน CRAYLORD
   (Dragon) เกิดจากสูตรสะท้อนกลางแผนที่จาก INKLORD เท่านั้น (mirrorNorm)
   ห้ามใส่เลขแยก ระยะจากฐานถึงหลุมจึงเท่ากันเป๊ะทั้ง 2 ฝั่ง */
const INKLORD_NORM: [number, number] = [0.34, 0.30];
const CRAYLORD_NORM: [number, number] = mirrorNorm(INKLORD_NORM[0], INKLORD_NORM[1]);
/* แม่น้ำแนวทแยง: จากมุมบนซ้าย ผ่านหลุม INKLORD -> กลางเลน -> หลุม
   CRAYLORD (ซึ่งเกิดจากการสะท้อน INKLORD) ไปจนถึงมุมล่างขวา */
const RIVER_NORM: [number, number][] = [
  [0.22, 0.22], INKLORD_NORM, [0.50, 0.50], CRAYLORD_NORM, [0.78, 0.78],
];
let RIVER: [number, number][] = RIVER_NORM.map(([nx, ny]) => toWorld(nx, ny));
const TEAM_COLOR: Record<Team, string> = { blue: '#1d7fd1', red: '#e0323f', neutral: '#8b4fc4' };
/* jungle camps — สมมาตร 180 องศา: เก็บเฉพาะพิกัดฝั่งน้ำเงิน
   (ล่างซ้าย) เป็นสัดส่วน 0.0-1.0 จำนวน 6 กอง แบ่งป่าบน-ซ้าย 3 กอง
   กับป่าล่าง-ขวา 3 กอง กระจายไม่กองรวมกัน ฝั่งแดง (บนขวา) เกิดจาก
   สูตรสะท้อน mirrorNorm ชุดเดียวกันเท่านั้น จึงมี 6 กองเป๊ะ ชื่อกอง /
   ชนิดคริป / สีไอคอนของคู่สะท้อนเหมือนกันทุกประการ ระยะเดินฟาร์ม
   จากฐานของคู่สะท้อนจึงเท่ากัน 100% */
interface JungleCampDef { nx: number; ny: number; name: string; color: string; open: number; }
/* ย้ายกองออกจากริมเลน/ใกล้ป้อม (เดิมกระจุกชิดถนนจนป้อมหันมายิงครีปเอง)
   ไปใช้พื้นที่ว่างมุมบนซ้าย (northwest) และมุมขวาล่าง (southeast):
   ฝั่งน้ำเงินป่าบน-ซ้าย 3 กอง (STAPLE FANG มุมบนซ้ายสุดพ้นเลนบน,
   PAPERCLIP MAW PACK, INKWELL WARDEN ใต้แม่น้ำ) + ป่าล่าง-ขวา 3 กอง
   (ORIGAMI TALON FLOCK, EMBER STAMP BRUTE, CRUMPLED TITAN
   ลึกไปทางขวาล่าง) ฝั่งแดงสะท้อน 180 องศาจึงครบ 4 โซนป่า โซนละ 3 กอง
   ระยะที่ตรวจแล้วทุกกอง (รวมคู่สะท้อน): ศูนย์กลางห่างเส้นกลางเลน
   >=475px (ขอบวงห่างขอบถนน >=214px เกินขั้นต่ำ 180px), ห่างป้อมทุกต้น
   >=516px (เกินระยะยิงป้อม 335px), ห่าง Nexus >=883px, ห่างหลุมบอส
   >=487px, ศูนย์กลางกองข้างเคียงห่างกัน >=519px (ขอบวงห่างกัน >=269px
   เกินขั้นต่ำ 60px) วงเส้นประม่วงจึงไม่ทับกันและไม่ชิดเลน/ป้อมอีก
   open = ทิศปากทางเข้ากำแพงหินตัว C ของกองนั้น (เรเดียน, ฝั่งน้ำเงิน)
   หันออกทางเลน/ฐานที่ฮีโร่เดินเข้ามา ไม่หันชนแนวกำแพงกั้นระหว่างกอง */
/* ชื่อกองครีปป่าธีมเครื่องเขียน น่าเกรงขาม ชุดเดียวกันทั้งสองฝั่ง
   (คู่สะท้อนใช้ชื่อเดียวกันเป๊ะ) จับคู่ตามหน้าที่เดิมของแต่ละกอง */
const BLUE_CAMP_DEFS: JungleCampDef[] = [
  /* ป่าบน-ซ้าย (northwest): STAPLE FANG อยู่มุมว่างบนซ้ายพ้นเลนบนออกไป */
  { nx: 0.1125, ny: 0.1167, name: 'STAPLE FANG (เขี้ยวเครื่องเย็บกระดาษ)', color: '#3aa655', open: 0.85 },
  { nx: 0.3203, ny: 0.4306, name: 'INKWELL WARDEN (ผู้เฝ้าขวดหมึก)', color: '#38b6ff', open: 1.65 },
  { nx: 0.2266, ny: 0.4861, name: 'PAPERCLIP MAW PACK (ฝูงเขี้ยวคลิปหนีบ)', color: '#8d99ae', open: 0.9 },
  /* ป่าล่าง-ขวา (southeast): กระจายลึกเข้าไปในพื้นที่ว่างขวาล่าง */
  { nx: 0.4844, ny: 0.7278, name: 'ORIGAMI TALON FLOCK (ฝูงกรงเล็บโอริกามิ)', color: '#ff8c00', open: 2.95 },
  { nx: 0.5859, ny: 0.7278, name: 'EMBER STAMP BRUTE (ยักษ์ตราปั๊มเพลิง)', color: '#e0323f', open: 3.0 },
  { nx: 0.7422, ny: 0.6611, name: 'CRUMPLED TITAN (ไททันกระดาษขยำ)', color: '#a67c52', open: 0.6 },
];
let CAMPS = [
  ...BLUE_CAMP_DEFS.map(def => {
    const [x, y] = toWorld(def.nx, def.ny);
    return { x, y, side: 'blue' as Team, name: def.name, color: def.color, nx: def.nx, ny: def.ny, open: def.open };
  }),
  ...BLUE_CAMP_DEFS.map(def => {
    const [rnx, rny] = mirrorNorm(def.nx, def.ny);
    const [x, y] = toWorld(rnx, rny);
    /* ปากทางเข้าฝั่งแดง = สะท้อน 180 องศาจากฝั่งน้ำเงินเท่านั้น */
    return { x, y, side: 'red' as Team, name: def.name, color: def.color, nx: rnx, ny: rny, open: def.open + Math.PI };
  }),
];
/* epic-monster pits — INKLORD (Baron) หลุมแม่น้ำฝั่งซ้ายบน
   CRAYLORD (Dragon) เกิดจากสูตรสะท้อนกลางแผนที่จาก INKLORD เท่านั้น
   (mirrorNorm) ห้ามใส่เลขแยก ระยะจากฐานถึงหลุมจึงเท่ากันเป๊ะทั้ง 2 ฝั่ง
   ปากหลุม (mouth) ของแต่ละหลุมหันเข้าหากลางแผนที่ = หาแม่น้ำเสมอ */
const INKLORD_PIT = { x: INKLORD_NORM[0] * mapWidth, y: INKLORD_NORM[1] * mapHeight };
const CRAYLORD_PIT = { x: CRAYLORD_NORM[0] * mapWidth, y: CRAYLORD_NORM[1] * mapHeight };
/* ปากหลุม: INKLORD หันลงทางขวาล่าง, CRAYLORD หันขึ้นทางซ้ายบน —
   ทั้งคู่คือทิศจากหลุมเข้าหากลางแผนที่ (0.50, 0.50) บนแม่น้ำ */
let BOSS_PITS = [
  { ...INKLORD_PIT, kind: 'inklord' as const, mouth: Math.atan2((0.50 - INKLORD_NORM[1]) * mapHeight, (0.50 - INKLORD_NORM[0]) * mapWidth) },
  { ...CRAYLORD_PIT, kind: 'craylord' as const, mouth: Math.atan2((0.50 - CRAYLORD_NORM[1]) * mapHeight, (0.50 - CRAYLORD_NORM[0]) * mapWidth) },
];
/* ===== เวลาเกิดมังกร/บารอน (วินาที) =====
   มังกร = CRAYLORD (บ่อขวาล่าง): ครั้งแรก 60s, ตายแล้วเกิดใหม่ทุก 90s
   บารอน = INKLORD (บ่อซ้ายบน): ครั้งแรก 150s, ตายแล้วเกิดใหม่ทุก 180s
   ใช้ชุดเดียวกันทั้งโหมดปกติ โหมดฝึกซ้อม และทั้งสองฝั่ง (น้ำเงิน/แดง) */
const DRAGON_FIRST_S = 60;
const DRAGON_RESPAWN_S = 90;
const BARON_FIRST_S = 150;
const BARON_RESPAWN_S = 180;
/* ===== พุ่มหญ้าล่องหน 14 พุ่ม = 7 คู่สมมาตร 180 องศาเป๊ะ =====
   เก็บเฉพาะพิกัดฝั่งน้ำเงิน 7 พุ่มเป็นสัดส่วน 0.0-1.0 ฝั่งแดงเกิดจาก
   mirrorNorm (redX=1-blueX, redY=1-blueY) เท่านั้น ห้ามเขียนเลขฝั่งแดงแยก
   ขนาด 3 แบบ: ยาว 280x96 / กลาง 190x118 / เล็ก 118x92 หมุนตามทิศเลน
   คู่พุ่ม: [0]ริมเลนบนน้ำเงิน<->[7]ริมเลนล่างแดง · [1]ริมเลนล่างน้ำเงิน
   <->[8]ริมเลนบนแดง · [2]ปากแม่น้ำ INKLORD<->[9]ปากแม่น้ำ CRAYLORD ·
   [3]ข้างเลนกลางฝั่งซ้าย<->[10]ข้างเลนกลางฝั่งขวา · [4]ทางเข้าป่า
   INKWELL WARDEN ข้างเลนกลาง<->[11]คู่สะท้อน · [5]หน้ากองบัฟ
   EMBER STAMP BRUTE<->[12]คู่สะท้อน · [6]ทางเชื่อมป่าบน-ล่าง<->[13]คู่สะท้อน
   ระยะที่ตรวจแล้วทุกพุ่ม (รวมคู่สะท้อน): ศูนย์กลางห่างเส้นกลางเลน
   >=223px (ขอบพุ่มพ้นขอบถนน ไม่ทับเลน), ห่างป้อมทุกต้น >=340px
   (พ้นระยะยิงป้อม 335px), ห่าง Nexus >=300px, ห่างศูนย์กลางกองครีปป่า
   >=254px (ไม่ทับวงม่วง CAMP_R และกำแพงตัว C), ห่างหลุมบอส >=460px
   (ไม่ทับแท่นบ่อ) พุ่มริมเลนอยู่ห่างเลน 223-550px พุ่งเข้าไฟท์ได้ใน 1-2 วิ */
/* ขนาดพุ่ม 3 แบบ (กว้างxสูง px) ฝั่งละ: ยาว 3 / กลาง 2 / เล็ก 2
   พื้นที่ล่องหน = วงรีขนาดนี้เป๊ะ (bushIdAt ใช้ rx/ry รายพุ่ม)
   พิกัดชุดนี้ย้ายหนีโขดหิน/วงกองครีปแล้ว และยังมีตัวตรวจชนจริง
   หลังสร้าง WALLS (validateBushPlacement) คอยเลื่อนทีละ 16px
   จนพ้นทุกวัตถุทั้งพุ่มฝั่งน้ำเงินและคู่สะท้อนฝั่งแดงพร้อมกัน */
type BushSize = 'long' | 'medium' | 'small';
const BUSH_SIZE: Record<BushSize, { rx: number; ry: number }> = {
  long: { rx: 140, ry: 48 },   /* 280x96 เรียงดักไฟท์ 3-4 ตัว */
  medium: { rx: 95, ry: 59 },  /* 190x118 ยืน 2-3 ตัว */
  small: { rx: 59, ry: 46 },   /* 118x92 ซ่อนตัวเดียว 1-2 ตัว */
};
interface BushDef { nx: number; ny: number; angle: number; name: string; size: BushSize; }
const BLUE_BUSH_DEFS: BushDef[] = [
  /* ยาวริมเลนบน ขนานถนน (เดิมชิดวง PAPERCLIP MAW PACK เกินไป) */
  { nx: 0.195, ny: 0.569, angle: 1.35, name: 'พุ่มยาวริมเลนบน', size: 'long' },
  /* ยาวริมเลนล่าง ขนานถนน */
  { nx: 0.435, ny: 0.796, angle: 0.08, name: 'พุ่มยาวริมเลนล่าง', size: 'long' },
  /* ยาวริมฝั่งแม่น้ำระหว่างหลุม INKLORD กับกลางแผนที่ ขนานแม่น้ำ
     (เดิมคู่สะท้อนไปทับกอง EMBER STAMP BRUTE พอดี) */
  { nx: 0.448, ny: 0.339, angle: 0.62, name: 'พุ่มยาวปากแม่น้ำ INKLORD', size: 'long' },
  /* กลางข้างเลนกลาง (เดิมคู่สะท้อนทับถนนเลนกลางฝั่งแดง) */
  { nx: 0.420, ny: 0.500, angle: -0.66, name: 'พุ่มกลางข้างเลนกลาง', size: 'medium' },
  /* กลางหน้าปากทางเข้า INKWELL WARDEN แต่อยู่นอกวงโขดหิน
     เยื้องข้างปากทาง ไม่ปิดทางเดินเข้าหลุม */
  { nx: 0.300, ny: 0.535, angle: 0.18, name: 'พุ่มกลางทางเข้าป่า INKWELL', size: 'medium' },
  /* เล็กหน้ากองบัฟ EMBER STAMP BRUTE นอกวงโขดหินเยื้องตะวันตกเฉียงใต้
     ของปากทาง (เดิมยื่นเข้าไปในวงหิน/วงม่วงและชิด ORIGAMI TALON FLOCK) */
  { nx: 0.531, ny: 0.772, angle: 0.5, name: 'พุ่มเล็กหน้ากองบัฟ EMBER', size: 'small' },
  /* เล็กทางเชื่อมป่าระหว่างกำแพง */
  { nx: 0.265, ny: 0.585, angle: 1.30, name: 'พุ่มเล็กทางเชื่อมป่า', size: 'small' },
];
let BUSHES = [
  ...BLUE_BUSH_DEFS.map(def => {
    const [x, y] = toWorld(def.nx, def.ny);
    const { rx, ry } = BUSH_SIZE[def.size];
    return { x, y, r: rx, rx, ry, angle: def.angle, name: def.name, size: def.size, nx: def.nx, ny: def.ny };
  }),
  ...BLUE_BUSH_DEFS.map(def => {
    const [rnx, rny] = mirrorNorm(def.nx, def.ny);
    const [x, y] = toWorld(rnx, rny);
    const { rx, ry } = BUSH_SIZE[def.size];
    /* สะท้อน 180 องศา: redX=mapW-blueX, redY=mapH-blueY,
       มุมกลับด้าน 180 องศา ขนาดเท่ากันเป๊ะ */
    return { x, y, r: rx, rx, ry, angle: def.angle + Math.PI, name: def.name, size: def.size, nx: rnx, ny: rny };
  }),
];
/* ใบหญ้าไหวแรงชั่วคราวตอนฮีโร่เดินเข้าออกพุ่ม (สัญญาณบอกใบ้แบบแฟร์) */
let BUSH_RUSTLE: number[] = BUSHES.map(() => 0);
/* tower anchors traced onto the crystal towers painted in map.png,
   per lane [inner (near own base), outer] */
let TOWER_DEFS: Record<'blue' | 'red', [number, number][][]> = {
  blue: [
    [FP(0.175, 0.35), FP(0.35, 0.145)],
    [FP(0.335, 0.715), FP(0.39, 0.645)],
    [FP(0.325, 0.875), FP(0.355, 0.775)],
  ],
  red: [
    [FP(0.615, 0.27), FP(0.655, 0.135)],
    [FP(0.72, 0.32), FP(0.655, 0.40)],
    [FP(0.865, 0.615), FP(0.685, 0.845)],
  ],
};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/* A) world bounds: every unit is clamped this far inside the map edges */
const WORLD_MARGIN = 90;
const clampUnitToWorld = (u: { x: number; y: number }) => {
  u.x = Math.max(WORLD_MARGIN, Math.min(WORLD_W - WORLD_MARGIN, u.x));
  u.y = Math.max(WORLD_MARGIN, Math.min(WORLD_H - WORLD_MARGIN, u.y));
};
/* Camera: centred on the player over the sketch map picture, clamped so
   the view stays (mostly) inside the page; a small margin lets HP bars
   and names above the top-lane towers stay on screen. */
const CAM_HALF_H_TOP = 1400, CAM_HALF_H_BOT = 1100;
const CAM_CY = 0.54; /* player sits slightly below screen centre */
function clampCamera(g: G) {
  const halfW = g.viewW / (2 * Math.max(0.1, g.zoom));
  const halfH = g.viewH / (2 * Math.max(0.1, g.zoom));
  g.camX = clamp(g.camX, Math.min(halfW - 160, WORLD_W / 2), Math.max(WORLD_W - halfW + 160, WORLD_W / 2));
  g.camY = clamp(g.camY, Math.min(halfH - 200, WORLD_H / 2), Math.max(WORLD_H - halfH + 160, WORLD_H / 2));
}
/* top-down sketch map: screen direction is world direction */
function screenDirToWorld(mx: number, my: number): [number, number] {
  const m = Math.hypot(mx, my) || 1;
  return [mx / m, my / m];
}
const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(bx - ax, by - ay);
function mulberry(seed: number) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

let LANE_SEG: number[][] = LANES.map(lane => {
  const segs: number[] = [];
  for (let i = 0; i < lane.length - 1; i++) segs.push(dist(lane[i][0], lane[i][1], lane[i + 1][0], lane[i + 1][1]));
  return segs;
});
let LANE_LEN = LANE_SEG.map(segs => segs.reduce((a, b) => a + b, 0));
function lanePointAt(lane: number, s: number): [number, number] {
  if (!LANES[lane] || !LANE_SEG[lane] || !LANE_LEN[lane]) return [WORLD_W / 2, WORLD_H / 2];
  const pts = LANES[lane], segs = LANE_SEG[lane];
  s = clamp(s, 0, LANE_LEN[lane]);
  for (let i = 0; i < segs.length; i++) {
    if (s <= segs[i]) { const t = segs[i] === 0 ? 0 : s / segs[i]; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]; }
    s -= segs[i];
  }
  return pts[pts.length - 1];
}
function laneProgress(lane: number, x: number, y: number): number {
  if (!LANES[lane] || !LANE_SEG[lane] || !LANE_LEN[lane]) return 0;
  const pts = LANES[lane], segs = LANE_SEG[lane];
  let best = 1e18, bestS = 0, acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const dx = bx - ax, dy = by - ay;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
    const d = dist(x, y, ax + dx * t, ay + dy * t);
    if (d < best) { best = d; bestS = acc + segs[i] * t; }
    acc += segs[i];
  }
  return bestS;
}
function distToSegs(x: number, y: number, pts: [number, number][]): number {
  let best = 1e18;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const dx = bx - ax, dy = by - ay;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
    best = Math.min(best, dist(x, y, ax + dx * t, ay + dy * t));
  }
  return best;
}
const distToAnyLane = (x: number, y: number) => Math.min(...LANES.map(l => distToSegs(x, y, l)));
/* ===== jungle camp clearance (แก้ครีปป่ากระจุกชิดเลนจนป้อมยิงเอง) =====
   วงเส้นประ/Aggro รัศมี CAMP_R=125px: ขอบวงห่างขอบถนนเลน >= 180px
   (ถนนครึ่งกว้าง ~136 => ศูนย์กลางกองห่างเส้นกลางเลน >= 136+180+125
   = 441) ห่างป้อมทุกต้น >= 470px (ขอบวงห่างป้อม >= 345px เกินระยะยิง
   ป้อม 335px เด็ดขาด) ห่าง Nexus ทั้ง 2 ฝั่ง >= 420px (ขอบวง >= 295px
   เกินขั้นต่ำ 260px) และห่างหลุมบอส >= 460px (กำแพงหินรอบกองรัศมี 170
   จึงไม่ทับแท่นบ่อ/ไม่ปิดปากหลุมบอส) จุดไหนไม่ผ่านขยับเข้าป่าทีละก้าว
   จนผ่าน — ทำฝั่งน้ำเงินก่อน แล้วฝั่งแดง = mirrorNorm(ฝั่งน้ำเงิน)
   สมมาตร 180 องศาเป๊ะ พิกัดชุดปัจจุบันผ่านทุกข้อโดยไม่ต้องขยับ */
const CAMP_R = 125;
/* รัศมีวงเส้นประม่วงเฉพาะภาพวาดใต้กองครีปป่า = CAMP_R x 1.6 (125 -> 200)
   แยกจาก CAMP_R ชัดเจน: CAMP_R ยังเป็นระยะ Aggro/เกมเพลย์เดิมเป๊ะ
   ค่านี้ใช้วาดวงอย่างเดียว ไม่แตะ AI/สเตตัสครีป และไม่เกี่ยวกับวงบอส
   (บ่อ INKLORD/CRAYLORD วาดด้วย 250x150 / 205x122 แยกอยู่แล้ว) */
const CAMP_VISUAL_R = 200;
/* ===== บัฟป่า (jungle buffs) =====
   INKWELL WARDEN -> บัฟฟ้า 60 วิ: ฟื้นฟูมานา 4% ของ maxMp ต่อวินาที
   EMBER STAMP BRUTE -> บัฟแดง 60 วิ: +15% ดาเมจ และโจมตีติดเผาไหม้
   8 ดาเมจ/วิ นาน 3 วิ (รีเฟรชได้) เก็บซ้ำ = รีเฟรชเป็น 60 วิ
   ตาย = เสียบัฟทิ้ง ไม่โอนให้ใคร ระยะเวลา 60 วิ คือค่าที่แนะนำ:
   นานพอใช้ในไฟต์/ดันป้อม แต่ไม่ครองทั้งเกม และใกล้เคียง
   camp respawn 42 วิ ทำให้บัฟหมุนเวียนตามธรรมชาติ */
const JUNGLE_BUFF_DURATION = 60;
/* ===== บัฟทีม INKLORD (แทนไอเทมเกิดใหม่เดิม) =====
   ทีมที่สังหาร INKLORD ได้บัฟ 60 วิทั้งทีม (ไม่ซ้อนกัน เก็บซ้ำ = รีเฟรช)
   +15% ดาเมจ +15% ความเร็วเคลื่อนที่ +รีเจนเลือด 20 ต่อ 5 วิ +ลดคูลดาวน์ 10% */
const INKLORD_BUFF_DURATION = 60;
const INKLORD_BUFF_DMG_MUL = 1.15;
const INKLORD_BUFF_SPEED_MUL = 1.15;
const INKLORD_BUFF_HP_REGEN_PER_SEC = 4; /* 20 HP ต่อ 5 วิ */
const INKLORD_BUFF_CDR = 0.10;
const BLUE_BUFF_MANA_PCT = 0.04;
const RED_BUFF_DMG_MUL = 1.15;
const RED_BUFF_BURN_DPS = 8;
const RED_BUFF_BURN_TIME = 3;
const CAMP_LANE_CLEAR = 441;
function campPasses(x: number, y: number): boolean {
  return distToAnyLane(x, y) >= CAMP_LANE_CLEAR
    && dist(x, y, BLUE_HOME.x, BLUE_HOME.y) >= 420
    && dist(x, y, RED_HOME.x, RED_HOME.y) >= 420
    && [...TOWER_DEFS.blue.flat(), ...TOWER_DEFS.red.flat()]
      .every(([tx, ty]) => dist(x, y, tx, ty) >= 470)
    && BOSS_PITS.every(pit => dist(x, y, pit.x, pit.y) >= 460);
}
function nudgeCampIntoJungle(x: number, y: number): [number, number] {
  let guard = 0;
  while (!campPasses(x, y) && guard++ < 140) {
    let best = 1e18, bx = x, by = y;
    for (const lane of LANES) {
      for (let i = 0; i < lane.length - 1; i++) {
        const [ax, ay] = lane[i], [cx, cy] = lane[i + 1];
        const dx = cx - ax, dy = cy - ay;
        const tt = clamp(((x - ax) * dx + (y - ay) * dy) / ((dx * dx + dy * dy) || 1), 0, 1);
        const px = ax + dx * tt, py = ay + dy * tt;
        const d = dist(x, y, px, py);
        if (d < best) { best = d; bx = px; by = py; }
      }
    }
    let vx = x - bx, vy = y - by;
    /* ดันออกจาก Nexus / ป้อมทุกต้น / หลุมบอสด้วย ไม่ใช่แค่เลน */
    const keepOut: [number, number, number][] = [
      [BLUE_HOME.x, BLUE_HOME.y, 420], [RED_HOME.x, RED_HOME.y, 420],
      ...[...TOWER_DEFS.blue.flat(), ...TOWER_DEFS.red.flat()]
        .map(([tx, ty]): [number, number, number] => [tx, ty, 470]),
      ...BOSS_PITS.map((pit): [number, number, number] => [pit.x, pit.y, 460]),
    ];
    for (const [hx, hy, minD] of keepOut) {
      const d = dist(x, y, hx, hy);
      if (d < minD) { vx += ((x - hx) / (d || 1)) * 60; vy += ((y - hy) / (d || 1)) * 60; }
    }
    const vl = Math.hypot(vx, vy) || 1;
    x = clamp(x + (vx / vl) * 34, WORLD_MARGIN, WORLD_W - WORLD_MARGIN);
    y = clamp(y + (vy / vl) * 34, WORLD_MARGIN, WORLD_H - WORLD_MARGIN);
  }
  return [x, y];
}
for (let i = 0; i < BLUE_CAMP_DEFS.length; i++) {
  const c = CAMPS[i];
  const [nx2, ny2] = nudgeCampIntoJungle(c.x, c.y);
  c.x = nx2; c.y = ny2; c.nx = nx2 / mapWidth; c.ny = ny2 / mapHeight;
  const rc = CAMPS[i + BLUE_CAMP_DEFS.length];
  const [rnx, rny] = mirrorNorm(c.nx, c.ny);
  const [rx, ry] = toWorld(rnx, rny);
  rc.x = rx; rc.y = ry; rc.nx = rnx; rc.ny = rny;
}
/* distance + closest point on ONE segment (rotated ruler-wall collision) */
function segClosest(px: number, py: number, ax: number, ay: number, bx: number, by: number): [number, number, number] {
  const dx = bx - ax, dy = by - ay;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  const cx = ax + dx * t, cy = ay + dy * t;
  return [dist(px, py, cx, cy), cx, cy];
}
const WALL_HALF_LEN = 171; /* ruler wall segment half-length (0.9 * zone r) */
/* tower anchor points (crystal towers drawn in code) for clearance checks */
let TOWER_SPOTS: [number, number][] = [
  ...TOWER_DEFS.blue.flat(), ...TOWER_DEFS.red.flat(),
];
/* ===== โหมดเกม: 5v5 (แมพเดิม ห้ามแตะ) / 3v3 Sketch Valley / 1v1 Duel Page =====
   แมพใหม่สลับเฉพาะชุดข้อมูลเรขาคณิต (เลน ฐาน ป้อม ครีปป่า พุ่ม บอส กำแพง)
   ระบบหลักเดิมทั้งหมด (ฮีโร่ สกิล ดาเมจ เงิน ร้านค้า เลเวล วงม่วงครีปป่า/
   พฤติกรรมครีปป่าไล่ตีแล้วกลับวงไปฮีล) ใช้โค้ดเดิมชุดเดียวกันทุกโหมด */
type GameMode = '5v5' | '3v3' | '1v1';
const MODE_TEAM_SIZE: Record<GameMode, number> = { '5v5': 5, '3v3': 3, '1v1': 1 };
const MODE_INFO: Record<GameMode, { label: string; mapName: string; desc: string; players: string; lanesText: string; towersText: string }> = {
  '5v5': { label: '5v5', mapName: 'แผนที่ 5v5 เดิม', desc: 'โหมดเดิม: 3 เลน ป่าใหญ่ บอส 2 ตัว ครีปป่า 12 กอง', players: 'ทีมละ 5 คน', lanesText: '3 เลน', towersText: 'ป้อมฝั่งละ 6 · Nexus 1' },
  '3v3': { label: '3v3', mapName: 'Sketch Valley', desc: 'แมพเล็กกว่าครึ่ง เดินถึงกันไว 2 เลน ป่ากลางมีครีปป่า 3 กอง บอส 2 ตัวกลางแมพ', players: 'ทีมละ 3 คน', lanesText: '2 เลน', towersText: 'ป้อมเลนละ 1 (ฝั่งละ 2) · Nexus 1' },
  '1v1': { label: '1v1', mapName: 'Duel Page', desc: 'หน้ากระดาษแผ่นเดียว 1 เลนตรงกลาง ไม่มีบอส ครีปป่ากองเดียว วัดฝีมือตัวต่อตัว', players: 'ทีมละ 1 คน', lanesText: '1 เลน', towersText: 'ป้อมฝั่งละ 1 · Nexus 1' },
};
let ACTIVE_MODE: GameMode = '5v5';
interface SmallCampDef { nx: number; ny: number; name: string; color: string; open: number; side: Team; }
interface SmallBushDef { nx: number; ny: number; angle: number; name: string; size: BushSize; }
interface SmallMapCfg {
  lanes: [number, number][][];
  blueHome: [number, number]; redHome: [number, number];
  towers: Record<'blue' | 'red', [number, number][][]>;
  camps: SmallCampDef[]; bushes: SmallBushDef[];
  bosses: { kind: 'inklord' | 'craylord'; nx: number; ny: number }[];
  border: [number, number, number, number];
}
/* พิกัดแมพใหม่เป็นสัดส่วน 0.0-1.0 ชุดเดียวกันทั้งสองฝั่ง (ฝั่งแดง = mirrorNorm)
   เลน/ป้อมวางบนเส้นเลนจริง ครีปป่าห่างเลน/ป้อม/หลุมบอสเกินระยะเคลียร์ริ่งเดิม */
const SMALL_MAPS: Record<'3v3' | '1v1', SmallMapCfg> = {
  '3v3': {
    lanes: [
      [[0.20, 0.72], [0.28, 0.28], [0.50, 0.22], [0.68, 0.18], [0.74, 0.24], [0.80, 0.28]],
      [[0.20, 0.72], [0.28, 0.85], [0.50, 0.88], [0.68, 0.86], [0.74, 0.80], [0.80, 0.28]],
    ],
    blueHome: [0.20, 0.72], redHome: [0.80, 0.28],
    towers: {
      blue: [[[0.274, 0.288]], [[0.434, 0.859]]],
      red: [[[0.575, 0.203]], [[0.747, 0.738]]],
    },
    camps: [
      { nx: 0.30, ny: 0.42, name: 'PAPERCLIP MAW PACK (ฝูงเขี้ยวคลิปหนีบ)', color: '#8d99ae', open: 0.22, side: 'blue' },
      { nx: 0.50, ny: 0.50, name: 'INKWELL WARDEN (ผู้เฝ้าขวดหมึก)', color: '#38b6ff', open: 2.5, side: 'neutral' },
      { nx: 0.70, ny: 0.58, name: 'PAPERCLIP MAW PACK (ฝูงเขี้ยวคลิปหนีบ)', color: '#8d99ae', open: 0.22 + Math.PI, side: 'red' },
    ],
    bushes: [
      { nx: 0.38, ny: 0.55, angle: 0.3, name: 'พุ่มกลางข้างเลนกลาง', size: 'medium' },
      { nx: 0.30, ny: 0.62, angle: 1.2, name: 'พุ่มเล็กทางเชื่อมป่า', size: 'small' },
      { nx: 0.62, ny: 0.45, angle: 0.3 + Math.PI, name: 'พุ่มกลางข้างเลนกลาง', size: 'medium' },
      { nx: 0.70, ny: 0.38, angle: 1.2 + Math.PI, name: 'พุ่มเล็กทางเชื่อมป่า', size: 'small' },
    ],
    bosses: [
      { kind: 'inklord', nx: 0.40, ny: 0.60 },
      { kind: 'craylord', nx: 0.60, ny: 0.40 },
    ],
    border: [0.10, 0.10, 0.90, 0.90],
  },
  '1v1': {
    lanes: [
      [[0.28, 0.72], [0.72, 0.28]],
    ],
    blueHome: [0.28, 0.72], redHome: [0.72, 0.28],
    towers: {
      blue: [[[0.434, 0.566]]],
      red: [[[0.566, 0.434]]],
    },
    camps: [
      { nx: 0.62, ny: 0.62, name: 'PAPERCLIP MAW PACK (ฝูงเขี้ยวคลิปหนีบ)', color: '#8d99ae', open: -2.08, side: 'neutral' },
    ],
    bushes: [
      { nx: 0.48, ny: 0.62, angle: 0.6, name: 'พุ่มซ้ายกลางเลน', size: 'medium' },
      { nx: 0.52, ny: 0.38, angle: 0.6 + Math.PI, name: 'พุ่มขวากลางเลน', size: 'medium' },
    ],
    bosses: [],
    border: [0.16, 0.16, 0.84, 0.84],
  },
};
interface MapSnapshot {
  lanes: [number, number][][];
  blueHome: { x: number; y: number }; redHome: { x: number; y: number };
  river: [number, number][]; camps: typeof CAMPS; bushes: typeof BUSHES;
  bosses: typeof BOSS_PITS; towers: typeof TOWER_DEFS; walls: WallSeg[];
  laneNames: string[];
}
let MAP_5V5_SNAPSHOT: MapSnapshot | null = null;
function recomputeLaneDerived() {
  LANE_SEG = LANES.map(lane => {
    const segs: number[] = [];
    for (let i = 0; i < lane.length - 1; i++) segs.push(dist(lane[i][0], lane[i][1], lane[i + 1][0], lane[i + 1][1]));
    return segs;
  });
  LANE_LEN = LANE_SEG.map(segs => segs.reduce((a, b) => a + b, 0));
}
/* กำแพงแมพใหม่: ขอบแมพ 4 ด้าน + ตัว C ล้อมหลุมครีปทุกกอง (ปากทางเข้า
   ~71 องศา รัศมี/ความหนาเดียวกับแมพ 5v5 เดิม) */
function buildSmallWalls(cfg: SmallMapCfg, camps: typeof CAMPS): WallSeg[] {
  const walls: WallSeg[] = [];
  const [bx1, by1, bx2, by2] = cfg.border;
  const [wx1, wy1] = toWorld(bx1, by1);
  const [wx2, wy2] = toWorld(bx2, by2);
  walls.push(
    { x1: wx1, y1: wy1, x2: wx2, y2: wy1, r: 28 },
    { x1: wx2, y1: wy1, x2: wx2, y2: wy2, r: 28 },
    { x1: wx2, y1: wy2, x2: wx1, y2: wy2, r: 28 },
    { x1: wx1, y1: wy2, x2: wx1, y2: wy1, r: 28 },
  );
  for (const c of camps) {
    const gapHalf = 0.62;
    const start = c.open + gapHalf, end = c.open + Math.PI * 2 - gapHalf;
    const steps = 8;
    for (let s = 0; s < steps; s++) {
      const a1 = start + ((end - start) * s) / steps;
      const a2 = start + ((end - start) * (s + 1)) / steps;
      walls.push({
        x1: c.x + Math.cos(a1) * CAMP_WALL_R, y1: c.y + Math.sin(a1) * CAMP_WALL_R,
        x2: c.x + Math.cos(a2) * CAMP_WALL_R, y2: c.y + Math.sin(a2) * CAMP_WALL_R,
        r: 26,
      });
    }
  }
  return walls;
}
function setActiveMap(mode: GameMode) {
  if (mode === ACTIVE_MODE) return;
  if (mode === '5v5') {
    if (!MAP_5V5_SNAPSHOT) { ACTIVE_MODE = '5v5'; return; }
    const s = MAP_5V5_SNAPSHOT;
    LANES = s.lanes.map(l => l.map(p => [...p] as [number, number]));
    BLUE_HOME = { ...s.blueHome }; RED_HOME = { ...s.redHome };
    RIVER = s.river.map(p => [...p] as [number, number]);
    CAMPS = s.camps.map(c => ({ ...c }));
    BUSHES = s.bushes.map(b => ({ ...b }));
    BOSS_PITS = s.bosses.map(b => ({ ...b }));
    TOWER_DEFS = { blue: s.towers.blue.map(l => l.map(p => [...p] as [number, number])), red: s.towers.red.map(l => l.map(p => [...p] as [number, number])) };
    WALLS = s.walls.map(w => ({ ...w }));
    LANE_NAMES = [...s.laneNames];
  } else {
    if (ACTIVE_MODE === '5v5' && !MAP_5V5_SNAPSHOT) {
      MAP_5V5_SNAPSHOT = {
        lanes: LANES.map(l => l.map(p => [...p] as [number, number])),
        blueHome: { ...BLUE_HOME }, redHome: { ...RED_HOME },
        river: RIVER.map(p => [...p] as [number, number]),
        camps: CAMPS.map(c => ({ ...c })), bushes: BUSHES.map(b => ({ ...b })),
        bosses: BOSS_PITS.map(b => ({ ...b })),
        towers: { blue: TOWER_DEFS.blue.map(l => l.map(p => [...p] as [number, number])), red: TOWER_DEFS.red.map(l => l.map(p => [...p] as [number, number])) },
        walls: WALLS.map(w => ({ ...w })), laneNames: [...LANE_NAMES],
      };
    }
    const cfg = SMALL_MAPS[mode];
    LANES = cfg.lanes.map(l => l.map(([nx, ny]) => toWorld(nx, ny)));
    const [bhx, bhy] = toWorld(cfg.blueHome[0], cfg.blueHome[1]);
    const [rhx, rhy] = toWorld(cfg.redHome[0], cfg.redHome[1]);
    BLUE_HOME = { x: bhx, y: bhy }; RED_HOME = { x: rhx, y: rhy };
    RIVER = [];
    CAMPS = cfg.camps.map(def => {
      const [x, y] = toWorld(def.nx, def.ny);
      return { x, y, side: def.side, name: def.name, color: def.color, nx: def.nx, ny: def.ny, open: def.open };
    });
    BUSHES = cfg.bushes.map(def => {
      const [x, y] = toWorld(def.nx, def.ny);
      const { rx, ry } = BUSH_SIZE[def.size];
      return { x, y, r: rx, rx, ry, angle: def.angle, name: def.name, size: def.size, nx: def.nx, ny: def.ny };
    });
    BOSS_PITS = cfg.bosses.map(b => {
      const [x, y] = toWorld(b.nx, b.ny);
      return { x, y, kind: b.kind, mouth: Math.atan2((0.50 - b.ny) * mapHeight, (0.50 - b.nx) * mapWidth) };
    });
    TOWER_DEFS = {
      blue: cfg.towers.blue.map(l => l.map(([nx, ny]) => toWorld(nx, ny))),
      red: cfg.towers.red.map(l => l.map(([nx, ny]) => toWorld(nx, ny))),
    };
    WALLS = buildSmallWalls(cfg, CAMPS);
    LANE_NAMES = mode === '3v3' ? ['เลนบน', 'เลนล่าง'] : ['เลนกลาง'];
  }
  TOWER_SPOTS = [...TOWER_DEFS.blue.flat(), ...TOWER_DEFS.red.flat()];
  BUSH_RUSTLE = BUSHES.map(() => 0);
  recomputeLaneDerived();
  wallGrid = null;
  groundCanvas = null;
  /* เดิมเรียก buildDecor() ที่ไม่มีตัวตนในโค้ด (โค้ดตาย ไม่เคยถูกเรียกมาก่อน
     เพราะไม่มีปุ่มเลือกโหมดในเมนู) — เก็บ DECOR ชุดเดิมไว้ ไม่สร้างใหม่ */
  ACTIVE_MODE = mode;
}

/* ============================== stone jungle walls ==============================
   กำแพงหินร่างดินสอในป่า (แพทเทิร์นหินก้อนยาววางเป็นแนวกำแพงโค้ง):
   - ล้อมหลุมครีปทุกกองเป็นตัว C รัศมี 170px เว้นปากทางเข้า ~71 องศา
     (ช่องกว้าง ~205px ฮีโร่เดินเข้า-ออกได้สบาย)
   - แนวกั้นสั้นๆ คั่นระหว่างกองที่เคยติดกัน + แนวยาวคั่นป่ากับเลน/แม่น้ำ
     ให้มีมุมอับ/ทางแคบไว้จู๊ก หลบสกิล ตัดมุมหนี
   - สร้างเฉพาะฝั่งน้ำเงิน ฝั่งแดงสะท้อน 180 องศาด้วยสูตรเดียวกัน
     (x -> WORLD_W-x, y -> WORLD_H-y) ห้ามวางมือแยกฝั่งแดง
   - ไม่ปิดเลน/ปากหลุมบอส/ทางเข้าฐาน: ทุกแนอยู่ห่างเส้นกลางเลน
     และหลุมบอสตามระยะ campPasses + แนวกั้นวางในป่าล้วน
   Collision จริงทุกเส้น (capsule รัศมี r): เดินทะลุไม่ได้ กระสุนไม่ทะลุ
   (ยกเว้นสกิล pierce เดิม) บอทใช้ A* อ้อมกำแพงใน moveToward */
interface WallSeg { x1: number; y1: number; x2: number; y2: number; r: number; }
const CAMP_WALL_R = 170;
/* แนวกั้น/แนวยาวต้องไม่ปิดทางเดินหลัก: เช็คทั้งเส้นฝั่งน้ำเงินและเส้น
   สะท้อนฝั่งแดง (เลนสองฝั่งไม่สมมาตรเป๊ะ) ว่าห่างเส้นกลางเลน >=200px
   (พ้นขอบถนน+ตัวกำแพง), ห่างแม่น้ำ >=190px, ห่างหลุมบอส >=340px,
   ห่างป้อม >=280px, ห่าง Nexus >=340px และห่างศูนย์กลางกองทุกกอง
   >=235px (ไม่ทับวงกำแพงตัว C/ปากทางเข้า) เส้นไหนไม่ผ่านจะไม่สร้าง
   เส้นนั้น (กองตอนนี้กระจายไกลกันอยู่แล้ว ตัว C ยังแยกหลุมครบทุกกอง) */
function wallSegSafe(w: WallSeg): boolean {
  for (const lane of LANES) {
    for (let i = 0; i < lane.length - 1; i++) {
      if (segSegDist(w.x1, w.y1, w.x2, w.y2, lane[i][0], lane[i][1], lane[i + 1][0], lane[i + 1][1]) < 200) return false;
    }
  }
  for (let i = 0; i < RIVER.length - 1; i++) {
    if (segSegDist(w.x1, w.y1, w.x2, w.y2, RIVER[i][0], RIVER[i][1], RIVER[i + 1][0], RIVER[i + 1][1]) < 190) return false;
  }
  const ptClear = (px: number, py: number, minD: number) =>
    segClosest(px, py, w.x1, w.y1, w.x2, w.y2)[0] >= minD;
  return BOSS_PITS.every(pit => ptClear(pit.x, pit.y, 340))
    && TOWER_SPOTS.every(([tx, ty]) => ptClear(tx, ty, 280))
    && ptClear(BLUE_HOME.x, BLUE_HOME.y, 340) && ptClear(RED_HOME.x, RED_HOME.y, 340)
    && CAMPS.every(c => ptClear(c.x, c.y, 235));
}
function buildBlueWalls(): WallSeg[] {
  const walls: WallSeg[] = [];
  /* ตัว C ล้อมหลุมครีปฝั่งน้ำเงิน 6 กอง */
  for (let i = 0; i < BLUE_CAMP_DEFS.length; i++) {
    const c = CAMPS[i];
    const gapHalf = 0.62; /* ปากทางเข้า ~71 องศา */
    const start = c.open + gapHalf, end = c.open + Math.PI * 2 - gapHalf;
    const steps = 8;
    for (let s = 0; s < steps; s++) {
      const a1 = start + ((end - start) * s) / steps;
      const a2 = start + ((end - start) * (s + 1)) / steps;
      walls.push({
        x1: c.x + Math.cos(a1) * CAMP_WALL_R, y1: c.y + Math.sin(a1) * CAMP_WALL_R,
        x2: c.x + Math.cos(a2) * CAMP_WALL_R, y2: c.y + Math.sin(a2) * CAMP_WALL_R,
        r: 26,
      });
    }
  }
  /* แนวกั้นระหว่างกองข้างเคียง: เส้นตั้งฉากที่จุดกึ่งกลางของคู่กอง
     (Gromp-Blue, Blue-Wolves, Raptors-Red, Red-Krugs) */
  for (const [ai, bi] of [[0, 1], [1, 2], [3, 4], [4, 5]] as const) {
    const a = CAMPS[ai], b = CAMPS[bi];
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const dx = b.x - a.x, dy = b.y - a.y, dl = Math.hypot(dx, dy) || 1;
    const half = dl > 520 ? 150 : 118;
    const seg: WallSeg = {
      x1: mx + (-dy / dl) * half, y1: my + (dx / dl) * half,
      x2: mx - (-dy / dl) * half, y2: my - (dx / dl) * half,
      r: 28,
    };
    /* กองย้ายไปมุมว่างแล้ว แนวกั้นบางคู่จะพาดเลน/หลุมบอส (เช่นคู่
       STAPLE FANG-INKWELL WARDEN พาดเลนบน, EMBER STAMP BRUTE-CRUMPLED TITAN กลางหลุม CRAYLORD)
       เส้นแบบนั้นไม่สร้าง เก็บเฉพาะเส้นที่ปลอดภัยทั้งสองฝั่ง */
    const mir: WallSeg = {
      x1: WORLD_W - seg.x1, y1: WORLD_H - seg.y1,
      x2: WORLD_W - seg.x2, y2: WORLD_H - seg.y2, r: seg.r,
    };
    if (wallSegSafe(seg) && wallSegSafe(mir)) walls.push(seg);
  }
  /* แนวยาวคั่นป่ากับเลนบน / แม่น้ำ / เลนล่าง (พิกัดสัดส่วนฝั่งน้ำเงิน) */
  const extra: [number, number, number, number][] = [
    [0.195, 0.335, 0.200, 0.435], /* คั่นเลนบนกับป่าบน */
    [0.345, 0.420, 0.390, 0.475], /* คั่นแม่น้ำกับป่าบน */
    [0.490, 0.640, 0.535, 0.685], /* คั่นแม่น้ำกับป่าล่าง */
    [0.370, 0.775, 0.415, 0.820], /* คั่นเลนล่างกับป่าล่าง */
  ];
  for (const [nx1, ny1, nx2, ny2] of extra) {
    const [x1, y1] = toWorld(nx1, ny1);
    const [x2, y2] = toWorld(nx2, ny2);
    const seg: WallSeg = { x1, y1, x2, y2, r: 28 };
    const mir: WallSeg = {
      x1: WORLD_W - x1, y1: WORLD_H - y1,
      x2: WORLD_W - x2, y2: WORLD_H - y2, r: 28,
    };
    if (wallSegSafe(seg) && wallSegSafe(mir)) walls.push(seg);
  }
  return walls;
}
let BLUE_WALLS = buildBlueWalls();
let WALLS: WallSeg[] = [
  ...BLUE_WALLS,
  ...BLUE_WALLS.map(w => ({
    x1: WORLD_W - w.x1, y1: WORLD_H - w.y1,
    x2: WORLD_W - w.x2, y2: WORLD_H - w.y2, r: w.r,
  })),
];
/* ===== ตรวจชนพุ่มหญ้าจริงตอนโหลด (แก้บั๊กพุ่มทับโขดหิน) =====
   สาเหตุเดิม: วางพิกัดพุ่มจากจุดอ้างอิงเลน/ปากหลุมโดยไม่เช็กกำแพงหิน
   วงเคลียร์ริ่งกองครีป และคู่สะท้อนฝั่งแดง (พุ่มปากแม่น้ำคู่สะท้อนเคย
   ทับกอง EMBER พอดี พุ่มข้างเลนกลางคู่สะท้อนเคยทับถนนเลนกลาง)
   วิธีตรวจ: สุ่มจุดขอบวงรีของพุ่มที่หมุนตามมุม ขยายขอบเผื่อ 24px
   ทุกด้าน แล้วเช็กทุกจุดกับวัตถุจริงที่วาดบนแผนที่:
   - กำแพงหิน/โขดหินทุกท่อน (WALLS): ขอบพุ่มห่างเส้นกำแพง >= 36px
     (ภาพก้อนหินกว้างครึ่งหนึ่ง ~29px จึงพ้นภาพหินจริงด้วย)
   - วงกองครีปป่าทุกกอง: นอกวงเคลียร์ริ่งที่วาดจริง 190x114 + เผื่อ 36px
     (ครอบวงเส้นประม่วง CAMP_R และชื่อกองใต้ขอบวง) พุ่มหน้าบัฟจึงอยู่
     นอกวงโขดหินเด็ดขาด ต้องเดินออกจากหลุมก่อนถึงเข้าพุ่มได้
   - หลุมบอส INKLORD/CRAYLORD: นอกแท่นบ่อที่วาดจริง 250x150 + เผื่อ 36px
   - ถนนเลน 3 เลน: ขอบพุ่มห่างเส้นกลางเลน >= 136 (ครึ่งถนน) + 28px
   - แม่น้ำ: ห่างเส้นกลางแม่น้ำ >= 165 (ครึ่งแม่น้ำ) + 28px
   - ป้อมทุกป้อม: ขอบพุ่มห่าง >= 340px · Nexus: >= 300px และนอกแท่นฐาน
   - ขอบแผนที่ และพุ่มอื่นทุกพุ่ม (วงรีขยายขอบต้องไม่ทับกัน)
   ถ้าพิกัดเดิมชน: เลื่อนพุ่มฝั่งน้ำเงินทีละ 16px ไปจุดใกล้สุดที่ผ่าน
   โดยคู่สะท้อน 180 องศาต้องผ่านพร้อมกันเสมอ (เลื่อนตามเป๊ะ)
   ห้ามย้ายโขดหิน/ครีป/ป้อมหนีปัญหา — ย้ายเฉพาะพุ่มเท่านั้น */
function bushSpotClear(cx: number, cy: number, rx: number, ry: number, angle: number, selfIdx: number): boolean {
  const ex = rx + 24, ey = ry + 24; /* ขยายขอบเผื่อ 24px ทุกด้าน */
  const ca = Math.cos(angle), sa = Math.sin(angle);
  const pts: [number, number][] = [];
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const lx = Math.cos(a) * ex, ly = Math.sin(a) * ey;
    pts.push([cx + lx * ca - ly * sa, cy + lx * sa + ly * ca]);
  }
  const reach = ex + 40;
  for (const [px, py] of pts) {
    if (px < 24 || py < 24 || px > WORLD_W - 24 || py > WORLD_H - 24) return false;
    for (const lane of LANES) if (distToSegs(px, py, lane) < 136 + 28) return false;
    if (distToSegs(px, py, RIVER) < 165 + 28) return false;
    for (const c of CAMPS) {
      const dx = (px - c.x) / (190 + 36), dy = (py - c.y) / (114 + 36);
      if (dx * dx + dy * dy < 1) return false;
    }
    for (const pit of BOSS_PITS) {
      const dx = (px - pit.x) / (250 + 36), dy = (py - pit.y) / (150 + 36);
      if (dx * dx + dy * dy < 1) return false;
    }
    for (const [tx, ty] of TOWER_SPOTS) if (dist(px, py, tx, ty) < 340) return false;
    for (const home of [BLUE_HOME, RED_HOME]) {
      if (dist(px, py, home.x, home.y) < 300) return false;
      const dx = (px - home.x) / (360 + 28), dy = (py - (home.y + 70)) / (150 + 28);
      if (dx * dx + dy * dy < 1) return false;
    }
  }
  for (const w of WALLS) {
    if (segClosest(cx, cy, w.x1, w.y1, w.x2, w.y2)[0] > reach + 36) continue;
    for (const [px, py] of pts) {
      if (segClosest(px, py, w.x1, w.y1, w.x2, w.y2)[0] < 36) return false;
    }
  }
  for (let i = 0; i < BUSHES.length; i++) {
    if (i === selfIdx) continue;
    const o = BUSHES[i];
    if (dist(cx, cy, o.x, o.y) > reach + o.rx + 24) continue;
    const oca = Math.cos(o.angle), osa = Math.sin(o.angle);
    for (const [px, py] of pts) {
      const dx = px - o.x, dy = py - o.y;
      const lx = (dx * oca + dy * osa) / (o.rx + 24);
      const ly = (-dx * osa + dy * oca) / (o.ry + 24);
      if (lx * lx + ly * ly < 1) return false;
    }
  }
  return true;
}
function validateBushPlacement() {
  const half = BLUE_BUSH_DEFS.length;
  /* จุดเลื่อนสำรองเรียงจากใกล้สุด: ก้าวละ 16px ออกทุกทิศ */
  const offsets: [number, number][] = [];
  for (let dy = -1600; dy <= 1600; dy += 16) {
    for (let dx = -1600; dx <= 1600; dx += 16) offsets.push([dx, dy]);
  }
  offsets.sort((a, b) => (a[0] * a[0] + a[1] * a[1]) - (b[0] * b[0] + b[1] * b[1]));
  for (let i = 0; i < half; i++) {
    const b = BUSHES[i], m = BUSHES[i + half];
    const pairClear = (x: number, y: number) =>
      bushSpotClear(x, y, b.rx, b.ry, b.angle, i)
      && bushSpotClear(WORLD_W - x, WORLD_H - y, m.rx, m.ry, m.angle, i + half);
    if (pairClear(b.x, b.y)) continue;
    let placed = false;
    for (const [dx, dy] of offsets) {
      const x = b.x + dx, y = b.y + dy;
      if (!pairClear(x, y)) continue;
      b.x = x; b.y = y; b.nx = x / mapWidth; b.ny = y / mapHeight;
      m.x = WORLD_W - x; m.y = WORLD_H - y;
      m.nx = m.x / mapWidth; m.ny = m.y / mapHeight;
      placed = true;
      break;
    }
    /* เลื่อนไม่ได้จริงๆ (ไม่ควรเกิด): คงพิกัดเดิมไว้ดีกว่าตัดพุ่มทิ้ง
       เพราะกฎล่องหน/บอทอ้างดัชนีพุ่มชุดนี้อยู่ */
    void placed;
  }
}
validateBushPlacement();
/* ห้องฝึกไม่มีกำแพง (สนามโล่งเดิม) — ปิด collision/pathfinding ทั้งชุด */
let wallsActive = true;
function segSegDist(ax: number, ay: number, bx: number, by: number,
  cx: number, cy: number, dx: number, dy: number): number {
  const d1 = (dx - cx) * (ay - cy) - (dy - cy) * (ax - cx);
  const d2 = (dx - cx) * (by - cy) - (dy - cy) * (bx - cx);
  const d3 = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  const d4 = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return 0;
  return Math.min(
    segClosest(ax, ay, cx, cy, dx, dy)[0], segClosest(bx, by, cx, cy, dx, dy)[0],
    segClosest(cx, cy, ax, ay, bx, by)[0], segClosest(dx, dy, ax, ay, bx, by)[0],
  );
}
/* เส้นตรงจาก (ax,ay) ไป (bx,by) ชนกำแพงหินหรือไม่ (pad = ระยะเผื่อตัว) */
function losBlocked(ax: number, ay: number, bx: number, by: number, pad = 42): boolean {
  const minX = Math.min(ax, bx) - pad - 30, maxX = Math.max(ax, bx) + pad + 30;
  const minY = Math.min(ay, by) - pad - 30, maxY = Math.max(ay, by) + pad + 30;
  for (const w of WALLS) {
    if (Math.max(w.x1, w.x2) < minX || Math.min(w.x1, w.x2) > maxX
      || Math.max(w.y1, w.y2) < minY || Math.min(w.y1, w.y2) > maxY) continue;
    if (segSegDist(ax, ay, bx, by, w.x1, w.y1, w.x2, w.y2) < w.r + pad - 26) return true;
  }
  return false;
}
/* ดันตัวละครออกจากกำแพงหินทุกเส้น (เลื่อนไถลตามแนวกำแพงได้
   แต่ทะลุไม่ได้) — แดช/เทเลพอร์ตยกเว้นระหว่างพุ่ง ลงพื้นในกำแพงจะถูกดันออก */
function resolveWallCollision(u: Unit) {
  if (!wallsActive || u.dead || u.kind === 'tower' || u.kind === 'base' || u.dashT > 0) return;
  for (const w of WALLS) {
    if (u.x < Math.min(w.x1, w.x2) - 80 || u.x > Math.max(w.x1, w.x2) + 80
      || u.y < Math.min(w.y1, w.y2) - 80 || u.y > Math.max(w.y1, w.y2) + 80) continue;
    const [d, cx, cy] = segClosest(u.x, u.y, w.x1, w.y1, w.x2, w.y2);
    const min = w.r + u.radius * 0.72;
    if (d >= min) continue;
    let nx = u.x - cx, ny = u.y - cy;
    const nl = Math.hypot(nx, ny);
    if (nl < 0.01) {
      const a = Math.atan2(w.y2 - w.y1, w.x2 - w.x1) + Math.PI / 2;
      nx = Math.cos(a); ny = Math.sin(a);
    } else { nx /= nl; ny /= nl; }
    u.x = cx + nx * min; u.y = cy + ny * min;
  }
}
/* ===== A* pathfinding อ้อมกำแพงหิน (กริด 64px, สร้างครั้งเดียว) ===== */
let wallGrid: Uint8Array | null = null;
function findWallPath(sx: number, sy: number, tx: number, ty: number): [number, number][] | null {
  const cell = 64, gw = Math.ceil(WORLD_W / cell), gh = Math.ceil(WORLD_H / cell);
  if (!wallGrid) {
    wallGrid = new Uint8Array(gw * gh);
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
      const cx = gx * cell + cell / 2, cy = gy * cell + cell / 2;
      for (const w of WALLS) {
        if (segClosest(cx, cy, w.x1, w.y1, w.x2, w.y2)[0] < w.r + 20) { wallGrid[gy * gw + gx] = 1; break; }
      }
    }
  }
  const grid = wallGrid;
  const snap = (x: number, y: number): [number, number] | null => {
    const cx = clamp(Math.floor(x / cell), 0, gw - 1), cy = clamp(Math.floor(y / cell), 0, gh - 1);
    for (let r = 0; r <= 4; r++) {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const gx = cx + dx, gy = cy + dy;
        if (gx < 0 || gy < 0 || gx >= gw || gy >= gh) continue;
        if (!grid[gy * gw + gx]) return [gx, gy];
      }
    }
    return null;
  };
  const start = snap(sx, sy), goal = snap(tx, ty);
  if (!start || !goal) return null;
  const startI = start[1] * gw + start[0], goalI = goal[1] * gw + goal[0];
  const gScore = new Float32Array(gw * gh).fill(Infinity);
  const fScore = new Float32Array(gw * gh).fill(Infinity);
  const came = new Int32Array(gw * gh).fill(-1);
  const closed = new Uint8Array(gw * gh);
  const heur = (i: number) => {
    const dx = Math.abs((i % gw) - goal[0]), dy = Math.abs(((i / gw) | 0) - goal[1]);
    return Math.max(dx, dy) + 0.414 * Math.min(dx, dy);
  };
  const open: number[] = [];
  const push = (i: number) => {
    open.push(i);
    let c = open.length - 1;
    while (c > 0) {
      const p = (c - 1) >> 1;
      if (fScore[open[p]] <= fScore[open[c]]) break;
      const tmp = open[p]; open[p] = open[c]; open[c] = tmp; c = p;
    }
  };
  const pop = (): number => {
    const top = open[0], last = open.pop()!;
    if (open.length) {
      open[0] = last;
      let c = 0;
      for (;;) {
        const l = c * 2 + 1, r = l + 1;
        let m = c;
        if (l < open.length && fScore[open[l]] < fScore[open[m]]) m = l;
        if (r < open.length && fScore[open[r]] < fScore[open[m]]) m = r;
        if (m === c) break;
        const tmp = open[m]; open[m] = open[c]; open[c] = tmp; c = m;
      }
    }
    return top;
  };
  gScore[startI] = 0; fScore[startI] = heur(startI); push(startI);
  let found = false;
  while (open.length) {
    const cur = pop();
    if (cur === goalI) { found = true; break; }
    if (closed[cur]) continue;
    closed[cur] = 1;
    const cx = cur % gw, cy = (cur / gw) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const gx = cx + dx, gy = cy + dy;
      if (gx < 0 || gy < 0 || gx >= gw || gy >= gh) continue;
      const ni = gy * gw + gx;
      if (grid[ni] || closed[ni]) continue;
      if (dx !== 0 && dy !== 0 && (grid[cy * gw + gx] || grid[gy * gw + cx])) continue;
      const ng = gScore[cur] + (dx !== 0 && dy !== 0 ? 1.414 : 1);
      if (ng < gScore[ni]) {
        gScore[ni] = ng; fScore[ni] = ng + heur(ni); came[ni] = cur; push(ni);
      }
    }
  }
  if (!found) return null;
  const cells: [number, number][] = [];
  let cur = goalI;
  while (cur !== -1 && cur !== startI) {
    cells.push([(cur % gw) * cell + cell / 2, ((cur / gw) | 0) * cell + cell / 2]);
    cur = came[cur];
  }
  cells.reverse();
  cells.push([tx, ty]);
  /* ตัดทางลัด: ข้าม waypoint ที่มองเห็นตรงโดยไม่ชนกำแพง */
  const out: [number, number][] = [];
  let anchor: [number, number] = [sx, sy];
  let i = 0;
  while (i < cells.length) {
    let j = cells.length - 1;
    while (j > i && losBlocked(anchor[0], anchor[1], cells[j][0], cells[j][1], 42)) j--;
    out.push(cells[j]);
    anchor = cells[j];
    i = j + 1;
  }
  return out;
}

/* ============================== heroes & items ============================== */
interface HeroInfo {
  name: string; en: string; role: string; lane: string; desc: string;
  hp: number; dmg: number; range: number; speed: number; atkSpeed: number;
  dtype: 'phys' | 'magic'; skills: string[]; accent: string;
}
const HERO_INFO: Record<HeroKind, HeroInfo> = {
  /* stationery heroes (round 1) — stats exactly as specified.
     Internal keys keep the old skill mechanics mapping for now. */
  shield: { name: 'โกเลมยางลบยักษ์', en: 'Eraser Tank', role: 'แทงค์', lane: 'เลนบน', desc: 'ก้อนยางลบเหลี่ยมเทา-ขาว เลือดหนาที่สุด ชนแนวหน้า', hp: 1512, dmg: 46, range: 90, speed: 267, atkSpeed: 0.85, dtype: 'phys', skills: ['Q ทุบฝุ่นยางลบวงกว้าง+สโลว์ (กดทีเดียว)', 'W สนามลบกระสุน+เกราะ (กดทีเดียว)', 'E พุ่งกระแทกเหลี่ยมผลัก (กดทีเดียว)', 'R กระโดดทุบสตั๊นหมู่'], accent: '#8d99ae' },
  hammer: { name: 'อัศวินคลิปหนีบกระดาษ', en: 'Clip Knight', role: 'แทงค์ / ไฟต์เตอร์', lane: 'เลนบน', desc: 'ลวดคลิปน้ำเงินเข้มเป็นเกราะและดาบ ยืนชนได้นาน', hp: 1250, dmg: 58, range: 95, speed: 285, atkSpeed: 0.9, dtype: 'phys', skills: ['Q ฟันลวดคลิปหน้า', 'W พุ่งหนีบ Root ขา', 'E โล่ลวดสะท้อนดาเมจ', 'R คุกคลิปยักษ์ล็อกวงกว้าง'], accent: '#1d3557' },
  sword: { name: 'ซามูไรพู่กันหมึก', en: 'Ink Samurai', role: 'ไฟต์เตอร์', lane: 'ป่า / เลนบน', desc: 'ถือพู่กันยักษ์ดำ-ฟ้าคราม ฟันคลื่นหมึกทะลุแนวหน้า', hp: 950, dmg: 72, range: 105, speed: 305, atkSpeed: 1.15, dtype: 'phys', skills: ['Q คลื่นหมึกโค้ง (กดทีเดียว)', 'W พุ่งทิ้งรอยหมึกสโลว์', 'E ตีเร็ว+ดูดเลือด (กดทีเดียว)', 'R ฟันรัววงหมึกระเบิด'], accent: '#14639f' },
  assassin: { name: 'นินจาดาวกระจายโอริงามิ', en: 'Origami Ninja', role: 'แอสซาซิน', lane: 'ป่า', desc: 'ตัวพับกระดาษแดงเลือดหมู เร็วสุด พุ่งเก็บตัวบาง', hp: 680, dmg: 78, range: 140, speed: 335, atkSpeed: 1.3, dtype: 'phys', skills: ['Q ดาวกระจายชิ่ง 3 เป้า', 'W ทิ้งร่างพับกระดาษ+พุ่ง', 'E สปีด+หลบโจมตี', 'R พายุดาวปิดตัวเลือดน้อย'], accent: '#9d2235' },
  bluemage: { name: 'นักเวทวงเวียน', en: 'Compass Mage', role: 'เมจ', lane: 'เลนกลาง', desc: 'ตัววงเวียนสองขาม่วง-ฟ้า วาดวงเวทระเบิดเป็นวง', hp: 627, dmg: 56, range: 300, speed: 295, atkSpeed: 0.95, dtype: 'magic', skills: ['Q เส้นรัศมีเรขาคณิต', 'W วาดวงเวียนขัง+สโลว์', 'E วาร์ป+โล่วงเวท', 'R วงเวทใหญ่ระเบิดกลางวง'], accent: '#7b2cbf' },
  mage: { name: 'จอมเวทปากกาไฮไลท์', en: 'Highlighter Mage', role: 'เมจ', lane: 'เลนกลาง', desc: 'ตัวปากกาหัวตัดส้ม-เหลืองนีออน ขีดเน้นระเบิดวงกว้าง', hp: 608, dmg: 60, range: 310, speed: 292, atkSpeed: 0.92, dtype: 'magic', skills: ['Q เส้นสีเผาไหม้บนพื้น', 'W ลูกบอลไฮไลท์แตกกระจาย', 'E สปีด+โล่นีออน', 'R ลำแสงนีออนยักษ์แนวตรง'], accent: '#ff8c00' },
  archer: { name: 'มือปืนดินสอกด', en: 'Pencil Sniper', role: 'แครี่', lane: 'เลนล่าง', desc: 'ตัวดินสอกดเหลืองทอง-ดำ ยิงไกลที่สุด เลทเกมโหด', hp: 670, dmg: 68, range: 350, speed: 310, atkSpeed: 1.25, dtype: 'phys', skills: ['Q ไส้ดินสอเจาะทะลุ (กดทีเดียว)', 'W พุ่งถอยหลัง', 'E ตีเร็ว+ระยะเพิ่ม', 'R ชาร์จยิงไส้ยักษ์ทะลุแนว'], accent: '#e8a100' },
  healer: { name: 'นักวาดไม้บรรทัด', en: 'Ruler Tactician', role: 'ซัพพอร์ต', lane: 'เลนล่าง', desc: 'ตัวไม้บรรทัดเขียวมรกตมีขีดเซนติเมตร วัดระยะฮีลเพื่อน', hp: 821, dmg: 44, range: 285, speed: 291, atkSpeed: 1.0, dtype: 'magic', skills: ['Q ฟาดไม้บรรทัด+ฮีลเพื่อน (กดทีเดียว)', 'W ตั้งกำแพงไม้บรรทัดแล้วทุบ (กดทีเดียว)', 'E ฟาดวงกว้างล้างสถานะ+โล่ (กดทีเดียว)', 'R อาณาเขตเขียวฮีล+เกราะทีม'], accent: '#0a9367' },
  sling: { name: 'นักยิงหนังสติ๊กหนังยาง', en: 'Rubber Band Marksman', role: 'แครี่', lane: 'เลนล่าง', desc: 'ผ้าคาดหัวและแว่นกันลมสีส้มสด ถือหนังสติ๊กไม้ทรงตัว Y ดีดก้อนกระดาษเร็วต่อเนื่อง', hp: 608, dmg: 62, range: 310, speed: 315, atkSpeed: 1.35, dtype: 'phys', skills: ['Q ดีดสามเส้น พัดหนังยาง 3 เส้น', 'W หนังยางมัดรวม ดึง+สโลว์ศัตรูใกล้กัน', 'E ง้างตึงสุดแรง ตีเร็ว+วิ่งเร็ว', 'R ดีดยักษ์สะท้อน เด้งศัตรู 4 ครั้ง'], accent: '#e8641c' },
  tape: { name: 'ผู้พิทักษ์สก๊อตเทป', en: 'Scotch Tape Warden', role: 'ซัพพอร์ต / แทงค์', lane: 'เลนล่าง', desc: 'ตัวกลมป้อมผ้าคลุมฟ้าใส-เงิน ม้วนเทปใสลอยข้างตัว แปะดึงและผนึกศัตรู', hp: 980, dmg: 42, range: 180, speed: 281, atkSpeed: 0.95, dtype: 'phys', skills: ['Q แปะดึงตัว ดึงศัตรูเข้าหา+สโลว์', 'W พื้นเทปเหนียว ช้ามาก+ดาเมจต่อเนื่อง', 'E ทุบกาวระยะใกล้+พันเทปเสริมเกราะ (กดทีเดียว)', 'R ม้วนเทปยักษ์ผนึก สตั๊น 1.5 วิ'], accent: '#0e9db5' },
  scissor: { name: 'นักฆ่าคัตเตอร์/กรรไกร', en: 'Scissor Assassin', role: 'แอสซาซิน', lane: 'ป่า', desc: 'คลุมสั้นเทาเมทัลลิกสลับแดงเข้ม ผ้าพันคอคาดคม ถือกรรไกรยักษ์อ้าหนีบฉับ', hp: 713, dmg: 80, range: 115, speed: 340, atkSpeed: 1.35, dtype: 'phys', skills: ['Q ฟันกรรไกรกากบาท X คริใส่เลือดต่ำ 40% (กดทีเดียว)', 'W พุ่งฟันกรีดกระดาษ (กดทีเดียว)', 'E หมุนฟันรอบตัว+ลับคม (กดทีเดียว)', 'R ผ่าครึ่งหน้ากระดาษ ล็อกเป้าฟันรัวระเบิด'], accent: '#9d2c3f' },
  stamp: { name: 'จอมเวทตรายาง', en: 'Stamp Summoner', role: 'เมจ / ซัมมอนเนอร์', lane: 'เลนกลาง', desc: 'หมวกทรงกระบอกด้ามตรายาง คลุมยาวม่วงเข้ม-ทอง ปั๊มเรียกสมุนหมึกช่วยสู้', hp: 670, dmg: 52, range: 290, speed: 295, atkSpeed: 0.95, dtype: 'magic', skills: ['Q ประทับตรา วงกว้างติดรอยตราลดเกราะ', 'W เสกสมุนหมึก 2 ตัวไล่ตีรับดาเมจ', 'E แท่นหมึกหนืด สโลว์+สมุนตีเร็ว', 'R ตรายางอนุมัติยักษ์ สตั๊น+โกเลมหมึก 12 วิ'], accent: '#7b1fa2' },
  sharpener: { name: 'เพชฌฆาตกบเหลา', en: 'Sharpener Executioner', role: 'แทงค์ / เปิดไฟต์', lane: 'เลนบน', desc: 'กบเหลาดินสอโลหะปากใบมีดอ้า เลือดเยอะ ตีประชิดช้าแต่หนัก ลากศัตรูเข้าปาก', hp: 1450, dmg: 64, range: 95, speed: 272, atkSpeed: 0.72, dtype: 'phys', skills: ['Q สายสลิงดึงไกล ยิงเส้นตรงตามทิศเล็ง ดึงฮีโร่ศัตรูตัวแรกมาหน้าตัวทันที+ดาเมจ ไม่โดนครีป/ป้อม ไม่โดน=สลิงหดกลับ', 'W ผงขี้ดินสอ เปิด-ปิด วงละออง DoT+สโลว์ กินมานาต่อเนื่อง', 'E ใบมีดคลั่ง (กดใช้) ความเร็ว +30% และเกราะ +25 นาน 4 วิ', 'R งับล็อกตัว อ้าปากงับฮีโร่ศัตรูระยะประชิดตัวเดียว ล็อกขยับไม่ได้ 2 วิเต็ม กัดดาเมจต่อเนื่องตลอด 2 วิ +ฮีลตัวเอง 50% ของดาเมจที่กัด (เอฟเฟกต์ดำ)'], accent: '#6a8f5f' },
  /* ฮีโร่ที่ 14: นักบุญลิควิด — ขวดลิควิดขาวฝาแดงถือแปรงป้าย ซัพพอร์ต
     เลือดปานกลาง ตีระยะกลาง Q = ป้ายลบคำผิด Blind 2.5 วิ (กลไกของตัวเอง)
     W/E/R ยังใช้โครงซัพพอร์ตเดิม (ไม้บรรทัด) */
  liquid: { name: '14 นักบุญลิควิด', en: 'Correction Saint', role: 'ซัพพอร์ต', lane: 'เลนล่าง', desc: 'ขวดลิควิดขาวฝาแดงถือแปรงป้าย เลือดปานกลาง ตีระยะกลาง ป้ายลบคำผิดใส่ศัตรูให้ตีพลาด W สาดบ่อลิควิดขาวลดพลังโจมตีศัตรู', hp: 860, dmg: 44, range: 240, speed: 291, atkSpeed: 1.0, dtype: 'magic', skills: ['Q ป้ายลบคำผิด: ป้ายลิควิดขาวใส่ฮีโร่ศัตรูในระยะ ติด Blind โจมตีปกติพลาด (miss) 2.5 วิ + ดาเมจเล็กน้อย (กดทีเดียว)', 'W บ่อลิควิดขาว: สาดลิควิดขาวเป็นวงบนพื้นชั่วคราว 4 วิ ศัตรูยืนในวงพลังโจมตี -30% + สโลว์ 30% ตลอดที่ยืนในวง ออกวงผลหาย (กดทีเดียว)', 'E ป้ายลบความเสียหาย: เลือกเพื่อนในระยะที่ติดสถานะผิดปกติ/เลือดน้อยสุดอัตโนมัติ (ไม่มีเพื่อนในระยะ=ใช้ตัวเอง) ล้าง slow/stun/root/blind/DoT ทั้งหมด + ฮีลคืนเท่าดาเมจล่าสุดที่เป้าหมายโดน (ไม่มีข้อมูลดาเมจล่าสุด=ฮีลคงที่สเกลเลเวล) (กดทีเดียว)', 'R หน้ากระดาษเปล่า: ระเบิดวงลิควิดขาวกว้างรอบตัว ลบโปรเจกไทล์+เอฟเฟกต์สกิลศัตรูในวงทันที + มอบโล่เกราะชั่วคราวให้เพื่อนร่วมทีมทุกคนในวง (รวมตัวเอง) · บอทใช้ตอนทีมปะทะ/มีโปรเจกไทล์ศัตรูเยอะ'], accent: '#e0323f' },
  /* ฮีโร่ที่ 15: นักเล่นแร่กาวแท่ง — แท่งกาวฝาส้มตัวขาวคราบกาวใส เมจ
     เลือดน้อย-ปานกลาง ตีไกล สกิลใช้โครงเมจ (ไฮไลท์) เดิมชั่วคราว */
  glue: { name: '15 นักเล่นแร่กาวแท่ง', en: 'Glue Alchemist', role: 'เมจ', lane: 'เลนกลาง', desc: 'แท่งกาวฝาส้มตัวขาว คราบกาวใสไหลเยิ้มตามตัว เลือดน้อย-ปานกลาง ตีไกลแบบเมจ สกิลใช้โครงเมจเดิมชั่วคราว', hp: 645, dmg: 58, range: 305, speed: 293, atkSpeed: 0.92, dtype: 'magic', skills: ['Q เส้นกาวใสเผาไหม้บนพื้น (โครงเมจเดิมชั่วคราว)', 'W ลูกบอลกาวใสแตกกระจาย (โครงเมจเดิมชั่วคราว)', 'E สปีด+โล่กาวใส (โครงเมจเดิมชั่วคราว)', 'R ลำแสงกาวยักษ์แนวตรง (โครงเมจเดิมชั่วคราว)'], accent: '#f97316' },
};
/* ===== mana & cooldown balance (level 1) =====
   manaRegen is units/second and is ALWAYS applied as mana += manaRegen * dt.
   Tank/phys 4/s, fighter/carry 5/s, mage/support 6/s; it grows only from
   levels (+0.35/level) and mana-regen items. Costs Q 35-45, W 45-60,
   E 50-70, R 90-120. Cooldowns Q 4-6s, W 7-10s, E 8-12s, R 25-35s,
   shrinking slightly with level + CDR items, never below half the base. */
const HERO_MANA: Record<HeroKind, { mana: number; regen: number; costs: number[]; cds: number[] }> = {
  shield:   { mana: 240, regen: 4, costs: [35, 50, 55, 95],  cds: [5, 9, 11, 30] },
  hammer:   { mana: 260, regen: 4, costs: [40, 50, 50, 100], cds: [5, 8, 10, 28] },
  sword:    { mana: 280, regen: 5, costs: [40, 45, 55, 100], cds: [5, 8, 10, 28] },
  assassin: { mana: 260, regen: 5, costs: [35, 50, 55, 95],  cds: [4.5, 8, 10, 26] },
  archer:   { mana: 280, regen: 5, costs: [40, 45, 50, 110], cds: [5, 8, 10, 30] },
  bluemage: { mana: 360, regen: 6, costs: [40, 50, 55, 110], cds: [5, 9, 11, 32] },
  mage:     { mana: 340, regen: 6, costs: [40, 55, 55, 115], cds: [5.5, 9, 11, 34] },
  healer:   { mana: 380, regen: 6, costs: [40, 55, 60, 110], cds: [4, 9, 11, 33] },
  liquid:   { mana: 380, regen: 6, costs: [45, 50, 55, 110], cds: [5, 8, 10, 33] },
  glue:     { mana: 340, regen: 6, costs: [40, 55, 55, 115], cds: [5.5, 9, 11, 34] }, /* โครงเมจเดิมชั่วคราว */
  sling:    { mana: 260, regen: 5, costs: [35, 50, 45, 95],  cds: [4.5, 8, 9, 28] },
  tape:     { mana: 340, regen: 6, costs: [45, 50, 55, 100], cds: [6, 8, 9, 31] },
  scissor:  { mana: 240, regen: 5, costs: [35, 45, 45, 95],  cds: [4.5, 7.5, 9, 24] },
  stamp:    { mana: 360, regen: 6, costs: [40, 60, 50, 110], cds: [4, 9, 8, 33] },
  sharpener:{ mana: 280, regen: 4, costs: [40, 10, 50, 100], cds: [7, 1, 14, 30] },
};
/* ===== ประวัติจักรวาล & ประวัติตัวละคร (เนื้อหาอ่านอย่างเดียว ไม่แตะระบบเกม) ===== */
const UNIVERSE_LORE: string[] = [
  'ในห้องเรียนห้องหนึ่งหลังเลิกเรียน สมุดสเก็ตช์เล่มเก่าถูกทิ้งไว้บนโต๊ะตัวสุดท้าย ไม่มีใครรู้ว่าหน้ากระดาษของมันไม่ได้ว่างเปล่าอย่างที่เห็น หมึกที่แห้งแล้ว ดินสอที่หัก ยางลบที่สึก และอุปกรณ์เครื่องเขียนที่ถูกใช้จนเกือบหมด ยังมีความทรงจำของทุกเส้นที่เคยถูกวาดไว้',
  'คืนหนึ่ง เมื่อแสงจันทร์ส่องผ่านหน้าต่างเข้ามาตกบนสมุดเล่มนั้น เส้นดินสอเส้นแรกก็ขยับได้เอง สมุดทั้งเล่มตื่นขึ้นและกลายเป็นโลกชื่อว่า "สเก็ตช์แลนด์" โลกที่ทุกอย่างวาดขึ้นจากหมึก กระดาษ และจินตนาการ โลกนี้มีภูเขาที่เป็นรอยดินสอ แม่น้ำที่เป็นหมึกไหล ป่าที่เป็นเส้นร่าง และท้องฟ้าที่เป็นกระดาษครีม',
  'แต่การตื่นของสเก็ตช์แลนด์ก็ปลุกบางอย่างให้ตื่นขึ้นด้วย นั่นคือ "หมึกมืด" พลังที่เกิดจากหน้าที่ถูกขีดฆ่า ถูกฉีกทิ้ง และถูกลืม หมึกมืดไม่ต้องการทำลายสเก็ตช์แลนด์อย่างเดียว มันต้องการเขียนโลกใหม่ด้วยตัวมันเอง และลบทุกเส้นที่มันไม่ชอบออกไป',
  'เมื่อหมึกมืดเริ่มกลืนกินหน้ากระดาษจากมุมหนึ่ง อุปกรณ์เครื่องเขียนที่เคยเป็นแค่ของใช้ธรรมดาก็ลุกขึ้นมาเป็นนักรบ พวกมันไม่ได้เกิดมาเพื่อเป็นฮีโร่ แต่เกิดมาเพราะไม่มีใครเหลือให้ปกป้องโลกใบนี้แล้ว',
  'สงครามจึงเกิดขึ้นระหว่างสองฝั่งของสมุดเล่มเดียวกัน ฝั่งน้ำเงินคือผู้พิทักษ์เส้นแรกที่ยังเชื่อว่า ทุกเส้นมีคุณค่า แม้แต่เส้นที่วาดเบี้ยว ส่วนฝั่งแดงคือผู้ที่ถูกหมึกมืดกลืนกิน หรือยอมรับพลังของมันเพื่อปกป้องสิ่งที่ตัวเองรักในแบบของตัวเอง',
  'กลางสนามรบคือ Nexus หัวใจของสมุดทั้งสองฝั่ง ถ้า Nexus ของฝั่งไหนดับลง หน้ากระดาษของฝั่งนั้นจะถูกลบหายไปตลอดกาล ป้อมคือเส้นกรอบที่คอยกั้นหมึกมืดไม่ให้ไหลเข้ามา มินเนี่ยนคือเส้นร่างเล็ก ๆ ที่เดินหน้าไม่หยุดแม้รู้ว่าตัวเองอาจถูกลบ ส่วนครีปป่าคือเงาที่หลุดออกมาจากภาพวาดเก่า ๆ ที่ไม่มีใครวาดต่อจนจบ',
  'และที่ลึกที่สุดของป่า มีสองจอมบอสที่ไม่ได้อยู่ฝ่ายไหนอย่างแท้จริง Inklord เจ้าแห่งหมึกโบราณ กับ Craylord เจ้าแห่งสีเทียนเพลิง ทั้งสองคือพลังดั้งเดิมของสมุดเล่มนี้ ใครควบคุมพวกมันได้ จะมีพลังพอเขียนตอนจบของสงครามนี้ด้วยมือของตัวเอง',
  'SKETCH LEGENDS จึงไม่ใช่แค่สงครามของฮีโร่ แต่คือสงครามของ "เส้น" ที่อยากมีอยู่ต่อไป กับ "หมึกมืด" ที่อยากลบทุกอย่างทิ้ง',
];
const HERO_LORE: Record<HeroKind, string[]> = {
  shield: ['Eraser Tank เคยเป็นยางลบก้อนเล็ก ๆ ที่ถูกใช้ลบคำตอบผิดซ้ำแล้วซ้ำเล่า ทุกครั้งที่มันลบอะไรออกไป มันก็สึกหรอลงไปทีละนิด แต่มันไม่เคยโกรธ เพราะมันเชื่อว่าทุกคนสมควรได้โอกาสวาดใหม่', 'เมื่อหมึกมืดเริ่มลบเพื่อนของมันหายไปทีละตัว Eraser Tank จึงยืนขวางหน้าเพื่อนเป็นคนแรก มันใช้ร่างกายที่สึกแล้วของตัวเองเป็นโล่ และสาบานว่าจะไม่ยอมให้ใครถูกลบอีก ไม่ว่าเส้นนั้นจะสำคัญแค่ไหนก็ตาม'],
  hammer: ['Clip Knight เกิดมาจากคลิปหนีบกระดาษที่หนีบเอกสารสำคัญของห้องเรียนไว้ไม่ให้หลุดหาย มันถูกสอนให้ยึดมั่น หนีบแน่น และไม่ปล่อยมือจากสิ่งที่ต้องปกป้อง', 'เมื่อสเก็ตช์แลนด์ถูกโจมตี มันจึงสวมเกราะจากคลิปหนีบและกลายเป็นอัศวินแนวหน้า ดาบของมันไม่ใช่ดาบที่คมที่สุด แต่เป็นดาบที่ไม่มีวันหลุดมือ และหัวใจของมันคือคำสัญญาว่า จะไม่มีใครในทีมถูกทิ้งไว้ข้างหลัง'],
  sword: ['Ink Samurai เคยเป็นพู่กันของจิตรกรผู้ยิ่งใหญ่ ทุกเส้นที่มันวาดเคยสวยงามและมีชีวิต แต่ในคืนที่หมึกมืดตื่นขึ้น พู่กันนี้ถูกหมึกมืดครอบงำ และมือของมันก็วาดเส้นทำลายล้างโดยที่ใจไม่ได้ต้องการ', 'หลังจากหลุดพ้นจากการควบคุม มันจึงออกเดินทางไถ่บาป ใช้หมึกที่เคยทำลายมาฟันเพื่อปกป้องแทน ทุกครั้งที่มันชักดาบ มันจะเตือนตัวเองว่า เส้นเดียวก็เปลี่ยนชะตาของภาพวาดได้'],
  assassin: ['Origami Ninja เคยเป็นกระดาษแผ่นเดียวที่ถูกพับซ้ำแล้วซ้ำเล่า จนกลายเป็นนกกระดาษที่บินได้ มันไม่มีเสียง ไม่มีเงา และไม่มีใครจำได้ว่าใครเป็นคนพับมันขึ้นมา', 'มันเรียนรู้ที่จะซ่อนตัวในรอยพับของโลก และโผล่ออกมาในจังหวะที่ศัตรูเผลอที่สุด แม้ไม่มีใครรู้ชื่อจริงของมัน แต่นินจาตัวนี้เชื่อว่า การปกป้องที่ดีที่สุดคือการที่ศัตรูไม่รู้ด้วยซ้ำว่าใครปกป้องอยู่'],
  bluemage: ['Compass Mage คือวงเวียนเก่าที่เคยวาดวงกลมสมบูรณ์แบบให้เด็ก ๆ นับพันวง มันเชื่อว่าโลกนี้มีจุดศูนย์กลาง และทุกอย่างหมุนรอบจุดนั้นด้วยเหตุผล', 'เมื่อหมึกมืดทำให้เส้นตรงบิดเบี้ยวและวงกลมแตกสลาย มันจึงใช้พลังวงเวียนเปิดประตูเวทมนตร์ ควบคุมระยะและทิศทางของสนามรบ และพยายามวาดวงกลมแห่งความหวังขึ้นมาใหม่ให้สเก็ตช์แลนด์อีกครั้ง'],
  mage: ['Highlighter Mage เคยเป็นปากกาไฮไลต์สีเหลืองที่ถูกใช้ขีดเฉพาะประโยคสำคัญ มันไม่เคยเป็นตัวเอกของสมุด แต่มันคือสิ่งที่ทำให้คนอื่นเห็นว่าอะไรสำคัญ', 'เมื่อหมึกมืดปกคลุมสเก็ตช์แลนด์จนมืดไปหมด มันจึงกลายเป็นแสงแรกที่ส่องออกมา ใช้สีสดสว่างของตัวเองเปิดเผยศัตรูที่ซ่อนตัว และเตือนเพื่อนว่า แม้ในหน้าที่มืดที่สุด ก็ยังมีประโยคสำคัญที่ต้องปกป้องอยู่'],
  archer: ['Pencil Sniper คือดินสอแท่งสุดท้ายในกล่องที่ยังแหลมอยู่ มันเคยถูกใช้วาดเส้นร่างที่แม่นยำที่สุดในห้องเรียน เส้นเดียวของมันไม่เคยพลาดเป้า', 'มันไม่ชอบการต่อสู้ระยะประชิด เพราะเชื่อว่าเส้นที่คมที่สุดควรถูกใช้ในจังหวะที่ถูกต้องที่สุด มันซ่อนตัวอยู่หลังเส้นขอบของสนามรบ และยิงเพียงนัดเดียวเพื่อเปลี่ยนผลของทั้งเกม'],
  healer: ['Ruler Tactician คือไม้บรรทัดที่เคยวัดทุกอย่างในห้องเรียน ตั้งแต่ความยาวของโต๊ะไปจนถึงระยะห่างของความฝัน มันเชื่อว่าชัยชนะไม่ได้เกิดจากพลังมากที่สุด แต่เกิดจากการวัดที่แม่นยำที่สุด', 'มันอ่านสนามรบเหมือนอ่านแผนที่ วัดระยะของศัตรู วัดจังหวะของทีม และวางกำแพงเส้นตรงเพื่อกั้นหมึกมืดไม่ให้ไหลผ่าน ทุกคำสั่งของมันมีเหตุผล และทุกเหตุผลถูกวัดมาแล้ว'],
  liquid: ['นักบุญลิควิดคือขวดน้ำยาลบคำผิดฝาแดงที่อยู่มุมโต๊ะมานานที่สุด มันเห็นทุกคำตอบที่เขียนผิด ทุกเส้นที่วาดพลาด และทุกครั้งที่เพื่อนอยากเริ่มใหม่แต่ไม่กล้า', 'เมื่อหมึกมืดเริ่มลบสเก็ตช์แลนด์ มันจึงเปิดฝาแดงออกเป็นครั้งแรก ถือแปรงป้ายของตัวเองออกมาป้ายทับรอยแตกของเพื่อนทีละรอย เพราะมันเชื่อว่า ไม่มีเส้นไหนผิดจนแก้ไม่ได้ ถ้ายังมีใครยอมป้ายให้'],
  glue: ['นักเล่นแร่กาวแท่งคือแท่งกาวฝาส้มตัวขาวที่ถูกใช้แปะงานศิลปะชิ้นแล้วชิ้นเล่า คราบกาวใสของมันติดอยู่ตามขอบกระดาษทุกแผ่นที่เคยขาดออกจากกัน', 'เมื่อสเก็ตช์แลนด์เริ่มฉีกเป็นชิ้น ๆ มันจึงหมุนฐานตัวเองให้เนื้อกาวโผล่พ้นฝาเป็นครั้งแรก เพราะมันเชื่อว่า ของที่แตกไปแล้วไม่ได้แปลว่าต้องทิ้ง ถ้ายังมีใครยอมแปะมันกลับเข้าด้วยกัน'],
  sling: ['Rubber Band Marksman เคยเป็นหนังยางเส้นเล็ก ๆ ที่ถูกดึงจนยืดสุดแล้วดีดกลับนับครั้งไม่ถ้วน มันเรียนรู้ว่ายิ่งถูกดึงแรงเท่าไหร่ มันก็ยิ่งดีดกลับแรงเท่านั้น', 'เมื่อสงครามเริ่มขึ้น มันจึงไม่กลัวแรงกดดันอีกต่อไป เพราะทุกครั้งที่ศัตรูดึงมันให้ถอย มันจะดีดกลับด้วยลูกกระสุนที่เร็วและแรงกว่าเดิม มันคือหลักฐานว่า แม้ของเล็ก ๆ ที่ใครมองข้าม ก็ยืดหยุ่นพอจะเปลี่ยนเกมได้'],
  tape: ['Scotch Tape Warden คือเทปใสที่ถูกใช้ซ่อมสมุดที่ฉีกขาดมานับครั้งไม่ถ้วน มันเห็นหน้ากระดาษแตก เห็นเพื่อนถูกฉีก และเห็นโลกที่เคยสมบูรณ์ค่อย ๆ แยกออกจากกัน', 'มันจึงสาบานว่าจะเป็นคนที่คอยแปะทุกอย่างกลับเข้าด้วยกันอีกครั้ง ใช้เทปพันเพื่อนที่บาดเจ็บ ปิดรอยแตกของสนามรบ และยืนขวางหมึกมืดไม่ให้ฉีกสเก็ตช์แลนด์ออกเป็นสองส่วน'],
  scissor: ['Scissor Assassin เคยเป็นกรรไกรของห้องศิลปะ ถูกใช้ตัดกระดาษ ตัดด้าย และตัดทุกอย่างที่ขวางทาง มันคม เร็ว และไม่เคยลังเล', 'แต่ในคืนหนึ่ง มันถูกใช้ตัดภาพวาดที่เด็กคนหนึ่งรักที่สุด ภาพนั้นขาดออกจากกันและไม่มีวันต่อกลับเหมือนเดิม ตั้งแต่นั้นมา Scissor Assassin จึงสาบานว่าจะใช้คมกรรไกรของมันตัดเฉพาะสิ่งที่ควรถูกตัดเท่านั้น นั่นคือเส้นของหมึกมืด และชะตาที่ศัตรูเขียนไว้'],
  stamp: ['Stamp Summoner คือตราประทับเก่าที่เคยประทับตราลงบนสมุดทุกเล่ม มันเชื่อว่าทุกตราที่ประทับไว้คือวิญญาณของภาพวาดที่ยังไม่หายไป', 'เมื่อสเก็ตช์แลนด์ใกล้แตกสลาย มันจึงใช้ตราประทับปลุกเงาของภาพวาดเก่า ๆ ให้ลุกขึ้นมาช่วยสู้ ภาพวาดที่เคยถูกลืมจึงกลับมามีชีวิตอีกครั้งในฐานะกองทัพเงา และตราประทับนี้คือหลักฐานว่า ไม่มีภาพวาดไหนถูกลืมไปจริง ๆ ถ้ายังมีคนจำมันได้'],
  sharpener: ['Sharpener Executioner คือกบเหลาดินสอโลหะที่อยู่ก้นกล่องดินสอมานานที่สุด มันเหลาดินสอทุกแท่งให้แหลม แต่ไม่มีใครเคยถามว่ามันอยากแหลมไปเพื่ออะไร เศษขี้ดินสอทุกชิ้นที่มันกลืนลงไปคือความทรงจำของเส้นที่เคยถูกวาด', 'เมื่อหมึกมืดเริ่มกลืนสเก็ตช์แลนด์ มันจึงอ้าปากใบมีดออกเป็นครั้งแรก ไม่ใช่เพื่อเหลาดินสออีกต่อไป แต่เพื่อลากศัตรูเข้ามางับให้จบ และยิ่งมันเขมือบเศษจากสนามรบมากเท่าไหร่ ตัวโลหะของมันก็ยิ่งหนาขึ้นเท่านั้น'],
};
/* ============================== skill upgrade system ==============================
   Lv.1: only Q Lv.1. W unlocks at hero Lv.3, E at Lv.5, R at Lv.6.
   Every hero level-up grants 1 Skill Point (kept until spent).
   Max: Q/W/E Lv.5, R Lv.3. R may only be upgraded at hero Lv.6 (Lv.1),
   Lv.11 (Lv.2) and Lv.16 (Lv.3). Locked skill = Lv.0, no damage/range/effect. */
const SKILL_UNLOCK = [1, 3, 5, 6];
const SKILL_MAX = [5, 5, 5, 3];
const SKILL_R_LEVEL_REQ = [6, 11, 16]; /* hero level needed for R Lv.1 / Lv.2 / Lv.3 */
const SKILL_KEYS = ['Q', 'W', 'E', 'R'];
function skillLevelOf(u: Unit, slot: number): number {
  if (!u.isHero) return 1;
  return u.skillLevels?.[slot] ?? (slot === 0 ? 1 : 0);
}
function skillDmgMul(u: Unit, slot: number): number {
  const lv = skillLevelOf(u, slot);
  return lv <= 0 ? 0 : 1 + (lv - 1) * 0.18;
}
function skillEffMul(u: Unit, slot: number): number {
  const lv = skillLevelOf(u, slot);
  return lv <= 0 ? 0 : 1 + (lv - 1) * 0.22;
}
function skillAoeMul(u: Unit, slot: number): number {
  const lv = skillLevelOf(u, slot);
  return lv <= 0 ? 0 : 1 + (lv - 1) * 0.07;
}
function skillRangeMul(u: Unit, slot: number): number {
  const lv = skillLevelOf(u, slot);
  return lv <= 0 ? 0 : 1 + (lv - 1) * 0.05;
}
/* Next skill level this unit is allowed to buy, or null when it cannot yet. */
function canUpgradeSkill(u: Unit, slot: number): { ok: boolean; reason: string } {
  if (!u.isHero) return { ok: false, reason: '' };
  const lv = skillLevelOf(u, slot);
  if (lv >= SKILL_MAX[slot]) return { ok: false, reason: 'สกิลเต็มแล้ว' };
  if ((u.skillPoints ?? 0) <= 0) return { ok: false, reason: 'ไม่มีแต้มสกิล' };
  if (slot === 3) {
    const need = SKILL_R_LEVEL_REQ[lv];
    if (u.level < need) return { ok: false, reason: `อัป R เป็น Lv.${lv + 1} ได้ที่ฮีโร่เลเวล ${need}` };
    return { ok: true, reason: '' };
  }
  if (lv === 0 && u.level < SKILL_UNLOCK[slot]) {
    return { ok: false, reason: `ปลดล็อกที่เลเวล ${SKILL_UNLOCK[slot]}` };
  }
  return { ok: true, reason: '' };
}
function isBotUnit(u: Unit): boolean {
  return u.isHero && !u.isPlayer && !u.isGuest && !u.isHost;
}
/* THE one castability rule, used everywhere (cast check, HUD, guest):
   a skill is usable only when it has been upgraded to Lv.1+ AND the
   hero level has reached that skill's unlock level. No separate lock
   flag exists, so nothing can go stale against the real hero level. */
function skillUsable(u: Unit, slot: number): boolean {
  if (!u.isHero) return true;
  return skillLevelOf(u, slot) > 0 && u.level >= SKILL_UNLOCK[slot];
}
/* Training only: keep skill levels in sync with the hero level.
   Any slot whose unlock level has been reached is at least Lv.1
   (free unlock), and at hero Lv.15 every skill is maxed
   (Q/W/E Lv.5, R Lv.3) with no points left over. Normal 5v5 never
   calls this — there, points from real level-ups buy every level. */
function syncTrainingSkills(u: Unit) {
  if (!u.isHero) return;
  if (!u.skillLevels) u.skillLevels = [1, 0, 0, 0];
  if (u.level >= 15) {
    u.skillLevels = [...SKILL_MAX];
    u.skillPoints = 0;
    return;
  }
  for (let slot = 0; slot < 4; slot++) {
    if (u.level >= SKILL_UNLOCK[slot] && u.skillLevels[slot] < 1) u.skillLevels[slot] = 1;
  }
}
/* Bot priority: ult the moment it becomes available, then Q, then the
   role's main skill, then the rest. */
const BOT_SKILL_PRIORITY: Record<string, number[]> = {
  shield: [3, 0, 1, 2], hammer: [3, 0, 1, 2], sword: [3, 0, 2, 1],
  assassin: [3, 0, 2, 1], bluemage: [3, 0, 1, 2], mage: [3, 0, 1, 2],
  archer: [3, 0, 2, 1], healer: [3, 0, 1, 2], liquid: [3, 0, 1, 2], glue: [3, 0, 1, 2], sling: [3, 0, 2, 1], tape: [3, 0, 1, 2],
  scissor: [3, 0, 2, 1], stamp: [3, 0, 1, 2], sharpener: [3, 0, 1, 2],
};
function autoUpgradeBot(u: Unit) {
  if (!isBotUnit(u)) return;
  const order = BOT_SKILL_PRIORITY[u.kind] || [3, 0, 1, 2];
  let guard = 0;
  while ((u.skillPoints ?? 0) > 0 && guard++ < 12) {
    const slot = order.find(s => canUpgradeSkill(u, s).ok);
    if (slot === undefined) return;
    u.skillPoints -= 1;
    if (!u.skillLevels) u.skillLevels = [1, 0, 0, 0];
    u.skillLevels[slot] += 1;
  }
}
/* Spend 1 Skill Point on one skill. Returns false + reason when not allowed.
   Never touches mana/cooldown. Callers show the floating text / ting. */
function upgradeSkill(g: G | null, u: Unit, slot: number): { ok: boolean; reason: string } {
  const check = canUpgradeSkill(u, slot);
  if (!check.ok) return check;
  u.skillPoints -= 1;
  if (!u.skillLevels) u.skillLevels = [1, 0, 0, 0];
  u.skillLevels[slot] += 1;
  if (g) {
    floatText(g, u.x, u.y - 152, `อัป ${SKILL_KEYS[slot]} เป็น Lv.${u.skillLevels[slot]}`, '#ffd60a', 22);
    burst(g, u.x, u.y - 60, '#ffd60a', 18, 200, 4);
    g.events.push('skillup');
  }
  return { ok: true, reason: '' };
}
function skillCost(u: Unit, slot: number): number {
  const base = u.isHero ? HERO_MANA[u.kind as HeroKind].costs[slot] : [40, 50, 60, 110][slot];
  if (!u.isHero) return base;
  const lv = skillLevelOf(u, slot);
  /* mana cost grows slightly with skill level, staying near the old range */
  return base + Math.max(0, lv - 1) * (slot === 3 ? 6 : 4);
}
function skillCdBase(u: Unit, slot: number): number {
  return u.isHero ? HERO_MANA[u.kind as HeroKind].cds[slot] : [5, 8, 10, 30][slot];
}
function skillCdFor(u: Unit, slot: number): number {
  const base = skillCdBase(u, slot);
  const factor = Math.max(0.5, 1 - (u.level - 1) * 0.012 - Math.min(0.4, u.cdr));
  const lv = skillLevelOf(u, slot);
  const skillFactor = Math.max(0.5, 1 - Math.max(0, lv - 1) * (slot === 3 ? 0.05 : 0.04));
  return base * factor * skillFactor;
}
/* เพชฌฆาตกบเหลา R งับล็อกตัว: ระยะงับประชิดตัวเดียว (ไม่ใช่ AoE) */
const SHARPENER_BITE_RANGE = 190;
/* manual-aim max cast range + indicator AoE radius per slot Q/W/E/R */
const SKILL_RANGE = [580, 450, 450, 650];
const SKILL_AOE_R = [80, 150, 100, 210];
function skillRangeFor(u: Unit, slot: number): number {
  /* R กบเหลางับประชิดเท่านั้น ระยะบนการ์ด/ระยะเล็งจึงเป็นระยะงับจริง */
  if (u.kind === 'sharpener' && slot === 3) return SHARPENER_BITE_RANGE;
  return Math.round(SKILL_RANGE[slot] * skillRangeMul(u, slot));
}
function skillAoeFor(u: Unit, slot: number): number {
  /* W นักบุญลิควิด บ่อลิควิดขาว: วงกว้างกว่าค่า W มาตรฐาน (150) */
  if (u.kind === 'liquid' && slot === 1) return Math.round(210 * skillAoeMul(u, slot));
  /* R นักบุญลิควิด หน้ากระดาษเปล่า: วงลิควิดขาวกว้างรอบตัว (380) */
  if (u.kind === 'liquid' && slot === 3) return Math.round(380 * skillAoeMul(u, slot));
  return Math.round(SKILL_AOE_R[slot] * skillAoeMul(u, slot));
}
/* ===== melee instant-cast skills (กดทีเดียว ไม่ต้องลากเล็ง) =====
   สกิลดาเมจระยะใกล้: กดปุ่มครั้งเดียว = ล็อกศัตรูใกล้สุดในระยะสกิล
   อัตโนมัติ หันหน้าไปทางนั้นแล้วออกสกิลทันที; ไม่มีศัตรู = ออกไปทาง
   ที่หันหน้าอยู่. สกิลระยะไกล (ยิง/โยน/เวท) คงลากเล็งเหมือนเดิม.
   R ของทุกตัวคงลากเล็ง (ไม่ได้อยู่ในรายการระยะใกล้). */
const MELEE_SKILLS: Record<string, number[]> = {
  scissor: [0, 1, 2],  /* กรรไกร: Q ฟัน / W พุ่งฟัน / E หมุนฟัน */
  shield: [0, 1, 2],   /* ยางลบ: Q ทุบ / W กระแทกพื้น / E ชนตัว */
  healer: [0, 1, 2],   /* ไม้บรรทัด: Q ฟาด / W กำแพง+ทุบ / E ฟาดวงกว้าง */
  liquid: [0, 1, 2],   /* นักบุญลิควิด: โครงสกิลซัพพอร์ตเดิมชั่วคราว */
  archer: [0, 1],      /* ดินสอ: Q แทง / W ฟันวงกว้าง */
  sword: [0, 2],       /* ปากกา(พู่กัน): Q ฟัน / E แทงพุ่ง */
  tape: [2],           /* กาว(สก๊อตเทป): E ทุบกาวระยะใกล้ */
};
const isMeleeSkill = (kind: HeroKind, slot: number) => (MELEE_SKILLS[kind] || []).includes(slot);
/* ===== สกิลโจมตีระยะไกลที่ผู้เล่นเล็งองศาเองได้ (360 องศา) =====
   เฉพาะสกิลที่ยิง/ขว้าง/ปล่อยพลังไปทิศทาง หรือวางวงสกิลที่จุดเล็ง
   (รวมสกิลพุ่งทิศทางที่เดิมเล็งได้อยู่แล้ว) ส่วนสกิลระยะใกล้ รอบตัว
   บัฟ ฮีล และซัมมอนที่ไม่ยิงไปทิศทาง ไม่อยู่ในตารางนี้ = กดใช้ทันที
   แบบเดิมเป๊ะ ตารางนี้ใช้ตัดสินวิธีเล็งเท่านั้น ไม่แตะดาเมจ/ระยะ/
   ความเร็วกระสุน/มานา/คูลดาวน์ (ตัวตัดดาเมจระยะใกล้ยังใช้
   MELEE_SKILLS ชุดเดิมใน castSkill) และบอทไม่ผ่านตารางนี้เลย */
const RANGED_AIM_SKILLS: Record<HeroKind, number[]> = {
  shield: [3],          /* R กระโดดทุบที่จุดเล็ง (Q/W/E ใกล้/รอบตัว/พุ่งชน) */
  hammer: [1, 3],       /* W พุ่งหนีบตามทิศ, R คุกคลิปที่จุดเล็ง */
  sword: [0, 1],        /* Q คลื่นหมึกยิงไกล, W พุ่งตามทิศ (R รอบตัว) */
  assassin: [0, 1],     /* Q ดาวกระจายยิงไกล, W พุ่งตามทิศ (R รอบตัว) */
  bluemage: [0, 1, 2, 3], /* Q เส้นรัศมี, W วงที่จุดเล็ง, E วาร์ปตามทิศ, R วงใหญ่ */
  mage: [0, 1, 3],      /* Q เส้นสี, W ลูกบอล, R ลำแสง (E บัฟ) */
  archer: [0, 3],       /* Q ไส้ดินสอเจาะทะลุ, R ไส้ยักษ์ (W พุ่งถอย/E บัฟ) */
  healer: [1],          /* W ตั้งกำแพงไม้บรรทัดที่จุดเล็ง+หมุนองศา (Q/E/R ฮีล) */
  liquid: [1],          /* นักบุญลิควิด: โครงเล็งซัพพอร์ตเดิมชั่วคราว */
  glue: [0, 1, 3],      /* นักเล่นแร่กาวแท่ง: โครงเล็งเมจเดิมชั่วคราว */
  sling: [0, 1, 3],     /* Q ดีดสามเส้น, W วงมัดที่จุดเล็ง, R ดีดยักษ์ (E บัฟ) */
  tape: [0, 1, 3],      /* Q แปะดึง, W พื้นเทปที่จุดเล็ง, R ม้วนเทปยักษ์ (E โล่) */
  scissor: [3],         /* R พุ่งฟันที่จุดเล็ง (Q/W/E ใกล้/พุ่ง/บัฟ) */
  stamp: [0, 2, 3],     /* Q ประทับตรา, E แท่นหมึก, R ตรายางยักษ์ (W ซัมมอน) */
  sharpener: [0],       /* Q โซ่ดึงเล็งทิศ (W เปิด-ปิดรอบตัว, E Passive, R ประชิดใกล้สุด) */
};
const isRangedAimSkill = (kind: HeroKind, slot: number) =>
  (RANGED_AIM_SKILLS[kind] || []).includes(slot);
/* รัศมีกระสุนเดิมของสกิลเล็งแต่ละสกิล (ค่าเดียวกับตอนสร้างกระสุนใน
   castQ/castSkill) ใช้วาดความกว้างแถบเส้นเล็งเท่านั้น สกิลวางวงบนพื้น
   ใช้เส้นหมึกบาง เพราะวง AoE เดิมบอกขนาดพื้นที่อยู่แล้ว */
const AIM_PROJ_RADIUS: Record<HeroKind, number[]> = {
  shield: [0, 0, 0, 18], hammer: [0, 26, 0, 18], sword: [46, 26, 0, 0],
  assassin: [10, 26, 0, 0], bluemage: [15, 18, 26, 18], mage: [18, 20, 0, 34],
  archer: [13, 0, 0, 26], healer: [0, 16, 0, 0], liquid: [0, 16, 0, 0], glue: [18, 20, 0, 34], sling: [12, 18, 0, 24],
  tape: [15, 18, 0, 36], scissor: [0, 0, 0, 18], stamp: [18, 0, 18, 18],
  sharpener: [16, 0, 0, 0],
};
const aimProjRadius = (kind: HeroKind, slot: number) =>
  AIM_PROJ_RADIUS[kind]?.[slot] ?? 14;
/* วงระยะสกิลสั้นๆ ตอนกด (flash) + จุดเล็งอัตโนมัติ */
function meleeAimFor(g: G, p: Unit, slot: number): { x: number; y: number } {
  const range = skillRangeFor(p, slot);
  const foe = nearestEnemy(g, p, range, true) || nearestEnemy(g, p, range);
  g.rings.push({ x: p.x, y: p.y, r: 8, maxR: range, life: 0, color: '#ffd60a' });
  if (foe) return { x: foe.x, y: foe.y };
  return { x: p.x + Math.cos(p.facing) * Math.min(range, 320), y: p.y + Math.sin(p.facing) * Math.min(range, 320) };
}
/* Numbers shown on a skill card for a given skill level (0 = locked). */
function skillCardStats(kind: HeroKind, slot: number, lvl: number) {
  const fake = { isHero: true, kind, level: 1, skillLevels: [0, 0, 0, 0], skillPoints: 0 } as unknown as Unit;
  fake.skillLevels[slot] = lvl;
  return {
    lvl,
    dmgPct: lvl <= 0 ? 0 : Math.round(skillDmgMul(fake, slot) * 100),
    range: lvl <= 0 ? 0 : skillRangeFor(fake, slot),
    aoe: lvl <= 0 ? 0 : skillAoeFor(fake, slot),
    effPct: lvl <= 0 ? 0 : Math.round(skillEffMul(fake, slot) * 100),
    cost: skillCost(fake, slot),
    cd: Math.round(skillCdFor(fake, slot) * 10) / 10,
  };
}

interface ItemStats { ad?: number; ap?: number; as?: number; crit?: number; hp?: number; mp?: number; manaRegen?: number; aura?: number; armor?: number; mr?: number; speed?: number; lifesteal?: number; cdr?: number; reflect?: number; critResist?: number; antiHeal?: number; antiHealDur?: number; pen?: number; magicPen?: number; pctHp?: number; magicShield?: number; shred?: number; }
interface Item { name: string; cat: string; price: number; desc: string; counter: string; icon: LucideIcon; stats: ItemStats; active?: 'teamheal' | 'cleanse'; }
/* ร้านค้าใหม่: ตัดชิ้นซ้ำ/ด้อย (ดาบไม้, หนังสือเวทขั้น1, เกราะผ้า,
   รองเท้าธรรมดา) เหลือหมวดละ 4-5 ชิ้น หาของเจอไว ไม่เลื่อนยาว.
   index สำคัญ: buildFor() อ้าง index ตรงนี้ ห้ามสลับลำดับโดยไม่แก้ buildFor */
/* ร้านค้าล็อก 48 ชิ้น: 8 สาย × สายละ 6 ชิ้น ห้ามเพิ่ม/ลด/สลับสาย
   index สำคัญ: buildFor() อ้าง index ตรงนี้ ห้ามสลับลำดับโดยไม่แก้ buildFor
   ราคา: ชิ้น 1-2 ต้นเกม (550-750) · 3-4 กลางเกม (800-950) · 5-6 เลทเกม (1000-1200) */
const ITEMS: Item[] = [
  /* 0-5 โจมตี (ดาเมจ) */
  { name: 'ดาบเหล็ก', cat: 'โจมตี', price: 600, desc: '+28 พลังโจมตี', counter: 'ดาเมจต้นเกมคุ้มสุด', icon: Sword, stats: { ad: 28 } },
  { name: 'ดาบเจาะเกราะ', cat: 'โจมตี', price: 700, desc: '+22 AD, เจาะเกราะกายภาพ 20%', counter: 'เจาะเกราะต้นเกม', icon: Sword, stats: { ad: 22, pen: 0.2 } },
  { name: 'กริชคริติคอล', cat: 'โจมตี', price: 850, desc: '+25% โอกาสคริ, +20 AD', counter: 'ระเบิดตัวบาง', icon: Zap, stats: { crit: 0.25, ad: 20 } },
  { name: 'เขี้ยวดูดเลือด', cat: 'โจมตี', price: 900, desc: '+25 AD, ดูดเลือด 15%', counter: 'ยืนสู้ได้นานขึ้น', icon: Droplets, stats: { ad: 25, lifesteal: 0.15 } },
  { name: 'ธนูเร็ว', cat: 'โจมตี', price: 1050, desc: '+40% ความเร็วโจมตี, +20 AD', counter: 'แครี่ตีเร็วเลทเกม', icon: Wind, stats: { as: 0.4, ad: 20 } },
  { name: 'ดาบดูดเลือดใหญ่', cat: 'โจมตี', price: 1150, desc: '+40 AD, ดูดเลือด 22%', counter: 'ดาเมจ+ยืนสู้เลทเกม', icon: Droplets, stats: { ad: 40, lifesteal: 0.22 } },
  /* 6-11 เวท */
  { name: 'หนังสือเวทขั้น 2', cat: 'เวท', price: 600, desc: '+35 พลังเวท, +100 มานา', counter: 'เวทต้นเกม', icon: Sparkles, stats: { ap: 35, mp: 100 } },
  { name: 'คทาเจาะเวท', cat: 'เวท', price: 700, desc: '+30 AP, เจาะต้านเวท 20%', counter: 'เจาะต้านเวทต้นเกม', icon: Gem, stats: { ap: 30, magicPen: 0.2 } },
  { name: 'ลูกแก้วเวท', cat: 'เวท', price: 850, desc: '+55 พลังเวท', counter: 'สกิลเมจแรงขึ้น', icon: Gem, stats: { ap: 55 } },
  { name: 'หมวกเวท', cat: 'เวท', price: 900, desc: '+40 AP, ลดคูลดาวน์ 15%, +120 มานา', counter: 'ใช้สกิลถี่ขึ้น', icon: Hourglass, stats: { ap: 40, cdr: 0.15, mp: 120 } },
  { name: 'คทาไฟ', cat: 'เวท', price: 1100, desc: '+80 พลังเวท', counter: 'เบิร์สต์เลทเกม', icon: Sparkles, stats: { ap: 80 } },
  { name: 'คทาดูดมานา', cat: 'เวท', price: 1050, desc: '+50 AP, +200 มานา, ฟื้นมานา +4/วิ', counter: 'เมจยืนเลนต่อเนื่อง', icon: Waves, stats: { ap: 50, mp: 200, manaRegen: 4 } },
  /* 12-17 แทงค์ */
  { name: 'เกราะเหล็ก', cat: 'แทงค์', price: 600, desc: '+55 เกราะ', counter: 'เกราะพื้นฐานคุ้มสุด', icon: Shield, stats: { armor: 55 } },
  { name: 'โล่สะท้อน', cat: 'แทงค์', price: 700, desc: '+30 เกราะ, สะท้อนดาเมจกายภาพ 12%', counter: 'สะท้อนต้นเกม', icon: ShieldHalf, stats: { armor: 30, reflect: 0.12 } },
  { name: 'หมวกเกราะ', cat: 'แทงค์', price: 850, desc: '+35 เกราะ, +25 ต้านเวท, +150 เลือด', counter: 'กันเวท+กายภาพกลางเกม', icon: Shield, stats: { armor: 35, mr: 25, hp: 150 } },
  { name: 'เกราะหนาม', cat: 'แทงค์', price: 950, desc: '+55 เกราะ, สะท้อนดาเมจกายภาพ 18%', counter: 'แก้ทางแครี่ตีเร็ว', icon: ShieldHalf, stats: { armor: 55, reflect: 0.18 } },
  { name: 'รองเท้าเกราะ', cat: 'แทงค์', price: 1050, desc: '+35 ความเร็ว, +45 เกราะ, +200 เลือด', counter: 'แทงค์เดินไวถึก', icon: Footprints, stats: { speed: 35, armor: 45, hp: 200 } },
  { name: 'โล่เลือด', cat: 'แทงค์', price: 1150, desc: '+650 เลือด, +25 เกราะ', counter: 'ยืนแนวหน้าเลทเกม', icon: Heart, stats: { hp: 650, armor: 25 } },
  /* 18-23 ซัพพอร์ต */
  { name: 'สมุดฮีลทีม', cat: 'ซัพพอร์ต', price: 650, desc: '+150 เลือด, +200 มานา · กดใช้: ฮีลเพื่อนรอบตัว (CD 60 วิ)', counter: 'ซัพพอร์ตช่วยทีมฉุกเฉิน', icon: HeartPulse, stats: { hp: 150, mp: 200, manaRegen: 2 }, active: 'teamheal' },
  { name: 'สร้อยฮีล', cat: 'ซัพพอร์ต', price: 700, desc: '+180 เลือด, ออร่าฮีล+ฟื้นมานาเพื่อนใกล้ตัว', counter: 'ซัพพอร์ตยืนกลางทีม', icon: Radio, stats: { hp: 180, aura: 1 } },
  { name: 'นาฬิกาลดคูลดาวน์', cat: 'ซัพพอร์ต', price: 850, desc: '+200 มานา, ฟื้นมานา +2/วิ, ลดคูลดาวน์ 15%', counter: 'ฮีล/โล่ถี่ขึ้น', icon: Hourglass, stats: { mp: 200, manaRegen: 2, cdr: 0.15 } },
  { name: 'ธงเพิ่มดาเมจทีม', cat: 'ซัพพอร์ต', price: 900, desc: '+15 AD, ออร่าช่วยเพื่อนใกล้ตัว', counter: 'บัฟทีมไฟต์', icon: Radio, stats: { ad: 15, aura: 1 } },
  { name: 'วงแหวนมานาทีม', cat: 'ซัพพอร์ต', price: 1050, desc: '+250 มานา, ฟื้นมานา +3/วิ, ออร่าฟื้นมานาเพื่อน', counter: 'ทีมใช้สกิลต่อเนื่อง', icon: Waves, stats: { mp: 250, manaRegen: 3, aura: 1 } },
  { name: 'หนังสือประสบการณ์ทีม', cat: 'ซัพพอร์ต', price: 1100, desc: '+250 เลือด, +150 มานา, ลดคูลดาวน์ 10%, ออร่าช่วยทีม', counter: 'ซัพพอร์ตเลทเกมครบเครื่อง', icon: Heart, stats: { hp: 250, mp: 150, cdr: 0.1, aura: 1 } },
  /* 24-29 รองเท้า (ทุกคู่มีเอฟเฟกต์ ไม่มีรองเท้าเปล่า) */
  { name: 'รองเท้าลมกรด', cat: 'รองเท้า', price: 550, desc: '+45 ความเร็วเคลื่อนที่', counter: 'ไล่เก็บ/หนีแก๊ง', icon: Footprints, stats: { speed: 45 } },
  { name: 'รองเท้าเร็ว', cat: 'รองเท้า', price: 600, desc: '+50 ความเร็วเคลื่อนที่', counter: 'เดินไวสุด', icon: Wind, stats: { speed: 50 } },
  { name: 'รองเท้าเกราะ', cat: 'รองเท้า', price: 850, desc: '+35 ความเร็ว, +40 เกราะ', counter: 'แทงค์/ไฟต์เตอร์', icon: Footprints, stats: { speed: 35, armor: 40 } },
  { name: 'รองเท้าต้านเวท', cat: 'รองเท้า', price: 900, desc: '+35 ความเร็ว, +40 ต้านเวท', counter: 'กันเวทเดินไว', icon: Footprints, stats: { speed: 35, mr: 40 } },
  { name: 'รองเท้าดูดเลือด', cat: 'รองเท้า', price: 1050, desc: '+40 ความเร็ว, ดูดเลือด 10%', counter: 'แครี่เดินไวยืนสู้', icon: Droplets, stats: { speed: 40, lifesteal: 0.1 } },
  { name: 'รองเท้าลดคูลดาวน์', cat: 'รองเท้า', price: 1100, desc: '+40 ความเร็ว, ลดคูลดาวน์ 15%', counter: 'เมจ/ซัพพอร์ตเดินไวสกิลถี่', icon: Hourglass, stats: { speed: 40, cdr: 0.15 } },
  /* 30-35 แก้เวท */
  { name: 'ผ้าคลุมกันเวท', cat: 'แก้เวท', price: 650, desc: '+45 ต้านเวท, +150 เลือด · กดใช้: ล้างดีบัฟตัวเอง (CD 75 วิ)', counter: 'แก้เวทต้นเกม + ล้างสตั๊น/สโลว์', icon: Shirt, stats: { mr: 45, hp: 150 }, active: 'cleanse' },
  { name: 'โล่กันเวท', cat: 'แก้เวท', price: 700, desc: '+50 ต้านเวท, +180 เลือด', counter: 'กันเวทพื้นฐาน', icon: Shield, stats: { mr: 50, hp: 180 } },
  { name: 'หมวกกันเวท', cat: 'แก้เวท', price: 850, desc: '+60 ต้านเวท, +200 เลือด', counter: 'แก้ทางเมจกลางเกม', icon: Shield, stats: { mr: 60, hp: 200 } },
  { name: 'สร้อยกันเวท', cat: 'แก้เวท', price: 900, desc: '+55 ต้านเวท, +150 มานา, ฟื้นมานา +2/วิ', counter: 'เมจแทงค์กันเวท', icon: Gem, stats: { mr: 55, mp: 150, manaRegen: 2 } },
  { name: 'เกราะกันเวท', cat: 'แก้เวท', price: 1100, desc: '+70 ต้านเวท, +350 เลือด, โล่ดูดเวท 200 ทุก 12 วิ', counter: 'แก้ทางเมจเบิร์สต์เลทเกม', icon: HeartPulse, stats: { mr: 70, hp: 350, magicShield: 200 } },
  { name: 'รองเท้ากันเวท', cat: 'แก้เวท', price: 1050, desc: '+35 ความเร็ว, +65 ต้านเวท, +200 เลือด', counter: 'กันเวทเดินไวเลทเกม', icon: Footprints, stats: { speed: 35, mr: 65, hp: 200 } },
  /* 36-41 แก้ฮีล */
  { name: 'มีดตัดฮีล', cat: 'แก้ฮีล', price: 600, desc: '+20 AD, โจมตีลดการฮีลศัตรู 50% นาน 3 วิ', counter: 'แก้ฮีลต้นเกม', icon: Axe, stats: { ad: 20, antiHeal: 1 } },
  { name: 'คทาตัดฮีล', cat: 'แก้ฮีล', price: 700, desc: '+30 AP, โจมตีลดการฮีลศัตรู 50% นาน 3 วิ', counter: 'เมจแก้ฮีลต้นเกม', icon: Sparkles, stats: { ap: 30, antiHeal: 1 } },
  { name: 'ธนูตัดฮีล', cat: 'แก้ฮีล', price: 850, desc: '+15 AD, +15% ตีเร็ว, โจมตีลดการฮีลศัตรู 50% นาน 3 วิ', counter: 'แครี่แก้ฮีลกลางเกม', icon: Wind, stats: { ad: 15, as: 0.15, antiHeal: 1 } },
  { name: 'ดาบตัดฮีล', cat: 'แก้ฮีล', price: 900, desc: '+30 AD, โจมตีลดการฮีลศัตรู 50% นาน 4 วิ', counter: 'แก้ทางฮีลเลอร์/ดูดเลือด', icon: Axe, stats: { ad: 30, antiHeal: 1, antiHealDur: 4 } },
  { name: 'เข็มตัดฮีล', cat: 'แก้ฮีล', price: 1050, desc: '+20 AD, +25% ตีเร็ว, โจมตีลดการฮีลศัตรู 50% นาน 3 วิ', counter: 'แครี่แก้ฮีลตีเร็วเลทเกม', icon: Zap, stats: { ad: 20, as: 0.25, antiHeal: 1 } },
  { name: 'หอกตัดฮีล', cat: 'แก้ฮีล', price: 1100, desc: '+35 AD, เจาะเกราะ 15%, โจมตีลดการฮีลศัตรู 50% นาน 3 วิ', counter: 'แก้ฮีล+เจาะเกราะเลทเกม', icon: Sword, stats: { ad: 35, pen: 0.15, antiHeal: 1 } },
  /* 42-47 แก้แทงค์ */
  { name: 'ค้อนทุบเกราะ', cat: 'แก้แทงค์', price: 600, desc: '+20 AD, ตีแล้วลดเกราะศัตรู 15% (ซ้อนได้ 3 ครั้ง)', counter: 'ทุบเกราะต้นเกม', icon: Hammer, stats: { ad: 20, shred: 0.15 } },
  { name: 'ดาบทุบเกราะ', cat: 'แก้แทงค์', price: 700, desc: '+25 AD, ตีแล้วลดเกราะศัตรู 15% (ซ้อนได้ 3 ครั้ง)', counter: 'ทุบเกราะต้นเกม', icon: Sword, stats: { ad: 25, shred: 0.15 } },
  { name: 'คทาทุบเกราะ', cat: 'แก้แทงค์', price: 850, desc: '+40 AP, ตีแล้วลดต้านเวทศัตรู 15% (ซ้อนได้ 3 ครั้ง)', counter: 'เมจทุบต้านเวทกลางเกม', icon: Sparkles, stats: { ap: 40, shred: 0.15 } },
  { name: 'ธนูทุบเกราะ', cat: 'แก้แทงค์', price: 900, desc: '+20 AD, +15% ตีเร็ว, ตีแล้วลดเกราะศัตรู 15% (ซ้อน 3 ครั้ง)', counter: 'แครี่ทุบเกราะกลางเกม', icon: Wind, stats: { ad: 20, as: 0.15, shred: 0.15 } },
  { name: 'หอกทุบเกราะ', cat: 'แก้แทงค์', price: 1050, desc: '+30 AD, เจาะเกราะ 20%, ตีแล้วลดเกราะศัตรู 15% (ซ้อน 3 ครั้ง)', counter: 'เจาะ+ทุบเกราะเลทเกม', icon: Sword, stats: { ad: 30, pen: 0.2, shred: 0.15 } },
  { name: 'ขวานทุบเกราะ', cat: 'แก้แทงค์', price: 1150, desc: '+40 AD, ตีแล้วลดเกราะศัตรู 15% (ซ้อน 3 ครั้ง), โจมตีแรงขึ้น 3% เลือดปัจจุบันศัตรู', counter: 'แก้ทางแทงค์เลือดเยอะเลทเกม', icon: Axe, stats: { ad: 40, shred: 0.15, pctHp: 0.03 } },
  /* 48-53 ป่า-ฟาร์ม: ของพื้นฐานสำหรับสายฟาร์มป่า ใช้สเตตัสเดิมทั้งหมด
     (ไม่มีสเตตัสใหม่) จึงทำงานกับระบบซื้อ/คำนวณสเตตัสเดิมได้ทันที */
  { name: 'มีดฟาร์มป่า', cat: 'ป่า', price: 550, desc: '+20 AD, +10% ความเร็วโจมตี', counter: 'ฟาร์มครีปป่าไวต้นเกม', icon: Sword, stats: { ad: 20, as: 0.1 } },
  { name: 'ขวานฟาร์มป่า', cat: 'ป่า', price: 700, desc: '+25 AD, ดูดเลือด 8%', counter: 'ฟาร์มป่าต่อเนื่องไม่ต้องกลับบ้าน', icon: Axe, stats: { ad: 25, lifesteal: 0.08 } },
  { name: 'คทาฟาร์มป่า', cat: 'ป่า', price: 750, desc: '+30 AP, ฟื้นมานา +2/วิ', counter: 'สายเวทฟาร์มป่า ใช้สกิลต่อเนื่อง', icon: Sparkles, stats: { ap: 30, manaRegen: 2 } },
  { name: 'รองเท้าฟาร์มป่า', cat: 'ป่า', price: 850, desc: '+45 ความเร็วเคลื่อนที่, +100 เลือด', counter: 'เดินฟาร์มข้ามป่าไว แก๊งก์ทัน', icon: Footprints, stats: { speed: 45, hp: 100 } },
  { name: 'เกราะฟาร์มป่า', cat: 'ป่า', price: 950, desc: '+250 เลือด, +20 เกราะ', counter: 'แทงค์ฟาร์มป่า ยืนรับครีปป่าได้นาน', icon: Shield, stats: { hp: 250, armor: 20 } },
  { name: 'มีดฟาร์มทอง', cat: 'ป่า', price: 1100, desc: '+35 AD, +15% ความเร็วโจมตี, ดูดเลือด 10%', counter: 'ฟาร์มป่าเลทเกม ไว+ยืนสู้ได้นาน', icon: Gem, stats: { ad: 35, as: 0.15, lifesteal: 0.1 } },
];
/* แท็บร้านค้าแบบ Mobile Legends: แนะนำ (ตามฮีโร่ที่เล่นอยู่) /
   ทั้งหมด / โจมตี / เวท / ป้องกัน / เคลื่อนที่ / ป่า-ฟาร์ม.
   ไอเทมเดิมทุกชิ้นยังอยู่ครบ แค่จัดกลุ่มใหม่: ป้องกัน = แทงค์+แก้เวท,
   เคลื่อนที่ = รองเท้า, ป่า-ฟาร์ม = ไอเทมหมวดป่า */
const ITEM_CATS = ['แนะนำ', 'ทั้งหมด', 'โจมตี', 'เวท', 'ป้องกัน', 'เคลื่อนที่', 'ป่า-ฟาร์ม'];
const SHOP_TAB_CATS: Record<string, string[]> = {
  'โจมตี': ['โจมตี'], 'เวท': ['เวท'],
  'ป้องกัน': ['แทงค์', 'แก้เวท'], 'เคลื่อนที่': ['รองเท้า'], 'ป่า-ฟาร์ม': ['ป่า'],
};
const shopTabCount = (tab: string): number =>
  tab === 'แนะนำ' ? 6 : tab === 'ทั้งหมด' ? ITEMS.length
    : ITEMS.filter(it => (SHOP_TAB_CATS[tab] ?? [tab]).includes(it.cat)).length;
/* display label -> item.cat value used by the filter (legacy name, kept) */
const SHOP_CAT_ITEM: Record<string, string> = { 'โจมตี': 'โจมตี' };
/* ===== เซ็ตแนะนำการออกของ 6 ชิ้นต่อฮีโร่ (อ้าง index ITEMS เดิมเท่านั้น)
   ลำดับ = ลำดับการออกของ 1-6, reason = เหตุผลสั้นๆ 1 บรรทัดต่อชิ้น
   ใช้คลาส/สายของฮีโร่ 12 ตัวที่มีอยู่แล้ว ไม่สร้างฮีโร่ใหม่ */
interface RecommendedStep { item: number; reason: string; }
const RECOMMENDED_BUILDS: Record<HeroKind, RecommendedStep[]> = {
  sword: [
    { item: 0, reason: 'ดาเมจต้นเกมราคาถูก ฟันแรงตั้งแต่เลน' },
    { item: 3, reason: 'ดูดเลือดยืนแลกได้นาน ไม่ต้องกลับบ้านบ่อย' },
    { item: 42, reason: 'ทุบเกราะศัตรูให้ฟันเข้าเนื้อ' },
    { item: 24, reason: 'วิ่งไวไล่เก็บและหนีแก๊งก์' },
    { item: 5, reason: 'ดาเมจ+ดูดเลือดเลทเกม ยืนสู้ยาว' },
    { item: 17, reason: 'เลือดก้อนใหญ่กันตายตอนเปิดไฟต์' },
  ],
  archer: [
    { item: 2, reason: 'คริติคอลตั้งแต่ต้นเกม ยิงตัวบางแตกไว' },
    { item: 4, reason: 'ตีเร็วสะสมดาเมจเลทเกม' },
    { item: 25, reason: 'รองเท้าวิ่งไวสุด รักษาระยะยิง' },
    { item: 47, reason: 'เจาะ+ทุบเกราะ ยิงแทงค์เข้า' },
    { item: 5, reason: 'ดูดเลือดยืนยิงในไฟต์ได้นาน' },
    { item: 41, reason: 'ตัดฮีลศัตรูไม่ให้ฟื้นเลือดหนี' },
  ],
  bluemage: [
    { item: 6, reason: 'พลังเวท+มานาต้นเกม ใช้สกิลต่อเนื่อง' },
    { item: 29, reason: 'รองเท้าลดคูลดาวน์ สกิลวนไว' },
    { item: 7, reason: 'เจาะต้านเวท สกิลเข้าเนื้อ' },
    { item: 10, reason: 'ลดคูลดาวน์+มานา วางวงเวทถี่' },
    { item: 11, reason: 'มานาเยอะยืนเลน/ไฟต์ไม่หมด' },
    { item: 9, reason: 'พลังเวทก้อนใหญ่ เบิร์สต์ปิดไฟต์' },
  ],
  mage: [
    { item: 6, reason: 'พลังเวท+มานาต้นเกม ใช้สกิลต่อเนื่อง' },
    { item: 7, reason: 'เจาะต้านเวท สกิลเผาเข้าเนื้อ' },
    { item: 29, reason: 'รองเท้าลดคูลดาวน์ สกิลวนไว' },
    { item: 10, reason: 'ลดคูลดาวน์+มานา ขีดเส้นถี่' },
    { item: 9, reason: 'พลังเวทก้อนใหญ่ เบิร์สต์ปิดไฟต์' },
    { item: 11, reason: 'มานาเยอะยืนไฟต์ไม่หมด' },
  ],
  glue: [
    { item: 6, reason: 'พลังเวท+มานาต้นเกม ใช้สกิลต่อเนื่อง' },
    { item: 7, reason: 'เจาะต้านเวท สกิลกาวเข้าเนื้อ' },
    { item: 29, reason: 'รองเท้าลดคูลดาวน์ สกิลวนไว' },
    { item: 10, reason: 'ลดคูลดาวน์+มานา ป้ายกาวถี่' },
    { item: 9, reason: 'พลังเวทก้อนใหญ่ เบิร์สต์ปิดไฟต์' },
    { item: 11, reason: 'มานาเยอะยืนไฟต์ไม่หมด' },
  ],
  assassin: [
    { item: 0, reason: 'ดาเมจต้นเกม ฟาร์มและแก๊งก์ไว' },
    { item: 2, reason: 'คริติคอลเบิร์สต์ตัวบางในชุดเดียว' },
    { item: 24, reason: 'วิ่งไวสุด เข้า-ออกไฟต์เร็ว' },
    { item: 42, reason: 'ทุบเกราะให้เบิร์สต์เข้าเนื้อ' },
    { item: 47, reason: 'เจาะเกราะเลทเกม ล้วงแทงค์ได้' },
    { item: 3, reason: 'ดูดเลือดฟื้นตัวหลังล้วงสำเร็จ' },
  ],
  scissor: [
    { item: 0, reason: 'ดาเมจต้นเกม ฟันกรรไกรแรง' },
    { item: 2, reason: 'คริติคอลเบิร์สต์เลือดต่ำ' },
    { item: 42, reason: 'ทุบเกราะให้กรรไกรตัดเข้าเนื้อ' },
    { item: 3, reason: 'ดูดเลือดยืนแลกหลังฟัน' },
    { item: 25, reason: 'รองเท้าวิ่งไว ไล่เก็บตัวบาง' },
    { item: 5, reason: 'ดาเมจ+ดูดเลือดเลทเกม' },
  ],
  healer: [
    { item: 18, reason: 'สมุดฮีลทีม กดช่วยเพื่อนฉุกเฉิน' },
    { item: 20, reason: 'ลดคูลดาวน์ ฮีล/โล่ถี่ขึ้น' },
    { item: 29, reason: 'รองเท้าลดคูลดาวน์ วิ่งตามทีมทัน' },
    { item: 6, reason: 'พลังเวทเพิ่มแรงฮีล' },
    { item: 11, reason: 'มานาเยอะ ฮีลต่อเนื่องไม่หมด' },
    { item: 23, reason: 'ของทีมครบเครื่อง เลือด+มานา+ลดคูลดาวน์' },
  ],
  liquid: [
    { item: 18, reason: 'สมุดฮีลทีม กดช่วยเพื่อนฉุกเฉิน' },
    { item: 20, reason: 'ลดคูลดาวน์ ฮีล/โล่ถี่ขึ้น' },
    { item: 29, reason: 'รองเท้าลดคูลดาวน์ วิ่งตามทีมทัน' },
    { item: 6, reason: 'พลังเวทเพิ่มแรงฮีล' },
    { item: 11, reason: 'มานาเยอะ ฮีลต่อเนื่องไม่หมด' },
    { item: 23, reason: 'ของทีมครบเครื่อง เลือด+มานา+ลดคูลดาวน์' },
  ],
  shield: [
    { item: 12, reason: 'เกราะต้นเกม ยืนชนแนวหน้า' },
    { item: 30, reason: 'กันเวท+ล้างดีบัฟ กันโดนเวทชุดเดียว' },
    { item: 26, reason: 'รองเท้าเกราะ เดินไว+ถึก' },
    { item: 14, reason: 'เกราะ+ต้านเวท+เลือด กันครบ' },
    { item: 15, reason: 'สะท้อนดาเมจ แก้ทางแครี่ตีเร็ว' },
    { item: 17, reason: 'เลือดก้อนใหญ่สุด ยืนรับดาเมจเลทเกม' },
  ],
  hammer: [
    { item: 12, reason: 'เกราะต้นเกม ยืนชน' },
    { item: 0, reason: 'ดาเมจต้นเกม ฟันแรงขึ้น' },
    { item: 26, reason: 'รองเท้าเกราะ เดินไว+ถึก' },
    { item: 15, reason: 'สะท้อนดาเมจตอนยืนชน' },
    { item: 42, reason: 'ทุบเกราะให้ทีมตีเข้า' },
    { item: 17, reason: 'เลือดก้อนใหญ่ กันตายเลทเกม' },
  ],
  sling: [
    { item: 2, reason: 'คริติคอลต้นเกม ดีดแรง' },
    { item: 4, reason: 'ตีเร็วดีดต่อเนื่อง' },
    { item: 25, reason: 'รองเท้าวิ่งไวสุด รักษาระยะ' },
    { item: 3, reason: 'ดูดเลือดยืนดีดในไฟต์' },
    { item: 47, reason: 'เจาะ+ทุบเกราะ ดีดแทงค์เข้า' },
    { item: 5, reason: 'ดาเมจ+ดูดเลือดเลทเกม' },
  ],
  tape: [
    { item: 12, reason: 'เกราะต้นเกม ยืนหน้าแปะดึง' },
    { item: 18, reason: 'สมุดฮีลทีม ช่วยเพื่อนรอบตัว' },
    { item: 26, reason: 'รองเท้าเกราะ เดินไว+ถึก' },
    { item: 30, reason: 'กันเวท+ล้างดีบัฟ ไม่โดนล็อกตาย' },
    { item: 21, reason: 'ธงเพิ่มดาเมจทีม บัฟเพื่อนใกล้ตัว' },
    { item: 23, reason: 'ของทีมครบเครื่อง เลือด+มานา+ลดคูลดาวน์' },
  ],
  stamp: [
    { item: 6, reason: 'พลังเวทต้นเกม สมุน+สกิลแรง' },
    { item: 10, reason: 'ลดคูลดาวน์ เสกสมุนถี่' },
    { item: 29, reason: 'รองเท้าลดคูลดาวน์ เดินวางแท่นทัน' },
    { item: 7, reason: 'เจาะต้านเวท ตราเข้าเนื้อ' },
    { item: 11, reason: 'มานาเยอะ เสกสมุนต่อเนื่อง' },
    { item: 9, reason: 'พลังเวทก้อนใหญ่ เบิร์สต์ปิดไฟต์' },
  ],
};
const recommendedBuildFor = (kind: HeroKind): RecommendedStep[] => RECOMMENDED_BUILDS[kind] ?? RECOMMENDED_BUILDS.sword;

/* ============================== entities ============================== */
interface Unit {
  id: number; team: Team; kind: Kind; spr: string; name: string; isPlayer: boolean; isHero: boolean;
  isGuest?: boolean; isHost?: boolean; tx?: number; ty?: number;
  /* guest-only interpolation target: latest host snapshot position for
     every unit that is not the local player. applySnapshot writes ONLY
     targetX/targetY (never x/y); clientTick lerps x/y toward it. */
  targetX?: number; targetY?: number;
  slotIdx?: number; playerName?: string; guestKey?: string;
  lane: number; role: string;
  x: number; y: number; radius: number; drawH: number;
  hp: number; maxHp: number; mp: number; maxMp: number; level: number; xp: number;
  dmg: number; range: number; speed: number; atkSpeed: number; atkTimer: number; atkAnim: number;
  facing: number; faceDir: 1 | -1;
  /* walk-cycle animation state: advances only from real displacement */
  walkCycle: number; moveBlend: number; curSpeed: number; prevX: number; prevY: number; moving: boolean;
  flash: number; shield: number; shieldT: number; grievousT: number; slowT: number;
  rootT: number; stunT: number; atkBuffT: number; evadeT: number; blindT: number; reflectT: number; rangeBuffT: number; baseRange: number; lifestealBuffT: number; stickyT: number;
  dead: boolean; respawn: number; retreating: boolean; specialT: number; lastHitByPlayer: number;
  lastHitById: number; lastHitT: number; /* assist tracking, same rule for player and bots */
  gold: number; kills: number; deaths: number; assists: number;
  cds: number[]; items: number[]; dashT: number; dashVx: number; dashVy: number; dashDmg: boolean;
  armor: number; mr: number; ap: number; crit: number; lifesteal: number; cdr: number;
  reflect: number; critResist: number; antiHeal: boolean; antiHealDur: number; pen: number; magicPen: number; pctHp: number;
  shred: number; /* ค้อนทุบเกราะ: ลดเกราะ/ต้านเวทศัตรูต่อฮิต */
  shredN: number; shredT: number; /* ดีบัฟทุบเกราะบนตัวเป้าหมาย (ซ้อน 3 ครั้ง) */
  actCd: number; /* คูลดาวน์สกิลกดใช้ของไอเทม (สมุดฮีลทีม/ผ้าคลุมกันเวท) */
  magicShieldAmt: number; magicShieldT: number;
  manaRegen: number; /* units/second, applied as mp += manaRegen * dt */
  aura: number; /* support aura items owned */
  aiBuyT: number; campIdx: number; homeX: number; homeY: number; campId: number;
  /* per-bot AI brain: every bot owns its state / target / moveTarget /
     think timer / seed / preferred side. These are created fresh per
     unit in makeUnit() and never shared with the player or other bots,
     so no bot can copy the player's input, direction or stop timing. */
  aiState: string; aiTargetId: number; aiMoveX: number; aiMoveY: number;
  aiThinkT: number; aiSeed: number; aiSide: number;
  aiSpeedMul: number; /* bot-difficulty move-speed factor (1 = normal) */
  /* skill upgrade: Q Lv.1 at start, W/E/R locked until hero Lv.3/5/6 */
  skillLevels: number[]; skillPoints: number;
  /* training-only behaviour tag; undefined in normal 5v5 */
  trainMode?: 'dummy' | 'wander' | 'attack' | 'skill' | 'ally' | 'minion';
  /* scissor E sharpened blade / stamp Q armour-shred mark / ink summons */
  bladeT: number; bladeNext: boolean; stampMarkT: number;
  ownerId: number; summonT: number; summonBig: boolean;
  /* Recall / Flash spell state (per unit, never shared) */
  recallT: number; recallCd: number; flashCd: number;
  /* บัฟทีม INKLORD: วินาทีที่เหลือ (0 = ไม่มี) ได้ทั้งทีมเมื่อสังหาร INKLORD */
  inklordBuffT: number;
  /* jungle buffs: blue = INKWELL WARDEN (mana regen), red = EMBER STAMP BRUTE (+dmg/burn) */
  blueBuffT: number; redBuffT: number;
  /* epic boss identity: 'inklord' | 'craylord' (kind 'boss' only) */
  bossKind?: 'inklord' | 'craylord'; pitX: number; pitY: number;
  /* boss AoE skills: per-skill cooldowns, rotation, cast label, enrage */
  bossCds: number[]; bossGapT: number; bossNextIdx: number;
  bossCastName: string; bossCastT: number; bossSpawnT: number; bossEnraged: boolean;
  dmgTakenFrom: Record<number, number>;
  /* boss-skill debuffs: 30% ink slow / wax burn DoT */
  inkSlowT: number; burnT: number; burnDps: number; burnTickT: number;
  /* พุ่มหญ้าล่องหน: พุ่มที่ยืนอยู่ (-1 = นอกพุ่ม), เวลาเปิดตัวหลังโจมตี/
     โดนสกิล/Flash (1.5 วิ), และสถานะ AI ใช้พุ่มของบอทแต่ละตัว */
  bushId: number; bushRevealT: number;
  bushTime: number; /* เวลาติดกันที่บอทตัวนี้ยืนอยู่ในพุ่ม (ห้ามเกิน 5 วิ) */
  reactT: number; /* ดีเลย์ตอบสนองของบอทเมือเจอฮีโร่ศัตรูเป้าหมายใหม่ (ตามระดับ) */
  bushWaitT: number; bushCdT: number; bushTarget: number;
  /* จอมเวทตรายางสั่งคริปตีป้อม: คริปวิ่งไปป้อมเป้าหมาย + ดาเมจใส่ป้อมแรงขึ้น */
  towerBuffT?: number; towerTargetId?: number;
  /* เพชฌฆาตกบเหลา: W เปิดอยู่/จังหวะติ๊ก, เศษสะสม+MaxHP ที่ได้จาก E,
     และสถานะโดน R งับ (DoT + ฮีลผู้ร่าย) บนตัวเป้าหมาย */
  dustOn?: boolean; dustTickT?: number; shards?: number; shardHp?: number;
  biteT?: number; biteDps?: number; biteSrcId?: number; biteTickT?: number;
  atkDownT?: number; /* W นักบุญลิควิด บ่อลิควิดขาว: พลังโจมตี -30% ขณะยืนในวง */
  /* นักบุญลิควิด E ป้ายลบความเสียหาย: ดาเมจล่าสุดที่ตัวนี้โดนจริง
     (เฉพาะฮิตที่มีความหมาย >=12 กัน DoT ติ๊กเล็กๆ กลบฮิตใหญ่) + เวลาโดน
     E ใช้ฮีลคืนเท่านี้ แล้วล้างเป็น 0 — ไม่มีข้อมูล = ฮีลคงที่ตามเลเวล */
  lastDmgAmt?: number; lastDmgAt?: number;
  /* A* path อ้อมกำแพงหินของตัวนี้เอง (cache ต่อตัว ไม่แชร์กับใคร) */
  pathPts?: [number, number][]; pathI?: number;
  pathTx?: number; pathTy?: number; pathT?: number;
}
interface Proj { x: number; y: number; vx: number; vy: number; team: Team; srcId: number; dmg: number; kind: string; color: string; radius: number; pierce: boolean; life: number; maxLife: number; targetId: number; explode: number; dtype: 'phys' | 'magic'; hitIds: Set<number>; bounces?: number; pull?: boolean; stunRoll?: boolean; skill?: boolean; targetX?: number; targetY?: number; }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; color: string; size: number; grav: number; }
interface FloatText { x: number; y: number; vy: number; life: number; text: string; color: string; size: number; }
interface Beam { x1: number; y1: number; x2: number; y2: number; life: number; maxLife: number; color: string; width: number; h1?: number; h2?: number; }
interface Ring { x: number; y: number; r: number; maxR: number; life: number; color: string; }
interface Decal { x: number; y: number; r: number; life: number; maxLife: number; lava: boolean; seed: number; }

interface Zone { x: number; y: number; r: number; life: number; maxLife: number; team: Team; kind: 'ink' | 'compass' | 'burn' | 'rulerwall' | 'healzone' | 'eraserfield' | 'paper' | 'bandbundle' | 'stickytape' | 'tornpaper' | 'inkpad' | 'liquidpool'; srcId: number; angle?: number; }
/* ===== boss AoE telegraphs: fixed on the ground, never homing.
   warnT counts down first (>=0.8s, red/purple warning), then the hit
   lands once (circle/line/ring) or ticks (cone). Heroes only, both
   teams equally; minions/towers/jungle/summons are never touched. */
interface BossFx {
  id: number; bossId: number; kind: 'circle' | 'line' | 'ring' | 'cone';
  x: number; y: number; r: number; angle: number; len: number; width: number;
  warnT: number; warnMax: number; activeT: number; activeMax: number;
  dmg: number; dtype: 'phys' | 'magic'; color: string; skill: string;
  tickT: number; applied: boolean; slow: boolean; knock: boolean; burn: boolean;
  hitIds: number[];
}
interface TrainState {
  noCd: boolean; infMana: boolean; god: boolean; botImmortal: boolean;
  showDmg: boolean; showHitbox: boolean; slowmo: boolean; towerFire: boolean;
  ringSlot: number; /* -1 = basic-attack ring, 0..3 = Q/W/E/R ring */
  lastSkill: string;
}
const TRAIN_HOME = { x: WORLD_W / 2 - 1100, y: WORLD_H / 2 };
const TRAIN_CENTER = { x: WORLD_W / 2, y: WORLD_H / 2 };
function defaultTrain(): TrainState {
  return {
    noCd: false, infMana: false, god: false, botImmortal: false,
    showDmg: true, showHitbox: true, slowmo: false, towerFire: true,
    ringSlot: -1, lastSkill: 'ยังไม่ได้กดสกิล',
  };
}
interface G {
  training?: boolean; train?: TrainState;
  difficulty: Difficulty; playerTeam: 'blue' | 'red';
  mode: GameMode;
  /* camFree = free-camera mode toggled by the lock button / Y: camera
     stays where it was panned until lock button or Space. Minimap pan
     alone never sets this — releasing the minimap re-locks. */
  camFree: boolean;
  units: Unit[]; projs: Proj[]; parts: Particle[]; texts: FloatText[]; beams: Beam[]; rings: Ring[]; decals: Decal[]; zones: Zone[];
  time: number; scoreBlue: number; scoreRed: number; waveT: number;
  camX: number; camY: number; camLocked: boolean; viewW: number; viewH: number; zoom: number; shake: number;
  moveTx: number; moveTy: number; hasMove: boolean; attackTarget: number;
  /* คลิกขวา PC ล็อกเป้าโจมตีไว้หรือไม่: true = เป้าปัจจุบันมาจากคลิกขวา
     (วาดเครื่องหมายเป้าสีแดง) false = คลิกซ้าย/แตะ (วงทองเดิม) */
  attackRight: boolean;
  rightAtkId?: number; rightAtkActed?: boolean; /* สถานะคลิกขวาโจมตีชุดเก่า doSkill ล้างให้ */
  /* ปุ่มโจมตีปกติถูกกดค้างอยู่หรือไม่ (มือถือปุ่มโจมตี / Space บน PC):
     กดค้าง = ล็อกศัตรูใกล้สุด เดินเข้าหาแล้วตีต่อเนื่อง; ไม่กดก็ยัง
     ตีเองอัตโนมัติเมื่อศัตรูอยู่ในระยะโจมตี (พฤติกรรมโค้ดเก่า) */
  attackHeld: boolean;
  over: '' | 'win' | 'lose'; announce: string; announceT: number; events: string[];
  shopMsg: string; heroKind: HeroKind; gameId: string; campRespawn: number[];
  guestMx: number; guestMy: number; guestAim: number; guestOffline: boolean;
  /* room play: one input stream per human guest, keyed by unit id;
     offline/left guests are handed to the bot AI (game never stalls) */
  guestInputs?: Record<number, { mx: number; my: number; aim: number; offline: boolean }>;
  localGuestKey?: string;
  /* netcode (guest only): sent inputs awaiting host ack, host ack per guest
     identity, and the reconciliation target (host pos + displacement since
     the acked input) — never the raw stale host position itself. */
  netPending?: { seq: number; x: number; y: number; at?: number }[];
  /* Guest prediction: ตำแหน่งบนจอ, เส้นทางล่าสุด, เวลาไปกลับ, เวลาที่ได้ snapshot */
  renderX?: number; renderY?: number; netTrail?: { x: number; y: number; t: number }[];
  netRtt?: number; netRecvAt?: number;
  /* Guest visual prediction: สกิลที่รอ Host ยืนยัน และช่วงที่ท่าทางในเครื่องมาก่อน snapshot */
  predSkills?: { slot: number; seq: number; cost: number; readyAt: number; expires: number }[];
  predPoseUntil?: number;
  /* ชั้นภาพจำลองของ Guest (แยกจากสถานะ Host) + ดีเลย์ interpolation ปัจจุบัน */
  ghostProjs?: Proj[]; ghostZones?: G['zones']; ownShots?: Record<string, number>; interpMs?: number;
  guestAck?: Record<string, number>;
  netReconTx?: number; netReconTy?: number;
  /* guest reconciliation: unapplied correction vector toward the ack-based
     host position, decayed smoothly each frame (never a per-frame pull
     toward a stale static point, so prediction keeps moving freely) */
  netCorrX?: number; netCorrY?: number;
  /* manual aim (PC mouse / mobile drag): world point + held skill slot.
     Written only from the local player's pointer, read by the indicator. */
  mouseWX: number; mouseWY: number; hasMouseAim: boolean;
  aimSlot: number; aimX: number; aimY: number; aimActive: boolean;
  wallOffset: number; /* ruler-wall fine rotation from mouse wheel, radians */
  wallTouch: boolean; /* touch drag: drag direction IS the wall angle */
  aimCancelled: boolean; /* Esc / right-click cancelled the held skill */
  manaWarnT: number; /* "มานาไม่พอ" pill above the skill bar */
  /* epic monsters: next spawn time (game seconds) + alive flags */
  inklordNext: number; inklordAlive: boolean;
  craylordNext: number; craylordAlive: boolean;
  bossFx: BossFx[]; guestView?: boolean;
  /* Join-room resync ordering (guest only): wall-clock / game-time of the
     newest snapshot already applied. An older snapshot must never
     overwrite a newer one, and a stale duplicate start must not respawn. */
  lastSnapshotWall?: number; lastSnapshotTime?: number;
  /* portrait R-button drag-aim: finger started on R, keeps aiming after
     leaving the button; release = cast R at the aim point */
  rDrag: { active: boolean; pointerId: number; cancelled: boolean };
}

let uid = 1;
function sprFor(kind: HeroKind, team: Team): string {
  if (team === 'red') {
    if (kind === 'archer') return 'archerRed';
    if (kind === 'healer') return 'healerRed';
    return kind;
  }
  if (kind === 'assassin') return 'assassinBlue';
  if (kind === 'hammer') return 'hammerBlue';
  if (kind === 'mage') return 'mageBlue';
  return kind;
}
function makeUnit(team: Team, kind: Kind, x: number, y: number, name: string, spr: string, lane = 1, role = '', isPlayer = false): Unit {
  const u: Unit = {
    id: uid++, team, kind, spr, name, isPlayer,
    isHero: kind !== 'creep' && kind !== 'tower' && kind !== 'base' && kind !== 'jungle' && kind !== 'summon' && kind !== 'boss',
    lane, role, x, y, radius: 22, drawH: 132,
    hp: 600, maxHp: 600, mp: 240, maxMp: 240, level: 1, xp: 0,
    dmg: 45, range: 90, speed: 220, atkSpeed: 1, atkTimer: 0, atkAnim: 0,
    facing: team === 'blue' ? -0.6 : 2.5, faceDir: team === 'red' ? -1 : 1,
    walkCycle: Math.random() * 6.28, moveBlend: 0, curSpeed: 0, prevX: x, prevY: y, moving: false,
    flash: 0, shield: 0, shieldT: 0, grievousT: 0, slowT: 0,
    rootT: 0, stunT: 0, atkBuffT: 0, evadeT: 0, blindT: 0, reflectT: 0, rangeBuffT: 0, baseRange: 0, lifestealBuffT: 0, stickyT: 0,
    dead: false, respawn: 0, retreating: false, specialT: 5 + Math.random() * 6, lastHitByPlayer: -99,
    lastHitById: -1, lastHitT: -99,
    gold: 500, kills: 0, deaths: 0, assists: 0, cds: [0, 0, 0, 0], items: [],
    dashT: 0, dashVx: 0, dashVy: 0, dashDmg: false,
    armor: 18, mr: 18, ap: 0, crit: 0.08, lifesteal: 0, cdr: 0,
    reflect: 0, critResist: 0, antiHeal: false, antiHealDur: 0, pen: 0, magicPen: 0, pctHp: 0,
    shred: 0, shredN: 0, shredT: 0, actCd: 0,
    magicShieldAmt: 0, magicShieldT: 0, manaRegen: 0, aura: 0, aiBuyT: 6 + Math.random() * 14, campIdx: 0,
    homeX: x, homeY: y, campId: -1,
    /* fresh AI brain per unit: own numbers, own arrays (cds/items above),
       own random seed/side/think phase — no shared object references */
    aiState: 'lane', aiTargetId: -1, aiMoveX: x, aiMoveY: y,
    aiThinkT: Math.random() * 0.6, aiSeed: Math.random() * 1000,
    aiSide: Math.random() < 0.5 ? -1 : 1, aiSpeedMul: 1,
    skillLevels: [1, 0, 0, 0], skillPoints: 0,
    bladeT: 0, bladeNext: false, stampMarkT: 0, ownerId: -1, summonT: 0, summonBig: false,
    recallT: 0, recallCd: 0, flashCd: 0, inklordBuffT: 0, blueBuffT: 0, redBuffT: 0, bossKind: undefined, pitX: 0, pitY: 0,
    bossCds: [0, 0, 0], bossGapT: 1.4, bossNextIdx: 0,
    bossCastName: '', bossCastT: 0, bossSpawnT: 0, bossEnraged: false, dmgTakenFrom: {},
    inkSlowT: 0, burnT: 0, burnDps: 0, burnTickT: 0,
    bushId: -1, bushRevealT: 0, bushWaitT: 0, bushTime: 0, reactT: 0,
    bushCdT: 9 + Math.random() * 22, bushTarget: -1,
  };
  if (u.isHero) {
    const h = HERO_INFO[kind as HeroKind];
    u.hp = u.maxHp = h.hp; u.dmg = h.dmg; u.range = h.range; u.speed = h.speed; u.atkSpeed = h.atkSpeed;
    u.mp = u.maxMp = HERO_MANA[kind as HeroKind].mana;
    u.manaRegen = HERO_MANA[kind as HeroKind].regen;
    /* รีบาลานซ์เกราะพื้นฐาน: ตัวระยะใกล้ +5 (ต้องเข้าไปเสี่ยง),
       แทงค์ (ยางลบ/สก๊อตเทป/ไม้บรรทัด) +8% จากเดิม */
    if (kind === 'shield' || kind === 'hammer') { u.armor = kind === 'shield' ? 45 : 42; u.mr = 34; u.radius = 27; u.drawH = 140; }
    if (kind === 'shield') u.drawH = 152;
    if (kind === 'assassin') { u.crit = 0.18; u.drawH = 118; }
    if (kind === 'archer' || kind === 'mage' || kind === 'bluemage' || kind === 'sling' || kind === 'glue') u.drawH = 126;
    if (kind === 'sling') u.crit = 0.12;
    if (kind === 'tape') { u.armor = 32; u.mr = 26; u.radius = 26; u.drawH = 138; }
    if (kind === 'healer') { u.armor = 25; u.mr = 22; }
    if (kind === 'sword' || kind === 'archer') u.armor = 23;
    if (kind === 'scissor') { u.crit = 0.2; u.drawH = 120; u.armor = 23; }
    if (kind === 'stamp') { u.drawH = 130; }
    if (kind === 'sharpener') { u.armor = 42; u.mr = 32; u.radius = 27; u.drawH = 138; }
  } else if (kind === 'summon') { u.hp = u.maxHp = 340; u.dmg = 28; u.range = 78; u.speed = 300; u.atkSpeed = 1.1; u.radius = 18; u.drawH = 74; u.armor = 15; u.mr = 15; }
  else if (kind === 'creep') { u.hp = u.maxHp = 300; u.dmg = 17; u.range = 68; u.speed = 198; u.atkSpeed = 0.9; u.radius = 16; u.drawH = 64; u.armor = 6; u.mr = 6; }
  else if (kind === 'jungle') { u.hp = u.maxHp = 780; u.dmg = 38; u.range = 82; u.speed = 205; u.atkSpeed = 0.85; u.radius = 26; u.drawH = 98; u.armor = 22; u.mr = 22; }
  else if (kind === 'tower') { u.hp = u.maxHp = 1650; u.dmg = 92; u.range = 469; u.speed = 0; u.atkSpeed = 0.78; u.radius = 46; u.drawH = 250; u.armor = 55; u.mr = 55; }
  /* บอสตัวใหญ่กว่าฮีโร่อย่างน้อย 2.5 เท่า (ฮีโร่ drawH ~126-152) */
  else if (kind === 'boss') { u.hp = u.maxHp = 5200; u.dmg = 68; u.range = 130; u.speed = 235; u.atkSpeed = 0.85; u.radius = 66; u.drawH = 368; u.armor = 32; u.mr = 32; }
  else if (kind === 'base') { u.hp = u.maxHp = 2600; u.dmg = 110; u.range = 360; u.speed = 0; u.atkSpeed = 0.85; u.radius = 58; u.drawH = 320; u.armor = 60; u.mr = 60; }
  u.baseRange = u.range;
  clampUnitToWorld(u);
  return u;
}

interface SlotDef { kind: HeroKind; lane: number; role: string; }
const BLUE_SLOTS: SlotDef[] = [
  { kind: 'shield', lane: 0, role: 'แทงค์เลนบน' },
  { kind: 'assassin', lane: 3, role: 'ป่า' },
  { kind: 'bluemage', lane: 1, role: 'เมจเลนกลาง' },
  { kind: 'archer', lane: 2, role: 'แครี่เลนล่าง' },
  { kind: 'healer', lane: 2, role: 'ซัพพอร์ตเลนล่าง' },
];
const RED_SLOTS: SlotDef[] = [
  { kind: 'hammer', lane: 0, role: 'แทงค์เลนบน' },
  { kind: 'assassin', lane: 3, role: 'ป่า' },
  { kind: 'mage', lane: 1, role: 'เมจเลนกลาง' },
  /* enemy bottom lane fields the two NEW stationery heroes as bots */
  { kind: 'sling', lane: 2, role: 'แครี่เลนล่าง' },
  { kind: 'tape', lane: 2, role: 'ซัพพอร์ตเลนล่าง' },
];
function slotForPlayer(hero: HeroKind): number {
  if (hero === 'shield' || hero === 'hammer' || hero === 'sharpener') return 0;
  if (hero === 'assassin' || hero === 'sword' || hero === 'scissor') return 1;
  if (hero === 'bluemage' || hero === 'mage' || hero === 'stamp' || hero === 'glue') return 2;
  if (hero === 'archer' || hero === 'sling') return 3;
  return 4; /* healer / tape: support slot */
}
/* A) spawn points: always on the assigned lane in front of the own base
   (junglers start on mid lane in front of base, then walk to their camps).
   Never in the jungle, never near a map edge. */
function laneSpawnPoint(team: Team, lane: number, slotIdx = 0): [number, number] {
  const useLane = clamp(lane === 3 ? 1 : lane, 0, Math.max(0, LANES.length - 1));
  /* BUGFIX spawn overlap: every slot gets its own along-lane position AND
     its own perpendicular offset, so the player never spawns on top of a
     teammate (e.g. archer slot 3 vs support slot 4 on the bottom lane).
     Consecutive slots are ~230px apart along the lane, never stacked. */
  const s = 820 + slotIdx * 230;
  const [x, y] = lanePointAt(useLane, team === 'blue' ? s : LANE_LEN[useLane] - s);
  /* direction of travel: blue walks lane s increasing, red walks it
     decreasing from the top-right Nexus — the probe point must be on
     the same end of the lane as the spawn point */
  const [x2, y2] = lanePointAt(useLane, clamp(team === 'blue' ? s + 60 : LANE_LEN[useLane] - s - 60, 0, LANE_LEN[useLane]));
  const ang = Math.atan2(y2 - y, x2 - x) + Math.PI / 2;
  const off = (slotIdx - 2) * 52;
  return [
    clamp(x + Math.cos(ang) * off, WORLD_MARGIN, WORLD_W - WORLD_MARGIN),
    clamp(y + Math.sin(ang) * off, WORLD_MARGIN, WORLD_H - WORLD_MARGIN),
  ];
}

interface HumanSlot { team: 'blue' | 'red'; slot: number; hero: HeroKind; name: string; key: string; isHost?: boolean; }
interface MatchOpts {
  mode?: GameMode;
  difficulty?: Difficulty;
  playerSide?: 'blue' | 'red'; /* blue = bottom-left Nexus, red = top-right Nexus */
  mine?: HeroKind[];           /* custom draft: local player's team, 5 slots */
  foe?: HeroKind[];            /* custom draft: enemy team, 5 slots */
  playerSlot?: number;         /* which of the 5 mine slots the local player controls */
  friendSlot?: number;         /* slot on the foe team controlled by the human friend */
  /* room play: absolute drafts + every human's team/slot, so host and
     each guest build the identical match and control only their own hero */
  blueDraft?: HeroKind[]; redDraft?: HeroKind[];
  humans?: HumanSlot[]; localTeam?: 'blue' | 'red'; localSlot?: number; localKey?: string;
}
function createGame(hero: HeroKind, guestHero?: HeroKind, guestIsPlayer = false, opts: MatchOpts = {}): G {
  uid = 1;
  /* โหมดของแมตช์นี้ต้องมาจาก opts.mode ที่ผู้เรียกส่งมาเท่านั้น (หรือ
     ACTIVE_MODE ที่ selectGameMode ตั้งไว้) — ห้ามเดาว่าเป็น 5v5 เสมอ
     และห้ามสร้างเกมก่อนสลับแมพ เพราะจำนวนสปอว์น/ป้อม/เลนผูกกับโหมด */
  const mode: GameMode = opts.mode ?? ACTIVE_MODE;
  if (opts.mode) setActiveMap(opts.mode);
  const units: Unit[] = [];
  const difficulty = opts.difficulty ?? 'normal';
  const playerSide: 'blue' | 'red' = opts.localTeam ?? opts.playerSide ?? (guestIsPlayer ? 'red' : 'blue');
  const foeSide: 'blue' | 'red' = playerSide === 'blue' ? 'red' : 'blue';
  const mySlot = clamp(opts.localSlot ?? opts.playerSlot ?? (guestIsPlayer ? 2 : slotForPlayer(hero)), 0, MODE_TEAM_SIZE[mode] - 1);
  const friendSlot = opts.friendSlot ?? (guestHero ? 2 : -1);
  /* custom draft (defaults = the original fixed lineups). Units are
     always built blue team first, then red, whatever side the player
     picked, so unit ids / towers / lanes stay identical for host+guest
     snapshots; only spawn side, colours and control flags swap. */
  const mine: HeroKind[] = opts.mine && opts.mine.length >= MODE_TEAM_SIZE[mode] ? opts.mine.slice(0, MODE_TEAM_SIZE[mode])
    : BLUE_SLOTS.map((slot, i) => (i === mySlot && !guestIsPlayer ? hero : slot.kind));
  const foe: HeroKind[] = opts.foe && opts.foe.length >= MODE_TEAM_SIZE[mode] ? opts.foe.slice(0, MODE_TEAM_SIZE[mode])
    : RED_SLOTS.map(slot => slot.kind);
  if (guestHero && !guestIsPlayer && friendSlot >= 0) foe[friendSlot] = guestHero;
  if (guestIsPlayer && friendSlot >= 0 && !opts.foe) foe[friendSlot] = hero; /* legacy guest: hero param = host */
  mine[mySlot] = guestIsPlayer ? (guestHero ?? hero) : hero;
  const blueDraft = opts.blueDraft && opts.blueDraft.length >= MODE_TEAM_SIZE[mode] ? opts.blueDraft.slice(0, MODE_TEAM_SIZE[mode])
    : playerSide === 'blue' ? mine : foe;
  const redDraft = opts.redDraft && opts.redDraft.length >= MODE_TEAM_SIZE[mode] ? opts.redDraft.slice(0, MODE_TEAM_SIZE[mode])
    : playerSide === 'blue' ? foe : mine;
  const botSpeedMul = difficulty === 'easy' ? 0.82 : difficulty === 'hard' ? 1.08 : 1;
  /* BUGFIX: units array is built fresh here on every startGame() call —
     no heroes/projectiles/effects are ever carried over from a previous
     match, replay, or menu return. Exactly ONE unit gets isPlayer=true:
     the hero picked on Hero Select for this device. Every teammate bot
     (including the bottom-lane support) is pure AI and never reads the
     local keyboard/mouse/joystick/skill input. */
  const teamSize = MODE_TEAM_SIZE[mode];
  const buildTeam = (team: 'blue' | 'red', draft: HeroKind[], slots: SlotDef[]) => {
    slots.slice(0, teamSize).forEach((slot, i) => {
      const kind = draft[i];
      const isMe = team === playerSide && i === mySlot;
      const isFriend = team === foeSide && i === friendSlot && !!guestHero;
      const [x, y] = laneSpawnPoint(team, slot.lane, i);
      const u = makeUnit(team, kind, x, y,
        HERO_INFO[kind].name, sprFor(kind, team), slot.lane,
        isFriend ? `เพื่อน (${slot.role})` : slot.role, isMe);
      if (isFriend) { if (guestIsPlayer) u.isHost = true; else u.isGuest = true; }
      u.slotIdx = i;
      if (!isMe && !isFriend) u.aiSpeedMul = botSpeedMul;
      clampUnitToWorld(u); units.push(u);
    });
  };
  buildTeam('blue', blueDraft, BLUE_SLOTS);
  buildTeam('red', redDraft, RED_SLOTS);
  /* room humans: mark each human's exact team/slot unit. Only the local
     player's unit keeps isPlayer (set in buildTeam); every other human
     is isGuest/isHost and is driven by their own synced input. */
  for (const h of opts.humans ?? []) {
    const u = units.find(x => x.isHero && x.team === h.team && x.slotIdx === h.slot);
    if (!u) continue;
    u.playerName = h.name; u.guestKey = h.key; u.aiSpeedMul = 1;
    if (h.isHost) u.isHost = true; else u.isGuest = true;
    if (!(u.team === playerSide && u.slotIdx === mySlot)) u.isPlayer = false;
  }
  /* hard guarantee: exactly one player-controlled hero per device */
  const players = units.filter(u => u.isPlayer);
  for (let i = 1; i < players.length; i++) players[i].isPlayer = false;
  if (players.length === 0) {
    const fallback = units.find(u => u.isHero && u.team === playerSide);
    if (fallback) fallback.isPlayer = true;
  }
  /* towers sit exactly on the crystal towers painted in map.png */
  for (let lane = 0; lane < LANES.length; lane++) {
    for (const team of ['blue', 'red'] as const) {
      for (const [x, y] of TOWER_DEFS[team][lane]) {
        units.push(makeUnit(team, 'tower', x, y,
          team === 'blue' ? 'ป้อมคริสตัลน้ำเงิน' : 'ป้อมคริสตัลแดง', '', lane, LANE_NAMES[lane]));
      }
    }
  }
  units.push(makeUnit('blue', 'base', BLUE_HOME.x, BLUE_HOME.y, 'คริสตัลฐานน้ำเงิน', '', 1, 'ฐาน'));
  units.push(makeUnit('red', 'base', RED_HOME.x, RED_HOME.y, 'คริสตัลฐานแดง', '', 1, 'ฐาน'));
  const player = units.find(u => u.isPlayer)!;
  const g: G = {
    difficulty, playerTeam: playerSide, camFree: false, mode,
    units, projs: [], parts: [], texts: [], beams: [], rings: [], decals: [], zones: [], time: 0,
    scoreBlue: 0, scoreRed: 0, waveT: 6, camX: player.x, camY: player.y,
    camLocked: true, viewW: 960, viewH: 600, zoom: 1, shake: 0, moveTx: 0, moveTy: 0, hasMove: false,
    attackTarget: -1, attackRight: false, attackHeld: false, over: '', announce: `${mode} เริ่มแล้ว! คุณอยู่ฝั่ง${playerSide === 'blue' ? 'น้ำเงิน (ล่างซ้าย)' : 'แดง (บนขวา)'} · บอท${DIFFICULTY_LABEL[difficulty]} · พังป้อมเลนใดเลนหนึ่งให้ครบ ${mode === '5v5' ? 2 : 1} ตัว`, announceT: 4.5, events: [],
    shopMsg: '', heroKind: player.kind as HeroKind, gameId: Math.random().toString(36).slice(2) + Date.now().toString(36),
    campRespawn: CAMPS.map(() => 0), guestMx: 0, guestMy: 0, guestAim: Math.PI, guestOffline: false,
    /* guest resync reset ทุกเกมใหม่: snap.time ของเกมใหม่เริ่มจาก 0 เสมอ
       ถ้าไม่รีเซ็ต lastSnapshotTime/lastSnapshotWall/guestView เป็น 0/false
       guard ใน applySnapshot จะปัด snap ใหม่ทิ้งหมด (เวลาเกมใหม่ < เวลาเกม
       เก่าที่ค้างอยู่) — ฮีโร่คนอื่น/ครีป/มอนป่าจะค้างที่เดิมตลอดเกม */
    lastSnapshotTime: 0, lastSnapshotWall: 0, guestView: false,
    /* บอสตัวแรกเกิดที่ 00:30 ทั้ง 2 บ่อ (พิกัด BOSS_PITS ชุดเดียวกับ Minimap) */
    inklordNext: BOSS_PITS.some(p => p.kind === 'inklord') ? BARON_FIRST_S : Number.POSITIVE_INFINITY, inklordAlive: false, craylordNext: BOSS_PITS.some(p => p.kind === 'craylord') ? DRAGON_FIRST_S : Number.POSITIVE_INFINITY, craylordAlive: false,
    bossFx: [],
    reviveDrop: null, reviveChoice: false,
    rDrag: { active: false, pointerId: -1, cancelled: false },
    guestInputs: {}, localGuestKey: opts.localKey,
    mouseWX: player.x + 340, mouseWY: player.y, hasMouseAim: false,
    aimSlot: -1, aimX: player.x + 340, aimY: player.y, aimActive: false,
    wallOffset: 0, wallTouch: false, aimCancelled: false, manaWarnT: 0,
  };
  wallsActive = true;
  CAMPS.forEach((_, i) => spawnCamp(g, i));
  spawnWave(g);
  return g;
}

/* ============================== training mode ==============================
   Separate from the 5v5 match: empty sketchbook field, short lane, grid,
   no bases / waves / win condition. Only the local player exists until
   the training panel spawns something. Exactly one isPlayer unit. */
function applyTrainLevel(u: Unit, level: number) {
  const lv = clamp(Math.round(level), 1, 15);
  const diff = lv - u.level;
  if (diff !== 0) {
    u.maxHp = Math.max(100, u.maxHp + diff * 92);
    u.dmg = Math.max(10, u.dmg + diff * 6);
    u.maxMp = Math.max(100, u.maxMp + diff * 22);
    u.manaRegen = Math.max(1, u.manaRegen + diff * 0.35);
    u.level = lv;
    /* training level jumps grant Skill Points like a real level-up:
       "เลเวล +1" = +1 point immediately, "เลเวลตัน" jumps grant the rest */
    if (diff > 0) u.skillPoints = (u.skillPoints ?? 0) + diff;
  }
  /* ALWAYS re-sync skills to the (new) hero level, even when diff is 0
     (pressing เลเวลตัน while already Lv.15 with stale locked skills):
     unlocked slots become at least Lv.1, Lv.15 maxes Q/W/E/R outright.
     Bots then spend whatever points remain, same rules as 5v5. */
  syncTrainingSkills(u);
  if (isBotUnit(u)) autoUpgradeBot(u);
  u.hp = u.maxHp; u.mp = u.maxMp;
}
function createTrainingGame(hero: HeroKind): G {
  uid = 1;
  const player = makeUnit('blue', hero, TRAIN_CENTER.x, TRAIN_CENTER.y,
    HERO_INFO[hero].name, sprFor(hero, 'blue'), 1, 'ห้องฝึก', true);
  player.gold = 1500;
  const g: G = {
    training: true, train: defaultTrain(), difficulty: 'normal', playerTeam: 'blue', camFree: false, mode: ACTIVE_MODE,
    units: [player], projs: [], parts: [], texts: [], beams: [], rings: [], decals: [], zones: [], time: 0,
    scoreBlue: 0, scoreRed: 0, waveT: 9999, camX: player.x, camY: player.y,
    camLocked: true, viewW: 960, viewH: 600, zoom: 1, shake: 0, moveTx: 0, moveTy: 0, hasMove: false,
    attackTarget: -1, attackRight: false, attackHeld: false, over: '', announce: 'ห้องฝึก Training — เสกบอทจากแผงเครื่องมือฝึกได้เลย', announceT: 4,
    events: [], shopMsg: '', heroKind: hero,
    gameId: 'train-' + Math.random().toString(36).slice(2),
    campRespawn: CAMPS.map(() => 0), guestMx: 0, guestMy: 0, guestAim: Math.PI, guestOffline: true,
    inklordNext: BOSS_PITS.some(p => p.kind === 'inklord') ? BARON_FIRST_S : Number.POSITIVE_INFINITY, inklordAlive: false, craylordNext: BOSS_PITS.some(p => p.kind === 'craylord') ? DRAGON_FIRST_S : Number.POSITIVE_INFINITY, craylordAlive: false,
    bossFx: [],
    reviveDrop: null, reviveChoice: false,
    rDrag: { active: false, pointerId: -1, cancelled: false },
    mouseWX: player.x + 340, mouseWY: player.y, hasMouseAim: false,
    aimSlot: -1, aimX: player.x + 340, aimY: player.y, aimActive: false,
    wallOffset: 0, wallTouch: false, aimCancelled: false, manaWarnT: 0,
  };
  wallsActive = false;
  return g;
}
const TRAIN_MODE_LABEL: Record<string, string> = {
  dummy: 'หุ่นฝึกยืนนิ่ง', wander: 'เดินวน', attack: 'โจมตีผู้เล่น', skill: 'ใช้สกิลใส่ผู้เล่น',
};
function trainSpawnPoint(g: G, ahead: number, sideOff: number): [number, number] {
  const p = playerOf(g);
  const a = p.facing;
  return [
    clamp(p.x + Math.cos(a) * ahead - Math.sin(a) * sideOff, WORLD_MARGIN, WORLD_W - WORLD_MARGIN),
    clamp(p.y + Math.sin(a) * ahead + Math.cos(a) * sideOff, WORLD_MARGIN, WORLD_H - WORLD_MARGIN),
  ];
}
function spawnTrainHero(g: G, kind: HeroKind, team: Team, mode: NonNullable<Unit['trainMode']>,
  level: number, count: number, gear: 'none' | 'mid' | 'full' = 'none') {
  for (let i = 0; i < count; i++) {
    const off = (i - (count - 1) / 2) * 190;
    const [x, y] = mode === 'ally'
      ? trainSpawnPoint(g, -60, off === 0 ? 240 : off)
      : trainSpawnPoint(g, 460, off);
    const u = makeUnit(team, kind, x, y, HERO_INFO[kind].name, sprFor(kind, team), 1,
      mode === 'ally' ? 'เพื่อนร่วมทีม (ฝึก)' : `บอทฝึก · ${TRAIN_MODE_LABEL[mode] || mode}`, false);
    u.trainMode = mode;
    u.homeX = x; u.homeY = y;
    u.aiMoveX = x; u.aiMoveY = y;
    u.specialT = 2.5 + Math.random() * 2;
    applyTrainLevel(u, level);
    /* training bots spend the points their level gives them, same rules */
    if (mode !== 'ally') autoUpgradeBot(u);
    trainEquipBot(g, u, gear); /* ไม่มีของ / ของกลางเกม 3 ชิ้น / ของเต็มเซ็ต 6 ชิ้น */
    u.facing = team === 'red' ? Math.PI : 0;
    u.faceDir = team === 'red' ? -1 : 1;
    g.units.push(u);
    burst(g, x, y - 50, TEAM_COLOR[team], 22, 220, 4);
  }
}
function spawnTrainMinions(g: G, team: Team, count = 4) {
  for (let i = 0; i < count; i++) {
    const off = (i - (count - 1) / 2) * 120;
    const [x, y] = team === 'blue' ? trainSpawnPoint(g, -160, off) : trainSpawnPoint(g, 430, off);
    const ranged = i >= 2;
    const u = makeUnit(team, 'creep', x, y,
      team === 'blue' ? 'มินเนี่ยนเพื่อน (ฝึก)' : 'มินเนี่ยนศัตรู (ฝึก)',
      team === 'blue' ? 'sword' : 'hammer', 1, 'ฝึก', false);
    if (ranged) { u.range = 225; u.hp = u.maxHp = 215; u.dmg = 19; u.drawH = 58; }
    u.trainMode = 'minion';
    u.homeX = x; u.homeY = y; u.aiMoveX = x; u.aiMoveY = y;
    g.units.push(u);
    burst(g, x, y - 36, TEAM_COLOR[team], 14, 190, 4);
  }
}
function spawnTrainTower(g: G) {
  const [x, y] = trainSpawnPoint(g, 560, 0);
  const u = makeUnit('red', 'tower', x, y, 'ป้อมฝึก', '', 1, 'ฝึก', false);
  g.units.push(u);
  burst(g, x, y - 90, '#e0323f', 34, 300, 5);
  announce(g, g.train?.towerFire ? 'เสกป้อมฝึกแล้ว (ป้อมยิงอยู่)' : 'เสกป้อมฝึกแล้ว (ป้อมไม่ยิง)');
}
/* training bot brains — each bot owns its state/waypoint/think timer and
   never reads the local player's input, so an ally can never mirror it */
function updateTrainAI(g: G, u: Unit, dt: number) {
  const p = playerOf(g);
  const mode = u.trainMode || 'dummy';
  if (mode === 'dummy') {
    u.aiState = 'train-dummy';
    if (!p.dead) {
      u.facing = Math.atan2(p.y - u.y, p.x - u.x);
      faceDirFromDx(u, p.x - u.x);
    }
    return;
  }
  if (mode === 'wander') {
    u.aiState = 'train-wander';
    u.aiThinkT -= dt;
    if (u.aiThinkT <= 0 || dist(u.x, u.y, u.aiMoveX, u.aiMoveY) < 34) {
      u.aiThinkT = 2.2 + (u.aiSeed % 1.8);
      const a = Math.random() * Math.PI * 2, r = 150 + Math.random() * 260;
      u.aiMoveX = clamp(u.homeX + Math.cos(a) * r, WORLD_MARGIN, WORLD_W - WORLD_MARGIN);
      u.aiMoveY = clamp(u.homeY + Math.sin(a) * r, WORLD_MARGIN, WORLD_H - WORLD_MARGIN);
    }
    moveToward(u, u.aiMoveX, u.aiMoveY, dt, 0.72);
    return;
  }
  if (mode === 'attack' || mode === 'skill') {
    u.aiState = mode === 'skill' ? 'train-skill' : 'train-attack';
    u.aiTargetId = p.id;
    if (p.dead) return;
    if (mode === 'skill') {
      u.specialT -= dt;
      if (u.specialT <= 0 && dist(u.x, u.y, p.x, p.y) < 640) {
        u.specialT = 3.4 + Math.random() * 2.2;
        const slot = Math.floor(u.aiSeed + g.time) % 4;
        if (u.mp >= skillCost(u, slot) && u.cds[slot] <= 0) castSkill(g, slot, p.x, p.y, u);
        else if (u.cds[0] <= 0 && u.mp >= skillCost(u, 0)) castSkill(g, 0, p.x, p.y, u);
      }
    }
    engage(g, u, p, dt);
    return;
  }
  if (mode === 'ally') {
    const foe = nearestEnemy(g, u, 560) ||
      g.units.filter(e => e.team !== u.team && e.team !== 'neutral' && isStructure(e) && !e.dead)
        .sort((a, b) => dist(u.x, u.y, a.x, a.y) - dist(u.x, u.y, b.x, b.y))[0];
    if (foe && dist(u.x, u.y, foe.x, foe.y) < 620) {
      u.aiState = 'train-ally-fight'; u.aiTargetId = foe.id;
      engage(g, u, foe, dt);
      return;
    }
    /* own stored waypoint beside/behind the player, refreshed only on
       this bot's own think tick with hysteresis — walking, stopping or
       reversing the player does not drag this target along 1:1 */
    u.aiState = 'train-ally-follow'; u.aiTargetId = -1;
    u.aiThinkT -= dt;
    if (u.aiThinkT <= 0) {
      u.aiThinkT = 0.7 + (u.aiSeed % 0.6);
      const gx = clamp(p.x + u.aiSide * 210, WORLD_MARGIN, WORLD_W - WORLD_MARGIN);
      const gy = clamp(p.y + 130, WORLD_MARGIN, WORLD_H - WORLD_MARGIN);
      if (dist(gx, gy, u.aiMoveX, u.aiMoveY) > 90) { u.aiMoveX = gx; u.aiMoveY = gy; }
    }
    if (dist(u.x, u.y, u.aiMoveX, u.aiMoveY) > 36) moveToward(u, u.aiMoveX, u.aiMoveY, dt, 0.92);
    else {
      u.facing = p.facing;
      faceDirFromDx(u, Math.cos(p.facing) * 100);
    }
    return;
  }
  /* minion: fight the nearest opposing unit, else hold its spawn spot */
  u.aiState = 'train-minion';
  const foe = nearestEnemy(g, u, 950) ||
    g.units.filter(e => e.team !== u.team && e.team !== 'neutral' && isStructure(e) && !e.dead)
      .sort((a, b) => dist(u.x, u.y, a.x, a.y) - dist(u.x, u.y, b.x, b.y))[0];
  if (foe) { u.aiTargetId = foe.id; engage(g, u, foe, dt); }
  else if (dist(u.x, u.y, u.homeX, u.homeY) > 40) moveToward(u, u.homeX, u.homeY, dt, 0.8);
}

function spawnCamp(g: G, campId: number) {
  const c = CAMPS[campId];
  const big = false; /* ทุกแคมป์ 6v6 เท่ากัน ไม่มีแคมป์พิเศษ/บอสป่าแยก */
  /* jungle creep visual variant ONLY (stats/hitbox unchanged):
     4 distinct sketch types cycling by camp+index */
  const sprs = ['inkslime', 'pencilwolf', 'papergolem', 'erasercrab'];
  const n = big ? 1 : 2;
  for (let i = 0; i < n; i++) {
    const u = makeUnit('neutral', 'jungle', c.x + (i - (n - 1) / 2) * 124, c.y + (i % 2) * 58 - 29,
      big ? 'บอสคริสตัลป่า' : c.name, sprs[((campId % BLUE_CAMP_DEFS.length) + i) % 4], 3, 'ป่า');
    if (big) { u.hp = u.maxHp = 2100; u.dmg = 62; u.drawH = 152; u.radius = 40; }
    else if (i === 1) { u.hp = u.maxHp = 460; u.dmg = 26; u.drawH = 78; }
    const scale = 1 + g.time / 600;
    u.hp = u.maxHp = Math.round(u.maxHp * scale); u.dmg = Math.round(u.dmg * scale);
    u.campId = campId; u.homeX = u.x; u.homeY = u.y;
    g.units.push(u);
  }
}
function spawnWave(g: G) {
  for (let lane = 0; lane < LANES.length; lane++) {
    for (const team of ['blue', 'red'] as Team[]) {
      const home = team === 'blue' ? BLUE_HOME : RED_HOME;
      const sprs = team === 'blue' ? ['sword', 'shield', 'archer', 'bluemage'] : ['hammer', 'assassin', 'archerRed', 'mage'];
      for (let i = 0; i < 4; i++) {
        const s = team === 'blue' ? 240 + i * 74 : LANE_LEN[lane] - 240 - i * 74;
        const [x, y] = lanePointAt(lane, s);
        const ranged = i >= 2;
        const u = makeUnit(team, 'creep', x + (i % 2) * 46 - 23, y + (i % 3) * 40 - 40,
          team === 'blue' ? 'ครีปน้ำเงิน' : 'ครีปแดง', sprs[i], lane, LANE_NAMES[lane]);
        if (ranged) { u.range = 225; u.hp = u.maxHp = 215; u.dmg = 19; u.drawH = 58; }
        const scale = 1 + g.time / 480;
        u.hp = u.maxHp = Math.round(u.maxHp * scale); u.dmg = Math.round(u.dmg * scale);
        u.homeX = home.x; u.homeY = home.y;
        g.units.push(u);
      }
    }
  }
}

const playerOf = (g: G) => g.units.find(u => u.isPlayer)!;
/* overhead name label, always matching the unit it sits on:
   local player = คุณ, human friend (guest/host) = เพื่อน, bot = บอท */
function heroLabel(u: Unit): string {
  /* ชื่อเหนือหัว: แสดงแค่ชื่อฮีโร่สั้นๆ ไม่ต่อ prefix คุณ/บอท/เพื่อน นำหน้า */
  return u.name;
}
const byId = (g: G, id: number) => g.units.find(u => u.id === id);
const isStructure = (u: Unit) => u.kind === 'tower' || u.kind === 'base';
function baseShielded(g: G, team: Team): boolean {
  for (let lane = 0; lane < LANES.length; lane++) {
    const alive = g.units.some(u => u.team === team && u.kind === 'tower' && u.lane === lane && !u.dead);
    if (!alive) return false;
  }
  return true;
}

function burst(g: G, x: number, y: number, color: string, n: number, spd = 230, size = 4) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = spd * (0.3 + Math.random() * 0.9);
    g.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 70, life: 0, maxLife: 0.45 + Math.random() * 0.55, color, size: size * (0.5 + Math.random()), grav: 340 });
  }
}
function floatText(g: G, x: number, y: number, text: string, color: string, size = 19) {
  if (g.texts.length > 70) return;
  g.texts.push({ x: x + (Math.random() - 0.5) * 26, y, vy: -78, life: 0, text, color, size });
}
function announce(g: G, text: string) { g.announce = text; g.announceT = 3.8; }

function gainXp(g: G, u: Unit, amt: number) {
  if (!u.isHero || u.dead) return;
  u.xp += amt;
  let need = 85 + u.level * 48;
  while (u.xp >= need && u.level < 15) {
    u.xp -= need; u.level++;
    /* every hero level-up grants 1 Skill Point, kept until spent */
    u.skillPoints = (u.skillPoints ?? 0) + 1;
    if (g.training) syncTrainingSkills(u);
    if (isBotUnit(u)) autoUpgradeBot(u);
    else if (u.isPlayer) floatText(g, u.x, u.y - 160, '+1 แต้มสกิล!', '#ffd60a', 20);
    u.maxHp += 92; u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.28); u.dmg += 6;
    /* mana pool/regen grow a little per level; levelling does NOT refill mana */
    const manaGain = HERO_MANA[u.kind as HeroKind].regen >= 6 ? 26 : 20;
    u.maxMp += manaGain; u.mp = Math.min(u.maxMp, u.mp + manaGain);
    u.manaRegen += 0.35;
    floatText(g, u.x, u.y - 130, 'LEVEL UP!', '#ffe45e', 23);
    burst(g, u.x, u.y - 50, '#ffe45e', 24, 190, 4);
    g.rings.push({ x: u.x, y: u.y, r: 8, maxR: 80, life: 0, color: '#ffe45e' });
    if (u.isPlayer) g.events.push('levelup');
    need = 85 + u.level * 48;
  }
}
/* รีบาลานซ์: ฮีลจากตัวซัพพอร์ต (ไม้บรรทัด/สก๊อตเทป/ตราปั๊ม) ลดลง 5%
   กันฮีลแรงเกิน — ดูดเลือดจากไอเทมไม่โดนลด (src ไม่ใช่ตัวซัพพอร์ต) */
const SUPPORT_KINDS = ['healer', 'tape', 'stamp'];
function healUnit(g: G, target: Unit, raw: number, src?: Unit) {
  if (target.dead) return;
  const supCut = src && SUPPORT_KINDS.includes(src.kind) ? 0.95 : 1;
  const amt = Math.round(raw * supCut * (target.grievousT > 0 ? 0.5 : 1));
  target.hp = Math.min(target.maxHp, target.hp + amt);
  if (target.isHero) floatText(g, target.x, target.y - 128, `+${amt}`, '#3ddc84', 19);
}

/* ===== กติกาดาเมจใส่ป้อม (รอบแก้ Quick Buy + ป้อม) =====
   - สกิลฮีโร่ 11 ตัว (ยกเว้นจอมเวทตรายาง) ทำดาเมจใส่ป้อม = 0
   - ตีธรรมดา (basic) ใส่ป้อมของผู้เล่น คิดจากไอเทมเท่านั้น ไม่คิด
     พลังโจมตีพื้นฐาน: ไม่มีไอเทมโจมตี = เบามาก (6) มีไอเทมโจมตี/
     เจาะเกราะ = แรงขึ้นตามไอเทม (เจาะเกราะทำงานผ่าน resist เดิม)
   - คริปปกติตีป้อมได้ตามปกติ / คริปที่จอมเวทตรายางสั่ง = แรงขึ้น 1.6 เท่า
   SKILL_CAST_ID ถูกเซ็ตเฉพาะตอน castSkill กำลังรัน (synchronous) เพื่อ
   แยกดาเมจสกิลออกจากตีธรรมดา ส่วนกระสุนสกิลติดธง pr.skill ไว้ */
let SKILL_CAST_ID = -1;
function orderCreepsToTower(g: G, p: Unit, aimX: number, aimY: number) {
  const tower = g.units
    .filter(e => e.team !== p.team && e.kind === 'tower' && !e.dead)
    .sort((a, b) => dist(aimX, aimY, a.x, a.y) - dist(aimX, aimY, b.x, b.y))[0];
  if (!tower || dist(aimX, aimY, tower.x, tower.y) > 950) return;
  let n = 0;
  for (const c of g.units) {
    if (c.kind !== 'creep' || c.team !== p.team || c.dead) continue;
    if (dist(c.x, c.y, p.x, p.y) > 620) continue;
    c.towerTargetId = tower.id;
    c.towerBuffT = 25;
    n++;
  }
  if (n > 0) {
    floatText(g, p.x, p.y - 150, `สั่งคริป ${n} ตัวตีป้อม!`, '#c77dff', 19);
    if (p.isPlayer) announce(g, `จอมเวทตรายางสั่งคริป ${n} ตัววิ่งไปตีป้อมแล้ว (คริปแรงขึ้น!)`);
  }
}
function damage(g: G, src: Unit | null, target: Unit, raw: number, dtype: 'phys' | 'magic' = 'phys', canCrit = false, isReflect = false, isSkill = false) {
  if (target.dead || g.over) return;
  const skillDmg = isSkill || (src !== null && SKILL_CAST_ID === src.id);
  /* สกิลฮีโร่ 11 ตัว (ยกเว้นจอมเวทตรายาง) ทำดาเมจใส่ป้อม = 0 ทันที
     สกิลยังโดนฮีโร่/คริป/มอนป่าปกติ — บล็อกเฉพาะเป้า kind 'tower' */
  if (target.kind === 'tower' && src?.isHero && src.kind !== 'stamp' && skillDmg) {
    if (src.isPlayer) floatText(g, target.x, target.y - 270, 'สกิลทำดาเมจป้อมไม่ได้', '#ffd60a', 18);
    return;
  }
  /* taking damage cancels a Recall channel (no cooldown lost) */
  if (target.isHero && target.recallT > 0 && src && src.team !== target.team) {
    target.recallT = 0;
    if (target.isPlayer) { floatText(g, target.x, target.y - 152, 'Recall ถูกขัด!', '#e0323f', 20); announce(g, 'Recall ถูกขัดจังหวะเพราะโดนดาเมจ!'); }
  }
  /* training switches: player god-mode takes no damage at all */
  if (g.training && g.train?.god && target.isPlayer) return;
  if (src && src.team === target.team && src.team !== 'neutral') return;
  /* เปิดตัวในพุ่ม 1.5 วิ: สกิล/โจมตีของฮีโร่โดนศัตรู หรือฮีโร่ในพุ่มโดน
     ดาเมจจากฮีโร่ศัตรู (สกิลหมู่เช็กพุ่ม) — มินเนี่ยน/ครีปป่า/ซัมมอนไม่เปิดเผย */
  if (src?.isHero && target.team !== src.team && bushIdAt(src.x, src.y) >= 0) src.bushRevealT = 1.5;
  if (src?.isHero && target.isHero && target.team !== src.team && bushIdAt(target.x, target.y) >= 0) target.bushRevealT = 1.5;
  /* assassin E: origami evasion — attacks can miss entirely */
  if (!isReflect && target.evadeT > 0 && src && src.team !== target.team && Math.random() < 0.45) {
    floatText(g, target.x, target.y - 110, 'หลบ!', '#ffffff', 17);
    burst(g, target.x, target.y - 50, '#f2d5a0', 8, 160, 3);
    return;
  }
  if (target.kind === 'base' && baseShielded(g, target.team)) {
    if (src?.isPlayer && Math.random() < 0.3) floatText(g, target.x, target.y - 220, 'โล่ฐาน! พังป้อมเลนใดเลนหนึ่งให้ครบก่อน', '#aee9ff', 17);
    return;
  }
  let amt = raw, crit = false;
  /* ตีธรรมดาใส่ป้อม (ฮีโร่): คิดจากไอเทมเท่านั้น ไม่คิดพลังโจมตีพื้นฐาน
     ไม่มีไอเทมโจมตี = 6 (เบามาก) · มี AD/AP จากไอเทม = แรงตามไอเทม
     เจาะเกราะ/เจาะเวทของไอเทมทำงานต่อในสูตร resist ด้านล่างตามเดิม */
  if (target.kind === 'tower' && src?.isHero && !skillDmg && !isReflect) {
    let itemAd = 0, itemAp = 0;
    for (const idx of src.items) {
      const s = ITEMS[idx]?.stats;
      if (s) { itemAd += s.ad ?? 0; itemAp += s.ap ?? 0; }
    }
    amt = 6 + (dtype === 'magic' ? itemAp * 0.7 + itemAd * 0.3 : itemAd + itemAp * 0.3);
    if (src.pctHp > 0) amt += target.hp * src.pctHp * 0.5;
  }
  /* คริปที่จอมเวทตรายางสั่งตีป้อม: แรงขึ้น 1.6 เท่า (คริปปกติเท่าเดิม) */
  if (target.kind === 'tower' && src?.kind === 'creep' && (src.towerBuffT ?? 0) > 0) amt *= 1.6;
  if (src && dtype === 'phys' && src.pctHp > 0 && !isStructure(target)) amt += target.hp * src.pctHp;
  /* บัฟแดง: +15% ดาเมจทุกแหล่ง (ยกเว้นดาเมจสะท้อน) */
  if (src?.isHero && (src.redBuffT || 0) > 0 && !isReflect) amt *= RED_BUFF_DMG_MUL;
  /* W นักบุญลิควิด บ่อลิควิดขาว: ศัตรูในวงพลังโจมตี -30% (ยกเว้นดาเมจสะท้อน) */
  if (src && (src.atkDownT ?? 0) > 0 && !isReflect) amt *= 0.7;
  if (canCrit && src && Math.random() < src.crit) { amt *= 1.85 - target.critResist * 0.85; crit = true; }
  /* ค้อนทุบเกราะ: ดีบัฟบนตัวเป้าหมายลดเกราะ/ต้านเวทลง 15% ต่อชั้น (สูงสุด 3 ชั้น) */
  const shredCut = 1 - Math.min(0.45, (target.shredN || 0) * 0.15);
  const resist = dtype === 'phys'
    ? (target.armor - (target.stampMarkT > 0 ? 28 : 0)) * shredCut * (1 - Math.min(0.85, (src?.pen || 0) + (src && src.bladeT > 0 ? 0.3 : 0)))
    : target.mr * shredCut * (1 - (src?.magicPen || 0));
  amt *= 100 / (100 + Math.max(0, resist));
  amt = Math.max(1, Math.round(amt * (0.92 + Math.random() * 0.16)));
  /* training: immortal bots stop at 1 HP, never die */
  if (g.training && g.train?.botImmortal && target.isHero && !target.isPlayer) {
    amt = Math.min(amt, Math.max(0, target.hp - 1));
  }
  let dealt = amt;
  if (target.shield > 0) { const absorbed = Math.min(target.shield, amt); target.shield -= absorbed; amt -= absorbed; }
  target.hp -= amt; target.flash = 0.16;
  /* จำดาเมจล่าสุดที่โดนจริงไว้ให้ E นักบุญลิควิดฮีลคืน: ฮิตเล็กกว่า 12
     (DoT ติ๊ก) ไม่ทับฮิตใหญ่ — โดนซ้ำใน 4 วิเก็บก้อนใหญ่สุดไว้ */
  if (amt >= 12) {
    const recent = (target.lastDmgAt ?? -99) >= g.time - 4;
    target.lastDmgAmt = recent ? Math.max(target.lastDmgAmt ?? 0, amt) : amt;
    target.lastDmgAt = g.time;
  }
  /* boss aggro memory: who has hurt the boss most (CRAYLORD cone aim) */
  if (target.kind === 'boss' && src?.isHero && amt > 0) {
    target.dmgTakenFrom[src.id] = (target.dmgTakenFrom[src.id] || 0) + amt;
  }
  if (src?.isPlayer) target.lastHitByPlayer = g.time;
  if (src?.isHero) { target.lastHitById = src.id; target.lastHitT = g.time; }
  if (amt > 0 && (!g.training || g.train?.showDmg) && !hiddenFromBlue(g, target) && (target.isHero || isStructure(target) || src?.isPlayer)) {
    floatText(g, target.x, target.y - (target.isHero ? 116 : 92), crit ? `-${amt} CRIT!` : `-${amt}`,
      crit ? '#ffd60a' : dtype === 'magic' ? '#d0a2ff' : target.team === 'red' ? '#ffb3ab' : '#c9ecff', crit ? 27 : 17);
  }
  if (target.isPlayer) g.events.push('hurt');
  if (src && !isReflect && dtype === 'phys' && (target.reflect > 0 || target.reflectT > 0) && !isStructure(src) && src.team !== 'neutral') {
    damage(g, target, src, dealt * Math.max(target.reflect, target.reflectT > 0 ? 0.35 : 0), 'magic', false, true);
  }
  if (src && src.antiHeal && target.isHero) target.grievousT = src.antiHealDur || 3;
  /* บัฟแดง: โจมตีติดเผาไหม้ 8/วิ นาน 3 วิ (รีเฟรชได้) — ไม่ติดป้อม/ฐาน */
  if (src?.isHero && (src.redBuffT || 0) > 0 && amt > 0 && !isReflect
    && target.kind !== 'tower' && target.kind !== 'base') {
    target.burnT = RED_BUFF_BURN_TIME; target.burnDps = RED_BUFF_BURN_DPS; target.burnTickT = 0.5;
  }
  if (src && src.shred > 0 && target.isHero && !isStructure(target)) {
    target.shredN = Math.min(3, (target.shredN || 0) + 1);
    target.shredT = 3;
  }
  if (src && (src.lifesteal > 0 || src.lifestealBuffT > 0) && amt > 0 && !src.dead) healUnit(g, src, amt * Math.max(src.lifesteal, src.lifestealBuffT > 0 ? 0.18 : 0), src);
  if (target.hp <= 0) killX(g, src, target);
}

/* ไม่มีไอเทมในร้านที่ให้ Ink Revive ในตอนนี้ (ITEMS 54 ชิ้น ไม่มีชิ้น revive)
   ค่าคง -1 ไว้เพื่อให้โค้ด kill() คอมไพล์ พฤติกรรมเดิมไม่เปลี่ยน */
const REVIVE_ITEM_IDX = -1;
function killX(g: G, src: Unit | null, target: Unit) {
  /* Ink Revive: consume the item, revive at base instantly at 50% HP/MP
     instead of dying — no death count, no kill credit, once only */
  if (target.isHero && target.revive && !g.training) {
    target.revive = false;
    const ri = target.items.indexOf(REVIVE_ITEM_IDX);
    if (ri >= 0) target.items.splice(ri, 1);
    target.recallT = 0;
    const home = target.team === 'blue' ? BLUE_HOME : RED_HOME;
    target.x = home.x; target.y = home.y; target.prevX = target.x; target.prevY = target.y;
    target.hp = Math.round(target.maxHp * 0.5);
    target.mp = Math.round(target.maxMp * 0.5);
    target.dead = false;
    burst(g, target.x, target.y - 54, '#ffe45e', 40, 280, 5);
    g.rings.push({ x: target.x, y: target.y, r: 10, maxR: 130, life: 0, color: '#ffe45e' });
    if (target.isPlayer) announce(g, 'Ink Revive! เกิดใหม่ที่ฐานทันทีด้วยเลือด/มานา 50%');
    else if (target.team === playerOf(g).team) announce(g, `${target.name} ใช้ Ink Revive เกิดใหม่ที่ฐาน!`);
    g.events.push('heal');
    return;
  }
  target.hp = 0; target.dead = true; target.deaths++;
  burst(g, target.x, target.y - 44, TEAM_COLOR[target.team], target.isHero ? 46 : 22, 320, 5);
  burst(g, target.x, target.y - 44, '#ffffff', 14, 210, 3);
  g.rings.push({ x: target.x, y: target.y, r: 10, maxR: target.isHero ? 105 : 62, life: 0, color: TEAM_COLOR[target.team] });
  if (target.kind === 'base') {
    g.shake = Math.max(g.shake, 20); g.events.push('towerdown');
    burst(g, target.x, target.y - 110, '#ffb703', 120, 520, 6);
    burst(g, target.x, target.y - 70, TEAM_COLOR[target.team], 80, 420, 5);
    g.decals.push({ x: target.x, y: target.y, r: 170, life: 0, maxLife: 30, lava: target.team === 'red', seed: Math.random() * 9 });
    announce(g, target.team === 'red' ? 'คริสตัลฐานแดงแตกแล้ว!' : 'คริสตัลฐานน้ำเงินแตกแล้ว!');
    g.over = target.team !== playerOf(g).team ? 'win' : 'lose';
    g.events.push(g.over);
    return;
  }
  if (target.kind === 'tower') {
    g.shake = Math.max(g.shake, 14); g.events.push('towerdown');
    burst(g, target.x, target.y - 90, '#ffb703', 80, 450, 6);
    g.decals.push({ x: target.x, y: target.y, r: 115, life: 0, maxLife: 26, lava: target.team === 'red', seed: Math.random() * 9 });
    for (const u of g.units) if (u.isHero && u.team !== target.team) { u.gold += 150; gainXp(g, u, 60); }
    const laneDown = !g.units.some(u => u.team === target.team && u.kind === 'tower' && u.lane === target.lane && !u.dead);
    announce(g, target.team !== playerOf(g).team
      ? (laneDown ? `ป้อม${LANE_NAMES[target.lane]}ศัตรูพังครบ! โล่ฐานศัตรูเปิดแล้ว` : `พังป้อม${LANE_NAMES[target.lane]}ศัตรู! ทีมได้ทองคนละ 150`)
      : `ป้อม${LANE_NAMES[target.lane]}ของเราพัง!`);
    return;
  }
  if (target.kind === 'boss') {
    /* epic monster down — no score, no death count */
    const killerTeam = src?.team ?? (target.team === 'blue' ? 'red' : 'blue');
    if (target.bossKind === 'inklord') {
      g.inklordAlive = false;
      g.inklordNext = g.time + BARON_RESPAWN_S; /* บารอนเกิดใหม่ทุก 180 วิ */
      g.reviveDrop = { x: target.x, y: target.y, team: killerTeam, wait: 0 };
      announce(g, `${src?.name ?? (killerTeam === 'blue' ? 'ทีมน้ำเงิน' : 'ทีมแดง')} สังหารบารอน INKLORD! ${killerTeam === playerOf(g).team ? 'ดรอป Ink Revive ที่พื้น — เดินไปเก็บ!' : 'บารอนเกิดใหม่ใน 180 วินาที'}`);
    } else {
      g.craylordAlive = false;
      g.craylordNext = g.time + DRAGON_RESPAWN_S; /* มังกรเกิดใหม่ทุก 90 วิ */
      /* every teammate still in the game (alive AND dead) gets the buff */
      for (const u of g.units) {
        if (!u.isHero || u.team !== killerTeam) continue;
        u.gold += 300;
        if (u.level >= 15) {
          u.gold += 200;
        } else {
          u.level += 1;
          u.skillPoints = (u.skillPoints ?? 0) + 1;
          u.maxHp += 92; u.dmg += 6;
          const mg = HERO_MANA[u.kind as HeroKind].regen >= 6 ? 26 : 20;
          u.maxMp += mg; u.manaRegen += 0.35; u.xp = 0;
          if (!u.dead) { u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.28); u.mp = Math.min(u.maxMp, u.mp + mg); }
          if (g.training) syncTrainingSkills(u);
          if (isBotUnit(u)) autoUpgradeBot(u);
          if (u.isPlayer && !u.dead) floatText(g, u.x, u.y - 150, 'CRAYLORD +1 เลเวล!', '#ffd60a', 22);
        }
        if (u.isPlayer) floatText(g, u.x, u.y - 128, '+300 ทอง', '#ffc93c', 20);
      }
      announce(g, `${src?.name ?? (killerTeam === 'blue' ? 'ทีมน้ำเงิน' : 'ทีมแดง')} สังหารมังกร CRAYLORD! ทั้งทีม +300 ทอง +1 เลเวล · มังกรเกิดใหม่ใน 90 วินาที`);
      for (let i = 0; i < 3; i++) {
        const c = ['#ff5d73', '#ffd60a', '#38b6ff'][i];
        burst(g, target.x + (i - 1) * 90, target.y - 80, c, 26, 300, 5);
      }
      g.events.push('levelup');
    }
    return;
  }
  if (target.kind === 'summon') {
    /* ink summon dissolves: no score, no gold/XP, never a hero */
    burst(g, target.x, target.y - 34, '#7b1fa2', 34, 280, 5);
    burst(g, target.x, target.y - 34, '#f5b301', 12, 200, 3.5);
    g.decals.push({ x: target.x, y: target.y, r: target.summonBig ? 110 : 64, life: 0, maxLife: 4, lava: false, seed: Math.random() * 9 });
    return;
  }
  if (target.isHero) {
    /* ตาย = เสียบัฟป่าทิ้งทั้งฟ้า/แดง (ไม่โอนให้ใคร) */
    target.blueBuffT = 0; target.redBuffT = 0;
    target.respawn = 4 + target.level * 1.15;
    if (target.team === 'blue') g.scoreRed++; else g.scoreBlue++;
    g.events.push('herodie');
    if (src?.isHero) {
      src.kills++; src.gold += 300;
      if (src.isPlayer) { floatText(g, src.x, src.y - 126, '+300 ทอง', '#ffc93c', 20); announce(g, `คุณสังหาร ${target.name}!`); }
      else if (target.isPlayer) announce(g, `${src.name} สังหารคุณ! รอเกิดใหม่...`);
      else announce(g, src.team === playerOf(g).team ? `${src.name} สังหาร ${target.name}!` : `${target.name} ฝั่งเราล้มลง!`);
    }
    /* assist gold: identical rule for the player and every bot */
    const assister = target.lastHitById >= 0 ? byId(g, target.lastHitById) : undefined;
    if (assister && assister.isHero && assister !== src && assister.team !== target.team
      && g.time - target.lastHitT < 6) {
      assister.assists++; assister.gold += 120;
      if (assister.isPlayer) floatText(g, assister.x, assister.y - 126, 'แอสซิสต์ +120 ทอง', '#ffc93c', 18);
    }
    for (const u of g.units) if (u.isHero && u.team !== target.team && dist(u.x, u.y, target.x, target.y) < 680) gainXp(g, u, 140);
  } else if (target.kind === 'jungle') {
    const big = target.maxHp > 1500;
    if (src?.isHero) {
      const gold = big ? 260 : 78;
      src.gold += gold;
      if (src.isPlayer) floatText(g, target.x, target.y - 90, `+${gold} ทอง`, '#ffc93c', 18);
      gainXp(g, src, big ? 220 : 85);
      if (big) announce(g, `${src.team === playerOf(g).team ? 'ทีมเรา' : 'ทีมศัตรู'} สังหารบอสคริสตัลป่า!`);
      /* บัฟป่า: ให้เมื่อกองนี้ตายเกลี้ยง (ตัวสุดท้าย) เท่านั้น —
         INKWELL WARDEN = บัฟฟ้า, EMBER STAMP BRUTE = บัฟแดง
         เก็บซ้ำ = รีเฟรชกลับเป็น 60 วิเต็ม */
      if (!g.units.some(u => u.kind === 'jungle' && u.campId === target.campId && !u.dead)) {
        if (target.name.includes('INKWELL WARDEN')) {
          src.blueBuffT = JUNGLE_BUFF_DURATION;
          floatText(g, src.x, src.y - 150, 'ได้บัฟฟ้า! ฟื้นฟูมานา 60 วิ', '#38b6ff', 20);
          burst(g, src.x, src.y - 50, '#38b6ff', 26, 240, 4);
          if (src.isPlayer) announce(g, 'บัฟฟ้า! ฟื้นฟูมานาแรง 60 วินาที');
        } else if (target.name.includes('EMBER STAMP BRUTE')) {
          src.redBuffT = JUNGLE_BUFF_DURATION;
          floatText(g, src.x, src.y - 150, 'ได้บัฟแดง! +ดาเมจ/เผาไหม้ 60 วิ', '#ff8c00', 20);
          burst(g, src.x, src.y - 50, '#ff8c00', 26, 240, 4);
          if (src.isPlayer) announce(g, 'บัฟแดง! +15% ดาเมจ โจมตีติดเผาไหม้ 60 วินาที');
        }
      }
    }
    /* CRUMPLED TITAN: ตัวใหญ่ตายแล้วแตกเป็นก้อนกระดาษเล็ก 2 ก้อน (แคมป์ยังไม่ respawn
       จนกว่าก้อนเล็กจะหมด — เช็ค some ด้านล่างจะเห็นก้อนเล็กที่เพิ่งเกิด) */
    if (target.name.includes('CRUMPLED TITAN') && !target.name.includes('ก้อนเล็ก')) {
      for (const off of [-70, 70]) {
        const lump = makeUnit('neutral', 'jungle',
          clamp(target.x + off, WORLD_MARGIN, WORLD_W - WORLD_MARGIN), target.y,
          'CRUMPLED TITAN (ก้อนเล็ก)', 'papergolem', 3, 'ป่า');
        lump.hp = lump.maxHp = 170; lump.dmg = 14; lump.drawH = 52; lump.radius = 16;
        lump.campId = target.campId; lump.homeX = lump.x; lump.homeY = lump.y;
        lump.aiMoveX = lump.x; lump.aiMoveY = lump.y;
        g.units.push(lump);
      }
      burst(g, target.x, target.y - 30, '#fbf7ea', 30, 260, 5);
    }
    if (!g.units.some(u => u.kind === 'jungle' && u.campId === target.campId && !u.dead)) {
      g.campRespawn[target.campId] = big ? 70 : 42;
    }
  } else {
    if (src?.isPlayer) { src.gold += 44; floatText(g, target.x, target.y - 72, '+44', '#ffc93c', 15); }
    else if (src?.isHero) src.gold += 44;
    for (const u of g.units) if (u.isHero && u.team !== target.team && dist(u.x, u.y, target.x, target.y) < 560) gainXp(g, u, 38);
  }
}

function fireProj(g: G, src: Unit, target: Unit, dmg: number, kind: string, color: string, speed = 640, dtype: 'phys' | 'magic' = 'phys') {
  const a = Math.atan2(target.y - 44 - (src.y - 56), target.x - src.x);
  g.projs.push({ x: src.x, y: src.y - 58, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, team: src.team, srcId: src.id, dmg, kind, color, radius: 8, pierce: false, life: 0, maxLife: 1.8, targetId: target.id, explode: 0, dtype, hitIds: new Set(), skill: SKILL_CAST_ID === src.id });
}
const heroDtype = (u: Unit): 'phys' | 'magic' => u.isHero ? HERO_INFO[u.kind as HeroKind].dtype : 'phys';
const skillScale = (u: Unit) => heroDtype(u) === 'magic' ? u.ap : (u.dmg - (u.isHero ? HERO_INFO[u.kind as HeroKind].dmg : 0)) * 0.7;

function basicAttack(g: G, u: Unit, target: Unit) {
  /* ตีทะลุกำแพงหินไม่ได้ (ป้อม/ฐานยิงข้ามกำแพงได้ตามเดิม) */
  if (wallsActive && !isStructure(u) && losBlocked(u.x, u.y, target.x, target.y, 38)) return;
  /* นักบุญลิควิด Q ป้ายลบคำผิด: Blind — โจมตีปกติพลาด (miss) ทั้งหมด
     ไม่โดนป้อม/ฐาน (ป้อมไม่ใช่โจมตีปกติของฮีโร่) */
  if ((u.blindT ?? 0) > 0 && !isStructure(target)) {
    u.atkAnim = 0.36; u.atkTimer = 1 / u.atkSpeed;
    u.facing = Math.atan2(target.y - u.y, target.x - u.x);
    faceDirFromDx(u, target.x - u.x);
    floatText(g, target.x, target.y - 118, 'MISS!', '#ffffff', 20);
    burst(g, target.x, target.y - 52, '#ffffff', 7, 150, 3);
    return;
  }
  /* ลาสต์ฮิตพลาดตามระดับ (เฉพาะบอทในแมตช์ปกติ ตีคริปที่ฆ่าได้):
     ง่ายพลาดบ่อย 35% · ปานกลางพลาดบ้าง 12% · ยากไม่พลาดเลย */
  if (!g.training && !u.isPlayer && !u.isGuest && !u.isHost && target.kind === 'creep'
    && g.difficulty !== 'hard' && target.hp <= u.dmg * 1.5
    && Math.random() < (g.difficulty === 'easy' ? 0.35 : 0.12)) {
    u.atkAnim = 0.36; u.atkTimer = 1 / u.atkSpeed;
    u.facing = Math.atan2(target.y - u.y, target.x - u.x);
    faceDirFromDx(u, target.x - u.x);
    return;
  }
  /* โจมตีปกติออกจากพุ่ม = เปิดตัวให้เห็น 1.5 วิแม้ยังยืนอยู่ในพุ่ม */
  if (u.isHero && bushIdAt(u.x, u.y) >= 0) u.bushRevealT = 1.5;
  u.atkAnim = 0.36; u.atkTimer = 1 / (u.atkSpeed * (u.atkBuffT > 0 ? 1.45 : 1));
  u.facing = Math.atan2(target.y - u.y, target.x - u.x);
  faceDirFromDx(u, target.x - u.x);
  const dt2 = heroDtype(u);
  if (isStructure(u)) {
    g.beams.push({ x1: u.x, y1: u.y, x2: target.x, y2: target.y, life: 0, maxLife: 0.22, color: TEAM_COLOR[u.team], width: 6, h1: u.kind === 'base' ? 280 : 215, h2: 52 });
    burst(g, target.x, target.y - 48, TEAM_COLOR[u.team], 12, 190, 4);
    g.events.push('laser'); damage(g, u, target, u.dmg, 'magic', true);
  } else if (u.isHero && u.kind === 'shield') {
    /* Eraser Tank basic: gray-white eraser-dust slam around the target */
    g.events.push('boom'); g.shake = Math.max(g.shake, 5);
    g.rings.push({ x: target.x, y: target.y, r: 8, maxR: 96, life: 0, color: '#d7d7d2' });
    burst(g, target.x, target.y - 10, '#d7d7d2', 22, 280, 5);
    burst(g, target.x, target.y - 10, '#9aa0a6', 14, 220, 4);
    for (const e of [...g.units]) {
      if (e.team !== u.team && !e.dead && dist(e.x, e.y, target.x, target.y) < 96) damage(g, u, e, u.dmg, 'phys', true);
    }
    if (isStructure(target) && dist(u.x, u.y, target.x, target.y) < 96 + target.radius) damage(g, u, target, u.dmg, 'phys', true);
  } else if (u.isHero && u.kind === 'sword') {
    /* Ink Samurai basic: short ink-brush wave, black-indigo (never crystal) */
    fireProj(g, u, target, u.dmg, 'wave', '#14213d', 620, 'phys');
    g.events.push('slash');
  } else if (u.isHero && u.kind === 'assassin') {
    /* Origami Ninja basic: spinning 4-point paper shuriken (never an arrow) */
    fireProj(g, u, target, u.dmg, 'shuriken', HERO_INFO.assassin.accent, 760, 'phys');
    g.events.push('slash');
  } else if (u.isHero && u.kind === 'bluemage') {
    /* Compass Mage basic: purple-blue geometric light line */
    fireProj(g, u, target, u.dmg + u.ap * 0.35, 'geo', HERO_INFO.bluemage.accent, 640, 'magic');
    g.events.push('magic');
  } else if (u.isHero && u.kind === 'mage') {
    /* Highlighter Mage basic: glowing orange-yellow neon stroke (never a fireball) */
    fireProj(g, u, target, u.dmg + u.ap * 0.35, 'neon', HERO_INFO.mage.accent, 640, 'magic');
    g.events.push('magic');
  } else if (u.isHero && u.kind === 'glue') {
    /* นักเล่นแร่กาวแท่ง basic: ก้อนกาวใสหยดเยิ้ม (โครงเมจเดิมชั่วคราว) */
    fireProj(g, u, target, u.dmg + u.ap * 0.35, 'glueblob', '#fde9c8', 640, 'magic');
    g.events.push('magic');
  } else if (u.isHero && u.kind === 'archer') {
    /* Pencil Sniper basic: black graphite lead rod, high speed (never an arrow) */
    fireProj(g, u, target, u.dmg, 'lead', '#2b2b2b', 1150, 'phys');
    g.events.push('shoot');
  } else if (u.isHero && u.kind === 'healer') {
    /* Ruler Tactician basic: emerald parallel-line wave */
    fireProj(g, u, target, u.dmg + u.ap * 0.3, 'rulerwave', HERO_INFO.healer.accent, 620, 'magic');
    g.events.push('magic');
  } else if (u.isHero && u.kind === 'sling') {
    /* Rubber Band Marksman basic: crumpled paper ball snapped at high speed */
    fireProj(g, u, target, u.dmg, 'paperball', HERO_INFO.sling.accent, 980, 'phys');
    g.events.push('shoot');
  } else if (u.isHero && u.kind === 'tape') {
    /* Scotch Tape Warden basic: short translucent tape strip slap */
    fireProj(g, u, target, u.dmg + u.ap * 0.25, 'tapebit', HERO_INFO.tape.accent, 640, 'phys');
    g.events.push('slash');
  } else if (u.isHero && u.kind === 'scissor') {
    /* Scissor Assassin basic: fast metallic scissor snip, X slash lines.
       E-sharpened next attack lunges into the target and slows it. */
    if (u.bladeNext) {
      u.bladeNext = false;
      const la = Math.atan2(target.y - u.y, target.x - u.x);
      u.dashT = 0.14; u.dashVx = Math.cos(la) * 1050; u.dashVy = Math.sin(la) * 1050; u.dashDmg = false;
      if (!isStructure(target)) target.slowT = Math.max(target.slowT, 1.1);
      g.events.push('dash');
    }
    g.events.push('slash');
    const cx = target.x, cy = target.y;
    g.beams.push({ x1: cx - 52, y1: cy - 30, x2: cx + 52, y2: cy + 30, life: 0, maxLife: 0.16, color: '#d7dee8', width: 6, h1: 86, h2: 40 });
    g.beams.push({ x1: cx - 52, y1: cy + 30, x2: cx + 52, y2: cy - 30, life: 0, maxLife: 0.16, color: HERO_INFO.scissor.accent, width: 6, h1: 40, h2: 86 });
    burst(g, cx, cy - 48, '#d7dee8', 10, 210, 3.5);
    damage(g, u, target, u.dmg, 'phys', true);
  } else if (u.isHero && u.kind === 'stamp') {
    /* Stamp Summoner basic: purple stamp-ink blob (never a fireball) */
    fireProj(g, u, target, u.dmg + u.ap * 0.35, 'inkblob', HERO_INFO.stamp.accent, 660, 'magic');
    g.events.push('magic');
  } else if (u.range > 120) {
    /* ranged creeps only — heroes never reach this branch */
    fireProj(g, u, target, u.dmg, 'arrow', TEAM_COLOR[u.team], 700, 'phys');
    g.events.push('shoot');
  } else if (u.kind === 'hammer') {
    g.events.push('boom'); g.shake = Math.max(g.shake, 7);
    g.rings.push({ x: target.x, y: target.y, r: 8, maxR: 112, life: 0, color: HERO_INFO.hammer.accent });
    g.decals.push({ x: target.x, y: target.y, r: 76, life: 0, maxLife: 5, lava: false, seed: Math.random() * 9 });
    burst(g, target.x, target.y - 12, '#457b9d', 28, 330, 5);
    for (const e of [...g.units]) {
      if (e.team !== u.team && !e.dead && !isStructure(e) && dist(e.x, e.y, target.x, target.y) < 112) damage(g, u, e, u.dmg, 'phys', true);
    }
    if (isStructure(target)) damage(g, u, target, u.dmg, 'phys', true);
  } else {
    g.events.push('slash');
    const col = u.isHero ? HERO_INFO[u.kind as HeroKind].accent : TEAM_COLOR[u.team];
    g.beams.push({ x1: u.x + Math.cos(u.facing) * 32, y1: u.y + Math.sin(u.facing) * 32, x2: target.x + (target.x - u.x) * 0.45, y2: target.y + (target.y - u.y) * 0.45, life: 0, maxLife: 0.16, color: col, width: 7, h1: 104, h2: 40 });
    burst(g, target.x, target.y - 48, col, 9, 190, 3.5);
    damage(g, u, target, u.dmg, dt2, true);
  }
}

/* ===== โจมตีปกติของผู้เล่น: พฤติกรรมโค้ดเก่า (ตีเองอัตโนมัติ) =====
   - ศัตรูอยู่ในระยะโจมตีของฮีโร่ตัวนั้น (p.range เดิม + รัศมีเป้า*0.7
     + เผื่อ 8 ตามสูตรเดิม): หันไปหาเป้าแล้วตีเองต่อเนื่องตามความเร็ว
     โจมตีเดิม ไม่ต้องกดปุ่มโจมตี
   - ล็อกเป้าไว้ (คลิกซ้าย/แตะศัตรู = attackTarget) หรือกดค้างปุ่มโจมตี
     บนมือถือ / Space บน PC (attackHeld): เดินเข้าหาเป้าจนเข้าระยะ
     แล้วตีต่อเนื่อง เป้าเดินออกนอกระยะก็เดินตาม ไม่หยุดตีกลางคัน
   - เลือกเป้าอัตโนมัติแบบเดิม: ศัตรูใกล้สุดในระยะ (ฮีโร่ศัตรูได้แต้ม
     พิเศษ -60 เหมือน nearestEnemy เดิม) รวมครีปป่า/บอส/ป้อม
     ฮีโร่ซ่อนในพุ่มที่มองไม่เห็นข้ามได้
   บอท/มินเนี่ยน/ครีปป่า/บอส/ป้อม ไม่ผ่านฟังก์ชันนี้เลย */
function nearestAttackable(g: G, p: Unit, maxD: number): Unit | null {
  let best: Unit | null = null, bestScore = 1e18;
  for (const e of g.units) {
    if (e.dead || e.team === p.team) continue;
    if (e.isHero && hiddenFromBlue(g, e)) continue;
    const d = dist(p.x, p.y, e.x, e.y);
    if (d > maxD) continue;
    const score = d - (e.isHero ? 60 : 0) - (e.hp / e.maxHp < 0.3 ? 80 : 0)
      + (isStructure(e) ? 140 : 0);
    if (score < bestScore) { bestScore = score; best = e; }
  }
  return best;
}
function updatePlayerAttack(g: G, p: Unit, dt: number, canChase: boolean) {
  if (p.dead || g.over || p.dashT > 0 || p.rootT > 0 || p.stunT > 0 || p.recallT > 0) return;
  let target: Unit | null = g.attackTarget >= 0 ? byId(g, g.attackTarget) ?? null : null;
  if (target && (target.dead || target.team === p.team
    || (target.isHero && hiddenFromBlue(g, target)))) {
    g.attackTarget = -1;
    target = null;
  }
  /* กดค้างปุ่มโจมตี/Space: ล็อกศัตรูใกล้สุดรอบตัวแล้วเดินเข้าหา */
  if (!target && g.attackHeld) target = nearestAttackable(g, p, 640);
  /* ไม่ได้สั่งอะไรเลย: ตีเองเฉพาะศัตรูที่อยู่ในระยะโจมตีแล้วเท่านั้น */
  if (!target) {
    target = nearestEnemy(g, p, p.range + 30)
      || g.units.filter(e => (e.kind === 'jungle' || e.kind === 'boss') && !e.dead
        && dist(e.x, e.y, p.x, p.y) < p.range + 30)[0]
      || structureNear(g, p, 20);
  }
  if (!target) return;
  if (dist(p.x, p.y, target.x, target.y) <= p.range + target.radius * 0.7 + 8) {
    p.facing = Math.atan2(target.y - p.y, target.x - p.x);
    faceDirFromDx(p, target.x - p.x);
    if (p.atkTimer <= 0) basicAttack(g, p, target);
  } else if (canChase && (g.attackTarget >= 0 || g.attackHeld)) {
    /* เป้าล็อก/กดปุ่มโจมตีค้างอยู่: เดินเข้าหาจนเข้าระยะ (อ้อมกำแพงหิน
       ผ่าน moveToward เดิม) แล้วตีต่อเนื่องเมื่อถึง */
    moveToward(p, target.x, target.y, dt);
  }
}
function enemiesOf(g: G, u: Unit): Unit[] {
  return g.units.filter(e => !e.dead && e.team !== u.team && (u.team === 'neutral' ? e.team !== 'neutral' : true));
}
function nearestEnemy(g: G, u: Unit, maxD: number, heroesOnly = false): Unit | null {
  let best: Unit | null = null, bestScore = 1e18;
  for (const e of enemiesOf(g, u)) {
    if (isStructure(e)) continue;
    if (heroesOnly && !e.isHero) continue;
    if (u.team !== 'neutral' && e.kind === 'jungle') continue;
    /* ฮีโร่ซ่อนในพุ่ม: บอท/มินเนี่ยน/ซัมมอน/ผู้เล่นออโต้ ห้ามเล็งเป้าแบบรู้ตำแหน่ง */
    if (e.isHero && u.team !== 'neutral' && hiddenFromViewer(g, e, u.team)) continue;
    const d = dist(u.x, u.y, e.x, e.y);
    if (d > maxD) continue;
    const score = d - (e.isHero ? 60 : 0) - (e.hp / e.maxHp < 0.3 ? 80 : 0);
    if (score < bestScore) { bestScore = score; best = e; }
  }
  return best;
}
function structureNear(g: G, u: Unit, extra = 160): Unit | null {
  let best: Unit | null = null, bestD = 1e18;
  for (const e of g.units) {
    if (e.team === u.team || e.team === 'neutral' || !isStructure(e) || e.dead) continue;
    const d = dist(u.x, u.y, e.x, e.y);
    /* BUGFIX ขอบแมพ: ป้อมเลนเดียวกันต้องชนะป้อมเลนอื่นเสมอ —
       เดิมวัดระยะตรง (Euclidean) ป้อมเลนข้างเคียงที่อยู่ใกล้กว่า
       จะถูกเลือก ทำให้ครีป/บอทเดินข้ามเลนเฉียงไปติดขอบแมพ
       แทนที่จะวิ่งตามเลนไปป้อมถัดไปของเลนตัวเอง */
    const offLane = u.lane >= 0 && u.lane < LANES.length && e.lane !== u.lane ? 1400 : 0;
    const score = d + offLane;
    if (d < u.range + e.radius + extra && score < bestD) { bestD = score; best = e; }
  }
  return best;
}
/* ===== ทิศหันซ้าย/ขวา (faceDir) — กฎเดียวทั้งเกม =====
   ใช้เครื่องหมายของ dx (targetX - x) ตัดสินเสมอ: dx < 0 = หันซ้าย (-1),
   dx > 0 = หันขวา (1) — เดินเฉียงที่ dy ใหญ่กว่า dx ก็ใช้เครื่องหมาย dx
   เหมือนกัน ห้ามใช้เกณฑ์ |cos| > 0.15/0.18 แบบเดิม (เดินเฉียงซ้ายบน
   ที่ dx นิดเดียวจะถูกเกณฑ์นั้นกลืนจนหันขวาค้าง) dx ใกล้ 0 จริงๆ
   (|dx| <= 2px) = คงทิศเดิมไว้ ไม่เด้งกลับเอง */
function faceDirFromDx(u: Unit, dx: number) {
  if (dx > 2) u.faceDir = 1;
  else if (dx < -2) u.faceDir = -1;
}
/* หันไปหาจุด (tx, ty) ทันที: facing = มุมเวกเตอร์, faceDir จากเครื่องหมาย dx */
function faceToward(u: Unit, tx: number, ty: number) {
  const dx = tx - u.x, dy = ty - u.y;
  if (dx * dx + dy * dy < 4) return;
  u.facing = Math.atan2(dy, dx);
  faceDirFromDx(u, dx);
}
function moveToward(u: Unit, tx: number, ty: number, dt: number, speedScale = 1) {
  tx = clamp(tx, WORLD_MARGIN, WORLD_W - WORLD_MARGIN);
  ty = clamp(ty, WORLD_MARGIN, WORLD_H - WORLD_MARGIN);
  const d0 = dist(u.x, u.y, tx, ty);
  if (d0 < 8) return true;
  let gx = tx, gy = ty;
  /* กำแพงหินขวางทางตรง -> เดินตาม A* waypoint อ้อมกำแพง (บอท/มินเนี่ยน/
     ครีปป่า/คลิกเดินของผู้เล่น) ไม่เดินชนกำแพงค้าง เส้นตรงโล่งเมื่อไหร่
     ทิ้ง path ทันที คำนวณ path ใหม่ไม่ถี่กว่าทุก ~0.9 วิต่อตัว */
  if (wallsActive && !isStructure(u)) {
    u.pathT = Math.max(0, (u.pathT ?? 0) - dt);
    if (!losBlocked(u.x, u.y, tx, ty, 42)) {
      u.pathPts = undefined;
    } else {
      const targetMoved = u.pathTx === undefined
        || dist(tx, ty, u.pathTx, u.pathTy ?? 0) > 190;
      if ((!u.pathPts || targetMoved) && (u.pathT ?? 0) <= 0) {
        u.pathPts = findWallPath(u.x, u.y, tx, ty) ?? undefined;
        u.pathI = 0; u.pathTx = tx; u.pathTy = ty;
        u.pathT = 0.9 + (u.id % 5) * 0.13;
      }
      if (u.pathPts) {
        while ((u.pathI ?? 0) < u.pathPts.length
          && dist(u.x, u.y, u.pathPts[u.pathI ?? 0][0], u.pathPts[u.pathI ?? 0][1]) < 36) {
          u.pathI = (u.pathI ?? 0) + 1;
        }
        const wp = u.pathPts[u.pathI ?? 0];
        if (wp) { gx = wp[0]; gy = wp[1]; }
      }
    }
  }
  const d = dist(u.x, u.y, gx, gy);
  if (d < 8) return d0 < 30;
  const a = Math.atan2(gy - u.y, gx - u.x);
  const spd = u.speed * (u.aiSpeedMul || 1) * speedScale * (u.stickyT > 0 ? 0.32 : u.slowT > 0 ? 0.55 : u.inkSlowT > 0 ? 0.7 : 1) * (u.atkBuffT > 0 ? 1.22 : 1) * ((u as any).sharpE_T > 0 ? 1.3 : 1);
  const step = Math.min(d, spd * dt);
  u.x += Math.cos(a) * step; u.y += Math.sin(a) * step;
  /* BUGFIX ขอบแมพ: ตำแหน่งตัวละครถูก clamp ใน playable bounds ทุกก้าว
     ไม่ให้เดิน/ไถลเลย margin ชิดขอบแมพตอนวิ่งตาม waypoint */
  clampUnitToWorld(u);
  u.facing = a;
  faceDirFromDx(u, gx - u.x);
  return d0 < 30 && gx === tx && gy === ty;
}
/* พุ่มที่จุด (x,y) อยู่ข้างใน: วงรีหมุนตามทิศเลน ไม่ใช่วงกลม */
function bushIdAt(x: number, y: number): number {
  for (let i = 0; i < BUSHES.length; i++) {
    const b = BUSHES[i];
    const dx = x - b.x, dy = y - b.y;
    if (Math.abs(dx) > 130 || Math.abs(dy) > 130) continue;
    const ca = Math.cos(b.angle), sa = Math.sin(b.angle);
    const lx = dx * ca + dy * sa, ly = -dx * sa + dy * ca;
    if ((lx / b.rx) * (lx / b.rx) + (ly / b.ry) * (ly / b.ry) <= 1) return i;
  }
  return -1;
}
function inBush(u: Unit): boolean {
  return bushIdAt(u.x, u.y) >= 0;
}
/* ===== กฎล่องหนในพุ่ม =====
   ฮีโร่ในพุ่มมองไม่เห็นจากฝั่งตรงข้ามเลย (ตัว/หลอดเลือด/ชื่อ/มินิแมพ)
   ยกเว้น: เปิดตัวอยู่ (bushRevealT>0 จากโจมตี/สกิลโดน/โดนสกิลหมู่/Flash),
   ฝั่งตรงข้ามมีฮีโร่อยู่ในพุ่มเดียวกัน (เห็นกันทันที), หรือพุ่มอยู่ในระยะยิง
   ป้อมของฝั่งตรงข้าม (ป้อมเปิดเผยเฉพาะพุ่มในระยะยิงเท่านั้น)
   มินเนี่ยนเลน ครีปป่า ซัมมอนตรายาง ไม่เปิดเผยตัวในพุ่มเด็ดขาด
   พุ่มไม่บล็อกการเดิน/สกิล ไม่ลดดาเมจ เป็นแค่ที่ซ่อนสายตา */
function hiddenFromViewer(g: G, u: Unit, viewerTeam: Team): boolean {
  if (g.training || !u.isHero || u.dead || u.team === viewerTeam || u.team === 'neutral') return false;
  if ((u.bushRevealT ?? 0) > 0) return false;
  const bid = bushIdAt(u.x, u.y);
  if (bid < 0) return false;
  for (const a of g.units) {
    if (a.dead || a.team !== viewerTeam) continue;
    if (a.isHero && bushIdAt(a.x, a.y) === bid) return false;
    if (a.kind === 'tower' && dist(a.x, a.y, u.x, u.y) <= a.range) return false;
  }
  return true;
}
/* hidden from the local player's team (blue in bot/host mode, red for guest) */
function hiddenFromBlue(g: G, u: Unit): boolean {
  return hiddenFromViewer(g, u, playerOf(g).team);
}
/* ผู้เล่นซ่อนสำเร็จจริงไหม (ใช้โชว์ป้าย "ซ่อนอยู่" + ขอบจอเขียว) */
function playerHiddenInBush(g: G): boolean {
  const p = playerOf(g);
  if (p.dead || bushIdAt(p.x, p.y) < 0) return false;
  return hiddenFromViewer(g, p, p.team === 'blue' ? 'red' : 'blue');
}
/* ศัตรูที่มองเห็นได้จริงเท่านั้น — บอท/มินเนี่ยน/ซัมมอนห้ามรู้ตำแหน่ง
   ฮีโร่ที่ซ่อนในพุ่มแบบโกง ทุกการเล็งเป้าผ่านตัวกรองนี้ */
function visibleFoeHero(g: G, u: Unit, maxD: number): Unit | null {
  let best: Unit | null = null, bestD = 1e18;
  for (const e of g.units) {
    if (!e.isHero || e.dead || e.team === u.team || e.team === 'neutral') continue;
    if (hiddenFromViewer(g, e, u.team)) continue;
    const d = dist(u.x, u.y, e.x, e.y);
    if (d < maxD && d < bestD) { bestD = d; best = e; }
  }
  return best;
}
/* ===== บอทใช้พุ่มเป็น =====
   - ห้ามแอบพุ่มเกิน 5 วินาทีติดกัน (bushTime นับต่อเนื่อง ครบ 5 วิ =
     ออกทันที คูลดาวน์เข้าพุ่ม 30 วิ) แล้วกลับไปฟาร์มคริป ดันเลน
     หรือถอยกลับบ้านตามสถานะจริง ไม่ยืนแอบรอเฉยๆ
   - เลือดน้อย / สู้ไม่ได้: ห้ามแอบพุ่มเด็ดขาด ให้ถอยกลับป้อมหรือ
     กลับบ้านตาม updateHeroAI แทน เลือดเต็มแล้วกลับมาเล่นเลนต่อ
   - ทีมกำลังไฟต์หรือดันป้อม: ห้ามแอบพุ่ม ต้องออกมาช่วยทีมทันที
   - สายลอบฆ่า/ป่า (และเลนอื่นนานๆ ครั้ง): เดินเข้าพุ่มริมเลน/ปากแม่น้ำ/
     ข้างเลนกลางรอจังหวะแก๊งก์ ศัตรูเดินผ่านระยะ 440 = พุ่งเข้าไฟท์
   - เลนหายตัว (ไม่เห็นศัตรูใกล้ๆ): เช็กพุ่มริมเลนใกล้ตัวเป็นครั้งคราว
     เดินเข้าไปในพุ่มจริงจึงจะเห็นคนที่ซ่อนอยู่ ไม่รู้ตำแหน่งล่วงหน้า */
/* ทีมกำลังไฟต์หรือดันป้อมอยู่ไหม: เพื่อนฮีโร่คนใดคนหนึ่งอยู่ใกล้
   ฮีโร่ศัตรู หรืออยู่ใกล้ป้อมศัตรู และอยู่ไม่ไกลจากบอทตัวนี้
   บอทห้ามแอบพุ่มในจังหวะนี้ ต้องออกมาช่วยทีม */
function teamFightNear(g: G, u: Unit): boolean {
  for (const ally of g.units) {
    if (!ally.isHero || ally.team !== u.team || ally.dead || ally === u) continue;
    if (dist(ally.x, ally.y, u.x, u.y) > 1300) continue;
    for (const foe of g.units) {
      if (!foe.isHero || foe.team === u.team || foe.dead) continue;
      if (dist(ally.x, ally.y, foe.x, foe.y) < 650) return true;
    }
    const tower = g.units.find(t => t.team !== u.team && isStructure(t) && !t.dead
      && dist(ally.x, ally.y, t.x, t.y) < 520);
    if (tower) return true;
  }
  return false;
}
const LANE_BUSH_IDX = [0, 1, 2, 3, 7, 8, 9, 10];
function botBushAI(g: G, u: Unit, dt: number): boolean {
  if (g.training || !u.isHero || u.dead) return false;
  const hpFrac = u.hp / u.maxHp;
  const foe = visibleFoeHero(g, u, 720);
  const myBush = bushIdAt(u.x, u.y);
  if (myBush >= 0) u.bushTime = (u.bushTime ?? 0) + dt; else u.bushTime = 0;
  const teamFight = teamFightNear(g, u);
  /* แอบพุ่มครบ 5 วิติดกัน หรือทีมกำลังไฟต์/ดันป้อม: ออกทันที
     แล้วให้ AI ปกติ (ถอย/ฟาร์ม/ดันเลน/ช่วยทีม) รับช่วงต่อเฟรมนี้เลย */
  if (myBush >= 0 && (u.bushTime >= 5 || teamFight)) {
    u.bushTime = 0; u.bushTarget = -1; u.bushCdT = 30; u.aiState = 'lane';
    return false;
  }
  /* กำลังทำแผนพุ่มอยู่ (หนีซ่อน / ดักรอ / เช็กพุ่ม) */
  if (u.bushTarget >= 0 && (u.aiState === 'bush-hide' || u.aiState === 'bush-ambush')) {
    const b = BUSHES[u.bushTarget];
    if (teamFight) {
      u.bushTarget = -1; u.bushCdT = 30; u.aiState = 'lane';
      return false; /* ทีมเริ่มไฟต์/ดันป้อมระหว่างดักรอ: เลิกแอบ ออกมาช่วยทีม */
    }
    u.bushWaitT -= dt;
    if (foe && dist(u.x, u.y, foe.x, foe.y) < 440
      && (u.aiState === 'bush-ambush' || hpFrac > 0.42)) {
      u.bushTarget = -1; u.bushCdT = 16 + Math.random() * 16;
      u.aiState = 'fight'; u.aiTargetId = foe.id;
      engage(g, u, foe, dt);
      return true;
    }
    if (u.bushWaitT <= 0) {
      u.bushTarget = -1;
      u.bushCdT = u.aiState === 'bush-hide' ? 7 : 22 + Math.random() * 22;
      u.aiState = 'lane';
      return false; /* หมดเวลารอ กลับไปเล่นตามปกติ (ถอย/ฟาร์ม/ดันเลน) */
    }
    if (myBush !== u.bushTarget) moveToward(u, b.x, b.y, dt, 1.05);
    else if (foe) {
      u.facing = Math.atan2(foe.y - u.y, foe.x - u.x);
      faceDirFromDx(u, foe.x - u.x);
    }
    return true;
  }
  /* เลือดน้อย / สู้ไม่ได้: ห้ามแอบพุ่มเด็ดขาด — ไม่เข้าพุ่มตรงนี้เลย
     ให้ updateHeroAI พาเดินถอยกลับป้อม/กลับบ้าน แล้วค่อยกลับมาเล่นเลนต่อ */
  /* ดักรอแก๊งก์ / เช็กพุ่มเมื่อเลนหายตัว */
  const assassinLike = u.lane === 3 || u.kind === 'assassin' || u.kind === 'scissor';
  if (!u.retreating && hpFrac > 0.55 && (u.bushCdT ?? 0) <= 0 && g.time < 620
    && !foe && myBush < 0 && !teamFight) {
    const limit = assassinLike ? 980 : 620;
    let best = -1, bestD = limit;
    for (const i of LANE_BUSH_IDX) {
      if (i >= BUSHES.length) continue; /* แมพเล็ก (3v3/1v1) มีพุ่มน้อยกว่า 5v5 */
      const d = dist(u.x, u.y, BUSHES[i].x, BUSHES[i].y);
      if (d < bestD) { bestD = d; best = i; }
    }
    /* เลนอื่นเช็กเฉพาะเมื่ออยู่ใกล้พุ่มมากและนานๆ ครั้ง (คูลดาวน์ยาวกว่า) */
    if (best >= 0 && (assassinLike || Math.random() < dt * 0.25)) {
      u.bushTarget = best;
      u.bushWaitT = 5; /* ดักรอได้สูงสุด 5 วิ (bushTime คุมอีกชั้น ครบแล้วออกทันที) */
      u.aiState = 'bush-ambush'; u.aiTargetId = -1;
      moveToward(u, BUSHES[best].x, BUSHES[best].y, dt);
      return true;
    }
  }
  return false;
}

/* AI skill: Q-like burst, supports heal/shield allies instead */
function aiSpecial(g: G, u: Unit) {
  if (u.kind === 'healer' || u.kind === 'shield' || u.kind === 'tape') {
    const ally = g.units.filter(a => a.team === u.team && a.isHero && !a.dead && dist(a.x, a.y, u.x, u.y) < 460)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (ally && ally.hp / ally.maxHp < 0.82 && u.cds[0] <= 0 && u.mp >= skillCost(u, 0)) {
      /* support bots pay the same Q mana + cooldown as everyone else */
      u.mp -= skillCost(u, 0); u.cds[0] = skillCdFor(u, 0);
      u.atkAnim = 0.4; u.facing = Math.atan2(ally.y - u.y, ally.x - u.x);
      if (u.kind === 'healer') { healUnit(g, ally, 130 + u.level * 18 + u.ap * 0.7, u); burst(g, ally.x, ally.y - 60, '#3ddc84', 22, 180, 4); }
      else { ally.shield = Math.max(ally.shield, Math.round((150 + u.level * 22) * 0.95)); ally.shieldT = 4; burst(g, ally.x, ally.y - 60, '#7ce7ff', 22, 180, 4); }
      g.events.push('heal');
      return;
    }
  }
  /* นักบุญลิควิด (บอท) E ป้ายลบความเสียหาย: ช่วยเพื่อนที่ติดสถานะ
     ผิดปกติก่อน (เป้าเดียวกับผู้เล่น: liquidECleanseTarget) ไม่งั้น
     เพื่อนเลือดน้อยกว่า 65% — ไม่ป้ายลมใส่เพื่อนเลือดเต็ม */
  if (u.kind === 'liquid' && skillUsable(u, 2) && u.cds[2] <= 0 && u.mp >= skillCost(u, 2)) {
    const ally = liquidECleanseTarget(g, u);
    if (ally && (hasAbnormalStatus(ally) || ally.hp / ally.maxHp < 0.65)) {
      castSkill(g, 2, ally.x, ally.y, u);
      return;
    }
  }
  /* นักบุญลิควิด (บอท) W บ่อลิควิดขาว: วางวงใส่กลุ่มศัตรู —
     จุดกึ่งกลางของศัตรูที่มองเห็นในระยะ 620 (castSkill ตัดระยะให้เอง) */
  if (u.kind === 'liquid' && skillUsable(u, 1) && u.cds[1] <= 0 && u.mp >= skillCost(u, 1)) {
    const pack = g.units.filter(e => e.team !== u.team && e.team !== 'neutral' && !e.dead && !isStructure(e)
      && !(e.isHero && hiddenFromViewer(g, e, u.team)) && dist(e.x, e.y, u.x, u.y) < 620);
    if (pack.length >= 2) {
      const cx = pack.reduce((s, e) => s + e.x, 0) / pack.length;
      const cy = pack.reduce((s, e) => s + e.y, 0) / pack.length;
      castSkill(g, 1, cx, cy, u);
      return;
    }
  }
  /* นักบุญลิควิด (บอท) R หน้ากระดาษเปล่า: ใช้ตอนทีมปะทะ (ศัตรู 2+ ในวง
     + เพื่อน 2+ ในวง) หรือมีโปรเจกไทล์ศัตรูเยอะ (2+ นัดในวง) —
     ไม่ป้ายลมตอนเลนเงียบ */
  if (u.kind === 'liquid' && skillUsable(u, 3) && u.cds[3] <= 0 && u.mp >= skillCost(u, 3)) {
    const purgeR = skillAoeFor(u, 3);
    const foeProjs = g.projs.filter(pr => pr.team !== u.team && pr.team !== 'neutral'
      && dist(pr.x, pr.y, u.x, u.y) <= purgeR + 120).length;
    const foeHeroes = g.units.filter(e => e.isHero && e.team !== u.team && !e.dead
      && dist(e.x, e.y, u.x, u.y) <= purgeR).length;
    const allyHeroes = g.units.filter(e => e.isHero && e.team === u.team && !e.dead
      && dist(e.x, e.y, u.x, u.y) <= purgeR).length;
    if (foeProjs >= 2 || (foeHeroes >= 2 && allyHeroes >= 2)) {
      castSkill(g, 3, u.x, u.y, u);
      return;
    }
  }
  const foe = nearestEnemy(g, u, 540, true) || nearestEnemy(g, u, 420);
  if (!foe) return;
  u.atkAnim = 0.42; u.facing = Math.atan2(foe.y - u.y, foe.x - u.x);
  faceDirFromDx(u, foe.x - u.x);
  /* bots use the full themed kit too: Q mostly, W/E/R when it fits */
  const roll = Math.random();
  let slot = 0;
  /* difficulty: easy mostly pokes with Q, hard combos W/E/R far more often */
  const qCut = g.difficulty === 'easy' ? 0.92 : g.difficulty === 'hard' ? 0.30 : 0.55;
  const wCut = g.difficulty === 'easy' ? 0.93 : g.difficulty === 'hard' ? 0.58 : 0.72;
  const eCut = g.difficulty === 'easy' ? 0.98 : g.difficulty === 'hard' ? 0.82 : 0.88;
  if (u.hp / u.maxHp < 0.35 && (u.kind === 'assassin' || u.kind === 'sword' || u.kind === 'archer' || u.kind === 'scissor')) slot = 2;
  else if (roll < qCut) slot = 0;
  else if (roll < wCut) slot = 1;
  else if (roll < eCut) slot = 2;
  else slot = 3;
  /* bots obey the exact same mana/cooldown rules and manage their mana:
     R is saved for a good moment, and nothing is cast without the mana */
  if (slot === 3) {
    const nearbyFoes = g.units.filter(e => e.isHero && e.team !== u.team && !e.dead
      && dist(e.x, e.y, u.x, u.y) < 430).length;
    /* R กบเหลางับประชิดตัวเดียว: บอทใช้เฉพาะตอนฮีโร่ศัตรูอยู่ในระยะงับจริง */
    const goodMoment = u.kind === 'sharpener'
      ? foe.isHero && dist(foe.x, foe.y, u.x, u.y) <= SHARPENER_BITE_RANGE
      : u.kind === 'liquid'
        ? g.projs.filter(pr => pr.team !== u.team && pr.team !== 'neutral'
            && dist(pr.x, pr.y, u.x, u.y) < skillAoeFor(u, 3) + 120).length >= 2 || nearbyFoes >= 2
        : foe.hp / foe.maxHp < 0.55 || nearbyFoes >= 2 || u.hp / u.maxHp < 0.35;
    if (!goodMoment) slot = 0;
  }
  if (u.cds[slot] > 0 || u.mp < skillCost(u, slot)) slot = 0;
  if (u.cds[0] > 0 || u.mp < skillCost(u, 0)) return; /* hold skills, regen mana */
  /* difficulty aim: hard leads the target's movement, easy aims sloppily */
  let aimX = foe.x, aimY = foe.y;
  if (g.difficulty === 'hard' && foe.moving) {
    aimX += Math.cos(foe.facing) * foe.curSpeed * 0.38;
    aimY += Math.sin(foe.facing) * foe.curSpeed * 0.38;
  } else if (g.difficulty === 'easy') {
    aimX += (Math.random() - 0.5) * 260;
    aimY += (Math.random() - 0.5) * 260;
  } else {
    aimX += (Math.random() - 0.5) * 90;
    aimY += (Math.random() - 0.5) * 90;
  }
  castSkill(g, slot, aimX, aimY, u);
}

/* Stamp Summoner ink summons: own unit kind, never a hero / never the
   player, capped per owner, limited lifetime, dissolves into ink. */
function spawnSummon(g: G, owner: Unit, x: number, y: number, big: boolean): Unit {
  const mine = g.units.filter(u => u.kind === 'summon' && u.ownerId === owner.id && !u.dead);
  const cap = big ? 5 : 4;
  while (mine.length >= cap) {
    const old = mine.shift()!;
    old.dead = true; old.hp = 0;
    burst(g, old.x, old.y - 30, '#7b1fa2', 20, 220, 4);
  }
  const u = makeUnit(owner.team, 'summon',
    clamp(x, WORLD_MARGIN, WORLD_W - WORLD_MARGIN),
    clamp(y, WORLD_MARGIN, WORLD_H - WORLD_MARGIN),
    big ? 'โกเลมหมึก' : 'สมุนหมึก', big ? 'inkgolem' : 'inkminion', owner.lane, 'ซัมมอนตรายาง', false);
  u.ownerId = owner.id; u.summonBig = big; u.summonT = big ? 12 : 14;
  u.level = owner.level;
  /* รีบาลานซ์ตราปั๊ม: ลูกน้องเลือด -10% ดาเมจ -5% กันดันเลนเก่งเกิน */
  if (big) {
    u.hp = u.maxHp = Math.round((1150 + owner.level * 95) * 0.9); u.dmg = Math.round((56 + owner.level * 5 + owner.ap * 0.25) * 0.95);
    u.range = 95; u.speed = 262; u.atkSpeed = 0.85; u.radius = 34; u.drawH = 152; u.armor = 38; u.mr = 34;
  } else {
    u.hp = u.maxHp = Math.round((330 + owner.level * 38) * 0.9); u.dmg = Math.round((27 + owner.level * 3.2 + owner.ap * 0.16) * 0.95);
    u.range = 78; u.speed = 302; u.atkSpeed = 1.12; u.radius = 18; u.drawH = 76; u.armor = 16; u.mr = 16;
  }
  u.baseRange = u.range;
  u.facing = owner.facing; u.faceDir = owner.faceDir;
  u.homeX = u.x; u.homeY = u.y; u.aiMoveX = u.x; u.aiMoveY = u.y;
  g.units.push(u);
  burst(g, u.x, u.y - 40, '#7b1fa2', big ? 46 : 26, 300, 5);
  burst(g, u.x, u.y - 40, '#f5b301', 14, 220, 3.5);
  g.rings.push({ x: u.x, y: u.y, r: 8, maxR: big ? 150 : 86, life: 0, color: '#7b1fa2' });
  return u;
}
function castQ(g: G, u: Unit, aimX: number, aimY: number, power = 1) {
  const a = Math.atan2(aimY - u.y, aimX - u.x);
  const sc = skillScale(u);
  const mk = (ang: number, dmg: number, kind: string, color: string, speed: number, radius: number, pierce: boolean, explode: number, dtype: 'phys' | 'magic', life = 1.05) => {
    g.projs.push({ x: u.x, y: u.y - 62, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, team: u.team, srcId: u.id, dmg: dmg * power, kind, color, radius, pierce, life: 0, maxLife: life, targetId: -1, explode, dtype, hitIds: new Set() });
  };
  /* Q for every hero — explicit case per heroId, nothing falls to default */
  switch (u.kind) {
    case 'sword':
      /* Ink Samurai Q: curving ink-brush wave, black-indigo */
      mk(a, 132 + u.level * 18 + sc, 'wave', '#14213d', 670, 46, true, 0, 'phys', 0.95);
      g.rings.push({ x: u.x, y: u.y, r: 8, maxR: 105, life: 0, color: '#14213d' });
      g.events.push('slash'); break;
    case 'archer':
      /* Pencil Sniper Q: single black lead rod piercing the whole line */
      mk(a, 150 + u.level * 16 + sc, 'lead', '#2b2b2b', 1250, 13, true, 0, 'phys', 0.85);
      g.events.push('shoot'); break;
    case 'assassin': {
      /* Origami Ninja Q: 3 spinning paper shurikens. A human player
         aims the fan angle themselves (no auto-lock, no homing, the
         shurikens fly exactly along the aimed angle); bots keep the
         original chaining-to-3-targets behaviour untouched. */
      const humanAim = !!(u.isPlayer || u.isGuest || u.isHost);
      const foes = humanAim ? [] : g.units.filter(e => e.team !== u.team && e.team !== 'neutral' && !e.dead && !isStructure(e))
        .sort((x, y) => dist(u.x, u.y, x.x, x.y) - dist(u.x, u.y, y.x, y.y)).slice(0, 3);
      if (humanAim) {
        for (let i = -1; i <= 1; i++) {
          const fa = a + i * 0.12;
          g.projs.push({ x: u.x, y: u.y - 62, vx: Math.cos(fa) * 840, vy: Math.sin(fa) * 840, team: u.team, srcId: u.id, dmg: (96 + u.level * 14 + sc) * power, kind: 'shuriken', color: HERO_INFO.assassin.accent, radius: 10, pierce: false, life: 0, maxLife: 0.9, targetId: -1, explode: 0, dtype: 'phys', hitIds: new Set() });
        }
      } else if (foes.length) {
        for (const f of foes) {
          const fa = Math.atan2(f.y - u.y, f.x - u.x);
          g.projs.push({ x: u.x, y: u.y - 62, vx: Math.cos(fa) * 840, vy: Math.sin(fa) * 840, team: u.team, srcId: u.id, dmg: (96 + u.level * 14 + sc) * power, kind: 'shuriken', color: HERO_INFO.assassin.accent, radius: 10, pierce: false, life: 0, maxLife: 0.9, targetId: f.id, explode: 0, dtype: 'phys', hitIds: new Set() });
        }
      } else {
        for (let i = -1; i <= 1; i++) mk(a + i * 0.12, 96 + u.level * 14 + sc, 'shuriken', HERO_INFO.assassin.accent, 840, 10, true, 0, 'phys', 0.8);
      }
      g.events.push('slash'); break;
    }
    case 'glue': /* นักเล่นแร่กาวแท่ง Q: โครงเมจเดิมชั่วคราว */
    case 'mage':
      /* Highlighter Mage Q: neon stroke that leaves a burning stroke zone */
      mk(a, 128 + u.level * 17 + sc, 'neon', HERO_INFO.mage.accent, 700, 18, false, 0, 'magic', 1.1);
      g.events.push('magic'); break;
    case 'bluemage':
      /* Compass Mage Q: straight geometric light radius line, pierces
         บัฟดาเมจสกิล +45%: คูณทั้งเบส (122+เลเวล) และสเกล AP (sc) */
      mk(a, (122 + u.level * 17 + sc) * 1.45, 'geo', HERO_INFO.bluemage.accent, 780, 15, true, 0, 'magic', 0.95);
      g.events.push('magic'); break;
    case 'liquid': {
      /* นักบุญลิควิด Q ป้ายลบคำผิด: ป้ายลิควิดขาวใส่ฮีโร่ศัตรูใกล้สุด
         ในระยะตัวเดียว ติด Blind 2.5 วิ (โจมตีปกติพลาด miss) + ดาเมจ
         เล็กน้อย เอฟเฟกต์คราบขาวบนตัวเหยื่อ (วาดใน drawSpriteUnit
         ตาม blindT) ไม่มีฮีโร่ศัตรูในระยะ = precheck ใน castSkill
         คืนมานา/CD ให้แล้ว ไม่มาถึงตรงนี้ */
      const prey = nearestEnemy(g, u, skillRangeFor(u, 0), true);
      if (!prey) break;
      prey.blindT = Math.max(prey.blindT ?? 0, 2.5);
      g.beams.push({ x1: u.x, y1: u.y - 62, x2: prey.x, y2: prey.y - 52, life: 0, maxLife: 0.28, color: '#ffffff', width: 7, h1: 96, h2: 76 });
      g.rings.push({ x: prey.x, y: prey.y, r: 8, maxR: 84, life: 0, color: '#ffffff' });
      burst(g, prey.x, prey.y - 54, '#ffffff', 26, 240, 4.5);
      burst(g, prey.x, prey.y - 54, '#fbf7ea', 14, 180, 3.5);
      floatText(g, prey.x, prey.y - 150, 'Blind! ตีพลาด 2.5 วิ', '#ffffff', 20);
      damage(g, u, prey, (50 + u.level * 7 + sc * 0.4) * power, 'magic');
      g.events.push('magic'); break;
    }
    case 'healer': {
      /* Ruler Tactician Q: heal the weakest ally AND smack the nearest enemy */
      const ally = g.units.filter(x => x.team === u.team && x.isHero && !x.dead && dist(x.x, x.y, u.x, u.y) < 520)
        .sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0] || u;
      healUnit(g, ally, (150 + u.level * 20 + sc * 0.8) * power, u);
      g.beams.push({ x1: u.x, y1: u.y, x2: ally.x, y2: ally.y, life: 0, maxLife: 0.3, color: '#3ddc84', width: 5, h1: 96, h2: 76 });
      burst(g, ally.x, ally.y - 60, '#3ddc84', 26, 190, 4);
      const foe = nearestEnemy(g, u, 460);
      if (foe) {
        const fa = Math.atan2(foe.y - u.y, foe.x - u.x);
        g.projs.push({ x: u.x, y: u.y - 62, vx: Math.cos(fa) * 640, vy: Math.sin(fa) * 640, team: u.team, srcId: u.id, dmg: (70 + u.level * 12 + sc * 0.6) * power, kind: 'rulerwave', color: HERO_INFO.healer.accent, radius: 14, pierce: false, life: 0, maxLife: 0.9, targetId: foe.id, explode: 0, dtype: 'magic', hitIds: new Set() });
      }
      g.events.push('heal'); break;
    }
    case 'shield': {
      /* Eraser Tank Q: wide gray-white eraser-dust slam + slow */
      const cx = u.x + Math.cos(a) * 95, cy = u.y + Math.sin(a) * 95;
      g.shake = Math.max(g.shake, 9); g.events.push('boom');
      g.rings.push({ x: cx, y: cy, r: 10, maxR: 200, life: 0, color: '#d7d7d2' });
      g.decals.push({ x: cx, y: cy, r: 150, life: 0, maxLife: 5, lava: false, seed: Math.random() * 9 });
      burst(g, cx, cy - 14, '#d7d7d2', 40, 400, 5.5);
      burst(g, cx, cy - 14, '#9aa0a6', 24, 320, 4.5);
      for (const e of [...g.units]) {
        if (e.team !== u.team && e.team !== 'neutral' && !e.dead && dist(e.x, e.y, cx, cy) < 200) {
          e.slowT = Math.max(e.slowT, 1.6);
          damage(g, u, e, (110 + u.level * 15 + sc) * power, 'phys');
        }
      }
      break;
    }
    case 'hammer': {
      /* Clip Knight Q: navy paperclip-wire slash in front */
      const cx = u.x + Math.cos(a) * 110, cy = u.y + Math.sin(a) * 110;
      g.shake = Math.max(g.shake, 7); g.events.push('slash');
      g.rings.push({ x: cx, y: cy, r: 10, maxR: 150, life: 0, color: HERO_INFO.hammer.accent });
      burst(g, cx, cy - 20, HERO_INFO.hammer.accent, 30, 360, 5);
      for (const e of [...g.units]) {
        if (e.team !== u.team && e.team !== 'neutral' && !e.dead && dist(e.x, e.y, cx, cy) < 160) {
          damage(g, u, e, (120 + u.level * 15 + sc) * power, 'phys');
        }
      }
      break;
    }
    case 'sling':
      /* Rubber Band Marksman Q ดีดสามเส้น: 3 rubber bands in a fan */
      for (let i = -1; i <= 1; i++) {
        mk(a + i * 0.17, 82 + u.level * 13 + sc, 'band', HERO_INFO.sling.accent, 920, 12, true, 0, 'phys', 0.72);
      }
      g.rings.push({ x: u.x, y: u.y, r: 8, maxR: 92, life: 0, color: HERO_INFO.sling.accent });
      g.events.push('shoot'); break;
    case 'tape': {
      /* Scotch Tape Warden Q แปะดึงตัว: straight tape strip, pulls + slows on hit */
      const tx2 = u.x + Math.cos(a) * 520, ty2 = u.y + Math.sin(a) * 520;
      g.projs.push({ x: u.x, y: u.y - 62, vx: Math.cos(a) * 780, vy: Math.sin(a) * 780, team: u.team, srcId: u.id, dmg: (78 + u.level * 12 + sc) * power, kind: 'tapeline', color: HERO_INFO.tape.accent, radius: 15, pierce: false, life: 0, maxLife: 0.72, targetId: -1, explode: 0, dtype: 'phys', hitIds: new Set(), pull: true });
      g.beams.push({ x1: u.x, y1: u.y, x2: tx2, y2: ty2, life: 0, maxLife: 0.22, color: 'rgba(120,220,240,0.9)', width: 5, h1: 86, h2: 60 });
      g.events.push('slash'); break;
    }
    case 'scissor': {
      /* Scissor Assassin Q ตัดฉับ: X slash in front, guaranteed crit
         damage on enemies below 40% HP */
      const cx = u.x + Math.cos(a) * 125, cy = u.y + Math.sin(a) * 125;
      g.shake = Math.max(g.shake, 6); g.events.push('slash');
      const pxn = -Math.sin(a), pyn = Math.cos(a);
      g.beams.push({ x1: cx - Math.cos(a) * 60 - pxn * 95, y1: cy - Math.sin(a) * 60 - pyn * 95, x2: cx + Math.cos(a) * 60 + pxn * 95, y2: cy + Math.sin(a) * 60 + pyn * 95, life: 0, maxLife: 0.24, color: '#d7dee8', width: 8, h1: 110, h2: 46 });
      g.beams.push({ x1: cx - Math.cos(a) * 60 + pxn * 95, y1: cy - Math.sin(a) * 60 + pyn * 95, x2: cx + Math.cos(a) * 60 - pxn * 95, y2: cy + Math.sin(a) * 60 - pyn * 95, life: 0, maxLife: 0.24, color: HERO_INFO.scissor.accent, width: 8, h1: 46, h2: 110 });
      g.rings.push({ x: cx, y: cy, r: 8, maxR: 150, life: 0, color: '#d7dee8' });
      burst(g, cx, cy - 30, '#d7dee8', 26, 340, 4.5);
      for (const e of [...g.units]) {
        if (e.team !== u.team && e.team !== 'neutral' && !e.dead && dist(e.x, e.y, cx, cy) < 175) {
          const lowHp = e.hp / e.maxHp < 0.4;
          if (lowHp) floatText(g, e.x, e.y - 140, 'ตัดฉับ CRIT!', '#ffd60a', 21);
          damage(g, u, e, (138 + u.level * 17 + sc) * power * (lowHp ? 1.75 : 1), 'phys');
        }
      }
      break;
    }
    case 'stamp': {
      /* Stamp Summoner Q ประทับตรา: stamp slam at the aim point, AoE
         magic damage + รอยตรา armour-shred mark */
      const cx = u.x + Math.cos(a) * Math.min(dist(u.x, u.y, aimX, aimY), 520);
      const cy = u.y + Math.sin(a) * Math.min(dist(u.x, u.y, aimX, aimY), 520);
      g.shake = Math.max(g.shake, 7); g.events.push('boom');
      g.rings.push({ x: cx, y: cy, r: 12, maxR: 195, life: 0, color: HERO_INFO.stamp.accent });
      g.rings.push({ x: cx, y: cy, r: 8, maxR: 130, life: 0, color: '#f5b301' });
      g.decals.push({ x: cx, y: cy, r: 140, life: 0, maxLife: 3.2, lava: false, seed: Math.random() * 9 });
      burst(g, cx, cy - 24, '#7b1fa2', 40, 380, 5);
      burst(g, cx, cy - 24, '#f5b301', 18, 300, 4);
      for (const e of [...g.units]) {
        if (e.team !== u.team && e.team !== 'neutral' && !e.dead && dist(e.x, e.y, cx, cy) < 195) {
          e.stampMarkT = Math.max(e.stampMarkT, 3);
          if (e.isHero) floatText(g, e.x, e.y - 138, 'รอยตรา เกราะลด!', '#c77dff', 16);
          damage(g, u, e, (122 + u.level * 16 + sc) * power, 'magic');
        }
      }
      break;
    }
    case 'sharpener': {
      /* เพชฌฆาตกบเหลา Q สายสลิงดึงไกล: ยิงสลิงเส้นตรงตามทิศเล็ง
         โดนฮีโร่ศัตรูตัวแรก = ดึงมาอยู่หน้าตัวทันที + ดาเมจ
         ไม่โดนครีป/ป้อม/ครีปป่าเลย (กระสุน kind 'chain' ข้ามทุกอย่าง
         ที่ไม่ใช่ฮีโร่ในลูปชน) ไม่โดนใคร = สลิงบินสุดระยะแล้วหดกลับเฉยๆ */
      g.projs.push({ x: u.x, y: u.y - 62, vx: Math.cos(a) * 980, vy: Math.sin(a) * 980, team: u.team, srcId: u.id, dmg: (112 + u.level * 15 + sc) * power, kind: 'chain', color: HERO_INFO.sharpener.accent, radius: 16, pierce: false, life: 0, maxLife: 0.62, targetId: -1, explode: 0, dtype: 'phys', hitIds: new Set() });
      g.events.push('slash'); break;
    }
    default: break;
  }
}

/* ===== Recall: วาร์ปกลับจุดเกิด (ใช้ได้ Bot / ห้อง / ฝึกซ้อม) =====
   กด Recall (ปุ่มบน HUD / ปุ่ม B บน PC / ปุ่ม 48px บนมือถือ) -> ร่าย 3 วิ
   แสดงวงร่าย + แถบเวลา ห้ามขยับ/โจมตี/ใช้สกิล โดนดาเมจหรือขยับ = ยกเลิกทันที
   ร่ายจบวาร์ปกลับจุดเกิดทีมตัวเอง + เลือด/มานาเต็ม (ระบบฐาน) คูลดาวน์ 60 วิ */
const RECALL_TIME = 3;
const RECALL_CD = 60;
function recallHome(g: G, u: Unit): [number, number] {
  if (g.training) return [TRAIN_CENTER.x, TRAIN_CENTER.y];
  const home = u.team === 'blue' ? BLUE_HOME : RED_HOME;
  return [home.x + (u.team === 'blue' ? 170 : -170), home.y + (u.id % 3 - 1) * 90];
}
function startRecall(g: G, u: Unit): boolean {
  if (u.dead || g.over || u.recallT > 0) return false;
  if ((u.recallCd ?? 0) > 0) {
    if (u.isPlayer || u.isGuest) {
      floatText(g, u.x, u.y - 152, 'Recall ยังไม่พร้อม', '#e0323f', 20);
      if (u.isPlayer) { g.shopMsg = 'Recall ยังไม่พร้อม'; g.events.push('deny'); }
    }
    return false;
  }
  u.recallT = RECALL_TIME;
  u.dashT = 0;
  if (u.isPlayer) { g.hasMove = false; g.attackTarget = -1; announce(g, 'กำลัง Recall 3 วินาที ห้ามขยับ/โจมตี/ใช้สกิล!'); }
  burst(g, u.x, u.y - 50, '#7ce7ff', 24, 220, 4);
  g.rings.push({ x: u.x, y: u.y, r: 8, maxR: 110, life: 0, color: '#7ce7ff' });
  g.events.push('heal');
  return true;
}
function cancelRecall(g: G, u: Unit, why: string) {
  if (u.recallT <= 0) return;
  u.recallT = 0;
  if (u.isPlayer) { floatText(g, u.x, u.y - 152, why, '#e0323f', 19); announce(g, 'Recall ถูกยกเลิก!'); g.events.push('deny'); }
}
function finishRecall(g: G, u: Unit) {
  u.recallT = 0;
  u.recallCd = RECALL_CD;
  u.dashT = 0;
  const [hx, hy] = recallHome(g, u);
  u.x = hx; u.y = hy; u.prevX = hx; u.prevY = hy;
  /* กลับถึงฐาน: เลือด/มานาเต็มตามระบบฐาน */
  u.hp = u.maxHp; u.mp = u.maxMp;
  burst(g, u.x, u.y - 54, '#7ce7ff', 36, 260, 5);
  g.rings.push({ x: u.x, y: u.y, r: 10, maxR: 130, life: 0, color: '#7ce7ff' });
  if (u.isPlayer) announce(g, 'Recall สำเร็จ! กลับฐานแล้ว เลือด/มานาเต็ม');
  g.events.push('heal');
}
/* R เพชฌฆาตกบเหลา งับล็อกตัว: เป้าคือฮีโร่ศัตรูที่ใกล้สุดตัวเดียวในระยะประชิด
   เท่านั้น (ไม่โดนครีป/ป้อม/วงกว้าง) มองไม่เห็นในพุ่ม = งับไม่ได้ */
function sharpenerBiteTarget(g: G, p: Unit): Unit | undefined {
  return g.units
    .filter(e => e.isHero && e.team !== p.team && e.team !== 'neutral' && !e.dead
      && !hiddenFromViewer(g, e, p.team) && dist(e.x, e.y, p.x, p.y) <= SHARPENER_BITE_RANGE)
    .sort((x, y) => dist(x.x, x.y, p.x, p.y) - dist(y.x, y.y, p.x, p.y))[0];
}
/* นักบุญลิควิด Q ป้ายลบคำผิด: เป้าคือฮีโร่ศัตรูใกล้สุดตัวเดียวในระยะสกิล
   Q เท่านั้น (มองไม่เห็นในพุ่ม = ป้ายไม่ได้) ใช้ทั้ง precheck ใน castSkill
   และตัวเลือกเป้าใน castQ ให้ตรงกันเป๊ะ */
function liquidBlindTarget(g: G, p: Unit): Unit | null {
  return nearestEnemy(g, p, skillRangeFor(p, 0), true);
}
/* นักบุญลิควิด E ป้ายลบความเสียหาย: สถานะผิดปกติที่ล้างได้ทั้งหมด —
   slow (slowT/inkSlowT/stickyT) · stun · root · blind · DoT (burn/bite)
   · grievous (ตัดฮีล) */
function hasAbnormalStatus(u: Unit): boolean {
  return u.stunT > 0 || u.slowT > 0 || u.rootT > 0 || u.blindT > 0
    || u.inkSlowT > 0 || u.stickyT > 0 || u.grievousT > 0
    || u.burnT > 0 || (u.biteT ?? 0) > 0;
}
/* เป้า E: เพื่อนร่วมทีมในระยะที่ติดสถานะผิดปกติก่อน (เลือดน้อยสุดใน
   กลุ่มนั้น) ถ้าไม่มีใครติดสถานะ = เพื่อนเลือดน้อยสุดในระยะ
   ไม่มีเพื่อนในระยะเลย = null (ผู้ร่ายใช้ตัวเอง) */
function liquidECleanseTarget(g: G, p: Unit): Unit | null {
  const range = skillRangeFor(p, 2);
  const mates = g.units.filter(x => x.team === p.team && x.isHero && !x.dead && x !== p
    && dist(x.x, x.y, p.x, p.y) <= range);
  if (!mates.length) return null;
  const sick = mates.filter(hasAbnormalStatus)
    .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
  if (sick.length) return sick[0];
  return mates.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
}
export function castSkill(g: G, slot: number, aimX: number, aimY: number, actor?: Unit, wallAngle?: number) {
  const p = actor || playerOf(g);
  /* training switches apply to the local player only, never to bots */
  const trainFree = !!(g.training && p.isPlayer && g.train);
  if (p.dead || g.over) return;
  /* เพชฌฆาตกบเหลา W ผงขี้ดินสอ = toggle เปิด-ปิด: กำลังเปิดอยู่กดอีกครั้ง
     คือปิดทันที ไม่เสียค่ามานา/คูลดาวน์ (เปิดใหม่ค่อยเสียตาม HERO_MANA เดิม) */
  if (slot === 1 && p.kind === 'sharpener' && p.dustOn) {
    p.dustOn = false; p.dustTickT = 0;
    burst(g, p.x, p.y - 40, '#3a3a3a', 16, 200, 4);
    g.rings.push({ x: p.x, y: p.y, r: 10, maxR: Math.round(skillAoeFor(p, 1)), life: 0, color: '#3a3a3a' });
    if (p.isPlayer || p.isGuest) floatText(g, p.x, p.y - 150, 'ปิดผงขี้ดินสอ', '#3a3a3a', 18);
    g.events.push('magic');
    return;
  }
  /* Locked skill first: no mana, no cooldown, no effect — just the unlock hint.
     Same skillUsable() rule as the HUD. In training, reaching the unlock
     level IS the unlock: sync first (auto Lv.1, or maxed at Lv.15) so a
     Lv.15 hero can never be told "ปลดล็อกที่เลเวล 3" again. */
  if (p.isHero && !skillUsable(p, slot)) {
    if (g.training && p.level >= SKILL_UNLOCK[slot]) syncTrainingSkills(p);
    if (!skillUsable(p, slot)) {
      if (p.isPlayer || p.isGuest) {
        floatText(g, p.x, p.y - 152, `ปลดล็อกที่เลเวล ${SKILL_UNLOCK[slot]}`, '#6f6450', 22);
        if (p.isPlayer) g.events.push('deny');
      }
      return;
    }
  }
  if (!trainFree || !g.train!.noCd) { if (p.cds[slot] > 0) return; }
  const cost = skillCost(p, slot);
  if (!(trainFree && g.train!.infMana) && p.mp < cost) {
    /* not enough mana: warn, deduct nothing, start no cooldown */
    if (p.isPlayer || p.isGuest) {
      floatText(g, p.x, p.y - 152, 'มานาไม่พอ', '#2b6fd8', 23);
      if (p.isPlayer) { g.manaWarnT = 1.4; g.events.push('deny'); }
    }
    return;
  }
  if (p.recallT > 0) { if (p.isPlayer) floatText(g, p.x, p.y - 152, 'กำลัง Recall ห้ามใช้สกิล', '#e0323f', 18); return; }
  if (p.stunT > 0) return; /* stunned: cannot cast */
  /* R กบเหลา: ไม่มีฮีโร่ศัตรูระยะประชิดให้งับ = ไม่เสียทั้งมานาและคูลดาวน์ */
  if (slot === 3 && p.kind === 'sharpener' && !sharpenerBiteTarget(g, p)) {
    if (p.isPlayer || p.isGuest) {
      floatText(g, p.x, p.y - 152, 'ไม่มีฮีโร่ศัตรูระยะประชิดให้งับ', '#0a0a0a', 19);
      if (p.isPlayer) g.events.push('deny');
    }
    return;
  }
  /* Q นักบุญลิควิด ป้ายลบคำผิด: ไม่มีฮีโร่ศัตรูในระยะให้ป้าย =
     ไม่เสียทั้งมานาและคูลดาวน์ (ป้ายลมไม่มีผล) */
  if (slot === 0 && p.kind === 'liquid' && !liquidBlindTarget(g, p)) {
    if (p.isPlayer || p.isGuest) {
      floatText(g, p.x, p.y - 152, 'ไม่มีฮีโร่ศัตรูในระยะให้ป้าย', '#ffffff', 19);
      if (p.isPlayer) g.events.push('deny');
    }
    return;
  }
  /* AoE placement / dash target never exceeds the slot's max range:
     direction is atan2(aimY - p.y, aimX - p.x), distance is clamped */
  {
    const dx = aimX - p.x, dy = aimY - p.y;
    const d = Math.hypot(dx, dy), maxD = skillRangeFor(p, slot);
    if (d > maxD) { aimX = p.x + (dx / d) * maxD; aimY = p.y + (dy / d) * maxD; }
  }
  if (!(trainFree && g.train!.infMana)) p.mp -= cost;
  p.cds[slot] = trainFree && g.train!.noCd ? 0 : skillCdFor(p, slot);
  const a = Math.atan2(aimY - p.y, aimX - p.x);
  p.facing = a;
  faceDirFromDx(p, aimX - p.x);
  p.atkAnim = 0.42;
  /* กติกาป้อม: จำ id ผู้ร่าย + จำตำแหน่งกระสุนก่อนร่าย เพื่อติดธง skill
     ให้กระสุนที่สกิลนี้สร้าง (รวม push ตรงใน castQ/castSkill) และให้
     damage() แยกสกิลออกจากตีธรรมดาได้ — จอมเวทตรายางสั่งคริปตีป้อม */
  const projMark = g.projs.length;
  SKILL_CAST_ID = p.id;
  if (p.kind === 'stamp') orderCreepsToTower(g, p, aimX, aimY);
  /* Skill-level scaling: damage/effect grow with the skill's own level.
     รีบาลานซ์: สกิลระยะใกล้ Q/W/E ลดดาเมจลง 5% (ตัวต้องเข้าไปเสี่ยง),
     อัลติกรรไกร (R) ลดดาเมจลง 8% กันล้วงตัวบางตายง่ายเกิน */
  const sMul = skillDmgMul(p, slot);
  const sEff = skillEffMul(p, slot);
  const sAoe = skillAoeMul(p, slot);
  const meleeCut = isMeleeSkill(p.kind as HeroKind, slot) ? 0.95 : 1;
  const rCut = slot === 3 && p.kind === 'scissor' ? 0.92 : 1;
  const sc = (skillScale(p) * sMul + Math.max(0, skillLevelOf(p, slot) - 1) * 18) * meleeCut * rCut;
  const sDmg = (v: number) => Math.round(v * sMul * meleeCut);
  const sHeal = (v: number) => Math.round(v * sEff);
  if (slot === 0) { castQ(g, p, aimX, aimY, sMul * meleeCut); for (let i = projMark; i < g.projs.length; i++) g.projs[i].skill = true; SKILL_CAST_ID = -1; return; }
  const dash = (spd: number, dur: number, dmg = false) => {
    p.dashT = dur; p.dashVx = Math.cos(a) * spd; p.dashVy = Math.sin(a) * spd; p.dashDmg = dmg;
    if (p.isPlayer) g.hasMove = false;
    g.events.push('dash');
  };
  if (slot === 1) {
    /* ===== W — explicit per hero ===== */
    switch (p.kind) {
      case 'shield':
        /* Eraser Tank W: eraser field that deletes enemy projectiles + shield */
        g.zones.push({ x: p.x, y: p.y, r: Math.round(300 * sAoe), life: 0, maxLife: 3.2, team: p.team, kind: 'eraserfield', srcId: p.id });
        p.shield = Math.max(p.shield, sHeal(150 + p.level * 20)); p.shieldT = 3.5;
        burst(g, p.x, p.y - 50, '#d7d7d2', 30, 260, 5);
        g.rings.push({ x: p.x, y: p.y, r: 10, maxR: Math.round(300 * sAoe), life: 0, color: '#d7d7d2' });
        g.events.push('heal'); break;
      case 'hammer':
        /* Clip Knight W: dash-clip that roots enemies at the landing point */
        dash(1150, 0.2, true);
        g.zones.push({ x: p.x + Math.cos(a) * 260, y: p.y + Math.sin(a) * 260, r: 170, life: 0, maxLife: 0.9, team: p.team, kind: 'paper', srcId: p.id });
        for (const e of [...g.units]) {
          if (e.team !== p.team && e.team !== 'neutral' && !e.dead && !isStructure(e) && dist(e.x, e.y, p.x + Math.cos(a) * 260, p.y + Math.sin(a) * 260) < 190) {
            e.rootT = Math.max(e.rootT, 1.5 * sEff);
            damage(g, p, e, sDmg(70 + p.level * 10 + skillScale(p)), 'phys');
          }
        }
        break;
      case 'sword':
        /* Ink Samurai W: dash leaving an ink trail that slows */
        g.zones.push({ x: p.x, y: p.y, r: 150, life: 0, maxLife: 4, team: p.team, kind: 'ink', srcId: p.id });
        dash(1420, 0.2, true); break;
      case 'assassin':
        /* Origami Ninja W: leave a folded-paper decoy trail, then dash */
        g.zones.push({ x: p.x, y: p.y, r: 140, life: 0, maxLife: 3, team: p.team, kind: 'paper', srcId: p.id });
        burst(g, p.x, p.y - 50, '#c22f45', 26, 240, 4);
        burst(g, p.x, p.y - 50, '#fbf7ea', 18, 200, 3.5);
        dash(1500, 0.2, true); break;
      case 'bluemage':
        /* Compass Mage W: draw a compass circle on the ground that traps + slows */
        g.zones.push({ x: aimX, y: aimY, r: 230, life: 0, maxLife: 3.2, team: p.team, kind: 'compass', srcId: p.id });
        g.rings.push({ x: aimX, y: aimY, r: 10, maxR: 230, life: 0, color: HERO_INFO.bluemage.accent });
        g.events.push('magic'); break;
      case 'glue': /* นักเล่นแร่กาวแท่ง W: โครงเมจเดิมชั่วคราว */
      case 'mage':
        /* Highlighter Mage W: highlighter ball that splashes apart */
        g.projs.push({ x: p.x, y: p.y - 62, vx: Math.cos(a) * 620, vy: Math.sin(a) * 620, team: p.team, srcId: p.id, dmg: 140 + p.level * 18 + sc, kind: 'neonball', color: HERO_INFO.mage.accent, radius: 20, pierce: false, life: 0, maxLife: 1.3, targetId: -1, explode: 150, dtype: 'magic', hitIds: new Set() });
        g.events.push('magic'); break;
      case 'archer':
        /* Pencil Sniper W: dash backward, away from the aim */
        p.dashT = 0.18; p.dashVx = -Math.cos(a) * 1250; p.dashVy = -Math.sin(a) * 1250; p.dashDmg = false;
        if (p.isPlayer) g.hasMove = false;
        g.events.push('dash'); break;
      case 'liquid': {
        /* นักบุญลิควิด W บ่อลิควิดขาว: สาดวงลิควิดขาวลงพื้นในทิศทาง/
           ระยะที่เล็ง (ตัดระยะตาม SKILL_RANGE[1] ใน castSkill แล้ว)
           วงอยู่บนพื้นชั่วคราว 4 วิ ศัตรูยืนในวงพลังโจมตี -30% +
           slow 30% ตลอดที่อยู่ในวง ออกจากวงผลหายทันที
           (tick ใน updateGame: inkSlowT = slow 30% + atkDownT)
           เอฟเฟกต์วงขาวขอบหมึก (วาดใน drawGameSketch) */
        const poolR = skillAoeFor(p, 1);
        g.zones.push({ x: aimX, y: aimY, r: poolR, life: 0, maxLife: 4, team: p.team, kind: 'liquidpool', srcId: p.id });
        g.rings.push({ x: aimX, y: aimY, r: 10, maxR: poolR, life: 0, color: '#ffffff' });
        burst(g, aimX, aimY - 20, '#ffffff', 30, 300, 4.5);
        burst(g, aimX, aimY - 20, '#fbf7ea', 16, 220, 4);
        if (p.isPlayer || p.isGuest) floatText(g, aimX, aimY - 130, 'บ่อลิควิดขาว!', '#ffffff', 19);
        g.events.push('magic'); break;
      }
      case 'healer': {
        /* Ruler Tactician W: ROTATABLE ruler wall. The player places it at
           the aim point (range-clamped above) with the chosen angle:
           PC default = perpendicular to the aim, wheel fine-rotates;
           touch drag direction = wall angle. Bots place it across the
           foe's path (perpendicular, in front) and shift it sideways if
           it would land on / trap an ally. */
        let wx = aimX, wy = aimY;
        /* กำแพงไม้บรรทัดเป็นแนวตั้งเสมอ (บนลงล่างตามแกน Y): มุม = PI/2
           ไม่สนมุมเล็ง/wallAngle เดิม ความยาว (WALL_HALF_LEN) ระยะเวลา
           รัศมีชนเดิมทุกอย่าง ภาพวาดและ collision อ่าน angle เดียวกัน
           จาก zone จึงตรงกันเป๊ะทั้งคู่ */
        let wang = Math.PI / 2;
        void wallAngle;
        if (!p.isPlayer && !p.isGuest) {
          wx = p.x + Math.cos(a) * 250; wy = p.y + Math.sin(a) * 250;
          wang = Math.PI / 2;
          for (const ally of g.units) {
            if (ally.team === p.team && ally.isHero && ally !== p && !ally.dead
              && dist(ally.x, ally.y, wx, wy) < 150) {
              wx += Math.cos(wang) * 190; wy += Math.sin(wang) * 190;
            }
          }
          wx = clamp(wx, WORLD_MARGIN, WORLD_W - WORLD_MARGIN);
          wy = clamp(wy, WORLD_MARGIN, WORLD_H - WORLD_MARGIN);
        }
        g.zones.push({ x: wx, y: wy, r: 190, life: 0, maxLife: 3.4, team: p.team, kind: 'rulerwall', srcId: p.id, angle: wang });
        g.rings.push({ x: wx, y: wy, r: 10, maxR: 190, life: 0, color: HERO_INFO.healer.accent });
        burst(g, wx, wy - 20, HERO_INFO.healer.accent, 18, 220, 4);
        g.events.push('heal'); break;
      }
      case 'sling':
        /* Rubber Band Marksman W หนังยางมัดรวม: bundle zone pulls + slows */
        g.zones.push({ x: aimX, y: aimY, r: 205, life: 0, maxLife: 2.6, team: p.team, kind: 'bandbundle', srcId: p.id });
        g.rings.push({ x: aimX, y: aimY, r: 10, maxR: 205, life: 0, color: HERO_INFO.sling.accent });
        burst(g, aimX, aimY - 24, HERO_INFO.sling.accent, 26, 280, 4.5);
        g.events.push('shoot'); break;
      case 'tape':
        /* Scotch Tape Warden W พื้นเทปเหนียว: sticky sheet, heavy slow + DoT */
        g.zones.push({ x: aimX, y: aimY, r: 215, life: 0, maxLife: 3.4, team: p.team, kind: 'stickytape', srcId: p.id });
        g.rings.push({ x: aimX, y: aimY, r: 10, maxR: 215, life: 0, color: HERO_INFO.tape.accent });
        burst(g, aimX, aimY - 20, '#aee9f5', 22, 240, 4);
        g.events.push('heal'); break;
      case 'scissor':
        /* Scissor Assassin W พุ่งกรีดกระดาษ: dash through small
           obstacles, torn-paper trail behind slows enemies */
        g.zones.push({ x: p.x, y: p.y, r: 150, life: 0, maxLife: 3.2, team: p.team, kind: 'tornpaper', srcId: p.id });
        g.zones.push({ x: p.x + Math.cos(a) * 190, y: p.y + Math.sin(a) * 190, r: 150, life: 0, maxLife: 3.2, team: p.team, kind: 'tornpaper', srcId: p.id });
        burst(g, p.x, p.y - 50, '#d7dee8', 24, 260, 4);
        burst(g, p.x, p.y - 50, HERO_INFO.scissor.accent, 16, 220, 3.5);
        dash(1520, 0.22, true); break;
      case 'stamp': {
        /* Stamp Summoner W เสกสมุนหมึก: stamp out 2 ink minions */
        const pxn = -Math.sin(a), pyn = Math.cos(a);
        spawnSummon(g, p, p.x + Math.cos(a) * 150 + pxn * 95, p.y + Math.sin(a) * 150 + pyn * 95, false);
        spawnSummon(g, p, p.x + Math.cos(a) * 150 - pxn * 95, p.y + Math.sin(a) * 150 - pyn * 95, false);
        g.events.push('magic'); break;
      }
      case 'sharpener':
        /* เพชฌฆาตกบเหลา W ผงขี้ดินสอ (Toggle เปิด): วงละอองดำรอบตัว
           ขณะเปิดศัตรูในวงโดนดาเมจต่อเนื่อง + slow กินมานาต่อเนื่อง
           (tick ใน updateGame) มานาหมดปิดเอง กด W อีกครั้งปิด */
        p.dustOn = true; p.dustTickT = 0;
        burst(g, p.x, p.y - 40, '#1e1e1e', 30, 260, 4.5);
        burst(g, p.x, p.y - 40, '#4a4a4a', 18, 200, 4);
        g.rings.push({ x: p.x, y: p.y, r: 10, maxR: Math.round(skillAoeFor(p, 1)), life: 0, color: '#1e1e1e' });
        if (p.isPlayer || p.isGuest) floatText(g, p.x, p.y - 150, 'ผงขี้ดินสอ เปิด! กด W อีกครั้งปิด', '#1e1e1e', 17);
        g.events.push('magic'); break;
      default: dash(1200, 0.18); break;
    }
  } else if (slot === 2) {
    /* ===== E — explicit per hero ===== */
    switch (p.kind) {
      case 'shield':
        /* Eraser Tank E: angular eraser dash-slam that knocks enemies back */
        dash(980, 0.18, true);
        for (const e of [...g.units]) {
          if (e.team !== p.team && e.team !== 'neutral' && !e.dead && !isStructure(e) && dist(e.x, e.y, p.x + Math.cos(a) * 200, p.y + Math.sin(a) * 200) < 170) {
            const ka = Math.atan2(e.y - p.y, e.x - p.x);
            e.x += Math.cos(ka) * 150; e.y += Math.sin(ka) * 150;
            clampUnitToWorld(e);
            damage(g, p, e, 90 + p.level * 12 + sc, 'phys');
          }
        }
        g.shake = Math.max(g.shake, 8); break;
      case 'hammer':
        /* Clip Knight E: wire shield that reflects physical damage */
        p.shield = Math.max(p.shield, 180 + p.level * 26); p.shieldT = 4; p.reflectT = 4;
        burst(g, p.x, p.y - 52, HERO_INFO.hammer.accent, 26, 200, 4);
        g.rings.push({ x: p.x, y: p.y, r: 10, maxR: 110, life: 0, color: HERO_INFO.hammer.accent });
        g.events.push('heal'); break;
      case 'sword':
        /* Ink Samurai E: attack speed + lifesteal ink frenzy */
        p.atkBuffT = 4; p.lifestealBuffT = 4;
        burst(g, p.x, p.y - 52, HERO_INFO.sword.accent, 26, 200, 4);
        g.events.push('slash'); break;
      case 'assassin':
        /* Origami Ninja E: move speed + evasion */
        p.evadeT = 3.5; p.atkBuffT = 2.5;
        burst(g, p.x, p.y - 52, '#c22f45', 24, 220, 4);
        g.events.push('dash'); break;
      case 'bluemage':
        /* Compass Mage E: short warp + compass shield */
        dash(1350, 0.18, false);
        p.shield = Math.max(p.shield, 130 + p.level * 18); p.shieldT = 3.5;
        burst(g, p.x, p.y - 50, HERO_INFO.bluemage.accent, 22, 220, 4);
        break;
      case 'glue': /* นักเล่นแร่กาวแท่ง E: โครงเมจเดิมชั่วคราว */
      case 'mage':
        /* Highlighter Mage E: move speed + neon shield */
        p.atkBuffT = 3; p.shield = Math.max(p.shield, 140 + p.level * 18); p.shieldT = 3.5;
        burst(g, p.x, p.y - 50, '#ffe600', 24, 220, 4);
        g.events.push('magic'); break;
      case 'archer':
        /* Pencil Sniper E: attack speed + longer range */
        p.atkBuffT = 4; p.rangeBuffT = 4;
        if (p.baseRange > 0) p.range = p.baseRange * 1.3;
        burst(g, p.x, p.y - 50, '#e8a100', 22, 220, 4);
        g.events.push('shoot'); break;
      case 'liquid': {
        /* นักบุญลิควิด E ป้ายลบความเสียหาย: เลือกเพื่อนในระยะที่ติด
           สถานะผิดปกติ/เลือดน้อยสุดอัตโนมัติ ไม่มีเพื่อนในระยะ=ตัวเอง
           ล้างสถานะผิดปกติทั้งหมด (slow/stun/root/blind/DoT) + ฮีลคืน
           ตามดาเมจล่าสุดที่เป้าหมายโดน (ไม่มีข้อมูล=ฮีลคงที่สเกลเลเวล)
           เอฟเฟกต์คราบขาวป้ายทับตัวเป้าหมาย */
        const ally = liquidECleanseTarget(g, p) || p;
        const hadStatus = hasAbnormalStatus(ally);
        ally.stunT = 0; ally.slowT = 0; ally.rootT = 0; ally.blindT = 0;
        ally.inkSlowT = 0; ally.stickyT = 0; ally.grievousT = 0;
        ally.burnT = 0; ally.burnDps = 0; ally.biteT = 0; ally.biteDps = 0;
        const lastDmg = ally.lastDmgAmt ?? 0;
        const healAmt = lastDmg > 0 ? sHeal(lastDmg) : sHeal(90 + p.level * 12 + sc * 0.5);
        ally.lastDmgAmt = 0; /* ใช้ไปแล้ว: ไม่มีดาเมจใหม่ = รอบหน้าฮีลคงที่ */
        healUnit(g, ally, healAmt, p);
        /* คราบขาวป้ายทับตัวเป้าหมาย: เส้นป้าย + วงขาว + คราบบนพื้น + ละอองขาว */
        g.beams.push({ x1: p.x, y1: p.y - 62, x2: ally.x, y2: ally.y - 52, life: 0, maxLife: 0.3, color: '#ffffff', width: 8, h1: 96, h2: 80 });
        g.rings.push({ x: ally.x, y: ally.y, r: 8, maxR: 96, life: 0, color: '#ffffff' });
        g.decals.push({ x: ally.x, y: ally.y, r: 64, life: 0, maxLife: 2.2, lava: false, seed: Math.random() * 9 });
        burst(g, ally.x, ally.y - 54, '#ffffff', 30, 260, 4.5);
        burst(g, ally.x, ally.y - 54, '#fbf7ea', 16, 190, 3.5);
        floatText(g, ally.x, ally.y - 152, hadStatus ? 'ล้างสถานะแล้ว!' : 'ป้ายลบความเสียหาย!', '#ffffff', 19);
        g.events.push('heal'); break;
      }
      case 'healer': {
        /* Ruler Tactician E: correction tape — cleanse the weakest ally + shield */
        const ally = g.units.filter(x => x.team === p.team && x.isHero && !x.dead && dist(x.x, x.y, p.x, p.y) < 560)
          .sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0] || p;
        ally.stunT = 0; ally.slowT = 0; ally.rootT = 0; ally.grievousT = 0;
        ally.shield = Math.max(ally.shield, Math.round((150 + p.level * 20) * 0.95)); ally.shieldT = 4;
        healUnit(g, ally, 90 + p.level * 12 + sc * 0.5, p);
        burst(g, ally.x, ally.y - 56, '#3ddc84', 24, 190, 4);
        g.beams.push({ x1: p.x, y1: p.y, x2: ally.x, y2: ally.y, life: 0, maxLife: 0.3, color: '#3ddc84', width: 5, h1: 96, h2: 76 });
        g.events.push('heal'); break;
      }
      case 'sling':
        /* Rubber Band Marksman E ง้างตึงสุดแรง: attack + move speed burst */
        p.atkBuffT = 4;
        burst(g, p.x, p.y - 50, HERO_INFO.sling.accent, 26, 260, 4);
        g.rings.push({ x: p.x, y: p.y, r: 8, maxR: 105, life: 0, color: HERO_INFO.sling.accent });
        g.events.push('dash'); break;
      case 'tape': {
        /* Scotch Tape Warden E พันเทปเสริมเกราะ: shield weakest ally / self */
        const ally = g.units.filter(x => x.team === p.team && x.isHero && !x.dead && dist(x.x, x.y, p.x, p.y) < 560)
          .sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0] || p;
        ally.shield = Math.max(ally.shield, Math.round((190 + p.level * 26 + sc * 0.4) * 0.95)); ally.shieldT = 4.5;
        burst(g, ally.x, ally.y - 56, '#aee9f5', 28, 210, 4.5);
        g.beams.push({ x1: p.x, y1: p.y, x2: ally.x, y2: ally.y, life: 0, maxLife: 0.3, color: HERO_INFO.tape.accent, width: 6, h1: 96, h2: 76 });
        g.events.push('heal'); break;
      }
      case 'scissor':
        /* Scissor Assassin E ลับคมใบมีด: move/attack speed + armour pen,
           next basic attack lunges in and slows (basicAttack) */
        p.atkBuffT = 3.5; p.bladeT = 3.5; p.bladeNext = true;
        burst(g, p.x, p.y - 52, '#d7dee8', 28, 280, 4);
        burst(g, p.x, p.y - 52, '#ffd60a', 14, 220, 3.5);
        g.rings.push({ x: p.x, y: p.y, r: 8, maxR: 105, life: 0, color: '#d7dee8' });
        floatText(g, p.x, p.y - 140, 'ลับคม! ตีถัดไปพุ่งเป้า', '#9d2c3f', 17);
        g.events.push('slash'); break;
      case 'stamp':
        /* Stamp Summoner E แท่นหมึกหนืด: ink pad slows enemies and
           speeds up allied ink summons standing in it */
        g.zones.push({ x: aimX, y: aimY, r: 220, life: 0, maxLife: 3.6, team: p.team, kind: 'inkpad', srcId: p.id });
        g.rings.push({ x: aimX, y: aimY, r: 10, maxR: 220, life: 0, color: HERO_INFO.stamp.accent });
        burst(g, aimX, aimY - 20, '#7b1fa2', 26, 260, 4.5);
        g.events.push('magic'); break;
      case 'sharpener':
        /* เพชฌฆาตกบเหลา E ใบมีดคลั่ง (กดใช้): ความเร็ว +30% และเกราะ +25
           นาน 4 วิ (sharpE_T คูณความเร็วใน moveToward/จอยสติ๊ก, เกราะบวก
           ตอนร่าย ลบตอนหมดเวลาใน updateGame) เอฟเฟกต์โทนดำทั้งหมด */
        if (!((p as any).sharpE_T > 0)) p.armor += 25;
        (p as any).sharpE_T = 4;
        burst(g, p.x, p.y - 52, '#0a0a0a', 30, 260, 4.5);
        burst(g, p.x, p.y - 52, '#3a3a3a', 18, 200, 4);
        g.rings.push({ x: p.x, y: p.y, r: 10, maxR: 110, life: 0, color: '#0a0a0a' });
        if (p.isPlayer || p.isGuest) floatText(g, p.x, p.y - 150, 'ใบมีดคลั่ง! เร็ว+เกราะ 4 วิ', '#0a0a0a', 18);
        g.events.push('dash'); break;
      default:
        p.shield = 175 + p.level * 28 + sc * 0.4; p.shieldT = 4;
        healUnit(g, p, 120 + p.level * 18);
        burst(g, p.x, p.y - 52, '#3ddc84', 28, 185, 4);
        g.events.push('heal'); break;
    }
  } else {
    /* ===== R — explicit per hero ===== */
    g.shake = Math.max(g.shake, 13); g.events.push('ult');
    const col = HERO_INFO[p.kind as HeroKind].accent;
    switch (p.kind) {
      case 'shield': {
        /* Eraser Tank R: leap-slam at the aim point, AoE stun */
        const lx = p.x + Math.cos(a) * Math.min(dist(p.x, p.y, aimX, aimY), 420);
        const ly = p.y + Math.sin(a) * Math.min(dist(p.x, p.y, aimX, aimY), 420);
        burst(g, p.x, p.y - 50, '#d7d7d2', 24, 240, 5);
        p.x = lx; p.y = ly; clampUnitToWorld(p);
        g.rings.push({ x: lx, y: ly, r: 12, maxR: 260, life: 0, color: '#d7d7d2' });
        g.decals.push({ x: lx, y: ly, r: 190, life: 0, maxLife: 5, lava: false, seed: Math.random() * 9 });
        burst(g, lx, ly - 16, '#d7d7d2', 60, 460, 6);
        for (const e of [...g.units]) {
          if (e.team !== p.team && e.team !== 'neutral' && !e.dead && dist(e.x, e.y, lx, ly) < 260) {
            e.stunT = Math.max(e.stunT, 1.2);
            damage(g, p, e, 240 + p.level * 30 + sc, 'phys');
          }
        }
        break;
      }
      case 'hammer': {
        /* Clip Knight R: giant paperclip cage — wide AoE root */
        const cx = p.x + Math.cos(a) * Math.min(dist(p.x, p.y, aimX, aimY), 380);
        const cy = p.y + Math.sin(a) * Math.min(dist(p.x, p.y, aimX, aimY), 380);
        g.rings.push({ x: cx, y: cy, r: 14, maxR: 320, life: 0, color: col });
        g.decals.push({ x: cx, y: cy, r: 240, life: 0, maxLife: 5, lava: false, seed: Math.random() * 9 });
        burst(g, cx, cy - 24, col, 60, 440, 5.5);
        for (const e of [...g.units]) {
          if (e.team !== p.team && e.team !== 'neutral' && !e.dead && dist(e.x, e.y, cx, cy) < 320) {
            e.rootT = Math.max(e.rootT, 2.2);
            damage(g, p, e, 210 + p.level * 28 + sc, 'phys');
          }
        }
        break;
      }
      case 'sword': {
        /* Ink Samurai R: spinning ink burst around self */
        g.rings.push({ x: p.x, y: p.y, r: 14, maxR: 300, life: 0, color: col });
        g.rings.push({ x: p.x, y: p.y, r: 8, maxR: 210, life: 0, color: '#14213d' });
        g.zones.push({ x: p.x, y: p.y, r: 220, life: 0, maxLife: 2.5, team: p.team, kind: 'ink', srcId: p.id });
        burst(g, p.x, p.y - 30, col, 70, 480, 5.5);
        burst(g, p.x, p.y - 30, '#14213d', 50, 400, 5);
        for (const e of [...g.units]) {
          if (e.team !== p.team && e.team !== 'neutral' && !e.dead && dist(e.x, e.y, p.x, p.y) < 300) {
            e.slowT = Math.max(e.slowT, 1.4);
            damage(g, p, e, 260 + p.level * 32 + sc * 1.1, 'phys');
          }
        }
        break;
      }
      case 'assassin': {
        /* Origami Ninja R: shuriken storm + execute bonus on low-HP foes */
        g.rings.push({ x: p.x, y: p.y, r: 14, maxR: 280, life: 0, color: col });
        burst(g, p.x, p.y - 30, '#c22f45', 60, 460, 5);
        for (let i = 0; i < 8; i++) {
          const sa = (i / 8) * Math.PI * 2 + a;
          g.projs.push({ x: p.x, y: p.y - 60, vx: Math.cos(sa) * 760, vy: Math.sin(sa) * 760, team: p.team, srcId: p.id, dmg: 90 + p.level * 14 + sc, kind: 'shuriken', color: col, radius: 10, pierce: true, life: 0, maxLife: 0.55, targetId: -1, explode: 0, dtype: 'phys', hitIds: new Set() });
        }
        for (const e of [...g.units]) {
          if (e.team !== p.team && e.team !== 'neutral' && !e.dead && !isStructure(e) && dist(e.x, e.y, p.x, p.y) < 290) {
            const exec = e.hp / e.maxHp < 0.35 ? 1.6 : 1;
            damage(g, p, e, (170 + p.level * 22 + sc) * exec, 'phys');
          }
        }
        break;
      }
      case 'bluemage': {
        /* Compass Mage R: huge compass circle exploding at the centre */
        const cx = p.x + Math.cos(a) * Math.min(dist(p.x, p.y, aimX, aimY), 500);
        const cy = p.y + Math.sin(a) * Math.min(dist(p.x, p.y, aimX, aimY), 500);
        g.rings.push({ x: cx, y: cy, r: 16, maxR: 330, life: 0, color: '#ffd60a' });
        g.rings.push({ x: cx, y: cy, r: 8, maxR: 230, life: 0, color: col });
        g.zones.push({ x: cx, y: cy, r: 250, life: 0, maxLife: 2.5, team: p.team, kind: 'compass', srcId: p.id });
        burst(g, cx, cy - 24, '#ffd60a', 60, 480, 6);
        burst(g, cx, cy - 24, col, 50, 420, 5);
        for (const e of [...g.units]) {
          if (e.team !== p.team && e.team !== 'neutral' && !e.dead && dist(e.x, e.y, cx, cy) < 330) {
            e.slowT = Math.max(e.slowT, 1.6);
            /* บัฟดาเมจสกิล +45%: คูณทั้งเบส (300+เลเวล) และสเกล AP (sc) */
            damage(g, p, e, (300 + p.level * 34 + sc * 1.1) * 1.45, 'magic');
          }
        }
        break;
      }
      case 'glue': /* นักเล่นแร่กาวแท่ง R: โครงเมจเดิมชั่วคราว */
      case 'mage': {
        /* Highlighter Mage R: giant continuous neon beam — long piercing stroke */
        g.projs.push({ x: p.x, y: p.y - 62, vx: Math.cos(a) * 900, vy: Math.sin(a) * 900, team: p.team, srcId: p.id, dmg: 340 + p.level * 38 + sc * 1.2, kind: 'neonbeam', color: col, radius: 34, pierce: true, life: 0, maxLife: 1.5, targetId: -1, explode: 0, dtype: 'magic', hitIds: new Set() });
        g.beams.push({ x1: p.x, y1: p.y, x2: p.x + Math.cos(a) * 900, y2: p.y + Math.sin(a) * 900, life: 0, maxLife: 0.5, color: col, width: 16, h1: 80, h2: 60 });
        break;
      }
      case 'archer':
        /* Pencil Sniper R: charged giant lead rod piercing the whole line */
        g.projs.push({ x: p.x, y: p.y - 62, vx: Math.cos(a) * 1400, vy: Math.sin(a) * 1400, team: p.team, srcId: p.id, dmg: 380 + p.level * 40 + sc * 1.2, kind: 'leadbig', color: '#2b2b2b', radius: 26, pierce: true, life: 0, maxLife: 1.1, targetId: -1, explode: 0, dtype: 'phys', hitIds: new Set() });
        g.events.push('shoot'); break;
      case 'liquid': {
        /* นักบุญลิควิด R หน้ากระดาษเปล่า: ระเบิดวงลิควิดขาวกว้างรอบตัว
           ลบโปรเจกไทล์ + เอฟเฟกต์สกิลศัตรู (โซนพื้น) ในวงทั้งหมดทันที
           + มอบโล่เกราะชั่วคราวให้เพื่อนร่วมทีมทุกคนในวง (รวมตัวเอง)
           เอฟเฟกต์วงขาวขยายตัวขอบหมึก: วงขาว 2 ชั้น + วงขอบหมึกดำ
           + คราบขาวบนพื้น + ละอองขาว (ไม่มีดาเมจ/ฮีล — สายซัพพอร์ตล้วน) */
        const purgeR = skillAoeFor(p, 3);
        let wiped = 0;
        for (const pr of g.projs) {
          if (pr.team !== p.team && pr.team !== 'neutral' && dist(pr.x, pr.y, p.x, p.y) <= purgeR + pr.radius) {
            burst(g, pr.x, pr.y, '#ffffff', 8, 170, 3.5);
            pr.life = 99; wiped++;
          }
        }
        g.projs = g.projs.filter(pr => pr.life < 99);
        const zoneBefore = g.zones.length;
        g.zones = g.zones.filter(z => !(z.team !== p.team && z.team !== 'neutral' && dist(z.x, z.y, p.x, p.y) <= purgeR + z.r));
        wiped += zoneBefore - g.zones.length;
        let shielded = 0;
        for (const ally of g.units) {
          if (ally.team === p.team && ally.isHero && !ally.dead && dist(ally.x, ally.y, p.x, p.y) <= purgeR) {
            ally.shield = Math.max(ally.shield, Math.round((180 + p.level * 22) * sEff * 0.95));
            ally.shieldT = 4;
            burst(g, ally.x, ally.y - 56, '#ffffff', 16, 200, 4);
            shielded++;
          }
        }
        g.rings.push({ x: p.x, y: p.y, r: 12, maxR: purgeR, life: 0, color: '#ffffff' });
        g.rings.push({ x: p.x, y: p.y, r: 8, maxR: Math.round(purgeR * 0.88), life: 0, color: '#1e1e1e' });
        g.rings.push({ x: p.x, y: p.y, r: 6, maxR: Math.round(purgeR * 0.62), life: 0, color: '#fbf7ea' });
        g.decals.push({ x: p.x, y: p.y, r: Math.round(purgeR * 0.8), life: 0, maxLife: 2, lava: false, seed: Math.random() * 9 });
        burst(g, p.x, p.y - 30, '#ffffff', 46, 420, 5);
        burst(g, p.x, p.y - 30, '#fbf7ea', 26, 320, 4.5);
        floatText(g, p.x, p.y - 168, wiped > 0 ? `หน้ากระดาษเปล่า! ลบไป ${wiped} อย่าง` : 'หน้ากระดาษเปล่า!', '#ffffff', 21);
        if (shielded > 0 && (p.isPlayer || p.isGuest)) floatText(g, p.x, p.y - 196, `มอบโล่ให้เพื่อน ${shielded} คน`, '#fbf7ea', 17);
        g.events.push('magic');
        break;
      }
      case 'healer': {
        /* Ruler Tactician R: emerald zone that heals + shields the whole team */
        g.zones.push({ x: p.x, y: p.y, r: 380, life: 0, maxLife: 5, team: p.team, kind: 'healzone', srcId: p.id });
        g.rings.push({ x: p.x, y: p.y, r: 14, maxR: 380, life: 0, color: '#3ddc84' });
        for (const ally of g.units) if (ally.team === p.team && ally.isHero && !ally.dead && dist(ally.x, ally.y, p.x, p.y) < 380) {
          healUnit(g, ally, 300 + p.level * 30 + sc, p);
          ally.shield = Math.max(ally.shield, Math.round((200 + p.level * 24) * 0.95)); ally.shieldT = 5;
        }
        for (const e of [...g.units]) {
          if (e.team !== p.team && e.team !== 'neutral' && !e.dead && dist(e.x, e.y, p.x, p.y) < 380) {
            e.slowT = Math.max(e.slowT, 1.5);
            damage(g, p, e, 180 + p.level * 24 + sc * 0.8, 'magic');
          }
        }
        break;
      }
      case 'sling':
        /* Rubber Band Marksman R ดีดยักษ์สะท้อน: giant paper ball bouncing
           between up to 4 enemies (bounce logic in the projectile update) */
        g.projs.push({ x: p.x, y: p.y - 62, vx: Math.cos(a) * 920, vy: Math.sin(a) * 920, team: p.team, srcId: p.id, dmg: 240 + p.level * 30 + sc * 1.1, kind: 'paperballbig', color: HERO_INFO.sling.accent, radius: 24, pierce: false, life: 0, maxLife: 1.4, targetId: -1, explode: 0, dtype: 'phys', hitIds: new Set(), bounces: 4 });
        g.events.push('shoot'); break;
      case 'tape':
        /* Scotch Tape Warden R ม้วนเทปยักษ์ผนึก: giant roll, stuns all it hits 1.5s */
        g.projs.push({ x: p.x, y: p.y - 62, vx: Math.cos(a) * 580, vy: Math.sin(a) * 580, team: p.team, srcId: p.id, dmg: 200 + p.level * 26 + sc, kind: 'taperoll', color: HERO_INFO.tape.accent, radius: 36, pierce: true, life: 0, maxLife: 1.6, targetId: -1, explode: 0, dtype: 'phys', hitIds: new Set(), stunRoll: true });
        g.events.push('boom'); break;
      case 'scissor': {
        /* Scissor Assassin R ผ่าครึ่งหน้ากระดาษ: lock onto the enemy
           hero nearest the aim, blink-dash in and shred with red-silver
           cut lines for burst damage */
        /* human player: blink exactly to the aimed point, never
           auto-lock onto a nearby hero; bots keep the original lock */
        const lock = (p.isPlayer || p.isGuest || p.isHost) ? undefined : g.units
          .filter(e => e.isHero && e.team !== p.team && !e.dead && dist(e.x, e.y, aimX, aimY) < 620)
          .sort((x, y) => dist(x.x, x.y, aimX, aimY) - dist(y.x, y.y, aimX, aimY))[0];
        const tx = lock ? lock.x : aimX, ty = lock ? lock.y : aimY;
        burst(g, p.x, p.y - 50, '#d7dee8', 26, 280, 4.5);
        p.x = clamp(tx - Math.cos(a) * 86, WORLD_MARGIN, WORLD_W - WORLD_MARGIN);
        p.y = clamp(ty - Math.sin(a) * 86, WORLD_MARGIN, WORLD_H - WORLD_MARGIN);
        p.prevX = p.x; p.prevY = p.y;
        g.rings.push({ x: tx, y: ty, r: 14, maxR: 250, life: 0, color: HERO_INFO.scissor.accent });
        g.rings.push({ x: tx, y: ty, r: 8, maxR: 170, life: 0, color: '#d7dee8' });
        for (let i = 0; i < 5; i++) {
          const ca = a + (i - 2) * 0.42;
          g.beams.push({ x1: tx - Math.cos(ca) * 150, y1: ty - Math.sin(ca) * 150, x2: tx + Math.cos(ca) * 150, y2: ty + Math.sin(ca) * 150, life: 0, maxLife: 0.34, color: i % 2 ? '#d7dee8' : HERO_INFO.scissor.accent, width: 8, h1: 120, h2: 50 });
        }
        burst(g, tx, ty - 40, HERO_INFO.scissor.accent, 56, 460, 5.5);
        burst(g, tx, ty - 40, '#d7dee8', 40, 400, 4.5);
        for (const e of [...g.units]) {
          if (e.team !== p.team && e.team !== 'neutral' && !e.dead && dist(e.x, e.y, tx, ty) < 240) {
            const exec = e.hp / e.maxHp < 0.4 ? 1.45 : 1;
            if (!isStructure(e)) e.slowT = Math.max(e.slowT, 1.2);
            damage(g, p, e, (285 + p.level * 34 + sc * 1.15) * exec * 0.92, 'phys');
          }
        }
        break;
      }
      case 'stamp': {
        /* Stamp Summoner R ตรายางอนุมัติยักษ์: giant approval stamp,
           1.2s stun in the circle + ink golem fights/pushes for 12s */
        const cx = p.x + Math.cos(a) * Math.min(dist(p.x, p.y, aimX, aimY), 540);
        const cy = p.y + Math.sin(a) * Math.min(dist(p.x, p.y, aimX, aimY), 540);
        g.rings.push({ x: cx, y: cy, r: 16, maxR: 320, life: 0, color: '#f5b301' });
        g.rings.push({ x: cx, y: cy, r: 10, maxR: 240, life: 0, color: HERO_INFO.stamp.accent });
        g.decals.push({ x: cx, y: cy, r: 230, life: 0, maxLife: 5, lava: false, seed: Math.random() * 9 });
        floatText(g, cx, cy - 190, 'อนุมัติ! ✓', '#7b1fa2', 34);
        burst(g, cx, cy - 30, '#7b1fa2', 70, 480, 6);
        burst(g, cx, cy - 30, '#f5b301', 44, 400, 5);
        for (const e of [...g.units]) {
          if (e.team !== p.team && e.team !== 'neutral' && !e.dead && dist(e.x, e.y, cx, cy) < 320) {
            if (!isStructure(e)) e.stunT = Math.max(e.stunT, 1.2);
            e.stampMarkT = Math.max(e.stampMarkT, 3);
            damage(g, p, e, 260 + p.level * 32 + sc * 1.1, 'magic');
          }
        }
        spawnSummon(g, p, cx, cy + 60, true);
        break;
      }
      case 'sharpener': {
        /* เพชฌฆาตกบเหลา R งับล็อกตัว: อ้าปากงับฮีโร่ศัตรูประชิดใกล้สุด
           ตัวเดียว ล็อกขยับไม่ได้ 2 วิเต็ม (root รีเฟรชทุกติ๊กใน updateGame)
           กัดดาเมจต่อเนื่องทุก 0.25 วิตลอด 2 วิ (รวมเท่าเดิมของ R:
           325 + เลเวล*36 + sc*1.1 ไม่ใช่ดาเมจครั้งเดียว/วงกว้าง/สตั๊นหมู่)
           และฮีลตัวเอง 50% ของดาเมจที่กัดโดนจริงทุกติ๊ก
           เอฟเฟกต์ดำเข้มทั้งหมด: วงงับ/ละอองดำรอบเหยื่อ + ปากงับดำวาดค้าง
           บนตัวเหยื่อตลอด 2 วิ (draw) เห็นชัดบนพื้นครีม */
        const prey = sharpenerBiteTarget(g, p);
        if (!prey) break; /* กันพลาด: precheck ใน castSkill คืนมานา/CD ไปแล้ว */
        p.facing = Math.atan2(prey.y - p.y, prey.x - p.x);
        faceDirFromDx(p, prey.x - p.x);
        prey.rootT = Math.max(prey.rootT, 2);
        prey.dashT = 0;
        prey.biteT = 2;
        prey.biteDps = (325 + p.level * 36 + sc * 1.1) / 2;
        prey.biteSrcId = p.id;
        prey.biteTickT = 0;
        g.rings.push({ x: prey.x, y: prey.y, r: 10, maxR: 92, life: 0, color: '#0a0a0a' });
        g.rings.push({ x: prey.x, y: prey.y, r: 6, maxR: 62, life: 0, color: '#2b2b2b' });
        burst(g, prey.x, prey.y - 56, '#0a0a0a', 42, 340, 5.5);
        burst(g, prey.x, prey.y - 56, '#3a3a3a', 26, 260, 4.5);
        burst(g, p.x, p.y - 62, '#141414', 18, 220, 4.5);
        floatText(g, prey.x, prey.y - 158, 'งับล็อกตัว! 2 วิ', '#0a0a0a', 22);
        g.events.push('boom');
        break;
      }
      default: {
        const ranged = p.range > 200;
        const dAim = dist(p.x, p.y, aimX, aimY);
        const cx = ranged ? p.x + Math.cos(a) * Math.min(dAim, 500) : p.x;
        const cy = ranged ? p.y + Math.sin(a) * Math.min(dAim, 500) : p.y;
        g.rings.push({ x: cx, y: cy, r: 16, maxR: 300, life: 0, color: '#ffd60a' });
        burst(g, cx, cy - 24, col, 60, 440, 5.5);
        for (const e of [...g.units]) {
          if (e.team !== p.team && e.team !== 'neutral' && !e.dead && dist(e.x, e.y, cx, cy) < 300) {
            damage(g, p, e, 325 + p.level * 36 + sc * 1.1, heroDtype(p));
          }
        }
        break;
      }
    }
  }
  /* ติดธง skill ให้กระสุนทุกนัดที่สกิลนี้สร้าง แล้วล้างธงผู้ร่าย */
  for (let i = projMark; i < g.projs.length; i++) g.projs[i].skill = true;
  SKILL_CAST_ID = -1;
}

/* ============================== items / shop ============================== */
function applyItemStats(u: Unit, item: Item, sign: 1 | -1) {
  const s = item.stats;
  if (s.ad) u.dmg += sign * s.ad;
  if (s.ap) u.ap += sign * s.ap;
  if (s.as) u.atkSpeed *= sign > 0 ? 1 + s.as : 1 / (1 + s.as);
  if (s.crit) u.crit += sign * s.crit;
  if (s.hp) { u.maxHp += sign * s.hp; if (sign > 0) u.hp += s.hp; u.hp = clamp(u.hp, 1, u.maxHp); }
  if (s.mp) { u.maxMp += sign * s.mp; u.mp = clamp(u.mp, 0, u.maxMp); }
  if (s.armor) u.armor += sign * s.armor;
  if (s.mr) u.mr += sign * s.mr;
  if (s.speed) u.speed += sign * s.speed;
  if (s.lifesteal) u.lifesteal += sign * s.lifesteal;
  if (s.cdr) u.cdr += sign * s.cdr;
  if (s.reflect) u.reflect += sign * s.reflect;
  if (s.critResist) u.critResist += sign * s.critResist;
  if (s.antiHeal) u.antiHeal = sign > 0;
  if (s.antiHealDur) u.antiHealDur = sign > 0 ? s.antiHealDur : 0;
  if (s.shred) u.shred += sign * s.shred;
  if (s.pen) u.pen += sign * s.pen;
  if (s.magicPen) u.magicPen += sign * s.magicPen;
  if (s.pctHp) u.pctHp += sign * s.pctHp;
  if (s.magicShield) u.magicShieldAmt += sign * s.magicShield;
  if (s.manaRegen) u.manaRegen += sign * s.manaRegen;
  if (s.aura) u.aura += sign * s.aura;
}
function buyItem(g: G, u: Unit, idx: number): boolean {
  const item = ITEMS[idx];
  if (u.items.length >= 6) { if (u.isPlayer) { g.shopMsg = 'ช่องไอเทมเต็ม 6 ช่อง ขายคืนก่อน'; g.events.push('deny'); } return false; }
  if (u.items.includes(idx)) { if (u.isPlayer) { g.shopMsg = 'มีชิ้นนี้แล้ว'; g.events.push('deny'); } return false; }
  if (u.gold < item.price) { if (u.isPlayer) { g.shopMsg = `ทองไม่พอ! ขาดอีก ${Math.ceil(item.price - u.gold)} ทอง (ต้องการ ${item.price})`; g.events.push('deny'); } return false; }
  u.gold -= item.price;
  u.items.push(idx);
  applyItemStats(u, item, 1);
  if (u.isPlayer) { g.shopMsg = `ซื้อ${item.name}แล้ว!`; burst(g, u.x, u.y - 64, '#ffc93c', 28, 220, 4); g.events.push('buy'); }
  return true;
}
/* ไอเทมกดใช้ (active): สมุดฮีลทีม = ฮีลเพื่อนรอบตัว (CD 60 วิ),
   ผ้าคลุมกันเวท = ล้างดีบัฟตัวเอง (CD 75 วิ). กดใช้จากช่องไอเทมใน HUD
   หรือปุ่ม "กดใช้" ในร้านค้า (เฉพาะตัวที่ถือไอเทมนั้น) */
function useActiveItem(g: G, u: Unit, idx: number): boolean {
  const item = ITEMS[idx];
  if (!item?.active || u.dead) return false;
  if (u.actCd > 0) {
    if (u.isPlayer) { g.shopMsg = `${item.name} รออีก ${Math.ceil(u.actCd)} วิ`; g.events.push('deny'); }
    return false;
  }
  if (item.active === 'teamheal') {
    u.actCd = 60;
    let n = 0;
    for (const ally of g.units) {
      if (ally.team === u.team && ally.isHero && !ally.dead && dist(ally.x, ally.y, u.x, u.y) < 430) {
        healUnit(g, ally, 220 + u.level * 20, u);
        burst(g, ally.x, ally.y - 60, '#3ddc84', 18, 180, 4);
        n++;
      }
    }
    g.rings.push({ x: u.x, y: u.y, r: 10, maxR: 430, life: 0, color: '#3ddc84' });
    if (u.isPlayer) g.shopMsg = `สมุดฮีลทีม! ฮีลเพื่อน ${n} คน`;
    g.events.push('heal');
    return true;
  }
  /* cleanse: ล้างสตั๊น/สโลว์/รูท/ตัดฮีลของตัวเอง + โล่กันเวท */
  u.actCd = 75;
  u.stunT = 0; u.slowT = 0; u.rootT = 0; u.grievousT = 0; u.stickyT = 0;
  u.shield = Math.max(u.shield, 200); u.shieldT = Math.max(u.shieldT, 4);
  burst(g, u.x, u.y - 56, '#aee9f5', 26, 220, 4);
  g.rings.push({ x: u.x, y: u.y, r: 8, maxR: 120, life: 0, color: '#aee9f5' });
  if (u.isPlayer) g.shopMsg = 'ผ้าคลุมกันเวท! ล้างดีบัฟแล้ว';
  g.events.push('heal');
  return true;
}
function sellItem(g: G, slot: number, actor?: Unit) {
  const p = actor || playerOf(g);
  const idx = p.items[slot];
  if (idx === undefined) return;
  const item = ITEMS[idx];
  applyItemStats(p, item, -1);
  p.items.splice(slot, 1);
  p.gold += Math.floor(item.price / 2);
  if (p.isPlayer) g.shopMsg = `ขาย${item.name}คืน ได้ ${Math.floor(item.price / 2)} ทอง`;
  g.events.push('buy');
}
/* ===== bot item builds: one ordered build per role, exactly like a player.
   Tank (eraser/clip): HP, thorn armor/reflect, MR, crit shield, magic shield.
   Carry (pencil): AS, crit, AD, armor-pen/%HP, lifesteal.
   Assassin: AD, crit, AS, pen, lifesteal.  Fighter (samurai): AD+HP+lifesteal.
   Mage (compass/highlighter): AP, mana regen, CDR/mana, magic pen, MR.
   Support (ruler): aura, CDR/mana, mana regen, MR, HP.
   A counter item is spliced into the build when the enemy team demands it:
   strong healing -> anti-heal, 3+ magic -> MR, 4+ physical -> armor,
   a very tanky frontline -> penetration / %HP damage. */
function buildFor(g: G, u: Unit): number[] {
  /* index อ้าง ITEMS ใหม่ (36 ชิ้น): 0 ดาบใหญ่ 1 ธนู 2 กริช 3 เขี้ยว 4 ดาบเจาะเกราะ
     5 คทา 6 นาฬิกา 7 ผลึกมานา 8 คทาเจาะเวท 9 ผลึกเจาะเวท 10 เกราะเหล็ก 11 เกราะหนาม
     12 โล่นิรภัย 13 เกราะเลือด 14 โล่สะท้อน 15 ออร่า 16 สมุดฮีล 17 ตะกรุดเกราะ
     18 นาฬิกาซัพ 19 โล่เวท 20 ผ้าคลุมต้านเวท 21 เกราะดูดเวท 22 ผ้าคลุมกันเวท
     23 เครื่องรางเวท 24 ดาบตัดฮีล 25 มีดตัดฮีล 26 ตะกรุดตัดฮีล 27 กรงเล็บตัดฮีล
     28 ดาบสังหาร 29 ค้อนทุบเกราะ 30 หอกเจาะ 31 คทาทุบเวท 32-35 รองเท้า */
  const base = u.kind === 'shield' || u.kind === 'hammer' || u.kind === 'sharpener' ? [17, 15, 12, 13, 34, 30]
    : u.kind === 'tape' ? [21, 17, 34, 15, 30, 19] /* support/tank: aura, HP, MR, thorn, cleanse */
    : u.kind === 'archer' || u.kind === 'sling' ? [4, 2, 0, 1, 5, 24] /* carry: AS, crit, AD, pen, lifesteal */
    : u.kind === 'assassin' || u.kind === 'scissor' ? [0, 2, 4, 1, 3, 24]
    : u.kind === 'stamp' ? [6, 11, 9, 7, 34, 24] /* summoner mage: AP, mana, CDR, magic pen */
    : u.kind === 'sword' ? [0, 17, 3, 15, 1, 24]
    : u.kind === 'healer' ? [21, 20, 22, 34, 17, 24]
    : [6, 11, 9, 7, 34, 24]; /* bluemage / mage */
  const foes = g.units.filter(e => e.isHero && e.team !== u.team);
  if (foes.length >= 3) {
    const magicCount = foes.filter(e => heroDtype(e) === 'magic').length;
    const physCount = foes.length - magicCount;
    const strongHealer = foes.some(e => e.kind === 'healer'
      && (e.level >= 6 || e.items.includes(21) || e.items.includes(20)));
    const tanky = foes.some(e => e.maxHp > 1600);
    let counter = -1;
    if (strongHealer && heroDtype(u) === 'phys') counter = 39;       /* ดาบตัดฮีล */
    else if (magicCount >= 3) counter = base.includes(34) ? 30 : 31;  /* กันเวท */
    else if (physCount >= 4) counter = base.includes(15) ? 12 : 15;   /* เกราะ */
    else if (tanky) counter = heroDtype(u) === 'magic' ? 7 : 43;      /* เจาะเวท/ดาบทุบเกราะ */
    if (counter >= 0 && !base.includes(counter)) {
      base.splice(2, 0, counter);
      base.length = 6;
    }
  }
  return base;
}
/* Buy the NEXT item in build order only, and only when it is affordable —
   bots save up for it instead of skipping to a cheaper piece. Item stats
   go through the same applyItemStats() the player uses. Callers enforce
   the "only at base/fountain or on respawn" rule. */
function aiBuy(g: G, u: Unit): boolean {
  /* adaptive build: start from the player's recommended build for this
     hero, then re-pick the next piece by game state (no stat cheats):
     dying a lot -> armour/MR+HP, ahead -> damage, behind -> defensive+sustain */
  const rec = recommendedBuildFor(u.kind as HeroKind).map(s => s.item);
  const foes = g.units.filter(e => e.isHero && e.team !== u.team);
  const magicN = foes.filter(e => heroDtype(e) === 'magic').length;
  const physN = foes.length - magicN;
  const ahead = u.kills >= u.deaths + 2;
  const behind = u.deaths >= u.kills + 2;
  let pool: number[] = [...rec];
  if (behind || u.deaths >= 3) {
    const def = magicN >= physN ? [30, 32, 34, 17, 18] : [12, 15, 17, 14, 18];
    pool = [...def.filter(i => !u.items.includes(i)), ...pool];
  } else if (ahead) {
    const dmg = heroDtype(u) === 'magic' ? [9, 10, 7, 11] : [5, 2, 4, 3, 47];
    pool = [...dmg.filter(i => !u.items.includes(i)), ...pool];
  } else if (magicN >= 3) pool = [30, 32, 34, ...pool];
  else if (physN >= 3) pool = [12, 15, 17, ...pool];
  let next = pool.find(idx => !u.items.includes(idx));
  if (next === undefined) return false;
  if (u.items.length >= 6) {
    /* inventory full: sell the cheapest early piece at half price, then buy */
    let slot = 0;
    for (let i = 1; i < u.items.length; i++) if (ITEMS[u.items[i]].price < ITEMS[u.items[slot]].price) slot = i;
    sellItem(g, slot, u);
  }
  if (u.gold < ITEMS[next].price) return false;
  if (!buyItem(g, u, next)) return false;
  burst(g, u.x, u.y - 64, '#ffc93c', 20, 210, 4);
  floatText(g, u.x, u.y - 142, ITEMS[next].name, '#c07f00', 15);
  return true;
}
/* training: equip a spawned bot with no gear / mid-game 3 / full 6 */
function trainEquipBot(g: G, u: Unit, gear: 'none' | 'mid' | 'full') {
  if (gear === 'none') return;
  const want = buildFor(g, u).slice(0, gear === 'mid' ? 3 : 6);
  u.gold += want.reduce((sum, idx) => sum + ITEMS[idx].price, 0) + 400;
  for (const idx of want) buyItem(g, u, idx);
}
/* training test button: hand every bot gold and let it shop right now */
function trainBotsBuyNow(g: G) {
  const bots = g.units.filter(u => u.isHero && !u.isPlayer && !u.dead);
  if (!bots.length) { announce(g, 'ยังไม่มีบอทในสนาม เสกบอทก่อนแล้วค่อยกดซื้อของ'); return; }
  let bought = 0;
  for (const b of bots) {
    b.gold += 1600;
    let guard = 0;
    while (aiBuy(g, b) && guard++ < 6) bought++;
  }
  announce(g, bought > 0
    ? `บอทซื้อของทันที ${bought} ชิ้น (ทอง +1600/ตัว) ดูไอคอนในสกอร์บอร์ดได้`
    : 'บอทของเต็มเซ็ตแล้ว ไม่มีชิ้นถัดไปให้ซื้อ');
}

/* ============================== AI ============================== */
function laneDesiredPoint(g: G, u: Unit, lane: number): [number, number] {
  if (!LANES[lane] || !LANE_LEN[lane]) {
    const home = u.team === 'blue' ? BLUE_HOME : RED_HOME;
    return [home.x, home.y];
  }
  const dir = u.team === 'blue' ? 1 : -1;
  const creeps = g.units.filter(c => c.team === u.team && c.kind === 'creep' && c.lane === lane && !c.dead);
  let prog: number;
  if (creeps.length) {
    const front = dir > 0
      ? Math.max(...creeps.map(c => laneProgress(lane, c.x, c.y)))
      : Math.min(...creeps.map(c => laneProgress(lane, c.x, c.y)));
    prog = front - dir * 250;
  } else {
    const towers = g.units.filter(t => t.team === u.team && t.kind === 'tower' && t.lane === lane && !t.dead);
    if (towers.length) {
      const tp = towers.map(t => laneProgress(lane, t.x, t.y));
      prog = (dir > 0 ? Math.max(...tp) : Math.min(...tp)) + dir * 440;
    } else {
      const base = g.units.find(t => t.team === u.team && t.kind === 'base');
      prog = base ? laneProgress(lane, base.x, base.y) + dir * 600 : LANE_LEN[lane] / 2;
    }
  }
  const [x, y] = lanePointAt(lane, clamp(prog, 240, LANE_LEN[lane] - 240));
  /* waypoint stays on the lane pavement: small perpendicular offset only */
  const [x2, y2] = lanePointAt(lane, clamp(prog, 240, LANE_LEN[lane] - 240) + 40);
  const ang = Math.atan2(y2 - y, x2 - x) + Math.PI / 2;
  const off = (u.id % 5 - 2) * 26;
  return [clamp(x + Math.cos(ang) * off, WORLD_MARGIN, WORLD_W - WORLD_MARGIN),
          clamp(y + Math.sin(ang) * off, WORLD_MARGIN, WORLD_H - WORLD_MARGIN)];
}
/* ===== BUGFIX ขอบแมพ: waypoint ตีป้อมต้องอยู่บนเส้นเลนจริง =====
   เดิม engage() เดินเส้นตรงเข้าพิกัดป้อม (target.x/target.y) ตรง ๆ —
   ป้อมเลนล่างฝั่งขวาอยู่ชิดขอบแมพ พอป้อมก่อนหน้าพัง ตัวละคร/บอท/
   มินเนียนจึงเดินเฉียงออกนอกเลนไปติดขอบแมพแทนที่จะวิ่งตามเลน
   ไปป้อมถัดไป ตอนนี้เป้าหมายป้อม/ฐานทุกตัวถูกแปลงเป็นจุดยืนตีบน
   เส้นเลนจริง (lanePointAt ที่ lane progress ของป้อม) ถอยกลับมา
   ฝั่งฐานตัวเองในระยะตีป้อม และ clamp ใน playable bounds เสมอ —
   ถ้าป้อมอยู่นอกระยะ/ตัวละครเลยป้อมไปแล้ว waypoint จะพากลับมา
   บนเลนทันที ไม่เดินค้างที่ขอบ */
function laneWaypointForStructure(g: G, u: Unit, target: Unit): [number, number] {
  void g;
  const lane = clamp(target.lane ?? u.lane, 0, Math.max(0, LANES.length - 1));
  if (!LANES[lane] || !LANE_LEN[lane]) {
    return [clamp(target.x, WORLD_MARGIN, WORLD_W - WORLD_MARGIN),
            clamp(target.y, WORLD_MARGIN, WORLD_H - WORLD_MARGIN)];
  }
  const dir = u.team === 'blue' ? 1 : -1;
  const tp = laneProgress(lane, target.x, target.y);
  /* จุดยืนตีป้อม: บนเส้นเลน ห่างป้อมเท่าระยะโจมตีของตัวเอง + เผื่อ
     รัศมีป้อม — หยุดในระยะยิง ไม่เลยป้อมไป ไม่ชิดขอบแมพ */
  const stopDist = Math.max(40, u.range + target.radius * 0.7 - 14);
  const prog = clamp(tp - dir * stopDist, 240, LANE_LEN[lane] - 240);
  const [x, y] = lanePointAt(lane, prog);
  return [clamp(x, WORLD_MARGIN, WORLD_W - WORLD_MARGIN),
          clamp(y, WORLD_MARGIN, WORLD_H - WORLD_MARGIN)];
}
/* ===== บอท Recall กลับจุดเกิด (เฉพาะบอทเท่านั้น) =====
   ผู้เล่น / เพื่อนมนุษย์ที่ยังเชื่อมต่ออยู่ ไม่ผ่านฟังก์ชันนี้เลย
   (updateGame เรียก updateHeroAI เฉพาะบอทและเพื่อนที่หลุดแล้ว)
   เริ่มร่ายเมื่อเลือด <= 35%, คูลดาวน์พร้อม, อยู่ห่างฐาน >= 600px
   และไม่มีศัตรูที่มองเห็นอยู่ใกล้ (ฮีโร่ < 560 / ครีป < 430 /
   ป้อม < 520 / ครีปป่า-บอส < 380) ระหว่างร่ายบอทหยุดนิ่ง
   ศัตรูเข้าใกล้ระยะโจมตี/ระยะมองเห็น = ยกเลิกทันที (โดนดาเมจก็ยกเลิก
   อยู่แล้วใน damage()) ร่ายครบ 3 วิ finishRecall() ใน updateGame
   จะวาร์ปไปจุดเกิดทีมตัวเอง (recallHome เดิม) + เลือด/มานาเต็ม
   แล้วตั้ง recallCd = 60 วิ ตายแล้วเกิดใหม่ใช้โค้ดเดิมที่วาร์ปไปฐาน
   พร้อมเลือดเต็มทันทีเมื่อครบเวลา ไม่ได้เดินจากขอบแมพเข้ามา */
function updateBotRecall(g: G, u: Unit): boolean {
  if (g.training || !u.isHero || u.dead) return false;
  const home = u.team === 'blue' ? BLUE_HOME : RED_HOME;
  if (u.recallT > 0) {
    const threat = g.units.some(e => {
      if (e.dead || e.team === u.team || e.team === 'neutral') return false;
      if (isStructure(e)) return dist(e.x, e.y, u.x, u.y) < e.range + 60;
      if (e.isHero && hiddenFromViewer(g, e, u.team)) return false;
      if (e.isHero) return dist(e.x, e.y, u.x, u.y) < 380;
      return dist(e.x, e.y, u.x, u.y) < u.range + e.radius + 30;
    });
    if (threat) {
      cancelRecall(g, u, '');
      u.recallCd = Math.max(u.recallCd || 0, 2);
      floatText(g, u.x, u.y - 170, 'Recall ถูกขัด!', '#e0323f', 19);
      burst(g, u.x, u.y - 50, '#e0323f', 12, 190, 4);
      u.aiState = 'fight'; u.aiTargetId = -1;
      return false;
    }
    u.aiState = 'recall'; u.aiTargetId = -1;
    return true;
  }
  /* recall when: HP<35% · HP<55% + mana low · rich enough for next item
     and worn down — but never within 2s of being hit by a hero */
  const hpFrac = u.hp / u.maxHp;
  const nextItem = recommendedBuildFor(u.kind as HeroKind).map(s => s.item).find(i => !u.items.includes(i));
  const wantShop = nextItem !== undefined && u.gold >= ITEMS[nextItem].price && hpFrac < 0.7;
  if (!(hpFrac < 0.35 || (hpFrac < 0.55 && u.mp / u.maxMp < 0.25) || wantShop)) return false;
  if (g.time - (u.lastHitT ?? -99) < 2) return false;
  if ((u.recallCd ?? 0) > 0) return false;
  if (dist(u.x, u.y, home.x, home.y) < 600) return false;
  const enemyNear = g.units.some(e => {
    if (e.dead || e.team === u.team) return false;
    if (e.team === 'neutral') return (e.kind === 'jungle' || e.kind === 'boss') && dist(e.x, e.y, u.x, u.y) < 380;
    if (isStructure(e)) return dist(e.x, e.y, u.x, u.y) < 520;
    if (e.isHero && hiddenFromViewer(g, e, u.team)) return false;
    if (e.isHero) return dist(e.x, e.y, u.x, u.y) < 560;
    return dist(e.x, e.y, u.x, u.y) < 430;
  });
  if (enemyNear) return false;
  if (!startRecall(g, u)) return false;
  floatText(g, u.x, u.y - 170, 'กำลัง Recall...', '#7ce7ff', 19);
  u.aiState = 'recall'; u.aiTargetId = -1;
  return true;
}
function updateHeroAI(g: G, u: Unit, dt: number) {
  /* บอท Recall มาก่อนทุกอย่าง: กำลังร่าย = หยุดนิ่ง ไม่เดิน/สู้/หลบ */
  if (updateBotRecall(g, u)) return;
  /* วงเตือนสกิลบอสมาก่อนทุกอย่าง: เดินออกจากวงก่อนค่อยสู้ต่อ */
  if (botDodgeBossFx(g, u, dt)) return;
  /* พุ่มหญ้า: เลือดน้อยหนีซ่อน / สายลอบฆ่าดักรอ / เช็กพุ่มเมื่อเลนหายตัว
     (บอทเห็นเฉพาะศัตรูที่มองเห็นจริง ไม่รู้ตำแหน่งคนซ่อนในพุ่ม) */
  if (botBushAI(g, u, dt)) return;
  /* ดีเลย์ตอบสนองเมื่อเจอฮีโร่ศัตรูเป้าหมายใหม่: ง่าย 0.5 วิ · ปานกลาง 0.18 วิ
     · ยาก 0 วิ (ตอบสนองทันที) ไม่ใช้ตอนกำลังถอยอยู่แล้ว */
  if (!u.retreating && (g.difficulty === 'easy' || g.difficulty === 'normal')) {
    const heroFoe = visibleFoeHero(g, u, 560);
    if (heroFoe && u.aiTargetId !== heroFoe.id && u.reactT <= 0) {
      u.reactT = g.difficulty === 'easy' ? 0.5 : 0.18;
      u.aiTargetId = heroFoe.id;
    }
    if (u.reactT > 0) { u.reactT -= dt; return; }
  }
  const home = u.team === 'blue' ? BLUE_HOME : RED_HOME;
  const diff = g.difficulty;
  /* เพชฌฆาตกบเหลา (บอท): เปิด W ผงขี้ดินสอตอนศัตรูใกล้
     ปิดตอนไม่มีศัตรูในวงหรือมานาใกล้หมด */
  /* เพชฌฆาตกบเหลา (บอท) E ใบมีดคลั่ง: กดตอนไล่ (ศัตรูในระยะไล่),
     ตอนหนี (กำลังถอย/เลือดน้อย) หรือตอนเข้าปะทะ (ศัตรูประชิด) */
  if (u.kind === 'sharpener' && skillUsable(u, 2) && !u.dead && !((u as any).sharpE_T > 0)
    && u.cds[2] <= 0 && u.mp >= skillCost(u, 2)) {
    const foeE = nearestEnemy(g, u, 620);
    const chasing = !!foeE;
    const fleeing = u.retreating || u.hp / u.maxHp < 0.35;
    const engaging = !!foeE && dist(u.x, u.y, foeE.x, foeE.y) < 260;
    if (chasing || fleeing || engaging) castSkill(g, 2, u.x, u.y, u);
  }
  if (u.kind === 'sharpener' && skillUsable(u, 1) && !u.dead) {
    const auraR = skillAoeFor(u, 1);
    const foeNear = g.units.some(e => {
      if (e.dead || e.team === u.team || e.team === 'neutral' || isStructure(e)) return false;
      if (e.isHero && hiddenFromViewer(g, e, u.team)) return false;
      return dist(e.x, e.y, u.x, u.y) < auraR + 50;
    });
    if (u.dustOn) {
      if (!foeNear || u.mp < u.maxMp * 0.18) castSkill(g, 1, u.x, u.y, u);
    } else if (foeNear && u.cds[1] <= 0 && u.mp >= skillCost(u, 1) + 40) {
      castSkill(g, 1, u.x, u.y, u);
    }
  }
  /* difficulty: easy overstays, hard backs off earlier and also retreats
     when locally outnumbered at mid HP (disadvantage check) */
  /* ถอยเมื่อเสียเปรียบ: ง่ายถอยเร็วสุด (เลือด <38%) · ปานกลาง <30%
     · ยาก <27% แต่ถอยเมื่อโดนรุมตามเช็กด้านล่างแทน (ไม่แอบพุ่มรอ) */
  const retreatHp = diff === 'easy' ? 0.38 : diff === 'hard' ? 0.27 : 0.30;
  /* fight-to-death: commit when clearly winning or enemy is killable.
     Only disengage at <15% HP with 2+ enemies nearby or under their tower */
  const commitFoe = g.units
    .filter(e => e.isHero && e.team !== u.team && !e.dead && !hiddenFromViewer(g, e, u.team) && dist(e.x, e.y, u.x, u.y) < 620)
    .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  const ultReady = skillUsable(u, 3) && u.cds[3] <= 0;
  const winning = commitFoe && (u.hp > commitFoe.hp * 1.25 || commitFoe.hp / commitFoe.maxHp < 0.3) && (ultReady || u.hp / u.maxHp > 0.45);
  if (winning && u.hp / u.maxHp >= 0.15) {
    u.retreating = false;
    u.aiState = 'commit'; u.aiTargetId = commitFoe.id;
    engage(g, u, commitFoe, dt);
    return;
  }
  if (u.hp / u.maxHp < 0.15 && commitFoe) {
    const foesNear = g.units.filter(e => e.isHero && e.team !== u.team && !e.dead && dist(e.x, e.y, u.x, u.y) < 520).length;
    const towerNear = g.units.some(t => t.team !== u.team && isStructure(t) && !t.dead && dist(t.x, t.y, u.x, u.y) < t.range);
    if (foesNear >= 2 || towerNear) u.retreating = true;
  }
  /* use heal/cleanse active item when hurt */
  if (u.hp / u.maxHp < 0.5 && u.actCd <= 0) {
    const actIdx = u.items.find(i => ITEMS[i]?.active);
    if (actIdx !== undefined) useActiveItem(g, u, actIdx);
  }
  if (!u.retreating && u.hp / u.maxHp < retreatHp) u.retreating = true;
  if (!u.retreating && diff === 'hard' && u.hp / u.maxHp < 0.55) {
    const foesNear = g.units.filter(e => e.isHero && e.team !== u.team && !e.dead && dist(e.x, e.y, u.x, u.y) < 520).length;
    const alliesNear = g.units.filter(e => e.isHero && e.team === u.team && e !== u && !e.dead && dist(e.x, e.y, u.x, u.y) < 520).length;
    if (foesNear >= alliesNear + 2) u.retreating = true;
  }
  /* head home to shop/heal when rich enough for the next piece and worn down,
     or when mana is nearly empty — buying happens at the fountain.
     Hard bots shop sooner (full build earlier), easy bots hoard longer. */
  const shopGold = diff === 'easy' ? 2200 : diff === 'hard' ? 1050 : 1500;
  if (!u.retreating && ((u.gold >= shopGold && u.hp / u.maxHp < 0.62)
    || (u.mp / u.maxMp < 0.15 && u.hp / u.maxHp < 0.7))) u.retreating = true;
  if (u.retreating && u.hp / u.maxHp > 0.76) u.retreating = false;
  if (u.retreating) { u.aiState = 'retreat'; u.aiTargetId = -1; moveToward(u, home.x, home.y, dt); return; }
  /* หลบสกิล: ง่ายไม่หลบเลย · ปานกลางหลบบ้าง (มุมแคบกว่า + ติดบ้าง)
     · ยากหลบ side-step บ่อยกว่า แต่ไม่หลบได้ 100% (สุ่มติด 70%) */
  if (diff === 'hard' || diff === 'normal') {
    for (const pr of g.projs) {
      if (pr.team === u.team || pr.team === 'neutral') continue;
      const dx = u.x - pr.x, dy = (u.y - 40) - pr.y;
      const d = Math.hypot(dx, dy);
      if (d > 300 || d < 1) continue;
      const spd = Math.hypot(pr.vx, pr.vy) || 1;
      const heading = (dx * pr.vx + dy * pr.vy) / (d * spd);
      if (heading > (diff === 'hard' ? 0.86 : 0.93) && Math.random() < (diff === 'hard' ? 0.7 : 0.3)) {
        const side = u.aiSide;
        moveToward(u, u.x + (-pr.vy / spd) * side * 190, u.y + (pr.vx / spd) * side * 190, dt, 1.15);
        u.aiState = 'dodge';
        return;
      }
    }
  }
  /* บอทเพชฌฆาตกบเหลา: ฮีโร่ศัตรูเข้าประชิดในระยะงับเมื่อไหร่ ใช้ R
     งับล็อกตัวทันที (มานา/คูลดาวน์/ปลดล็อกเช็กชุดเดียวกับผู้เล่น) */
  if (u.kind === 'sharpener' && skillUsable(u, 3) && u.cds[3] <= 0 && u.mp >= skillCost(u, 3)) {
    const prey = sharpenerBiteTarget(g, u);
    if (prey) castSkill(g, 3, prey.x, prey.y, u);
  }
  u.specialT -= dt;
  if (u.specialT <= 0) {
    u.specialT = diff === 'easy' ? 11 + Math.random() * 7
      : diff === 'hard' ? 4.2 + Math.random() * 3 : 7 + Math.random() * 5;
    aiSpecial(g, u);
  }

  const grouping = g.time > (diff === 'easy' ? 720 : diff === 'hard' ? 470 : 580);
  const lane = grouping ? 1 : u.lane;

  /* คุมมังกร/บารอน: ยากเดินไปช่วยตีบอสเมื่อเพื่อนเริ่มตีแล้วหรือตัวเอง
     เป็นป่า/ช่วงรวมทีม · ปานกลางช่วยเมื่อเพื่อนอยู่ใกล้บอส 2 คนขึ้นไป
     · ง่ายไม่เดินไปหาบอสเอง (เจอโดยบังเอิญถึงตี) บอทไม่เห็นทั้งแมพ:
     ตัดสินจากบอสที่เกิดแล้วและระยะเดินถึงเท่านั้น */
  if (!g.training) {
    const boss = g.units.find(e => e.kind === 'boss' && !e.dead);
    if (boss) {
      const alliesNearBoss = g.units.filter(e => e.isHero && e.team === u.team && e !== u && !e.dead
        && dist(e.x, e.y, boss.x, boss.y) < 700).length;
      const wantBoss = diff === 'hard'
        ? (u.lane === 3 || grouping || alliesNearBoss >= 1) && u.hp / u.maxHp > 0.55
        : diff === 'normal' ? alliesNearBoss >= 2 && u.hp / u.maxHp > 0.6 : false;
      if (wantBoss && dist(u.x, u.y, boss.x, boss.y) < 1600) {
        u.aiState = 'boss'; u.aiTargetId = boss.id;
        engage(g, u, boss, dt);
        return;
      }
    }
  }

  if (u.lane === 3 && !grouping) {
    /* jungler: farm own camps, gank a weak lane enemy, else help mid */
    const foe = nearestEnemy(g, u, 460, true);
    if (foe && foe.hp / foe.maxHp < 0.62) { engage(g, u, foe, dt); return; }
    const ownCamps = CAMPS.map((c, i) => ({ c, i })).filter(({ c }) => c.side === u.team);
    const camp = ownCamps[u.campIdx % ownCamps.length];
    const monsters = g.units.filter(m => m.kind === 'jungle' && m.campId === camp.i && !m.dead);
    if (monsters.length) {
      /* ก้าวเข้าวงเส้นประของกองก่อน ครีปถึงจะ Aggro (ยิงจากนอกวงฆ่าไม่ลง)
         engage เดินอ้อมกำแพงหินเข้าปากหลุมให้เอง ไม่ยืนตีทะลุกำแพง */
      if (dist(u.x, u.y, camp.c.x, camp.c.y) > CAMP_R - 15) moveToward(u, camp.c.x, camp.c.y, dt);
      else engage(g, u, monsters[0], dt);
      return;
    }
    if (dist(u.x, u.y, camp.c.x, camp.c.y) < 260) u.campIdx++;
    else { moveToward(u, camp.c.x, camp.c.y, dt); return; }
    const [gx, gy] = laneDesiredPoint(g, u, 1);
    moveToward(u, gx, gy, dt);
    return;
  }

  if (u.role.includes('ซัพพอร์ต') && !grouping) {
    /* Support brain — own state, own moveTarget, own think timer.
       BUGFIX: the old code anchored the bot to the carry's LIVE position
       (carry.x - 230, carry.y + 150) recomputed every frame, so when the
       player was the bottom-lane carry the target translated 1:1 with
       the player's WASD/mouse/joystick input and the ruler support
       mirrored the player's direction and stop timing exactly.
       Now the bot thinks for itself: on its own jittered think tick it
       picks a bottom-lane waypoint offset to its own side/behind, stores
       it in u.aiMoveX/aiMoveY, and walks there at its own pace. The
       stored waypoint does not move when the player moves, stops or
       reverses, so the bot never copies that input. */
    const carry = g.units.find(a => a.team === u.team && a.isHero && a.lane === 2 && a !== u && !a.dead);
    const foe = nearestEnemy(g, u, 430);
    if (foe && carry && dist(carry.x, carry.y, foe.x, foe.y) < 520) {
      u.aiState = 'fight'; u.aiTargetId = foe.id;
      engage(g, u, foe, dt); return;
    }
    u.aiState = 'support-lane'; u.aiTargetId = -1;
    u.aiThinkT -= dt;
    if (u.aiThinkT <= 0) {
      /* re-think on this bot's own cadence, never every frame */
      u.aiThinkT = 0.55 + (u.aiSeed % 0.5);
      const supLane = Math.min(2, LANES.length - 1);
      const [wx, wy] = laneDesiredPoint(g, u, supLane);
      /* lane direction at the waypoint, toward the enemy side */
      const prog = laneProgress(supLane, wx, wy);
      const [ax2, ay2] = lanePointAt(supLane, clamp(u.team === 'blue' ? prog + 120 : prog - 120, 0, LANE_LEN[supLane] ?? 0));
      let ldx = ax2 - wx, ldy = ay2 - wy;
      const ll = Math.hypot(ldx, ldy) || 1; ldx /= ll; ldy /= ll;
      /* its own spot: behind the lane front and off to its own side,
         so it never walks the carry's exact path */
      let gx = wx - ldx * 70 - ldy * u.aiSide * 135;
      let gy = wy - ldy * 70 + ldx * u.aiSide * 135;
      if (carry) {
        /* stay roughly 150-210px from the carry by clamping the LANE
           waypoint into that ring — the direction comes from the lane,
           not from wherever the carry is heading right now */
        const dx = gx - carry.x, dy = gy - carry.y;
        const d = Math.hypot(dx, dy);
        if (d > 210) { gx = carry.x + (dx / d) * 210; gy = carry.y + (dy / d) * 210; }
        else if (d < 150 && d > 1) { gx = carry.x + (dx / d) * 150; gy = carry.y + (dy / d) * 150; }
      }
      gx = clamp(gx, WORLD_MARGIN, WORLD_W - WORLD_MARGIN);
      gy = clamp(gy, WORLD_MARGIN, WORLD_H - WORLD_MARGIN);
      /* hysteresis: ignore small shifts, adopt only a clearly new spot,
         so the bot does not micro-mirror the carry's movement */
      if (dist(gx, gy, u.aiMoveX, u.aiMoveY) > 60) { u.aiMoveX = gx; u.aiMoveY = gy; }
    }
    /* walk to the stored own waypoint at its own pace; on arrival it
       idles there until its next think adopts a new spot — its stop
       moment is its own, not the player's */
    if (dist(u.x, u.y, u.aiMoveX, u.aiMoveY) > 30) {
      moveToward(u, u.aiMoveX, u.aiMoveY, dt, 0.9 + (u.aiSeed % 0.14));
    } else {
      const [fx2, fy2] = laneDesiredPoint(g, u, Math.min(2, LANES.length - 1));
      u.facing = Math.atan2(fy2 - u.y, fx2 - u.x);
      faceDirFromDx(u, fx2 - u.x);
    }
    return;
  }

  let target = nearestEnemy(g, u, u.range > 200 ? 470 : 430);
  /* help: ally fighting nearby -> join that fight (focus lowest-HP enemy) */
  const allyFight = g.units.find(a => a.isHero && a.team === u.team && a !== u && !a.dead && dist(a.x, a.y, u.x, u.y) < 600
    && g.units.some(e => e.isHero && e.team !== u.team && !e.dead && dist(e.x, e.y, a.x, a.y) < 420));
  if (allyFight && !target?.isHero) {
    const help = g.units.filter(e => e.isHero && e.team !== u.team && !e.dead && dist(e.x, e.y, allyFight.x, allyFight.y) < 480)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (help) target = help;
  }
  /* last-hit: creep about to die to our hit -> finish it for gold */
  const lastHit = g.units.filter(c => c.kind === 'creep' && c.team !== u.team && !c.dead && dist(c.x, c.y, u.x, u.y) < u.range + 120)
    .sort((a, b) => a.hp - b.hp)[0];
  if (lastHit && lastHit.hp <= u.dmg * 1.25) target = lastHit;
  /* harass: enemy busy last-hitting (near own creep) and we are healthier -> poke them */
  const harasser = g.units.find(e => e.isHero && e.team !== u.team && !e.dead && !hiddenFromViewer(g, e, u.team)
    && dist(e.x, e.y, u.x, u.y) < 480 && u.hp / u.maxHp > e.hp / e.maxHp
    && g.units.some(c => c.kind === 'creep' && c.team === e.team && !c.dead && dist(c.x, c.y, e.x, e.y) < 260));
  if (harasser && (!target || target.kind === 'creep')) target = harasser;
  if (diff === 'easy' && target?.isHero && dist(u.x, u.y, target.x, target.y) > 520) target = null; /* ง่าย: ไม่ไล่ฆ่าไกล */
  if (diff === 'hard') {
    /* hard bots focus-fire the lowest-HP enemy hero in reach */
    const weak = g.units
      .filter(e => e.isHero && e.team !== u.team && !e.dead && !hiddenFromViewer(g, e, u.team) && dist(e.x, e.y, u.x, u.y) < 540)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (weak && weak.hp / weak.maxHp < 0.55) target = weak;
  }
  if (target?.kind === 'creep') {
    const heroFoe = nearestEnemy(g, u, 430, true);
    if (heroFoe && heroFoe.hp / heroFoe.maxHp < 0.45) target = heroFoe;
  }
  if (target) {
    /* do not dive an enemy tower without creeps tanking it */
    const tower = g.units.find(t => t.team !== u.team && isStructure(t) && !t.dead && dist(target!.x, target!.y, t.x, t.y) < t.range);
    if (tower && target.isHero) {
      const tanking = g.units.some(c => c.team === u.team && c.kind === 'creep' && !c.dead && dist(c.x, c.y, tower.x, tower.y) < 340);
      if (!tanking && tower.hp / tower.maxHp > 0.14) {
        const [dx, dy] = laneDesiredPoint(g, u, lane === 3 ? 1 : lane);
        moveToward(u, dx, dy, dt);
        return;
      }
    }
    u.aiState = 'fight'; u.aiTargetId = target.id;
    /* skill combo Q-W-E-R in order when engaging a hero in range */
    if (target.isHero && dist(u.x, u.y, target.x, target.y) < 620) {
      for (const slot of [0, 1, 2, 3]) {
        if (slot === 3 && u.kind === 'liquid') {
          /* R หน้ากระดาษเปล่า: เก็บไว้ใช้ตอนทีมปะทะ/โปรเจกไทล์เยอะเท่านั้น */
          const purgeR = skillAoeFor(u, 3);
          const foeProjs = g.projs.filter(pr => pr.team !== u.team && pr.team !== 'neutral'
            && dist(pr.x, pr.y, u.x, u.y) <= purgeR + 120).length;
          const foeHeroes = g.units.filter(e => e.isHero && e.team !== u.team && !e.dead
            && dist(e.x, e.y, u.x, u.y) <= purgeR).length;
          if (foeProjs < 2 && foeHeroes < 2) continue;
        }
        if (skillUsable(u, slot) && u.cds[slot] <= 0 && u.mp >= skillCost(u, slot)) {
          castSkill(g, slot, target.x, target.y, u);
          break; /* one skill per tick, in order */
        }
      }
    }
    engage(g, u, target, dt);
    return;
  }
  /* push: lane empty (no visible enemy hero) -> hit the tower with creeps */
  const laneEmpty = !g.units.some(e => e.isHero && e.team !== u.team && !e.dead && !hiddenFromViewer(g, e, u.team) && dist(e.x, e.y, u.x, u.y) < 750);
  const structure = structureNear(g, u, laneEmpty ? 900 : 60);
  if (structure) {
    const tanking = g.units.some(c => c.team === u.team && c.kind === 'creep' && !c.dead && dist(c.x, c.y, structure.x, structure.y) < 360);
    if (tanking || structure.hp / structure.maxHp < 0.16 || grouping) { engage(g, u, structure, dt); return; }
  }
  const [dx, dy] = laneDesiredPoint(g, u, lane === 3 ? 1 : lane);
  moveToward(u, dx, dy, dt);
}
function engage(g: G, u: Unit, target: Unit, dt: number) {
  const d = dist(u.x, u.y, target.x, target.y);
  const keep = u.range > 200 ? u.range * 0.82 : u.range;
  /* กำแพงหินคั่นอยู่: เดินอ้อมไปหาก่อน ไม่ยืนตีทะลุกำแพง */
  const walled = wallsActive && losBlocked(u.x, u.y, target.x, target.y, 42);
  /* BUGFIX ขอบแมพ: เป้าเป็นป้อม/ฐาน = เดินตามเลนไปจุดยืนตีบนเส้นเลน
     ห้ามเดินเส้นตรงเข้าพิกัดป้อมเด็ดขาด (ป้อมชิดขอบแมพ = เดินเฉียง
     ติดขอบ) ถึงระยะตีแล้วหยุดยิง ไม่เดินเลยป้อมไป */
  if (isStructure(target)) {
    const [wx, wy] = laneWaypointForStructure(g, u, target);
    /* ถึง waypoint บนเลนแล้วแต่ป้อมเยื้องเลนจนยังไม่เข้าระยะ:
       เดินเข้าหาป้อมตรง ๆ ช่วงสั้น ๆ สุดท้าย (clamp ใน moveToward
       กันไหลไปขอบ) — ไม่ยืนค้างนอกระยะตี */
    const atWaypoint = dist(u.x, u.y, wx, wy) < 44;
    if (d > u.range + target.radius * 0.7 || walled) {
      if (atWaypoint && !walled) moveToward(u, target.x, target.y, dt);
      else moveToward(u, wx, wy, dt);
    }
    else {
      u.facing = Math.atan2(target.y - u.y, target.x - u.x);
      faceDirFromDx(u, target.x - u.x);
    }
    if (d <= u.range + target.radius * 0.7 + 6 && u.atkTimer <= 0) basicAttack(g, u, target);
    return;
  }
  if (d > u.range + target.radius * 0.7 || walled) moveToward(u, target.x, target.y, dt);
  else if (u.range > 200 && d < keep * 0.55 && target.isHero && target.range <= 200) {
    const away = Math.atan2(u.y - target.y, u.x - target.x);
    moveToward(u, u.x + Math.cos(away) * 130, u.y + Math.sin(away) * 130, dt);
  } else {
    u.facing = Math.atan2(target.y - u.y, target.x - u.x);
    faceDirFromDx(u, target.x - u.x);
  }
  if (d <= u.range + target.radius * 0.7 + 6 && u.atkTimer <= 0) basicAttack(g, u, target);
}
function updateSummonAI(g: G, u: Unit, dt: number) {
  const owner = byId(g, u.ownerId);
  /* chase the nearest enemy unit first (tanks tower/minion aggro by
     being a normal targetable unit), then push structures */
  let target = nearestEnemy(g, u, 720);
  if (!target) {
    target = g.units
      .filter(e => e.team !== u.team && e.team !== 'neutral' && isStructure(e) && !e.dead
        && dist(e.x, e.y, u.x, u.y) < (u.summonBig ? 860 : 620))
      .sort((a, b) => dist(a.x, a.y, u.x, u.y) - dist(b.x, b.y, u.x, u.y))[0] || null;
  }
  if (target) { u.aiState = 'summon-fight'; u.aiTargetId = target.id; engage(g, u, target, dt); return; }
  u.aiState = 'summon-follow'; u.aiTargetId = -1;
  if (owner && !owner.dead) {
    const gx = owner.x + (u.id % 2 ? -120 : 120), gy = owner.y + 86;
    if (dist(u.x, u.y, gx, gy) > 44) moveToward(u, gx, gy, dt, 1.02);
    else {
      u.facing = owner.facing;
      faceDirFromDx(u, Math.cos(owner.facing) * 100);
    }
  }
}
function updateCreepAI(g: G, u: Unit, dt: number) {
  /* คริปที่จอมเวทตรายางสั่ง: วิ่งไปป้อมเป้าหมายโดยตรง (25 วิ) แรงขึ้น 1.6 เท่า
     หมดเวลา/ป้อมตาย = กลับพฤติกรรมครีปปกติทันที */
  u.towerBuffT = Math.max(0, (u.towerBuffT ?? 0) - dt);
  if ((u.towerBuffT ?? 0) > 0 && u.towerTargetId !== undefined && u.towerTargetId >= 0) {
    const tw = byId(g, u.towerTargetId);
    if (tw && !tw.dead && tw.kind === 'tower') { engage(g, u, tw, dt); return; }
    u.towerBuffT = 0; u.towerTargetId = -1;
  }
  let target = nearestEnemy(g, u, 340);
  if (!target) {
    const structure = structureNear(g, u, 40);
    if (structure) target = structure;
  }
  if (target) { engage(g, u, target, dt); return; }
  const prog = laneProgress(u.lane, u.x, u.y);
  const [tx, ty] = lanePointAt(u.lane, u.team === 'blue' ? prog + 430 : prog - 430);
  const off = (u.id % 5 - 2) * 38;
  moveToward(u, tx + off * 0.4, ty + off, dt);
}
function updateJungleAI(g: G, u: Unit, dt: number) {
  if (u.kind === 'boss') {
    updateBossSkills(g, u, dt);
    /* บอสเฝ้าหลุม: Aggro ฮีโร่ใกล้หลุม ลากออกไกลเกินระยะสายจูงให้กลับหลุม */
    const foe = enemiesOf(g, u).filter(e => e.isHero && dist(e.x, e.y, u.pitX, u.pitY) < 380)
      .sort((a, b) => dist(a.x, a.y, u.x, u.y) - dist(b.x, b.y, u.x, u.y))[0];
    if (foe && dist(u.x, u.y, u.pitX, u.pitY) < 560) { engage(g, u, foe, dt); return; }
    if (dist(u.x, u.y, u.pitX, u.pitY) > 24) {
      moveToward(u, u.pitX, u.pitY, dt);
      u.hp = Math.min(u.maxHp, u.hp + dt * u.maxHp * 0.06);
    }
    return;
  }
  /* ===== ครีปป่าธรรมดา: จำศูนย์กลางวงของกองตัวเองเป็น home =====
     - home = จุดกลางวงกลมสีม่วงของกอง (CAMPS[campId]) ไม่ใช่จุดยืนของตัว
     - ระยะตรวจจับ JUNGLE_DETECT_R วัดจาก home; ระยะสายจูง JUNGLE_LEASH_R
       วัดจาก home เช่นกัน ห้ามไล่เกินนี้เด็ดขาด (420 < ระยะห่างเลนขั้นต่ำ
       441 จึงไม่มีวันเดินหลงไปถึงเส้นกลางเลน/เลนอื่น/ข้ามฝั่ง)
     - ทั้งกองเลือกเป้าเดียวกัน: เรียงตามระยะถึง home (ไม่ใช่ถึงตัวครีป)
       ลำดับเป้า: ฮีโร่ศัตรูก่อน ไม่มีฮีโร่จึงไล่ครีปเลนศัตรู ไม่ไล่ป้อม/Nexus
     - ศัตรูพ้นสายจูง/ตาย/ไม่มีเหลือ = หยุดไล่ทันที เดินกลับจุดยืนเดิมในวง
       (จุดเดิมอยู่ข้างในวง home อยู่แล้ว) ห้ามค้างนอกวง
     - กลับถึงวงแล้วและไม่ได้สู้จึงค่อยฮีลทีละน้อยจนเต็มแล้วยืนรอ
     - กำลังกลับวงแล้วเจอฮีโร่ในระยะตรวจจับ/สายจูง = กลับมาไล่ได้ทันที
       (ค้นเป้าทุกเฟรม ไม่ล็อกสถานะค้าง)
     บอส (kind === 'boss') ไม่ผ่านมาถึงตรงนี้เลย พฤติกรรมบอสไม่แตะต้อง */
  const camp = CAMPS[u.campId];
  const homeX = camp ? camp.x : u.homeX, homeY = camp ? camp.y : u.homeY;
  const JUNGLE_DETECT_R = 320;
  const JUNGLE_LEASH_R = 420;
  const distHome = dist(u.x, u.y, homeX, homeY);
  /* hysteresis: อยู่ประจำวงใช้ระยะตรวจจับเริ่มไล่; ออกไปไล่/กำลังกลับวง
     แล้วให้มองเห็นต่อเนื่องจนถึงสายจูง จะได้ไม่หยุดกลางคันเพราะศัตรู
     แค่เดินพ้นวงตรวจจับไปก้าวเดียว */
  const searchR = distHome > 90 ? JUNGLE_LEASH_R : JUNGLE_DETECT_R;
  const inRange = (e: Unit) => !e.dead && dist(e.x, e.y, homeX, homeY) <= searchR;
  /* ฮีโร่ก่อน (ทั้งสองทีม ครีปป่าเป็น neutral โดนใครก็สู้) */
  const heroFoe = g.units
    .filter(e => e.isHero && inRange(e))
    .sort((a, b) => dist(a.x, a.y, homeX, homeY) - dist(b.x, b.y, homeX, homeY))[0];
  /* ไม่มีฮีโร่จึงไล่ครีปเลนศัตรู (เฉพาะ kind 'creep' ไม่รวมป้อม/ฐาน/บอส/ซัมมอน) */
  const creepFoe = !heroFoe ? g.units
    .filter(e => e.kind === 'creep' && inRange(e))
    .sort((a, b) => dist(a.x, a.y, homeX, homeY) - dist(b.x, b.y, homeX, homeY))[0] : undefined;
  const foe = heroFoe || creepFoe;
  /* ตัวครีปเองห้ามยืน/ไล่เกินสายจูง: เกินแล้วต้องกลับวงก่อน ไม่ engage ต่อ */
  if (foe && distHome <= JUNGLE_LEASH_R) {
    u.aiState = 'jungle-chase'; u.aiTargetId = foe.id;
    engage(g, u, foe, dt);
    return;
  }
  /* ไม่มีเป้าในระยะ / เป้าพ้นสายจูง / เป้าตาย: หยุดไล่ เดินกลับจุดเดิมในวง */
  u.aiTargetId = -1;
  const standX = u.homeX, standY = u.homeY;
  const inCircle = distHome <= CAMP_VISUAL_R;
  if (dist(u.x, u.y, standX, standY) > 24) {
    u.aiState = 'jungle-return';
    moveToward(u, standX, standY, dt);
    /* กลับถึงวงแล้วเท่านั้นจึงฮีล นอกวงยังไม่ฮีล */
    if (inCircle) u.hp = Math.min(u.maxHp, u.hp + dt * u.maxHp * 0.07);
  } else {
    u.aiState = 'jungle-idle';
    if (u.hp < u.maxHp) u.hp = Math.min(u.maxHp, u.hp + dt * u.maxHp * 0.1);
  }
}

/* ===== epic bosses: spawn ที่พิกัดบ่อเป๊ะ (BOSS_PITS ชุดเดียวกับ Minimap) =====
   Inklord (0.34, 0.30) / Craylord (0.66, 0.70) — บอสตัวจริงอยู่พิกัดเดียวกับ
   จุด Minimap 100% เพราะทั้งคู่มาจาก BOSS_PITS ชุดเดียวกันเท่านั้น */
/* ===== boss AoE skills (3 per boss) =====
   ใช้เฉพาะตอนฮีโร่ (ผู้เล่น/บอท ทั้งสองทีม) อยู่ในหลุมและกำลังสู้บอส
   สลับสกิลทีละอัน เว้นจังหวะ >=2.5 วิ ทุกสกิลมีวงเตือนแดง/ม่วงบนพื้น
   ก่อนโดนอย่างน้อย 0.8 วิ ตำแหน่งวงตรึงกับพื้น ไม่ล็อกตามตัว หลบได้จริง
   ดาเมจแรงแต่ไม่ฆ่าฮีโร่เลือดเต็มในสกิลเดียว โตตามนาทีเกมเล็กน้อย */
let bossFxId = 1;
const BOSS_SKILL_DEFS: Record<'inklord' | 'craylord', { name: string; cd: number }[]> = {
  inklord: [
    { name: 'บ่อหมึกเดือด', cd: 9 },
    { name: 'หนวดหมึกฟาด', cd: 12 },
    { name: 'ฝนหมึกถล่ม', cd: 18 },
  ],
  craylord: [
    { name: 'อุกกาบาตสีเทียน', cd: 10 },
    { name: 'วงแหวนขี้ผึ้งเพลิง', cd: 14 },
    { name: 'พ่นสีถล่ม', cd: 16 },
  ],
};
const angDiff = (a: number, b: number) => {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
};
function bossHeroesInPit(g: G, boss: Unit): Unit[] {
  return g.units.filter(e => e.isHero && !e.dead && dist(e.x, e.y, boss.pitX, boss.pitY) < 430);
}
function addBossFx(g: G, boss: Unit, fx: Partial<BossFx> & Pick<BossFx, 'kind' | 'x' | 'y' | 'warnT' | 'dmg' | 'skill'>) {
  g.bossFx.push({
    id: bossFxId++, bossId: boss.id, r: 0, angle: 0, len: 0, width: 0,
    warnMax: fx.warnT, activeT: 0, activeMax: 0, dtype: 'magic',
    color: boss.bossKind === 'inklord' ? '#8b4fc4' : '#e0323f',
    tickT: 0, applied: false, slow: false, knock: false, burn: false, hitIds: [],
    ...fx,
  });
}
function castBossSkill(g: G, boss: Unit, idx: number, heroes: Unit[]) {
  const min = Math.floor(g.time / 60);
  const def = BOSS_SKILL_DEFS[boss.bossKind!][idx];
  boss.bossCastName = def.name;
  boss.atkAnim = 0.5;
  floatText(g, boss.x, boss.y - 340, `${def.name}!`, boss.bossKind === 'inklord' ? '#7b1fa2' : '#c22f1c', 27);
  g.events.push(idx === 1 && boss.bossKind === 'inklord' ? 'boom' : 'magic');
  if (boss.bossKind === 'inklord') {
    if (idx === 0) {
      /* บ่อหมึกเดือด: วงใต้กลุ่มที่ยืนรวมกันแน่นสุด */
      let best = heroes[0], bestGroup = [heroes[0]];
      for (const h of heroes) {
        const group = heroes.filter(o => dist(o.x, o.y, h.x, h.y) < 230);
        if (group.length > bestGroup.length) { best = h; bestGroup = group; }
      }
      const cx = bestGroup.reduce((s, h) => s + h.x, 0) / bestGroup.length;
      const cy = bestGroup.reduce((s, h) => s + h.y, 0) / bestGroup.length;
      void best;
      boss.bossCastT = 1.5;
      addBossFx(g, boss, { kind: 'circle', x: cx, y: cy, r: 150, warnT: 1, dmg: 180 + 12 * min, skill: def.name, slow: true });
    } else if (idx === 1) {
      /* หนวดหมึกฟาด: เส้นตรงไปทางฮีโร่เลือดเยอะสุด */
      const target = [...heroes].sort((a, b) => b.hp - a.hp)[0];
      const a = Math.atan2(target.y - boss.y, target.x - boss.x);
      boss.facing = a;
      faceDirFromDx(boss, target.x - boss.x);
      boss.bossCastT = 1.3;
      addBossFx(g, boss, { kind: 'line', x: boss.x, y: boss.y, angle: a, len: 320, width: 120, warnT: 0.8, dmg: 220 + 15 * min, dtype: 'phys', skill: def.name, knock: true });
    } else {
      /* ฝนหมึกถล่ม: วงเล็ก 6 วงสุ่มรอบหลุม ระเบิดไล่กัน */
      boss.bossCastT = 2.4;
      for (let i = 0; i < 6; i++) {
        const a = Math.random() * Math.PI * 2, rr = 60 + Math.random() * 240;
        addBossFx(g, boss, {
          kind: 'circle',
          x: clamp(boss.pitX + Math.cos(a) * rr, WORLD_MARGIN, WORLD_W - WORLD_MARGIN),
          y: clamp(boss.pitY + Math.sin(a) * rr, WORLD_MARGIN, WORLD_H - WORLD_MARGIN),
          r: 90, warnT: 1 + i * 0.18, dmg: 150 + 10 * min, skill: def.name,
        });
      }
    }
  } else {
    if (idx === 0) {
      /* อุกกาบาตสีเทียน: 3 วงที่ตำแหน่งฮีโร่ (ฮีโร่น้อยกว่า 3 วงที่เหลือ
         วางเยื้องรอบตัว ไม่ซ้อนทับวงเดียวกันจนหลบไม่ได้) */
      boss.bossCastT = 1.5;
      const spots = heroes.slice(0, 3).map(h => [h.x, h.y] as [number, number]);
      while (spots.length < 3) {
        const h = heroes[0], a = spots.length * 2.1 + boss.id;
        spots.push([h.x + Math.cos(a) * 190, h.y + Math.sin(a) * 190]);
      }
      for (const [x, y] of spots) {
        addBossFx(g, boss, { kind: 'circle', x, y, r: 140, warnT: 1, dmg: 190 + 12 * min, skill: def.name });
      }
    } else if (idx === 1) {
      /* วงแหวนขี้ผึ้งเพลิง: แถบวงแหวน 115-280px ชิดตัวบอสหรือออกนอกวงถึงรอด */
      boss.bossCastT = 2;
      addBossFx(g, boss, { kind: 'ring', x: boss.x, y: boss.y, r: 280, width: 115, warnT: 0.9, activeMax: 0.75, dmg: 200 + 14 * min, skill: def.name, burn: true });
    } else {
      /* พ่นสีถล่ม: กรวย 90° หันตามฮีโร่ที่ตีบอสแรงสุด พ่นต่อเนื่อง 1.5 วิ */
      const target = [...heroes].sort((a, b) =>
        (boss.dmgTakenFrom[b.id] || 0) - (boss.dmgTakenFrom[a.id] || 0))[0];
      const a = Math.atan2(target.y - boss.y, target.x - boss.x);
      boss.facing = a;
      faceDirFromDx(boss, target.x - boss.x);
      boss.bossCastT = 2.7;
      addBossFx(g, boss, { kind: 'cone', x: boss.x, y: boss.y, angle: a, len: 340, width: Math.PI / 4, warnT: 0.9, activeMax: 1.5, dmg: 90 + 6 * min, skill: def.name });
    }
  }
}
function updateBossSkills(g: G, boss: Unit, dt: number) {
  for (let i = 0; i < 3; i++) boss.bossCds[i] = Math.max(0, boss.bossCds[i] - dt);
  /* โกรธเลือดต่ำกว่า 30%: ตัวสั่น ตาเรืองแสงแรง (วาดใน drawStationeryUnit) */
  if (!boss.bossEnraged && boss.hp / boss.maxHp < 0.3) {
    boss.bossEnraged = true;
    floatText(g, boss.x, boss.y - 360, 'โกรธแล้ว!!', '#e0323f', 30);
    burst(g, boss.x, boss.y - 120, boss.bossKind === 'inklord' ? '#8b4fc4' : '#ff8c00', 60, 420, 6);
    g.shake = Math.max(g.shake, 10);
    g.events.push('ult');
  }
  const heroes = bossHeroesInPit(g, boss);
  const engaged = heroes.length > 0
    && (boss.hp < boss.maxHp || heroes.some(h => dist(h.x, h.y, boss.x, boss.y) < 360));
  if (!engaged) { boss.bossGapT = Math.max(boss.bossGapT, 1.2); return; }
  boss.bossGapT -= dt;
  if (boss.bossGapT > 0) return;
  if (g.bossFx.some(fx => fx.bossId === boss.id)) { boss.bossGapT = 0.4; return; }
  for (let k = 0; k < 3; k++) {
    const idx = (boss.bossNextIdx + k) % 3;
    if (boss.bossCds[idx] > 0) continue;
    castBossSkill(g, boss, idx, heroes);
    boss.bossCds[idx] = BOSS_SKILL_DEFS[boss.bossKind!][idx].cd;
    boss.bossNextIdx = (idx + 1) % 3;
    boss.bossGapT = 3.6; /* เว้นจังหวะระหว่างสกิล ให้หลบและตีสวน */
    return;
  }
  boss.bossGapT = 0.4;
}
function bossFxHitsPoint(fx: BossFx, x: number, y: number, pad = 0): boolean {
  if (fx.kind === 'circle') return dist(x, y, fx.x, fx.y) <= fx.r + pad;
  if (fx.kind === 'ring') {
    const d = dist(x, y, fx.x, fx.y);
    return d >= fx.width - pad && d <= fx.r + pad;
  }
  const dx = x - fx.x, dy = y - fx.y;
  const along = dx * Math.cos(fx.angle) + dy * Math.sin(fx.angle);
  if (fx.kind === 'line') {
    const perp = -dx * Math.sin(fx.angle) + dy * Math.cos(fx.angle);
    return along >= -pad && along <= fx.len + pad && Math.abs(perp) <= fx.width / 2 + pad;
  }
  /* cone */
  return along > 0 && Math.hypot(dx, dy) <= fx.len + pad
    && Math.abs(angDiff(Math.atan2(dy, dx), fx.angle)) <= fx.width + (pad > 0 ? 0.12 : 0);
}
function applyBossFxHit(g: G, boss: Unit, fx: BossFx, h: Unit) {
  if (fx.slow) h.inkSlowT = Math.max(h.inkSlowT, 2); /* สโลว์ 30% 2 วิ */
  if (fx.burn) { h.burnT = 2; h.burnDps = 40; h.burnTickT = 0.5; }
  if (fx.knock && !h.dead) {
    const a = Math.atan2(h.y - boss.y, h.x - boss.x);
    h.x += Math.cos(a) * 95; h.y += Math.sin(a) * 95;
    clampUnitToWorld(h);
  }
  damage(g, boss, h, fx.dmg, fx.dtype);
  burst(g, h.x, h.y - 50, fx.color, 16, 260, 4.5);
}
function updateBossFx(g: G, dt: number) {
  if (!g.bossFx.length) return;
  const keep: BossFx[] = [];
  for (const fx of g.bossFx) {
    const boss = byId(g, fx.bossId);
    if (!boss || boss.dead || boss.kind !== 'boss') continue; /* บอสตาย วงหาย */
    const heroes = g.units.filter(e => e.isHero && !e.dead);
    if (fx.warnT > 0) {
      fx.warnT -= dt;
      if (fx.warnT > 0) { keep.push(fx); continue; }
      /* หมดเวลาเตือน: วงระเบิด/ฟาดทันที ส่วนวงแหวน/กรวยเข้าช่วง active */
      g.shake = Math.max(g.shake, 6);
      g.events.push('boom');
      if (fx.kind === 'ring' || fx.kind === 'cone') {
        fx.activeT = fx.activeMax; fx.tickT = 0;
        keep.push(fx);
      } else {
        const cx = fx.kind === 'line' ? fx.x + Math.cos(fx.angle) * fx.len / 2 : fx.x;
        const cy = fx.kind === 'line' ? fx.y + Math.sin(fx.angle) * fx.len / 2 : fx.y;
        burst(g, cx, cy - 20, fx.color, 44, 400, 5.5);
        burst(g, cx, cy - 20, '#ffffff', 16, 280, 4);
        g.rings.push({ x: cx, y: cy, r: 10, maxR: fx.kind === 'circle' ? fx.r : 170, life: 0, color: fx.color });
        for (const h of heroes) if (bossFxHitsPoint(fx, h.x, h.y)) applyBossFxHit(g, boss, fx, h);
      }
      continue;
    }
    if (fx.activeT > 0) {
      fx.activeT -= dt;
      if (fx.kind === 'cone') {
        fx.tickT -= dt;
        while (fx.tickT <= 0 && fx.activeT > -0.5) {
          fx.tickT += 0.5;
          for (const h of heroes) if (bossFxHitsPoint(fx, h.x, h.y)) applyBossFxHit(g, boss, fx, h);
          if (fx.tickT > 0.5) break;
        }
        if (Math.random() < dt * 30) {
          const a = fx.angle + (Math.random() - 0.5) * fx.width * 1.7;
          const rr = 60 + Math.random() * (fx.len - 60);
          g.parts.push({ x: fx.x + Math.cos(a) * rr, y: fx.y + Math.sin(a) * rr - 30, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, life: 0, maxLife: 0.4, color: ['#e0323f', '#ff8c00', '#ffd60a'][Math.floor(Math.random() * 3)], size: 6, grav: 0 });
        }
      } else if (fx.kind === 'ring') {
        /* คลื่นวงแหวนขยายจากขอบในไปขอบนอก โดนตอนคลื่นผ่านตัว */
        const prog = 1 - Math.max(0, fx.activeT) / fx.activeMax;
        const waveR = fx.width + (fx.r - fx.width) * prog;
        for (const h of heroes) {
          const d = dist(h.x, h.y, fx.x, fx.y);
          if (d >= fx.width - 8 && d <= waveR + 26 && !fx.hitIds.includes(h.id)) {
            fx.hitIds.push(h.id);
            applyBossFxHit(g, boss, fx, h);
          }
        }
      }
      if (fx.activeT > 0) keep.push(fx);
    }
  }
  g.bossFx = keep;
}
/* บอทฮีโร่เดินออกจากวงเตือนเป็น ไม่ยืนรับสกิลฟรี */
function botDodgeBossFx(g: G, u: Unit, dt: number): boolean {
  for (const fx of g.bossFx) {
    if (!bossFxHitsPoint(fx, u.x, u.y, 30)) continue;
    let tx = u.x, ty = u.y;
    if (fx.kind === 'circle') {
      let dx = u.x - fx.x, dy = u.y - fx.y;
      if (Math.hypot(dx, dy) < 12) { dx = u.x - fx.x + 40; dy = u.y - fx.y; }
      const d = Math.hypot(dx, dy) || 1;
      tx = fx.x + (dx / d) * (fx.r + 90); ty = fx.y + (dy / d) * (fx.r + 90);
    } else if (fx.kind === 'line') {
      const dx = u.x - fx.x, dy = u.y - fx.y;
      const along = clamp(dx * Math.cos(fx.angle) + dy * Math.sin(fx.angle), 0, fx.len);
      const perp = -dx * Math.sin(fx.angle) + dy * Math.cos(fx.angle);
      const side = perp >= 0 ? 1 : -1;
      tx = fx.x + Math.cos(fx.angle) * along - Math.sin(fx.angle) * side * (fx.width / 2 + 90);
      ty = fx.y + Math.sin(fx.angle) * along + Math.cos(fx.angle) * side * (fx.width / 2 + 90);
    } else if (fx.kind === 'ring') {
      const d = dist(u.x, u.y, fx.x, fx.y) || 1;
      const targetR = d < (fx.width + fx.r) / 2 ? 72 : fx.r + 90;
      tx = fx.x + ((u.x - fx.x) / d) * targetR; ty = fx.y + ((u.y - fx.y) / d) * targetR;
    } else {
      const d = Math.max(200, dist(u.x, u.y, fx.x, fx.y));
      const sign = angDiff(Math.atan2(u.y - fx.y, u.x - fx.x), fx.angle) >= 0 ? 1 : -1;
      const a = fx.angle + sign * (fx.width + 0.42);
      tx = fx.x + Math.cos(a) * d; ty = fx.y + Math.sin(a) * d;
    }
    u.aiState = 'dodge-boss'; u.aiTargetId = -1;
    moveToward(u, tx, ty, dt, 1.14);
    return true;
  }
  return false;
}
function spawnBoss(g: G, kind: 'inklord' | 'craylord') {
  const pit = BOSS_PITS.find(b => b.kind === kind);
  if (!pit) return; /* แมพ 1v1 ไม่มีบ่อบอส — ไม่เสกตัว */
  const u = makeUnit('neutral', 'boss', pit.x, pit.y,
    kind === 'inklord' ? 'INKLORD จอมขวดหมึก' : 'CRAYLORD มังกรสีเทียน', '', 1, 'บอส');
  u.bossKind = kind; u.pitX = pit.x; u.pitY = pit.y;
  u.bossSpawnT = 1.4; /* ตอนเกิดตัวสั่น ตาเรืองแสง มีเส้นสปีดรอบตัว */
  u.homeX = pit.x; u.homeY = pit.y; u.aiMoveX = pit.x; u.aiMoveY = pit.y;
  const scale = 1 + g.time / 900;
  u.hp = u.maxHp = Math.round(u.maxHp * scale); u.dmg = Math.round(u.dmg * scale);
  g.units.push(u);
  if (kind === 'inklord') g.inklordAlive = true; else g.craylordAlive = true;
  burst(g, pit.x, pit.y - 60, kind === 'inklord' ? '#7b1fa2' : '#ffd60a', 50, 340, 5);
  g.rings.push({ x: pit.x, y: pit.y, r: 10, maxR: 220, life: 0, color: kind === 'inklord' ? '#7b1fa2' : '#ffd60a' });
  announce(g, kind === 'inklord' ? 'INKLORD ปรากฏตัวที่บ่อแม่น้ำฝั่งซ้ายบน!' : 'CRAYLORD ปรากฏตัวที่บ่อแม่น้ำฝั่งขวาล่าง!');
}

interface Input { keys: Set<string>; joyX: number; joyY: number; mouseSX: number; mouseSY: number; hasMouse: boolean; }

function updateGame(g: G, dt: number, input: Input) {
  wallsActive = !g.training; /* ห้องฝึกสนามโล่ง ไม่มีกำแพงหิน */
  if (g.over) { updateFx(g, dt); return; }
  g.time += dt;
  if (g.announceT > 0) g.announceT -= dt;
  if (g.manaWarnT > 0) g.manaWarnT -= dt;
  if (!g.training) {
    /* training: no creep waves, no jungle respawns, no passive gold/XP */
    g.waveT -= dt;
    if (g.waveT <= 0) { g.waveT = 22; spawnWave(g); }
    CAMPS.forEach((_, i) => {
      if (g.campRespawn[i] > 0) {
        g.campRespawn[i] -= dt;
        if (g.campRespawn[i] <= 0) spawnCamp(g, i);
      }
    });
  }
  /* บอสเกิดตามเวลา ทั้งโหมดปกติและห้องฝึก — มังกร(CRAYLORD) ครั้งแรก 60s / รี 90s,
     บารอน(INKLORD) ครั้งแรก 150s / รี 180s ที่บ่อ BOSS_PITS ชุดเดียวกับ Minimap */
  if (!g.inklordAlive && g.time >= g.inklordNext) spawnBoss(g, 'inklord');
  if (!g.craylordAlive && g.time >= g.craylordNext) spawnBoss(g, 'craylord');
  const p = playerOf(g);
  if (!g.training) for (const u of g.units) if (u.isHero && !u.dead) {
    u.gold += dt * 2.9;
    gainXp(g, u, dt * 2.2);
  }

  if (!p.dead) {
    let mx = input.joyX, my = input.joyY;
    if (p.rootT > 0 || p.stunT > 0) { mx = 0; my = 0; } /* rooted/stunned: no movement input */
    /* arrow keys only — Q/W/E/R are skills, never movement */
    if (input.keys.has('arrowleft')) mx -= 1;
    if (input.keys.has('arrowright')) mx += 1;
    if (input.keys.has('arrowup')) my -= 1;
    if (input.keys.has('arrowdown')) my += 1;
    let mag = Math.hypot(mx, my);
    /* Recall: ขยับ = ยกเลิกทันที; กำลังร่ายห้ามขยับ */
    if (p.recallT > 0 && mag > 0.12) cancelRecall(g, p, 'Recall ถูกยกเลิก (ขยับ)');
    if (p.recallT > 0) mag = 0;
    if (mag > 0.12) {
      g.hasMove = false; g.attackTarget = -1;
      const [nx, ny] = screenDirToWorld(mx, my);
      const spd = p.speed * (p.stickyT > 0 ? 0.32 : p.slowT > 0 ? 0.55 : p.inkSlowT > 0 ? 0.7 : 1) * (p.atkBuffT > 0 ? 1.18 : 1) * ((p as any).sharpE_T > 0 ? 1.3 : 1) * Math.min(1, mag);
      p.x = Math.max(WORLD_MARGIN, Math.min(WORLD_W - WORLD_MARGIN, p.x + nx * spd * dt));
      p.y = Math.max(WORLD_MARGIN, Math.min(WORLD_H - WORLD_MARGIN, p.y + ny * spd * dt));
      p.facing = Math.atan2(ny, nx);
      faceDirFromDx(p, nx * 100);
    } else if (p.recallT <= 0 && g.hasMove) {
      if (moveToward(p, g.moveTx, g.moveTy, dt)) g.hasMove = false;
    }
    /* โจมตีปกติของผู้เล่นแบบโค้ดเก่า: ศัตรูอยู่ในระยะ = หันไปตีเอง
       อัตโนมัติต่อเนื่อง; ล็อกเป้าไว้ (คลิกซ้าย/แตะศัตรู) หรือกดค้าง
       ปุ่มโจมตี/Space = เดินเข้าหาเป้าจนเข้าระยะแล้วตีต่อเนื่อง
       (เดินด้วยจอย/ลูกศรอยู่ = ไม่เดินไล่เป้า แต่ยังตีศัตรูในระยะ) */
    updatePlayerAttack(g, p, dt, mag <= 0.12);
  }
  /* ตายแล้วเป้าที่ล็อกไว้ต้องหาย ไม่ไปไล่ตีเองหลังเกิดใหม่ */
  if (p.dead) g.attackTarget = -1;

  /* guest (friend) units on the host: each driven by its OWN synced
     input vector; a guest with no live input is bot-controlled below */
  for (const guest of g.units) {
    if (!guest.isGuest || guest.isPlayer || guest.dead) continue;
    const inp = g.guestInputs?.[guest.id]
      ?? (!g.guestOffline ? { mx: g.guestMx, my: g.guestMy, aim: g.guestAim, offline: false } : undefined);
    if (!inp || inp.offline) continue;
    const gm = Math.hypot(inp.mx, inp.my);
    if (guest.recallT > 0 && gm > 0.12) cancelRecall(g, guest, 'Recall ถูกยกเลิก (ขยับ)');
    if (gm > 0.12 && guest.rootT <= 0 && guest.stunT <= 0 && guest.recallT <= 0) {
      const [gwx, gwy] = screenDirToWorld(inp.mx, inp.my);
      const spd = guest.speed * (guest.stickyT > 0 ? 0.32 : guest.slowT > 0 ? 0.55 : guest.inkSlowT > 0 ? 0.7 : 1) * (guest.atkBuffT > 0 ? 1.18 : 1) * ((guest as any).sharpE_T > 0 ? 1.3 : 1) * Math.min(1, gm);
      guest.x += gwx * spd * dt;
      guest.y += gwy * spd * dt;
      clampUnitToWorld(guest);
      guest.facing = Math.atan2(gwy, gwx);
      faceDirFromDx(guest, gwx * 100);
    }
    const gt = nearestEnemy(g, guest, guest.range + 30)
      || g.units.filter(e => e.kind === 'jungle' && !e.dead && dist(e.x, e.y, guest.x, guest.y) < guest.range + 30)[0]
      || structureNear(g, guest, 20);
    if (gt && dist(guest.x, guest.y, gt.x, gt.y) <= guest.range + gt.radius * 0.7 + 8 && guest.atkTimer <= 0 && guest.dashT <= 0 && guest.recallT <= 0) {
      basicAttack(g, guest, gt);
    }
  }

  for (const u of g.units) {
    u.atkTimer -= dt; u.atkAnim = Math.max(0, u.atkAnim - dt); u.flash = Math.max(0, u.flash - dt);
    u.grievousT = Math.max(0, u.grievousT - dt); u.slowT = Math.max(0, u.slowT - dt);
    u.stickyT = Math.max(0, u.stickyT - dt);
    u.rootT = Math.max(0, u.rootT - dt); u.stunT = Math.max(0, u.stunT - dt);
    u.atkBuffT = Math.max(0, u.atkBuffT - dt); u.evadeT = Math.max(0, u.evadeT - dt);
    u.blindT = Math.max(0, (u.blindT || 0) - dt);
    u.atkDownT = Math.max(0, (u.atkDownT || 0) - dt);
    /* Q นักบุญลิควิด: คราบลิควิดขาวเยิ้มบนตัวเหยื่อตลอดเวลาที่ติด Blind */
    if ((u.blindT || 0) > 0 && !u.dead && Math.random() < dt * 16) {
      g.parts.push({ x: u.x + (Math.random() - 0.5) * 52, y: u.y - 16 - Math.random() * 84, vx: (Math.random() - 0.5) * 30, vy: 26, life: 0, maxLife: 0.5, color: '#ffffff', size: 5, grav: 0 });
    }
    u.reflectT = Math.max(0, u.reflectT - dt); u.lifestealBuffT = Math.max(0, u.lifestealBuffT - dt);
    u.bladeT = Math.max(0, u.bladeT - dt); if (u.bladeT <= 0) u.bladeNext = false;
    /* เพชฌฆาตกบเหลา E ใบมีดคลั่ง: หมดเวลา 4 วิ = ลบเกราะ +25 ที่บวกตอนร่าย */
    if ((u as any).sharpE_T > 0) {
      (u as any).sharpE_T = Math.max(0, (u as any).sharpE_T - dt);
      if ((u as any).sharpE_T <= 0) u.armor = Math.max(0, u.armor - 25);
    }
    u.stampMarkT = Math.max(0, u.stampMarkT - dt);
    u.shredT = Math.max(0, (u.shredT || 0) - dt); if (u.shredT <= 0) u.shredN = 0;
    u.actCd = Math.max(0, (u.actCd || 0) - dt);
    u.inkSlowT = Math.max(0, (u.inkSlowT || 0) - dt);
    u.blueBuffT = Math.max(0, (u.blueBuffT || 0) - dt);
    u.redBuffT = Math.max(0, (u.redBuffT || 0) - dt);
    u.bushRevealT = Math.max(0, (u.bushRevealT || 0) - dt);
    u.bushCdT = Math.max(0, (u.bushCdT || 0) - dt);
    if (u.isHero && !g.training) {
      /* เดินเข้าออกพุ่ม: ใบหญ้าไหวแรง + เส้นขีดกระดาษปลิว (บอกใบ้แฟร์ๆ)
         Flash วาร์ปออกจาก/ภายในพุ่ม (ขยับทีเดียว >120px) = เปิดตัว 1.5 วิ */
      const bid = u.dead ? -1 : bushIdAt(u.x, u.y);
      if (bid !== u.bushId) {
        if (u.bushId >= 0) BUSH_RUSTLE[u.bushId] = 1;
        if (bid >= 0) BUSH_RUSTLE[bid] = 1;
        if (dist(u.x, u.y, u.prevX, u.prevY) > 120 && (bid >= 0 || u.bushId >= 0)) u.bushRevealT = 1.5;
        for (let i = 0; i < 7; i++) {
          g.parts.push({
            x: u.x + (Math.random() - 0.5) * 70, y: u.y - 14 - Math.random() * 30,
            vx: (Math.random() - 0.5) * 150, vy: -60 - Math.random() * 90,
            life: 0, maxLife: 0.55 + Math.random() * 0.4,
            color: ['#386e45', '#7fb069', '#fbf7ea'][i % 3], size: 4.5, grav: 190,
          });
        }
        u.bushId = bid;
      }
    }
    u.bossCastT = Math.max(0, (u.bossCastT || 0) - dt);
    u.bossSpawnT = Math.max(0, (u.bossSpawnT || 0) - dt);
    if (u.burnT > 0 && !u.dead) {
      u.burnT -= dt; u.burnTickT -= dt;
      if (u.burnTickT <= 0) { u.burnTickT = 0.5; damage(g, null, u, u.burnDps * 0.5, 'magic'); }
      if (Math.random() < dt * 14) g.parts.push({ x: u.x + (Math.random() - 0.5) * 44, y: u.y - 24, vx: 0, vy: -95, life: 0, maxLife: 0.45, color: '#ff8c00', size: 5, grav: 0 });
    }
    /* R กบเหลา งับล็อกตัว: เหยื่อตัวเดียวโดนกัดทุก 0.25 วิตลอด 2 วิเต็ม
       root ถูกรีเฟรชตามเวลางับที่เหลือทุกเฟรม (ล้างสถานะ/พุ่งหนีก็ยังขยับ
       ไม่ได้จนครบ 2 วิ) ผู้ร่ายฮีล 50% ของดาเมจที่กัดโดนจริง (หลังเกราะ/โล่)
       ละอองดำรอบเหยื่อตลอดเวลาที่โดนงับ */
    if ((u.biteT ?? 0) > 0) {
      if (u.dead) { u.biteT = 0; }
      else {
        u.biteT = (u.biteT ?? 0) - dt;
        u.biteTickT = (u.biteTickT ?? 0) - dt;
        u.rootT = Math.max(u.rootT, Math.max(0, u.biteT));
        u.dashT = 0;
        const biter = byId(g, u.biteSrcId ?? -1);
        while ((u.biteTickT ?? 0) <= 0 && (u.biteT ?? 0) > 0.01 && !u.dead) {
          u.biteTickT = (u.biteTickT ?? 0) + 0.25;
          const poolBefore = Math.max(0, u.hp) + u.shield;
          damage(g, biter ?? null, u, (u.biteDps ?? 0) * 0.25, 'phys', false, false, true);
          const dealt = Math.max(0, poolBefore - (Math.max(0, u.hp) + u.shield));
          if (biter && !biter.dead && dealt > 0) healUnit(g, biter, dealt * 0.5, biter);
          g.rings.push({ x: u.x, y: u.y, r: 8, maxR: 78, life: 0, color: '#111111' });
          burst(g, u.x, u.y - 52, '#0a0a0a', 12, 210, 4.5);
          burst(g, u.x, u.y - 52, '#3a3a3a', 7, 160, 4);
        }
        if (Math.random() < dt * 22) g.parts.push({ x: u.x + (Math.random() - 0.5) * 76, y: u.y - 8 - Math.random() * 96, vx: (Math.random() - 0.5) * 46, vy: -34, life: 0, maxLife: 0.55, color: Math.random() < 0.6 ? '#0a0a0a' : '#3a3a3a', size: 5, grav: 0 });
        if ((u.biteT ?? 0) <= 0) u.biteT = 0;
      }
    }
    /* Recall tick: คูลดาวน์ 60 วิ / ร่าย 3 วิจบวาร์ปกลับฐาน (ตาย = ยกเลิก) */
    u.recallCd = Math.max(0, (u.recallCd || 0) - dt);
    if (u.dead) u.recallT = 0;
    if (u.recallT > 0) {
      u.recallT -= dt;
      if (Math.random() < dt * 12) g.parts.push({ x: u.x + (Math.random() - 0.5) * 60, y: u.y - 10, vx: 0, vy: -90, life: 0, maxLife: 0.6, color: '#7ce7ff', size: 4, grav: 0 });
      if (u.recallT <= 0) finishRecall(g, u);
    }
    if (u.kind === 'summon' && !u.dead) {
      u.summonT -= dt;
      if (u.summonT <= 0) {
        u.dead = true; u.hp = 0;
        burst(g, u.x, u.y - 34, '#7b1fa2', 30, 260, 5);
        g.decals.push({ x: u.x, y: u.y, r: u.summonBig ? 110 : 64, life: 0, maxLife: 4, lava: false, seed: Math.random() * 9 });
        continue;
      }
    }
    if (u.rangeBuffT > 0) { u.rangeBuffT -= dt; if (u.rangeBuffT <= 0 && u.baseRange > 0) u.range = u.baseRange; }
    for (let i = 0; i < 4; i++) u.cds[i] = Math.max(0, u.cds[i] - dt);
    if (u.shieldT > 0) { u.shieldT -= dt; if (u.shieldT <= 0) u.shield = 0; }
    if (u.magicShieldAmt > 0 && u.isHero && !u.dead) {
      u.magicShieldT -= dt;
      if (u.magicShieldT <= 0) { u.magicShieldT = 12; u.shield = Math.max(u.shield, u.magicShieldAmt); u.shieldT = Math.max(u.shieldT, 5); }
    }
    if (u.dead) {
      if (u.isHero) {
        u.respawn -= dt;
        if (u.respawn <= 0) {
          const home = u.team === 'blue' ? BLUE_HOME : RED_HOME;
          u.dead = false; u.hp = u.maxHp; u.mp = u.maxMp; u.retreating = false; u.dustOn = false; u.dustTickT = 0;
          if ((u as any).sharpE_T > 0) { (u as any).sharpE_T = 0; u.armor = Math.max(0, u.armor - 25); }
          if (g.training) { u.x = TRAIN_CENTER.x; u.y = TRAIN_CENTER.y; }
          else {
            /* respawn at own base, on the home platform */
            u.x = home.x + (u.team === 'blue' ? 170 : -170); u.y = home.y + (u.id % 3 - 1) * 90;
          }
          clampUnitToWorld(u);
          u.prevX = u.x; u.prevY = u.y;
          burst(g, u.x, u.y - 54, TEAM_COLOR[u.team], 30, 240, 5);
          if (u.isPlayer) announce(g, 'เกิดใหม่แล้ว ลุยต่อ!');
          else if (!g.training && !(u.isGuest && g.guestInputs?.[u.id] && !g.guestInputs[u.id].offline)) {
            /* bots shop on respawn, in build order, while they can afford it */
            let guard = 0;
            while (aiBuy(g, u) && guard++ < 6) { /* next piece */ }
          }
        }
      }
      continue;
    }
    if (u.dashT > 0) {
      u.dashT -= dt;
      u.x = Math.max(WORLD_MARGIN, Math.min(WORLD_W - WORLD_MARGIN, u.x + u.dashVx * dt));
      u.y = Math.max(WORLD_MARGIN, Math.min(WORLD_H - WORLD_MARGIN, u.y + u.dashVy * dt));
      g.parts.push({ x: u.x, y: u.y - 44, vx: 0, vy: 0, life: 0, maxLife: 0.32, color: TEAM_COLOR[u.team], size: 9, grav: 0 });
      if (u.dashDmg) {
        for (const e of [...g.units]) {
          if (e.team !== u.team && e.team !== 'neutral' && !e.dead && !isStructure(e) && dist(e.x, e.y, u.x, u.y) < 82 && g.time - e.lastHitByPlayer > 0.35) {
            e.lastHitByPlayer = g.time;
            damage(g, u, e, 82 + u.level * 12, 'phys');
          }
        }
      }
    }
    if (u.isHero) {
      /* regen is per-second and always multiplied by dt (seconds) */
      u.mp = Math.min(u.maxMp, u.mp + u.manaRegen * dt);
    /* เพชฌฆาตกบเหลา W ผงขี้ดินสอ (Toggle เปิดอยู่): กินมานาต่อเนื่อง
       ศัตรูในวงโดนดาเมจทุก 0.5 วิ + slow มานาหมดปิดเอง */
    if (u.dustOn && !u.dead && u.kind === 'sharpener') {
      const infMana = !!(g.training && u.isPlayer && g.train?.infMana);
      if (!infMana) u.mp -= 16 * dt;
      if (u.mp <= 0) {
        u.mp = 0; u.dustOn = false; u.dustTickT = 0;
        burst(g, u.x, u.y - 40, '#3a3a3a', 14, 180, 4);
        if (u.isPlayer || u.isGuest) floatText(g, u.x, u.y - 150, 'มานาหมด ผงขี้ดินสอปิด', '#2b6fd8', 17);
      } else {
        u.dustTickT = (u.dustTickT || 0) - dt;
        const auraR = skillAoeFor(u, 1);
        if (u.dustTickT <= 0) {
          u.dustTickT = 0.5;
          const tickDmg = (22 + u.level * 5 + skillScale(u) * 0.6) * skillDmgMul(u, 1);
          for (const e of [...g.units]) {
            if (e.team === u.team || e.team === 'neutral' || e.dead || isStructure(e)) continue;
            if (dist(e.x, e.y, u.x, u.y) > auraR) continue;
            e.slowT = Math.max(e.slowT, 0.6);
            damage(g, u, e, tickDmg, 'magic');
            g.parts.push({ x: e.x + (Math.random() - 0.5) * 30, y: e.y - 30, vx: (Math.random() - 0.5) * 50, vy: -30, life: 0, maxLife: 0.5, color: '#2b2b2b', size: 5, grav: 0 });
          }
        }
        if (Math.random() < dt * 6) {
          const aa = Math.random() * Math.PI * 2, rr2 = Math.random() * auraR * 0.8;
          g.parts.push({ x: u.x + Math.cos(aa) * rr2, y: u.y + Math.sin(aa) * rr2 - 20, vx: (Math.random() - 0.5) * 40, vy: -26, life: 0, maxLife: 0.7, color: Math.random() < 0.5 ? '#1e1e1e' : '#4a4a4a', size: 5, grav: 0 });
        }
      }
    }
      /* บัฟฟ้า: ฟื้นฟูมานา 4% ของ maxMp ต่อวินาที */
      if ((u.blueBuffT || 0) > 0) {
        u.mp = Math.min(u.maxMp, u.mp + u.maxMp * BLUE_BUFF_MANA_PCT * dt);
        if (Math.random() < dt * 6) g.parts.push({ x: u.x + (Math.random() - 0.5) * 44, y: u.y - 20, vx: 0, vy: -80, life: 0, maxLife: 0.6, color: '#38b6ff', size: 4, grav: 0 });
      }
      u.hp = Math.min(u.maxHp, u.hp + (1.6 + u.level * 0.18) * dt);
      const home = u.team === 'blue' ? BLUE_HOME : RED_HOME;
      if (dist(u.x, u.y, home.x, home.y) < 400) {
        u.hp = Math.min(u.maxHp, u.hp + dt * u.maxHp * 0.1);
        u.mp = Math.min(u.maxMp, u.mp + dt * 34);
        if (Math.random() < dt * 7) g.parts.push({ x: u.x + (Math.random() - 0.5) * 48, y: u.y - 12, vx: 0, vy: -82, life: 0, maxLife: 0.7, color: '#3ddc84', size: 4, grav: 0 });
      }
      if (u.aura > 0) {
        /* support aura item: nearby allies regen HP + mana (per second * dt) */
        for (const ally of g.units) {
          if (ally.team === u.team && ally.isHero && !ally.dead && dist(ally.x, ally.y, u.x, u.y) < 430) {
            ally.hp = Math.min(ally.maxHp, ally.hp + 7 * dt);
            ally.mp = Math.min(ally.maxMp, ally.mp + 3.5 * dt);
          }
        }
      }
      if (!g.training && !u.isPlayer && !(u.isGuest && g.guestInputs?.[u.id] && !g.guestInputs[u.id].offline)) {
        u.aiBuyT -= dt;
        if (u.aiBuyT <= 0) {
          u.aiBuyT = g.difficulty === 'easy' ? 6 : g.difficulty === 'hard' ? 1.2 : 2.5;
          /* bots buy ONLY at their own base/fountain (or on respawn above),
             never mid-fight in lane; they buy every piece they can afford */
          if (dist(u.x, u.y, home.x, home.y) < 430) {
            let guard = 0;
            while (aiBuy(g, u) && guard++ < 6) { /* next piece */ }
          }
        }
      }
    }
    /* live human guests are input-driven; offline/left guests fall
       through to updateHeroAI so a bot takes over and the game goes on */
    if (!u.isPlayer && !(u.isGuest && g.guestInputs?.[u.id] && !g.guestInputs[u.id].offline) && u.stunT <= 0 && u.rootT <= 0) {
      if (g.training && u.trainMode) updateTrainAI(g, u, dt);
      else if (g.training && isStructure(u)) {
        /* training tower: fires only while its switch is on, and like
           every tower/base it may ONLY target enemy lane minions and
           enemy heroes — never jungle camps or epic bosses */
        if (g.train?.towerFire) {
          const foes = enemiesOf(g, u).filter(e => (e.isHero || e.kind === 'creep') && e.team !== 'neutral' && dist(e.x, e.y, u.x, u.y) < u.range);
          foes.sort((a, b) => dist(a.x, a.y, u.x, u.y) - dist(b.x, b.y, u.x, u.y));
          if (foes[0] && u.atkTimer <= 0) basicAttack(g, u, foes[0]);
        }
      }
      else if (u.isHero) updateHeroAI(g, u, dt);
      else if (u.kind === 'summon') updateSummonAI(g, u, dt);
      else if (u.kind === 'creep') updateCreepAI(g, u, dt);
      else if (u.kind === 'jungle') updateJungleAI(g, u, dt);
      else if (u.kind === 'boss') updateJungleAI(g, u, dt); /* บอสเฝ้าบ่อ: ไล่ฮีโร่ใกล้ๆ กลับบ่อเมื่อไกล */
      else if (isStructure(u)) {
        /* กฎกันพลาด: ป้อม/ฐานห้ามเล็งหรือยิงครีปป่า (jungle) และบอสป่า
           (boss) เด็ดขาด ยิงได้เฉพาะมินเนี่ยนเลนฝั่งตรงข้าม (creep) กับ
           ฮีโร่ฝั่งตรงข้ามเท่านั้น ต่อให้ครีปป่าเดินหลุดเข้ามาในระยะป้อม
           ก็ห้ามยิง (เดิม enemiesOf รวมทีม neutral ป้อมจึงหันไปตีครีปป่า
           ที่กองชิดเลนเองทั้งที่ไม่มีฮีโร่/มินเนี่ยนอยู่ตรงนั้น) */
        /* ป้อมเปิดเผยเฉพาะพุ่มในระยะยิงของตัวเอง: ฮีโร่ซ่อนในพุ่มนอกระยะ
           ป้อมเล็งไม่ได้ แต่เข้าพุ่มในระยะยิงเมื่อไหร่ hiddenFromViewer=false */
        const foes = enemiesOf(g, u).filter(e => (e.isHero || e.kind === 'creep') && e.team !== 'neutral' && !hiddenFromViewer(g, e, u.team) && dist(e.x, e.y, u.x, u.y) < u.range);
        foes.sort((a, b) => (a.isHero ? 1 : 0) - (b.isHero ? 1 : 0) || dist(a.x, a.y, u.x, u.y) - dist(b.x, b.y, u.x, b.y));
        if (foes[0] && u.atkTimer <= 0) basicAttack(g, u, foes[0]);
      }
    }
  }
  /* ===== skill zones: ink/compass/burn slow+tick, healzone heals, rulerwall blocks ===== */
  for (const z of g.zones) {
    const src = byId(g, z.srcId);
    for (const u of g.units) {
      if (u.dead || isStructure(u)) continue;
      const d = dist(u.x, u.y, z.x, z.y);
      if (d > z.r) continue;
      const foe = u.team !== z.team && u.team !== 'neutral';
      if (z.kind === 'ink' && foe) u.slowT = Math.max(u.slowT, 0.4);
      else if (z.kind === 'compass' && foe) { u.slowT = Math.max(u.slowT, 0.4); u.rootT = Math.max(u.rootT, 0.25); }
      else if (z.kind === 'paper' && foe) u.slowT = Math.max(u.slowT, 0.3);
      else if (z.kind === 'burn' && foe && src && Math.random() < dt * 2.5) damage(g, src, u, 22, 'magic');
      else if (z.kind === 'healzone' && u.team === z.team && u.isHero) u.hp = Math.min(u.maxHp, u.hp + 55 * dt);
      else if (z.kind === 'bandbundle' && foe) {
        /* rubber-band bundle: drag enemies toward the centre + slow */
        u.slowT = Math.max(u.slowT, 0.4);
        if (d > 42) {
          const pull = Math.min(d - 42, 250 * dt);
          u.x += ((z.x - u.x) / d) * pull; u.y += ((z.y - u.y) / d) * pull;
          clampUnitToWorld(u);
        }
      }
      else if (z.kind === 'tornpaper' && foe) u.slowT = Math.max(u.slowT, 0.45);
      else if (z.kind === 'inkpad' && foe) u.slowT = Math.max(u.slowT, 0.45);
      else if (z.kind === 'inkpad' && u.kind === 'summon' && u.team === z.team) u.atkBuffT = Math.max(u.atkBuffT, 0.5);
      else if (z.kind === 'stickytape' && foe) {
        /* sticky tape sheet: very heavy slow + damage over time */
        u.stickyT = Math.max(u.stickyT, 0.45);
        if (src && Math.random() < dt * 3) damage(g, src, u, 26 + (src.level || 1) * 3, 'phys');
      }
      else if (z.kind === 'liquidpool' && foe) {
        /* W นักบุญลิควิด บ่อลิควิดขาว: ศัตรูยืนในวงพลังโจมตี -30%
           (atkDownT คูณดาเมจใน damage()) + slow 30% (inkSlowT = x0.7)
           รีเฟรชทุกเฟรมที่ยืนในวง ออกจากวงหมดเวลาเอง = ผลหาย */
        u.atkDownT = Math.max(u.atkDownT ?? 0, 0.45);
        u.inkSlowT = Math.max(u.inkSlowT, 0.45);
      }
      else if (z.kind === 'rulerwall' && foe && u.dashT <= 0) {
        /* rotated segment collision: push out from the closest point on
           the wall line, so enemies/minions slide around its ends.
           Allies pass freely (never trapped by their own ruler). */
        const wa = z.angle ?? 0;
        const ax = z.x - Math.cos(wa) * WALL_HALF_LEN, ay = z.y - Math.sin(wa) * WALL_HALF_LEN;
        const bx = z.x + Math.cos(wa) * WALL_HALF_LEN, by = z.y + Math.sin(wa) * WALL_HALF_LEN;
        const [sd, cx, cy] = segClosest(u.x, u.y, ax, ay, bx, by);
        const minD = 26 + u.radius;
        if (sd < minD) {
          let nx2 = u.x - cx, ny2 = u.y - cy;
          const nl = Math.hypot(nx2, ny2);
          if (nl < 0.01) { nx2 = -Math.sin(wa); ny2 = Math.cos(wa); }
          else { nx2 /= nl; ny2 /= nl; }
          u.x = cx + nx2 * minD; u.y = cy + ny2 * minD;
          clampUnitToWorld(u);
        }
      }
    }
  }
  /* วงเตือนสกิลบอส: หมดเวลาเตือนแล้วถึงโดน (ฮีโร่ทั้งสองทีมเท่านั้น) */
  updateBossFx(g, dt);
  const alive = g.units.filter(u => !u.dead && !isStructure(u));
  for (let i = 0; i < alive.length; i++) for (let j = i + 1; j < alive.length; j++) {
    const a = alive[i], b = alive[j], d = dist(a.x, a.y, b.x, b.y), min = a.radius + b.radius - 6;
    if (d > 0.01 && d < min) {
      const push = (min - d) / 2, ang = Math.atan2(b.y - a.y, b.x - a.x);
      a.x -= Math.cos(ang) * push; a.y -= Math.sin(ang) * push;
      b.x += Math.cos(ang) * push; b.y += Math.sin(ang) * push;
    }
  }
  /* A) world bounds for EVERY unit, every frame, after movement, dash and
     separation push-out: heroes, bots, creeps and jungle monsters alike */
  for (const u of g.units) if (!isStructure(u)) clampUnitToWorld(u);
  /* กำแพงหิน: ดันทุกตัวออกจากแนวกำแพงหลังการเคลื่อนที่ทุกชนิด
     (เดิน/กระแทก/แยกตัว) เดินทะลุไม่ได้แต่ไถลตามแนวกำแพงได้ */
  for (const u of g.units) resolveWallCollision(u);
  /* ===== walk cycle: driven by each unit's real displacement this frame ===== */
  for (const u of g.units) {
    if (isStructure(u)) continue;
    const moved = dist(u.x, u.y, u.prevX, u.prevY);
    const speedNow = dt > 0 ? moved / dt : 0;
    u.curSpeed += (speedNow - u.curSpeed) * Math.min(1, dt * 14);
    u.moving = u.curSpeed > 16 && !u.dead;
    if (u.moving) u.walkCycle += dt * u.curSpeed * 0.042;
    const targetBlend = u.moving ? clamp(u.curSpeed / 255, 0.35, 1.15) : 0;
    u.moveBlend += (targetBlend - u.moveBlend) * Math.min(1, dt * 11);
    if (u.moveBlend < 0.01) u.moveBlend = 0;
    u.prevX = u.x; u.prevY = u.y;
  }
  /* training: killed spawned bots/minions leave the field (player stays) */
  g.units = g.training
    ? g.units.filter(u => u.isPlayer || isStructure(u) || !u.dead)
    : g.units.filter(u => u.isHero || isStructure(u) || !u.dead);

  for (const pr of g.projs) {
    pr.life += dt;
    if (pr.targetId >= 0) {
      const t = byId(g, pr.targetId);
      if (t && !t.dead) {
        const a = Math.atan2(t.y - 46 - pr.y, t.x - pr.x), spd = Math.hypot(pr.vx, pr.vy);
        pr.vx = Math.cos(a) * spd; pr.vy = Math.sin(a) * spd;
      }
    }
    pr.x += pr.vx * dt; pr.y += pr.vy * dt;
    /* Eraser Tank W field deletes enemy projectiles it touches */
    for (const z of g.zones) {
      if (z.kind === 'eraserfield' && z.team !== pr.team && dist(pr.x, pr.y, z.x, z.y) < z.r) {
        burst(g, pr.x, pr.y, '#d7d7d2', 10, 180, 4);
        pr.life = 99; break;
      }
    }
    if (pr.life >= 99) continue;
    /* enemy projectiles crash into the rotated ruler wall segment */
    for (const z of g.zones) {
      if (z.kind !== 'rulerwall' || z.team === pr.team) continue;
      const wa = z.angle ?? 0;
      const [sd] = segClosest(pr.x, pr.y,
        z.x - Math.cos(wa) * WALL_HALF_LEN, z.y - Math.sin(wa) * WALL_HALF_LEN,
        z.x + Math.cos(wa) * WALL_HALF_LEN, z.y + Math.sin(wa) * WALL_HALF_LEN);
      if (sd < pr.radius + 16) {
        burst(g, pr.x, pr.y, '#0a9367', 10, 180, 4);
        pr.life = 99; break;
      }
    }
    if (pr.life >= 99) continue;
    /* กระสุนชนกำแพงหินหยุดที่กำแพง (ยกเว้นสกิล pierce ที่ระบุว่าทะลุได้เดิม) */
    if (wallsActive && !pr.pierce) {
      for (const w of WALLS) {
        if (pr.x < Math.min(w.x1, w.x2) - 70 || pr.x > Math.max(w.x1, w.x2) + 70
          || pr.y + 46 < Math.min(w.y1, w.y2) - 70 || pr.y + 46 > Math.max(w.y1, w.y2) + 70) continue;
        if (segClosest(pr.x, pr.y + 46, w.x1, w.y1, w.x2, w.y2)[0] < w.r + pr.radius * 0.6) {
          burst(g, pr.x, pr.y, '#b3aa97', 10, 170, 4);
          burst(g, pr.x, pr.y, pr.color, 6, 140, 3);
          pr.life = 99; break;
        }
      }
      if (pr.life >= 99) continue;
    }
    if (pr.kind === 'fireball' || pr.kind === 'wave' || pr.kind === 'orb') {
      g.parts.push({ x: pr.x, y: pr.y, vx: (Math.random() - 0.5) * 40, vy: -26, life: 0, maxLife: 0.34, color: pr.color, size: pr.kind === 'wave' ? 10 : 8, grav: 0 });
    }
    for (const e of [...g.units]) {
      if (e.team === pr.team || e.dead || pr.hitIds.has(e.id)) continue;
      /* บอสป่า (kind 'boss', ทีม neutral) ต้องโดนกระสุนได้เหมือนครีปป่า
         เดิมกรองเฉพาะ kind 'jungle' ทำให้กระสุนทุกนัดทะลุบอสไปเลย
         (ตีระยะไกลใส่ INKLORD/CRAYLORD เลือดไม่ลดเหมือนอมตะ) */
      if (pr.team !== 'neutral' && e.team === 'neutral' && e.kind !== 'jungle' && e.kind !== 'boss') continue;
      /* สายสลิง Q เพชฌฆาตกบเหลา: เกาะเฉพาะฮีโร่ศัตรู ข้ามครีป/ป้อม/ป่า/บอสไปเลย */
      if (pr.kind === 'chain' && !e.isHero) continue;
      if (dist(pr.x, pr.y, e.x, e.y - 40) < pr.radius + e.radius) {
        const src = byId(g, pr.srcId) || null;
        if (pr.explode > 0) {
          burst(g, pr.x, pr.y, pr.color, 40, 370, 5);
          burst(g, pr.x, pr.y, '#ffffff', 16, 260, 4);
          g.rings.push({ x: pr.x, y: pr.y + 40, r: 8, maxR: pr.explode, life: 0, color: pr.color });
          g.decals.push({ x: pr.x, y: pr.y + 40, r: pr.explode * 0.75, life: 0, maxLife: 5, lava: pr.color === '#ff7b00', seed: Math.random() * 9 });
          g.events.push('boom');
          for (const e2 of [...g.units]) if (e2.team !== pr.team && !e2.dead && dist(e2.x, e2.y, pr.x, pr.y + 40) < pr.explode) damage(g, src, e2, pr.dmg, pr.dtype, false, false, !!pr.skill);
          pr.life = 99;
        } else {
          damage(g, src, e, pr.dmg, pr.dtype, pr.kind === 'arrow', false, !!pr.skill);
          if (pr.kind === 'neon') g.zones.push({ x: e.x, y: e.y, r: 130, life: 0, maxLife: 3, team: pr.team, kind: 'burn', srcId: pr.srcId });
          if (pr.pull && src && !isStructure(e) && !e.dead) {
            /* tape Q: yank the enemy a little toward the warden + slow */
            const pd = dist(e.x, e.y, src.x, src.y);
            if (pd > 80) {
              const yank = Math.min(120, pd - 80);
              e.x += ((src.x - e.x) / pd) * yank; e.y += ((src.y - e.y) / pd) * yank;
              clampUnitToWorld(e);
            }
            e.slowT = Math.max(e.slowT, 1.3);
            burst(g, e.x, e.y - 46, '#aee9f5', 14, 200, 4);
          }
          if (pr.kind === 'chain' && src && !e.dead) {
            /* สายสลิงเกาะฮีโร่แล้ว: ดึงตัวนั้นมาอยู่หน้าตัวผู้ร่ายทันที
               (ตามแนวจากผู้ร่ายถึงตัวที่โดน) + เส้นสลิงเกาะให้เห็น */
            const pd = dist(e.x, e.y, src.x, src.y) || 1;
            const stop = src.radius + e.radius + 14;
            e.x = src.x + ((e.x - src.x) / pd) * stop;
            e.y = src.y + ((e.y - src.y) / pd) * stop;
            e.prevX = e.x; e.prevY = e.y;
            clampUnitToWorld(e);
            g.beams.push({ x1: src.x, y1: src.y, x2: e.x, y2: e.y, life: 0, maxLife: 0.3, color: '#141414', width: 6, h1: 96, h2: 76 });
            burst(g, e.x, e.y - 46, pr.color, 16, 220, 4);
            if (src.isPlayer) floatText(g, e.x, e.y - 140, 'ดึงมาแล้ว!', pr.color, 19);
          }
          if (pr.stunRoll && !isStructure(e) && !e.dead) {
            e.stunT = Math.max(e.stunT, 1.5);
            burst(g, e.x, e.y - 46, '#aee9f5', 18, 240, 4.5);
          }
          pr.hitIds.add(e.id);
          if ((pr.bounces ?? 0) > 0) {
            /* sling R: bounce to the nearest not-yet-hit enemy */
            const next = g.units
              .filter(x => x.team !== pr.team && x.team !== 'neutral' && !x.dead && !isStructure(x)
                && !pr.hitIds.has(x.id) && dist(x.x, x.y, pr.x, pr.y) < 460)
              .sort((x, y) => dist(x.x, x.y, pr.x, pr.y) - dist(y.x, y.y, pr.x, pr.y))[0];
            if (next) {
              pr.bounces = (pr.bounces ?? 0) - 1;
              const spd = Math.hypot(pr.vx, pr.vy) || 920;
              const ba = Math.atan2(next.y - 40 - pr.y, next.x - pr.x);
              pr.vx = Math.cos(ba) * spd; pr.vy = Math.sin(ba) * spd;
              pr.targetId = next.id; pr.life = 0; pr.maxLife = 1.1;
              burst(g, pr.x, pr.y, HERO_INFO.sling.accent, 16, 260, 4.5);
            } else pr.life = 99;
          } else if (!pr.pierce) pr.life = 99;
        }
        break;
      }
    }
  }
  /* สายสลิง Q เพชฌฆาตกบเหลา: ไม่โดนฮีโร่เลย = สลิงหดกลับ (เส้นหดสั้นๆ ไม่มีดาเมจ) */
  for (const pr of g.projs) {
    if (pr.kind === 'chain' && pr.life >= pr.maxLife && pr.hitIds.size === 0) {
      const src = byId(g, pr.srcId);
      if (src) g.beams.push({ x1: pr.x, y1: pr.y + 62, x2: src.x, y2: src.y, life: 0, maxLife: 0.28, color: '#141414', width: 4, h1: 40, h2: 80 });
    }
  }
  g.projs = g.projs.filter(pr => pr.life < pr.maxLife && pr.x > -90 && pr.x < WORLD_W + 90 && pr.y > -160 && pr.y < WORLD_H + 90);
  updateFx(g, dt);
  /* A) camera follow: player centred (camX = player.x, camY = player.y in
     world-centre terms), then clamped so the view never leaves the world */
  if (g.camLocked) { g.camX = p.x; g.camY = p.y; }
  clampCamera(g);
}
function updateFx(g: G, dt: number) {
  /* guest view only: count telegraph timers down between host snapshots
     (the host applies the actual damage in updateBossFx) */
  if (g.guestView && g.bossFx.length) {
    for (const fx of g.bossFx) {
      if (fx.warnT > 0) fx.warnT -= dt;
      else if (fx.activeT > 0) fx.activeT -= dt;
    }
    g.bossFx = g.bossFx.filter(fx => fx.warnT > 0 || fx.activeT > 0);
  }
  for (let i = 0; i < BUSH_RUSTLE.length; i++) BUSH_RUSTLE[i] = Math.max(0, BUSH_RUSTLE[i] - dt * 1.3);
  for (const pt of g.parts) { pt.life += dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += pt.grav * dt; }
  g.parts = g.parts.filter(pt => pt.life < pt.maxLife);
  for (const t of g.texts) { t.life += dt; t.y += t.vy * dt; t.vy *= 0.92; }
  g.texts = g.texts.filter(t => t.life < 1.1);
  for (const b of g.beams) b.life += dt;
  g.beams = g.beams.filter(b => b.life < b.maxLife);
  for (const r of g.rings) { r.life += dt; r.r += (r.maxR - r.r) * dt * 7; }
  g.rings = g.rings.filter(r => r.life < 0.55);
  for (const d of g.decals) d.life += dt;
  g.decals = g.decals.filter(d => d.life < d.maxLife);
  for (const z of g.zones) z.life += dt;
  g.zones = g.zones.filter(z => z.life < z.maxLife);
  g.shake = Math.max(0, g.shake - dt * 38);
}

/* ============================== scenery ============================== */
interface Decor { x: number; y: number; s: number; kind: string; seed: number; }
let DECOR: Decor[] = (() => {
  /* ~37% of the old 340 pieces, clustered only in jungle pockets + map corners.
     Hard clearance per piece: >=310px from any lane centreline (lane pavement
     half-width is ~140, so canopy stays 150px+ clear of the walkway edge),
     >=360px from every tower, >=560px from bases, >=300px from camps,
     >=260px from the river and outside every hiding bush. */
  const rng = mulberry(2024); const out: Decor[] = [];
  const clear = (x: number, y: number, laneMin: number) =>
    distToAnyLane(x, y) >= laneMin &&
    distToSegs(x, y, RIVER) >= 260 &&
    TOWER_SPOTS.every(([tx, ty]) => dist(x, y, tx, ty) >= 360) &&
    dist(x, y, BLUE_HOME.x, BLUE_HOME.y) >= 560 && dist(x, y, RED_HOME.x, RED_HOME.y) >= 560 &&
    CAMPS.every(c => dist(x, y, c.x, c.y) >= 300) &&
    WALLS.every(w => segClosest(x, y, w.x1, w.y1, w.x2, w.y2)[0] >= 85) &&
    BUSHES.every(b => dist(x, y, b.x, b.y) >= b.rx + 95);
  const corners: [number, number][] = [
    [420, 420], [WORLD_W - 420, 420], [420, WORLD_H - 420], [WORLD_W - 420, WORLD_H - 420],
    [1500, 420], [WORLD_W - 1500, WORLD_H - 420], [420, 2000], [WORLD_W - 420, 2000],
  ];
  let guard = 0;
  while (out.length < 126 && guard++ < 260) {
    let cx: number, cy: number;
    if (rng() < 0.3) {
      const c = corners[Math.floor(rng() * corners.length)];
      cx = c[0] + (rng() - 0.5) * 620; cy = c[1] + (rng() - 0.5) * 520;
    } else {
      cx = 160 + rng() * (WORLD_W - 320); cy = 160 + rng() * (WORLD_H - 320);
    }
    if (!clear(cx, cy, 430)) continue; /* cluster centre deep in jungle only */
    const n = 3 + Math.floor(rng() * 5);
    for (let i = 0; i < n && out.length < 126; i++) {
      const x = clamp(cx + (rng() - 0.5) * 520, 70, WORLD_W - 70);
      const y = clamp(cy + (rng() - 0.5) * 420, 70, WORLD_H - 70);
      const r = rng();
      const kind = r < 0.34 ? 'pine' : r < 0.5 ? 'tree' : r < 0.66 ? 'bush' : r < 0.78 ? 'rock' : r < 0.88 ? 'crystal' : r < 0.95 ? 'flowers' : 'shroom';
      const big = kind === 'pine' || kind === 'tree';
      if (!clear(x, y, big ? 340 : 310)) continue;
      if (out.some(d => dist(d.x, d.y, x, y) < 92)) continue;
      out.push({ x, y, s: 0.8 + rng() * 0.85, seed: rng() * 10, kind });
    }
  }
  return out.sort((a, b) => a.y - b.y);
})();

let groundCanvas: HTMLCanvasElement | null = null;
function getGround(): HTMLCanvasElement {
  if (groundCanvas) return groundCanvas;
  /* half-resolution ground canvas (world doubled) — drawing coords stay in world units */
  const c = document.createElement('canvas'); c.width = WORLD_W / 2; c.height = WORLD_H / 2;
  const ctx = c.getContext('2d')!;
  ctx.scale(0.5, 0.5);
  const rng = mulberry(77);
  /* desaturated, slightly darker grass so black stickmen + skill FX pop */
  const base = ctx.createLinearGradient(0, WORLD_H, WORLD_W, 0);
  base.addColorStop(0, '#274434'); base.addColorStop(0.38, '#2e5240');
  base.addColorStop(0.62, '#35573f'); base.addColorStop(1, '#3d5138');
  ctx.fillStyle = base; ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  const patchCols = ['rgba(22,52,36,0.35)', 'rgba(64,104,72,0.28)', 'rgba(104,140,96,0.18)', 'rgba(150,160,110,0.11)', 'rgba(14,40,28,0.32)', 'rgba(76,112,70,0.26)'];
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = patchCols[i % patchCols.length];
    ctx.beginPath();
    ctx.ellipse(rng() * WORLD_W, rng() * WORLD_H, 44 + rng() * 240, 26 + rng() * 130, rng() * 3, 0, 7);
    ctx.fill();
  }
  /* jungle dirt clearings at camps */
  for (const camp of CAMPS) {
    const rg = ctx.createRadialGradient(camp.x, camp.y, 10, camp.x, camp.y, 270);
    rg.addColorStop(0, 'rgba(110,88,60,0.85)'); rg.addColorStop(0.75, 'rgba(96,78,54,0.55)'); rg.addColorStop(1, 'rgba(96,78,54,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(camp.x, camp.y, 270, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(199,125,255,0.5)'; ctx.lineWidth = 4; ctx.setLineDash([14, 12]);
    ctx.beginPath(); ctx.arc(camp.x, camp.y, 198, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  }
  /* river */
  const strokePath = (pts: [number, number][], w: number, col: string) => {
    if (pts.length < 2) return;
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
    }
    ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
    ctx.stroke();
  };
  strokePath(RIVER, 348, '#7d7050');
  strokePath(RIVER, 316, '#55634a');
  strokePath(RIVER, 292, '#11486e');
  strokePath(RIVER, 238, '#175f92');
  strokePath(RIVER, 164, '#1d7cb2');
  strokePath(RIVER, 84, 'rgba(110,205,245,0.5)');
  /* boss pits: วงกลมร่างดินสอบนพื้นกระดาษครีม เส้นขอบหมึกดำหนา +
     กำแพงหินร่างดินสอล้อม ปากหลุมเปิด (เว้นช่องขอบวง) หันหาแม่น้ำ */
  for (const pit of BOSS_PITS) {
    const gap = 0.62; /* ช่องปากหลุม ~71° */
    const angDiff = (a: number) => {
      let d = a - pit.mouth;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      return d;
    };
    ctx.fillStyle = 'rgba(244,239,225,0.92)';
    ctx.beginPath(); ctx.arc(pit.x, pit.y, 250, 0, 7); ctx.fill();
    /* ปากหลุม: ลิ่มน้ำสีน้ำเงินอ่อนเปิดจากกลางหลุมออกไปหาแม่น้ำ */
    ctx.fillStyle = 'rgba(29,124,178,0.85)';
    ctx.beginPath(); ctx.moveTo(pit.x, pit.y);
    ctx.arc(pit.x, pit.y, 250, pit.mouth - gap, pit.mouth + gap); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(110,205,245,0.55)';
    ctx.beginPath(); ctx.moveTo(pit.x, pit.y);
    ctx.arc(pit.x, pit.y, 190, pit.mouth - gap * 0.7, pit.mouth + gap * 0.7); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#1e1e1e'; ctx.lineWidth = 11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(pit.x, pit.y, 250, pit.mouth + gap, pit.mouth - gap + Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(30,30,30,0.55)'; ctx.lineWidth = 4; ctx.setLineDash([26, 18]);
    ctx.beginPath(); ctx.arc(pit.x, pit.y, 214, pit.mouth + gap, pit.mouth - gap + Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    /* pencil rock wall: short sketch ticks around the rim, skipping the mouth */
    ctx.strokeStyle = 'rgba(30,30,30,0.8)'; ctx.lineWidth = 5;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.22;
      if (Math.abs(angDiff(a)) < gap + 0.18) continue;
      const rx = pit.x + Math.cos(a) * 250, ry = pit.y + Math.sin(a) * 250;
      ctx.beginPath();
      ctx.moveTo(rx - Math.cos(a) * 26, ry - Math.sin(a) * 26);
      ctx.lineTo(rx + Math.cos(a) * 26, ry + Math.sin(a) * 26);
      ctx.stroke();
    }
  }
  /* stone-paved lanes (count follows the active map: 5v5=3, 3v3=2, 1v1=1) */
  for (let lane = 0; lane < LANES.length; lane++) {
    const pts = LANES[lane];
    if (!pts || !LANE_LEN[lane]) continue;
    const strokeLane = (w: number, col: string) => {
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();
    };
    strokeLane(284, '#2f3742');
    strokeLane(258, '#4c565f');
    strokeLane(228, '#68737e');
    for (let s = 36; s < LANE_LEN[lane] - 22; s += 88) {
      const [x, y] = lanePointAt(lane, s); const [x2, y2] = lanePointAt(lane, s + 56);
      const ang = Math.atan2(y2 - y, x2 - x);
      for (const off of [-76, 0, 76]) {
        const px = x + Math.cos(ang + Math.PI / 2) * off + (rng() - 0.5) * 5;
        const py = y + Math.sin(ang + Math.PI / 2) * off + (rng() - 0.5) * 5;
        ctx.save(); ctx.translate(px, py); ctx.rotate(ang + (rng() - 0.5) * 0.13);
        const shade = 112 + Math.floor(rng() * 48);
        const warm = rng() < 0.3;
        ctx.fillStyle = warm ? `rgb(${shade + 14},${shade + 4},${shade - 12})` : `rgb(${shade},${shade + 8},${shade + 18})`;
        ctx.strokeStyle = 'rgba(24,30,38,0.85)'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.roundRect(-42, -34, 84, 68, 13); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(-42, -34, 84, 11);
        ctx.fillStyle = 'rgba(0,0,0,0.20)'; ctx.fillRect(-42, 23, 84, 11);
        if (rng() < 0.5) {
          ctx.strokeStyle = 'rgba(28,34,42,0.85)'; ctx.lineWidth = 2;
          ctx.beginPath(); let cx = -20 + rng() * 14, cy = -19; ctx.moveTo(cx, cy);
          for (let k = 0; k < 4; k++) { cx += 6 + rng() * 11; cy += 8 + rng() * 7; ctx.lineTo(cx, cy); }
          ctx.stroke();
        }
        if (rng() < 0.3) { ctx.fillStyle = 'rgba(72,152,82,0.55)'; ctx.beginPath(); ctx.ellipse(-16 + rng() * 32, 13 + rng() * 8, 10, 4.5, 0, 0, 7); ctx.fill(); }
        ctx.restore();
      }
    }
    for (let s = 420; s < LANE_LEN[lane] - 320; s += 680) {
      const [x, y] = lanePointAt(lane, s);
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4);
      ctx.strokeStyle = s < LANE_LEN[lane] / 2 ? 'rgba(96,205,255,0.8)' : 'rgba(255,120,95,0.8)';
      ctx.lineWidth = 3.4; ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 14;
      ctx.strokeRect(-12, -12, 24, 24);
      ctx.fillStyle = ctx.strokeStyle; ctx.fillRect(-3, -3, 6, 6);
      ctx.restore();
    }
  }
  /* home platforms */
  for (const [b, col] of [[BLUE_HOME, '#38b6ff'], [RED_HOME, '#ff4757']] as const) {
    const rg = ctx.createRadialGradient(b.x, b.y, 16, b.x, b.y, 380);
    rg.addColorStop(0, 'rgba(82,94,110,0.98)'); rg.addColorStop(0.72, 'rgba(60,70,84,0.94)'); rg.addColorStop(1, 'rgba(60,70,84,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(b.x, b.y, 380, 0, 7); ctx.fill();
    ctx.strokeStyle = col; ctx.globalAlpha = 0.55; ctx.lineWidth = 6;
    ctx.shadowColor = col; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(b.x, b.y, 272, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.arc(b.x, b.y, 186, 0, 7); ctx.stroke();
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  }
  for (let i = 0; i < 11000; i++) {
    const x = rng() * WORLD_W, y = rng() * WORLD_H;
    if (distToAnyLane(x, y) < 185 || distToSegs(x, y, RIVER) < 190) continue;
    ctx.strokeStyle = rng() < 0.5 ? 'rgba(18,56,34,0.5)' : 'rgba(120,168,116,0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (rng() - 0.5) * 5, y - 6, x + (rng() - 0.5) * 9, y - 9 - rng() * 8);
    ctx.stroke();
  }
  groundCanvas = c;
  return c;
}

function drawDecor(ctx: CanvasRenderingContext2D, d: Decor, py: number, t: number) {
  const s = d.s * (0.82 + (d.y / WORLD_H) * 0.45);
  ctx.save(); ctx.translate(d.x, py); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(6,30,14,0.34)';
  ctx.beginPath(); ctx.ellipse(7, 5, 30, 10, 0, 0, 7); ctx.fill();
  const sway = Math.sin(t * 1.3 + d.seed * 3) * 1.6;
  if (d.kind === 'pine') {
    ctx.fillStyle = '#4c3420'; ctx.fillRect(-4.5, -20, 9, 24);
    for (let i = 0; i < 4; i++) {
      const w = 58 - i * 12, yy = -16 - i * 27;
      ctx.fillStyle = ['#173a2a', '#1d4632', '#26543c', '#2f6447'][i];
      ctx.beginPath();
      ctx.moveTo(-w / 2 + sway * i * 0.4, yy);
      ctx.quadraticCurveTo(-w / 4, yy - 12, sway * (i + 1) * 0.5, yy - 46);
      ctx.quadraticCurveTo(w / 4, yy - 12, w / 2 + sway * i * 0.4, yy);
      ctx.quadraticCurveTo(0, yy + 9, -w / 2 + sway * i * 0.4, yy);
      ctx.fill();
    }
  } else if (d.kind === 'tree') {
    ctx.strokeStyle = '#4c3420'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 2); ctx.quadraticCurveTo(3, -26, sway, -46); ctx.stroke();
    const blobs: [number, number, number, string][] = [
      [-26, -66, 26, '#234d36'], [26, -72, 28, '#2a5a3e'], [0, -92, 34, '#326848'],
      [-12, -80, 24, '#3a7450'], [16, -88, 22, '#427f57'],
    ];
    for (const [ox, oy, r, col] of blobs) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(ox + sway, oy, r, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(170,205,175,0.28)';
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(-26 + ((i * 37 + d.seed * 20) % 56) + sway, -104 + ((i * 23) % 44), 3.4, 0, 7); ctx.fill(); }
  } else if (d.kind === 'bush') {
    const blobs: [number, number, number, string][] = [[-17, -10, 19, '#234d36'], [15, -12, 21, '#2a5a3e'], [0, -26, 21, '#3a7450'], [-4, -16, 17, '#326848']];
    for (const [ox, oy, r, col] of blobs) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(ox + sway * 0.5, oy, r, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#ff5d73';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-12 + i * 9, -14 + (i % 2) * 6, 2.6, 0, 7); ctx.fill(); }
  } else if (d.kind === 'rock') {
    const rg = ctx.createLinearGradient(-28, -34, 28, 6);
    rg.addColorStop(0, '#9aa5b1'); rg.addColorStop(0.55, '#78828d'); rg.addColorStop(1, '#525c66');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(-30, 5); ctx.lineTo(-19, -22); ctx.lineTo(-2, -36); ctx.lineTo(19, -26); ctx.lineTo(31, -6); ctx.lineTo(27, 5);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(72,152,82,0.6)';
    ctx.beginPath(); ctx.ellipse(-14, -16, 9, 4, -0.4, 0, 7); ctx.fill();
  } else if (d.kind === 'crystal') {
    const pulse = 0.72 + Math.sin(t * 2.6 + d.seed * 4) * 0.28;
    const glow = ctx.createRadialGradient(0, -16, 2, 0, -16, 52);
    glow.addColorStop(0, `rgba(92,205,255,${0.4 * pulse})`); glow.addColorStop(1, 'rgba(92,205,255,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.ellipse(0, -8, 52, 30, 0, 0, 7); ctx.fill();
    ctx.shadowColor = '#4cc9f0'; ctx.shadowBlur = 20 * pulse;
    const shards: [number, number, number, string][] = [[-15, 40, 13, '#1f8ac4'], [1, 64, 17, '#7ce7ff'], [17, 34, 11, '#4cc9f0']];
    for (const [ox, hgt, w, col] of shards) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(ox - w / 2, 5); ctx.lineTo(ox + sway * 0.3, -hgt); ctx.lineTo(ox + w / 2, 5); ctx.closePath(); ctx.fill();
    }
    ctx.shadowBlur = 0;
  } else if (d.kind === 'shroom') {
    for (const [ox, sc] of [[-12, 0.8], [4, 1.15], [17, 0.65]] as const) {
      ctx.fillStyle = '#e8ddc8'; ctx.fillRect(ox - 3.5 * sc, -13 * sc, 7 * sc, 14 * sc);
      ctx.fillStyle = '#c93b4a'; ctx.shadowColor = '#ff6b81'; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.ellipse(ox, -13 * sc, 13 * sc, 8.5 * sc, 0, Math.PI, 0); ctx.fill();
      ctx.shadowBlur = 0;
    }
  } else {
    for (let i = 0; i < 11; i++) {
      const fx = -24 + ((i * 41 + d.seed * 30) % 50), fy = -4 - ((i * 19) % 16);
      ctx.strokeStyle = '#1c7a3f'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(fx, 3); ctx.lineTo(fx + sway * 0.4, fy); ctx.stroke();
      ctx.fillStyle = ['#ffd6e8', '#fff3a8', '#ffffff', '#ffb3c9'][i % 4];
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(fx + Math.cos(a) * 3.4 + sway * 0.4, fy + Math.sin(a) * 3.4, 2.7, 0, 7); ctx.fill();
      }
      ctx.fillStyle = '#ffb703'; ctx.beginPath(); ctx.arc(fx + sway * 0.4, fy, 2, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}

/* ============================== unit drawing with real walk cycle ============================== */
const projK = (effH: number) => effH * 0.00042;
/* A) projection is camera-relative: the camera centre (player) sits at 56%
   of screen height, so units can never render pinned to the top edge */
const projY = (effH: number, y: number, camY: number = WORLD_H / 2) => effH * 0.56 + (y - camY) * projK(effH);
const depthScale = (y: number) => 0.8 + (y / WORLD_H) * 0.46;

function drawHpBar(ctx: CanvasRenderingContext2D, u: Unit, w: number, y: number) {
  const x = u.x - w / 2;
  ctx.fillStyle = 'rgba(4,12,8,0.66)';
  ctx.beginPath(); ctx.roundRect(x - 2.5, y - 2.5, w + 5, u.isHero ? 17 : 11, 5); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(x, y, w, 6.5);
  const frac = clamp(u.hp / u.maxHp, 0, 1);
  const hg = ctx.createLinearGradient(x, 0, x + w, 0);
  if (u.team === 'blue') { hg.addColorStop(0, '#1fae5f'); hg.addColorStop(1, '#3ddc84'); }
  else if (u.team === 'red') { hg.addColorStop(0, '#c9184a'); hg.addColorStop(1, '#ff5d73'); }
  else { hg.addColorStop(0, '#7b2cbf'); hg.addColorStop(1, '#c77dff'); }
  ctx.fillStyle = hg; ctx.fillRect(x, y, w * frac, 6.5);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x, y, w * frac, 2.2);
  if (u.shield > 0) { ctx.fillStyle = 'rgba(165,240,255,0.95)'; ctx.fillRect(x, y, w * clamp(u.shield / u.maxHp, 0, 1), 3); }
  if (u.grievousT > 0) { ctx.fillStyle = '#ff9e00'; ctx.font = 'bold 11px Kanit, sans-serif'; ctx.textAlign = 'left'; ctx.fillText('ตัดฮีล', x + w + 6, y + 6); }
  if ((u.blindT ?? 0) > 0) { ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px Kanit, sans-serif'; ctx.textAlign = 'left'; ctx.fillText('Blind', x + w + 6, y + 6); }
  if (u.isHero) {
    ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(x, y + 8, w, 4.5);
    ctx.fillStyle = '#3a86ff'; ctx.fillRect(x, y + 8, w * clamp(u.mp / u.maxMp, 0, 1), 4.5);
    ctx.fillStyle = '#0b1c2c'; ctx.beginPath(); ctx.arc(x - 10, y + 6, 11, 0, 7); ctx.fill();
    ctx.strokeStyle = TEAM_COLOR[u.team]; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px Kanit, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(u.level), x - 10, y + 7);
    ctx.font = '600 10px Kanit, sans-serif';
    const label = heroLabel(u);
    ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.strokeText(label, u.x, y - 12, 140);
    ctx.fillStyle = u.isPlayer ? '#ffe45e' : '#ffffff';
    ctx.fillText(label, u.x, y - 12, 140);
  }
}

/* one articulated limb: hip/shoulder -> knee/elbow -> foot/hand, thick black with team glow edge */
function drawLimb(ctx: CanvasRenderingContext2D, pts: [number, number][], width: number, glow: string, dark: boolean) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = glow; ctx.globalAlpha = dark ? 0.28 : 0.5; ctx.lineWidth = width + 5;
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = dark ? '#05070b' : '#0d1117'; ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
  /* joint highlight */
  ctx.fillStyle = glow; ctx.globalAlpha = 0.85;
  ctx.beginPath(); ctx.arc(pts[1][0], pts[1][1], width * 0.24, 0, 7); ctx.fill();
  ctx.globalAlpha = 1;
}

/* ===== hand-anchored weapons =====
   The sprite's baked-in weapon is cropped out of the torso (window below,
   in original sprite x-fractions) and a procedural weapon is drawn instead,
   anchored at the animated hand: save/translate(handX,handY)/rotate(armAngle)
   then drawn around (0,0), so it follows walk swing, idle and attack arcs. */
const SPRITE_WEAPON_CROP: Record<string, [number, number]> = {
  sword: [0.02, 0.60], archer: [0.0, 0.64], hammer: [0.30, 1.0], mage: [0.0, 0.70],
  bluemage: [0.0, 0.68], shield: [0.30, 1.0], assassin: [0.16, 0.72], healer: [0.0, 0.70],
  sling: [0.0, 0.64], tape: [0.0, 0.7],
};
const spriteBaseKind = (u: Unit) => u.isHero ? u.kind : u.spr.replace('Red', '').replace('Blue', '');
type WeaponKind = 'sword' | 'bow' | 'staff' | 'shield' | 'dagger' | 'hammer' | 'fireStaff';
function weaponKindOf(u: Unit): WeaponKind {
  switch (spriteBaseKind(u)) {
    case 'archer': case 'sling': return 'bow';
    case 'bluemage': case 'healer': return 'staff';
    case 'shield': case 'tape': return 'shield';
    case 'assassin': return 'dagger';
    case 'hammer': return 'hammer';
    case 'mage': return 'fireStaff';
    default: return 'sword';
  }
}
function drawWeapon(ctx: CanvasRenderingContext2D, u: Unit, handX: number, handY: number, armAngle: number, hgt: number, t: number, back: boolean) {
  const kind = weaponKindOf(u);
  if (back && kind !== 'dagger' && kind !== 'shield') return;   /* only off-hand dagger / shield */
  if (!back && kind === 'shield') return;                       /* shield lives on the back hand */
  const col = TEAM_COLOR[u.team];
  const s = hgt * (u.isHero ? 1 : 0.84) * (back && kind === 'dagger' ? 0.88 : 1);
  const angle = kind === 'bow' ? armAngle + Math.PI / 2
    : kind === 'staff' || kind === 'fireStaff' ? armAngle - u.faceDir * 2.2
    : kind === 'shield' ? armAngle * 0.12 + u.faceDir * 0.08
    : armAngle;
  ctx.save();
  ctx.translate(handX, handY);
  ctx.rotate(angle);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const grip = (x0: number, x1: number, w: number) => {
    ctx.strokeStyle = '#241a12'; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x1, 0); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = w * 0.34;
    ctx.beginPath(); ctx.moveTo(x0 + (x1 - x0) * 0.3, 0); ctx.lineTo(x0 + (x1 - x0) * 0.62, 0); ctx.stroke();
  };
  if (kind === 'sword' || kind === 'dagger') {
    const len = kind === 'sword' ? 0.56 : 0.37, wid = kind === 'sword' ? 0.042 : 0.036;
    grip(-0.12 * s, 0.01 * s, 0.045 * s);
    ctx.strokeStyle = '#3a3f47'; ctx.lineWidth = 0.035 * s;
    ctx.beginPath(); ctx.moveTo(0.015 * s, -0.085 * s); ctx.lineTo(0.015 * s, 0.085 * s); ctx.stroke();
    const bg = ctx.createLinearGradient(0, -wid * s, 0, wid * s);
    bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.5, col); bg.addColorStop(1, '#101820');
    ctx.fillStyle = bg; ctx.shadowColor = col; ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(0.02 * s, -wid * s);
    ctx.quadraticCurveTo(len * 0.72 * s, -wid * 0.72 * s, len * s, 0);
    ctx.quadraticCurveTo(len * 0.72 * s, wid * 0.72 * s, 0.02 * s, wid * s);
    ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 0.014 * s;
    ctx.beginPath(); ctx.moveTo(0.05 * s, 0); ctx.lineTo(len * 0.86 * s, 0); ctx.stroke();
  } else if (kind === 'hammer') {
    grip(-0.15 * s, 0.38 * s, 0.05 * s);
    ctx.save(); ctx.translate(0.42 * s, 0);
    const hg = ctx.createLinearGradient(-0.09 * s, -0.16 * s, 0.09 * s, 0.16 * s);
    hg.addColorStop(0, '#6b7681'); hg.addColorStop(0.5, '#39424c'); hg.addColorStop(1, '#20262e');
    ctx.fillStyle = hg; ctx.shadowColor = '#ff6b35'; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.roundRect(-0.095 * s, -0.17 * s, 0.19 * s, 0.34 * s, 0.035 * s); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ff7b00'; ctx.lineWidth = 0.02 * s;
    ctx.beginPath();
    ctx.moveTo(-0.06 * s, -0.13 * s); ctx.lineTo(-0.01 * s, -0.03 * s); ctx.lineTo(-0.05 * s, 0.08 * s);
    ctx.moveTo(0.05 * s, -0.1 * s); ctx.lineTo(0.01 * s, 0.02 * s); ctx.lineTo(0.06 * s, 0.12 * s);
    ctx.stroke();
    ctx.fillStyle = '#ffb703'; ctx.shadowColor = '#ff9e00'; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(0, 0, 0.045 * s, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    ctx.restore();
  } else if (kind === 'bow') {
    ctx.strokeStyle = '#4a2f1a'; ctx.lineWidth = 0.04 * s; ctx.shadowColor = col; ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(-0.37 * s, 0.15 * s);
    ctx.quadraticCurveTo(0, -0.15 * s, 0.37 * s, 0.15 * s);
    ctx.stroke(); ctx.shadowBlur = 0;
    ctx.strokeStyle = col; ctx.lineWidth = 0.02 * s;
    ctx.beginPath();
    ctx.moveTo(-0.37 * s, 0.15 * s);
    ctx.quadraticCurveTo(0, -0.135 * s, 0.37 * s, 0.15 * s);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 0.012 * s;
    ctx.beginPath(); ctx.moveTo(-0.37 * s, 0.15 * s); ctx.lineTo(0, 0.1 * s); ctx.lineTo(0.37 * s, 0.15 * s); ctx.stroke();
    /* nocked arrow pointing along the arm's aim (local -y) */
    ctx.strokeStyle = '#e8d9b0'; ctx.lineWidth = 0.02 * s;
    ctx.beginPath(); ctx.moveTo(0, 0.13 * s); ctx.lineTo(0, -0.3 * s); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.shadowColor = col; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.moveTo(-0.035 * s, -0.28 * s); ctx.lineTo(0, -0.4 * s); ctx.lineTo(0.035 * s, -0.28 * s); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(0, 0.13 * s); ctx.lineTo(-0.045 * s, 0.2 * s); ctx.lineTo(0.045 * s, 0.2 * s); ctx.closePath(); ctx.fill();
  } else if (kind === 'staff' || kind === 'fireStaff') {
    const fire = kind === 'fireStaff';
    const glow = fire ? '#ff7b00' : col;
    grip(-0.36 * s, 0.4 * s, 0.042 * s);
    ctx.strokeStyle = '#2c2118'; ctx.lineWidth = 0.042 * s;
    ctx.beginPath(); ctx.moveTo(0.06 * s, 0); ctx.lineTo(0.4 * s, 0); ctx.stroke();
    ctx.save(); ctx.translate(0.49 * s, 0);
    if (fire) {
      const fl = 1 + Math.sin(t * 13 + u.id * 2.1) * 0.14;
      ctx.scale(fl, 1 / fl);
      const fg = ctx.createRadialGradient(0, 0.02 * s, 0.01 * s, 0, 0, 0.17 * s);
      fg.addColorStop(0, '#fff7c2'); fg.addColorStop(0.45, '#ff9e00'); fg.addColorStop(1, 'rgba(255,60,0,0)');
      ctx.fillStyle = fg; ctx.shadowColor = '#ff7b00'; ctx.shadowBlur = 26;
      ctx.beginPath();
      ctx.moveTo(0, 0.17 * s);
      ctx.quadraticCurveTo(0.11 * s, 0.03 * s, 0.055 * s, -0.07 * s);
      ctx.quadraticCurveTo(0.03 * s, -0.13 * s, 0, -0.1 * s);
      ctx.quadraticCurveTo(-0.03 * s, -0.13 * s, -0.055 * s, -0.07 * s);
      ctx.quadraticCurveTo(-0.11 * s, 0.03 * s, 0, 0.17 * s);
      ctx.fill(); ctx.shadowBlur = 0;
    } else {
      ctx.strokeStyle = glow; ctx.lineWidth = 0.02 * s; ctx.shadowColor = glow; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.ellipse(0, 0, 0.13 * s, 0.075 * s, 0.5, 0, 7); ctx.stroke();
      const og = ctx.createRadialGradient(-0.025 * s, -0.025 * s, 0.008 * s, 0, 0, 0.09 * s);
      og.addColorStop(0, '#ffffff'); og.addColorStop(0.45, glow); og.addColorStop(1, 'rgba(0,0,0,0.25)');
      ctx.fillStyle = og;
      ctx.beginPath(); ctx.arc(0, 0, 0.085 * s, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = glow;
      for (const a of [0.6, 2.4, 4.4]) {
        ctx.save(); ctx.translate(Math.cos(a + t * 1.6) * 0.15 * s, Math.sin(a + t * 1.6) * 0.11 * s); ctx.rotate(a);
        ctx.beginPath(); ctx.moveTo(0, -0.045 * s); ctx.lineTo(0.025 * s, 0); ctx.lineTo(0, 0.045 * s); ctx.lineTo(-0.025 * s, 0); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  } else if (kind === 'shield') {
    ctx.translate(u.faceDir * 0.07 * s, -0.04 * s);
    const w = 0.24 * s, top = -0.34 * s, bot = 0.36 * s;
    const sg = ctx.createLinearGradient(-w, top, w, bot);
    sg.addColorStop(0, '#4c565f'); sg.addColorStop(0.5, '#232a33'); sg.addColorStop(1, '#39424c');
    ctx.fillStyle = sg; ctx.strokeStyle = col; ctx.lineWidth = 0.03 * s;
    ctx.shadowColor = col; ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(-w, top + 0.06 * s);
    ctx.quadraticCurveTo(0, top - 0.05 * s, w, top + 0.06 * s);
    ctx.quadraticCurveTo(w * 0.96, 0.08 * s, 0, bot);
    ctx.quadraticCurveTo(-w * 0.96, 0.08 * s, -w, top + 0.06 * s);
    ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0;
    const cg = ctx.createLinearGradient(0, -0.18 * s, 0, 0.16 * s);
    cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.45, col); cg.addColorStop(1, '#0b2c4a');
    ctx.fillStyle = cg; ctx.shadowColor = col; ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.moveTo(0, -0.19 * s); ctx.lineTo(0.11 * s, -0.02 * s); ctx.lineTo(0, 0.17 * s); ctx.lineTo(-0.11 * s, -0.02 * s);
    ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
  }
  /* fist over the grip so the hand visibly holds the weapon */
  ctx.fillStyle = '#0d1117'; ctx.strokeStyle = col; ctx.lineWidth = 0.016 * s;
  ctx.beginPath(); ctx.arc(0, 0, 0.047 * s, 0, 7); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawSpriteUnit(ctx: CanvasRenderingContext2D, u: Unit, effH: number, t: number, hidden: boolean, camY: number, allyTeam: Team) {
  const col = TEAM_COLOR[u.team];
  const py = projY(effH, u.y, camY);
  const ds = depthScale(u.y);
  const hgt = u.drawH * ds;
  const spr = SPRITES[u.spr];
  const dir = u.faceDir;
  if (u.kind === 'boss' || u.kind === 'jungle') {
    if (!hidden) { drawSketchUnit(ctx, u, u.x, py, hgt, dir, t); drawHpBar(ctx, u, 46, py - hgt * 1.45 - 14); }
    return;
  }
  const blend = clamp(u.moveBlend, 0, 1.15);
  const phase = u.walkCycle;
  if (hidden) ctx.globalAlpha = 0.0;
  else if (u.team === allyTeam && u.isHero && inBush(u)) ctx.globalAlpha = 0.55;
  /* ground shadow + glowing team ring */
  ctx.fillStyle = 'rgba(4,26,12,0.4)';
  ctx.beginPath(); ctx.ellipse(u.x + 4, py + 5, hgt * 0.3, hgt * 0.085, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = col; ctx.globalAlpha *= u.isPlayer ? 0.95 : 0.6;
  ctx.lineWidth = u.isPlayer ? 3.6 : 2.6;
  ctx.shadowColor = col; ctx.shadowBlur = u.isPlayer ? 16 : 8;
  ctx.beginPath(); ctx.ellipse(u.x, py + 4, hgt * (u.isPlayer ? 0.34 : 0.29), hgt * 0.1, 0, 0, 7); ctx.stroke();
  ctx.shadowBlur = 0;
  if (u.isPlayer) {
    const pa = t * 3.2;
    ctx.fillStyle = '#ffe45e'; ctx.shadowColor = '#ffd60a'; ctx.shadowBlur = 10;
    const mx = u.x + Math.cos(pa) * hgt * 0.34, my = py + 4 + Math.sin(pa) * hgt * 0.1;
    ctx.beginPath(); ctx.moveTo(mx, my - 7); ctx.lineTo(mx - 5.5, my + 3); ctx.lineTo(mx + 5.5, my + 3); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.globalAlpha = hidden ? 0 : (u.team === allyTeam && u.isHero && inBush(u) ? 0.55 : 1);

  /* ===== walk-cycle geometry =====
     legs swing with sin(walkCycle) / sin(walkCycle+PI), arms counter-swing,
     body bobs twice per cycle; at blend 0 everything eases into an idle stance */
  const bob = -Math.abs(Math.sin(phase)) * hgt * 0.038 * blend
    + Math.sin(t * 2.1 + u.id * 1.7) * hgt * 0.008 * (1 - Math.min(1, blend));
  const hipY = py - hgt * 0.37 + bob;
  const shoulderY = py - hgt * 0.68 + bob;
  const atkP = u.atkAnim > 0 ? 1 - u.atkAnim / 0.42 : 0;
  const lunge = u.atkAnim > 0 ? Math.sin(Math.min(1, atkP) * Math.PI) : 0;

  const legPts = (side: -1 | 1): [number, number][] => {
    const ph = phase + (side < 0 ? 0 : Math.PI);
    const swing = Math.sin(ph);
    const lift = Math.max(0, Math.cos(ph)) * blend;           // foot lifts while swinging forward
    const hipX = u.x + side * hgt * 0.055 + dir * lunge * hgt * 0.05;
    const footX = u.x + dir * (swing * hgt * 0.31 * blend) + side * hgt * (0.13 - 0.05 * Math.min(1, blend)) + dir * lunge * hgt * 0.06;
    const footY = py + 3 - lift * hgt * 0.17;
    const kneeX = (hipX + footX) / 2 + dir * hgt * (0.045 + 0.11 * lift + 0.03 * Math.min(1, blend));
    const kneeY = (hipY + footY) / 2 - lift * hgt * 0.05;
    return [[hipX, hipY], [kneeX, kneeY], [footX, footY]];
  };
  const armPts = (side: -1 | 1): [number, number][] => {
    const ph = phase + (side < 0 ? 0 : Math.PI) + Math.PI;    // arm counter-swings vs same-side leg
    const swing = Math.sin(ph);
    const shX = u.x + side * hgt * 0.075 + dir * lunge * hgt * 0.07;
    let handX: number, handY: number;
    if (side > 0 && u.atkAnim > 0) {
      /* attack swing overrides the walk swing on the front arm */
      const ang = -2.1 + Math.min(1, atkP) * 2.7;
      const r = hgt * 0.4;
      handX = shX + dir * Math.cos(ang) * r;
      handY = shoulderY + Math.sin(ang) * r;
    } else {
      handX = shX + dir * (swing * hgt * 0.26 * blend + hgt * 0.09 * (1 - Math.min(1, blend)));
      handY = shoulderY + hgt * 0.35 - Math.max(0, Math.cos(ph)) * hgt * 0.06 * blend;
    }
    const elbowX = (shX + handX) / 2 - dir * hgt * 0.07;
    const elbowY = (shoulderY + handY) / 2 + hgt * 0.03;
    return [[shX, shoulderY], [elbowX, elbowY], [handX, handY]];
  };
  const limbW = hgt * (u.isHero ? 0.088 : 0.1);

  /* waving cape strip behind the body, longer/faster with run speed */
  const capeLen = hgt * (0.3 + 0.34 * Math.min(1, blend));
  const capeTopY = shoulderY - hgt * 0.04;
  ctx.fillStyle = col; ctx.globalAlpha *= 0.5;
  ctx.beginPath();
  const segs = 6;
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const cx = u.x - dir * (hgt * 0.06 + capeLen * f);
    const cy = capeTopY + f * hgt * 0.3 + Math.sin(t * (5 + blend * 7) - f * 5.2 + u.id) * hgt * 0.045 * (0.4 + blend) * f;
    if (i === 0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy);
  }
  for (let i = segs; i >= 0; i--) {
    const f = i / segs;
    const cx = u.x - dir * (hgt * 0.06 + capeLen * f);
    const cy = capeTopY + hgt * 0.16 + f * hgt * 0.34 + Math.sin(t * (5 + blend * 7) - f * 5.2 + u.id + 0.7) * hgt * 0.05 * (0.4 + blend) * f;
    ctx.lineTo(cx, cy);
  }
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = hidden ? 0 : (u.team === allyTeam && u.isHero && inBush(u) ? 0.55 : 1);

  /* hand anchors from the same arm animation (walk swing / idle / attack) */
  const backArm = armPts(-1), frontArm = armPts(1);
  const backLeg = legPts(-1), frontLeg = legPts(1);
  const backHand = backArm[2], frontHand = frontArm[2];
  const backArmAngle = Math.atan2(backHand[1] - backArm[1][1], backHand[0] - backArm[1][0]);
  const frontArmAngle = Math.atan2(frontHand[1] - frontArm[1][1], frontHand[0] - frontArm[1][0]);
  /* back arm + back leg (behind torso); off-hand dagger rides the back hand */
  drawLimb(ctx, backArm, limbW * 0.9, col, true);
  if (weaponKindOf(u) === 'dagger') drawWeapon(ctx, u, backHand[0], backHand[1], backArmAngle, hgt, t, true);
  drawLimb(ctx, backLeg, limbW, col, true);

  /* torso: top ~68% of the sprite (head / body / weapon / cape), cropped legs replaced by animated ones */
  if (!spr) {
    ctx.fillStyle = '#0a0d12';
    ctx.beginPath(); ctx.ellipse(u.x, py - hgt * 0.55, hgt * 0.2, hgt * 0.34, 0, 0, 7); ctx.fill();
    ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.ellipse(u.x + dir * hgt * 0.07, py - hgt * 0.76, hgt * 0.05, hgt * 0.02, -0.4 * dir, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
  } else {
    const cropFrac = 0.68;
    const torsoH = hgt * 0.82;
    const wdt = hgt * spr.aspect * 0.96;
    /* crop window hides the sprite's baked-in weapon; the hand-anchored
       weapon below replaces it, so only one weapon is ever visible */
    const [cropX0, cropX1] = SPRITE_WEAPON_CROP[spriteBaseKind(u)] || [0, 1];
    const cropW = wdt * (cropX1 - cropX0);
    const cropDx = wdt * (cropX0 - 0.5);
    const tilt = dir * (0.03 + 0.09 * Math.min(1, blend)) + dir * lunge * 0.17;
    const squash = 1 + Math.sin(phase * 2) * 0.02 * blend;
    ctx.save();
    ctx.translate(u.x + dir * lunge * hgt * 0.08, hipY + hgt * 0.13);
    ctx.rotate(tilt);
    ctx.scale(dir * spr.face, squash);
    if (!u.isHero) ctx.filter = 'brightness(0.9) saturate(0.95)';
    const srcH = spr.img.height * cropFrac;
    ctx.drawImage(spr.img, cropX0 * spr.img.width, 0, (cropX1 - cropX0) * spr.img.width, srcH, cropDx, -torsoH, cropW, torsoH);
    ctx.filter = 'none';
    if (u.flash > 0) {
      ctx.globalAlpha *= clamp(u.flash / 0.16, 0, 1) * 0.92;
      ctx.drawImage(spr.flash, cropX0 * spr.flash.width, 0, (cropX1 - cropX0) * spr.flash.width, spr.flash.height * cropFrac, cropDx, -torsoH, cropW, torsoH);
    }
    ctx.restore();
    ctx.globalAlpha = hidden ? 0 : (u.team === allyTeam && u.isHero && inBush(u) ? 0.55 : 1);
  }

  /* shield rides the back hand but renders in front of the torso */
  if (weaponKindOf(u) === 'shield') drawWeapon(ctx, u, backHand[0], backHand[1], backArmAngle, hgt, t, true);
  /* front leg + front arm (in front of torso), weapon locked to the front hand */
  drawLimb(ctx, frontLeg, limbW, col, false);
  const frontFoot = frontLeg[2];
  ctx.fillStyle = '#0d1117';
  ctx.beginPath(); ctx.ellipse(frontFoot[0] + dir * hgt * 0.035, frontFoot[1], hgt * 0.07, hgt * 0.032, 0, 0, 7); ctx.fill();
  const backFoot = backLeg[2];
  ctx.beginPath(); ctx.ellipse(backFoot[0] + dir * hgt * 0.035, backFoot[1], hgt * 0.07, hgt * 0.032, 0, 0, 7); ctx.fill();
  drawLimb(ctx, frontArm, limbW * 0.92, col, false);
  drawWeapon(ctx, u, frontHand[0], frontHand[1], frontArmAngle, hgt, t, false);

  if (u.shield > 0) {
    ctx.strokeStyle = 'rgba(140,235,255,0.85)'; ctx.fillStyle = 'rgba(120,220,255,0.13)'; ctx.lineWidth = 2.6;
    ctx.shadowColor = '#7ce7ff'; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.arc(u.x, py - hgt * 0.5, hgt * 0.58, 0, 7); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
  }
  /* Q นักบุญลิควิด ป้ายลบคำผิด: คราบลิควิดขาวป้ายค้างบนตัวเหยื่อ
     ตลอดเวลาที่ติด Blind (ป้ายทับลำตัว/หัว เห็นชัดบนพื้นครีม) */
  if ((u.blindT ?? 0) > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.strokeStyle = 'rgba(30,30,30,0.35)'; ctx.lineWidth = 1.6;
    const blotches: [number, number, number, number][] = [
      [0, -0.62, 0.16, 0.11], [-0.1, -0.45, 0.13, 0.09], [0.09, -0.34, 0.11, 0.08], [0.02, -0.78, 0.09, 0.06],
    ];
    for (const [ox, oy, rx, ry] of blotches) {
      ctx.beginPath(); ctx.ellipse(u.x + ox * hgt, py + oy * hgt, rx * hgt, ry * hgt, 0.3, 0, 7); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.ellipse(u.x + 0.05 * hgt, py - 0.2 * hgt, 0.05 * hgt, 0.1 * hgt, 0.15, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (!hidden) drawHpBar(ctx, u, u.isHero ? 78 : 46, py - hgt - (u.isHero ? 30 : 18));
}

function drawTower(ctx: CanvasRenderingContext2D, u: Unit, effH: number, t: number, shielded: boolean, camY: number) {
  const col = TEAM_COLOR[u.team];
  const py = projY(effH, u.y, camY);
  const big = u.kind === 'base';
  const s = (big ? 1.95 : 1.5) * depthScale(u.y);
  if (!u.dead) {
    const rg = ctx.createRadialGradient(u.x, py + 8, 4, u.x, py + 8, 128 * s * 0.72);
    rg.addColorStop(0, u.team === 'blue' ? 'rgba(56,182,255,0.45)' : 'rgba(255,71,87,0.45)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.ellipse(u.x, py + 8, 128 * s * 0.72, 32 * s * 0.72, 0, 0, 7); ctx.fill();
  }
  ctx.save(); ctx.translate(u.x, py); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(4,26,12,0.42)';
  ctx.beginPath(); ctx.ellipse(3, 9, 62, 16, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = col; ctx.globalAlpha = 0.5 + Math.sin(t * 3) * 0.22; ctx.lineWidth = 3;
  ctx.shadowColor = col; ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.ellipse(0, 7, 60, 18, 0, 0, 7); ctx.stroke();
  ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  if (u.dead) {
    ctx.fillStyle = '#454b54';
    ctx.beginPath(); ctx.moveTo(-44, 8); ctx.lineTo(-22, -30); ctx.lineTo(0, -14); ctx.lineTo(24, -38); ctx.lineTo(44, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5b646f';
    ctx.beginPath(); ctx.moveTo(-22, -30); ctx.lineTo(0, -14); ctx.lineTo(-8, 8); ctx.lineTo(-30, 8); ctx.closePath(); ctx.fill();
    ctx.restore();
    return;
  }
  for (const [w, y, hgt, c1, c2] of [[104, -6, 16, '#6b7681', '#454e58'], [86, -20, 15, '#7d8792', '#525c66']] as const) {
    const g1 = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    g1.addColorStop(0, c2); g1.addColorStop(0.5, c1); g1.addColorStop(1, c2);
    ctx.fillStyle = g1;
    ctx.beginPath(); ctx.roundRect(-w / 2, y - hgt, w, hgt + 8, 5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(-w / 2, y - hgt, w, 3.5);
  }
  const body = ctx.createLinearGradient(-42, 0, 42, 0);
  body.addColorStop(0, '#4c565f'); body.addColorStop(0.42, '#93a0ac'); body.addColorStop(0.62, '#7d8894'); body.addColorStop(1, '#3f4852');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.moveTo(-42, -30); ctx.lineTo(-29, -118); ctx.lineTo(29, -118); ctx.lineTo(42, -30); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(22,28,36,0.45)'; ctx.lineWidth = 2.2;
  for (const yy of [-52, -74, -96]) {
    const half = 42 - ((-yy - 30) / 88) * 13;
    ctx.beginPath(); ctx.moveTo(-half, yy); ctx.lineTo(half, yy); ctx.stroke();
  }
  ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 16;
  ctx.beginPath(); ctx.roundRect(-3.5, -104, 7, 46, 3.5); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#39424c'; ctx.fillRect(-37, -132, 74, 16);
  ctx.fillStyle = '#57626e';
  for (let i = -3; i <= 3; i++) ctx.fillRect(i * 11 - 4, -142, 8, 12);
  const charge = clamp(1 - Math.max(0, u.atkTimer) * u.atkSpeed, 0, 1);
  const bob = Math.sin(t * 2 + u.id) * 5;
  ctx.save(); ctx.translate(0, -182 + bob);
  ctx.shadowColor = col; ctx.shadowBlur = 26 + charge * 34;
  const cg = ctx.createLinearGradient(0, -56, 0, 46);
  cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.35, col); cg.addColorStop(1, u.team === 'blue' ? '#0b4f8a' : '#8a0b1e');
  ctx.fillStyle = u.flash > 0 ? '#ffffff' : cg;
  ctx.beginPath(); ctx.moveTo(0, -58); ctx.lineTo(27, -9); ctx.lineTo(14, 46); ctx.lineTo(-14, 46); ctx.lineTo(-27, -9); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath(); ctx.moveTo(0, -58); ctx.lineTo(27, -9); ctx.lineTo(2, 7); ctx.closePath(); ctx.fill();
  ctx.restore();
  for (let i = 0; i < 3; i++) {
    const a = t * 1.7 + (i * Math.PI * 2) / 3;
    ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 13;
    ctx.save(); ctx.translate(Math.cos(a) * 48, -168 + Math.sin(a) * 15); ctx.rotate(a);
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(6.5, 0); ctx.lineTo(0, 12); ctx.lineTo(-6.5, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.shadowBlur = 0;
  const flagDir = u.team === 'blue' ? 1 : -1;
  ctx.strokeStyle = '#2c333c'; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(flagDir * 33, -126); ctx.lineTo(flagDir * 33, -196); ctx.stroke();
  const wave = Math.sin(t * 5 + u.id) * 4.5;
  ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 15;
  ctx.beginPath();
  ctx.moveTo(flagDir * 33, -196);
  ctx.quadraticCurveTo(flagDir * 56, -192 + wave, flagDir * 74, -181 + wave * 1.6);
  ctx.quadraticCurveTo(flagDir * 54, -174 + wave, flagDir * 33, -168);
  ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
  if (big && shielded) {
    ctx.strokeStyle = 'rgba(165,240,255,0.75)'; ctx.fillStyle = 'rgba(120,220,255,0.10)'; ctx.lineWidth = 3;
    ctx.shadowColor = '#7ce7ff'; ctx.shadowBlur = 22;
    ctx.beginPath(); ctx.arc(0, -110, 108 + Math.sin(t * 2.4) * 5, 0, 7); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
  drawHpBar(ctx, u, big ? 140 : 112, py - (big ? 340 : 262) * depthScale(u.y));
}

/* ============================== backdrop & frame ============================== */
function drawBackdrop(ctx: CanvasRenderingContext2D, g: G, w: number, h: number, t: number) {
  const horizon = h * 0.15;
  const sky = ctx.createLinearGradient(0, 0, w * 0.4, horizon * 2.4);
  sky.addColorStop(0, '#2b4a8f'); sky.addColorStop(0.45, '#7a6bb5');
  sky.addColorStop(0.78, '#f2a65a'); sky.addColorStop(1, '#ffd9a0');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, horizon + 2);
  const sunX = w * 0.52 - (g.camX - WORLD_W / 2) * 0.04, sunY = horizon * 0.94;
  const sg = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, h * 0.55);
  sg.addColorStop(0, 'rgba(255,240,190,0.95)'); sg.addColorStop(0.18, 'rgba(255,190,90,0.5)'); sg.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = sg; ctx.fillRect(0, 0, w, horizon + h * 0.3);
  ctx.fillStyle = '#fff3c4'; ctx.shadowColor = '#ffb703'; ctx.shadowBlur = 44;
  ctx.beginPath(); ctx.arc(sunX, sunY, Math.max(15, h * 0.042), 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  for (let i = 0; i < 9; i++) {
    const cx = (((i * 337 + t * (6 + i)) - g.camX * 0.1) % (w + 320) + w + 320) % (w + 320) - 160;
    const cy = 12 + (i % 4) * horizon * 0.2, cs = 0.7 + (i % 3) * 0.45;
    ctx.fillStyle = i % 2 ? 'rgba(255,205,170,0.72)' : 'rgba(232,227,255,0.68)';
    for (const [ox, oy, r] of [[0, 0, 26], [24, 4, 19], [-25, 5, 18], [8, -9, 17]] as const) {
      ctx.beginPath(); ctx.ellipse(cx + ox * cs, cy + oy * cs, r * cs * 1.5, r * cs * 0.55, 0, 0, 7); ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(56,70,118,0.88)';
  ctx.beginPath(); ctx.moveTo(0, horizon + 2);
  for (let x = 0; x <= w; x += 36) {
    const wx = x + g.camX * 0.15;
    ctx.lineTo(x, horizon - 16 - Math.abs(Math.sin(wx * 0.004)) * horizon * 0.72 - Math.sin(wx * 0.017) * 7);
  }
  ctx.lineTo(w, horizon + 2); ctx.closePath(); ctx.fill();
  for (const [fx, fy, fs] of [[0.15, 0.36, 1], [0.87, 0.28, 0.8], [0.38, 0.15, 0.55]] as const) {
    ctx.save();
    ctx.translate(w * fx - (g.camX - WORLD_W / 2) * 0.08, horizon * fy + Math.sin(t * 0.7 + fx * 9) * 5);
    ctx.scale(fs, fs);
    ctx.fillStyle = '#4a5a86';
    ctx.beginPath(); ctx.moveTo(-52, 0); ctx.lineTo(52, 0); ctx.lineTo(14, 40); ctx.lineTo(-6, 54); ctx.lineTo(-30, 30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3f9e57'; ctx.beginPath(); ctx.ellipse(0, -2, 54, 13, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#166534';
    for (const px of [-30, -6, 22]) { ctx.beginPath(); ctx.moveTo(px - 11, -6); ctx.lineTo(px + 11, -6); ctx.lineTo(px, -38); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
}

let overlayCache: { w: number; h: number; c: HTMLCanvasElement } | null = null;
function getOverlay(w: number, h: number): HTMLCanvasElement {
  if (overlayCache && overlayCache.w === w && overlayCache.h === h) return overlayCache.c;
  const c = document.createElement('canvas'); c.width = Math.max(2, w); c.height = Math.max(2, h);
  const ctx = c.getContext('2d')!;
  const grade = ctx.createLinearGradient(0, 0, w, 0);
  grade.addColorStop(0, 'rgba(30,110,255,0.14)'); grade.addColorStop(0.5, 'rgba(255,190,90,0.05)');
  grade.addColorStop(1, 'rgba(255,60,30,0.16)');
  ctx.fillStyle = grade; ctx.fillRect(0, 0, w, h);
  const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.46, w / 2, h / 2, Math.max(w, h) * 0.8);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,14,10,0.4)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
  overlayCache = { w, h, c };
  return c;
}

function drawGame(ctx: CanvasRenderingContext2D, g: G, w: number, h: number, t: number) {
  const zoom = g.zoom;
  const effH = h / zoom;
  const P = (y: number) => projY(effH, y, g.camY);
  const E = (y: number) => projY(effH, y, g.camY) - 70 * depthScale(y);
  const shakeX = g.shake > 0 ? (Math.random() - 0.5) * g.shake : 0;
  const shakeY = g.shake > 0 ? (Math.random() - 0.5) * g.shake : 0;
  drawBackdrop(ctx, g, w, h, t);
  ctx.save();
  ctx.scale(zoom, zoom);
  ctx.translate(w / (2 * zoom) - g.camX + shakeX, shakeY);
  const viewL = g.camX - w / (2 * zoom) - 180, viewR = g.camX + w / (2 * zoom) + 180;
  const gx0 = clamp(viewL, 0, WORLD_W), gx1 = clamp(viewR, 0, WORLD_W);
  if (gx1 > gx0) ctx.drawImage(getGround(), gx0 / 2, 0, (gx1 - gx0) / 2, WORLD_H / 2, gx0, P(0), gx1 - gx0, WORLD_H * projK(effH));
  /* river sparkles */
  ctx.lineCap = 'round';
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, ay] = RIVER[i], [bx, by] = RIVER[i + 1];
    if (Math.max(ax, bx) < viewL || Math.min(ax, bx) > viewR) continue;
    const segLen = dist(ax, ay, bx, by);
    const ang = Math.atan2(by - ay, bx - ax);
    for (let s = 0; s < segLen; s += 76) {
      const flow = (s + t * 84 + i * 31) % segLen;
      const fx = ax + Math.cos(ang) * flow, fy = ay + Math.sin(ang) * flow;
      const wob = Math.sin(flow * 0.035 + t * 2.2) * 52;
      const ox = fx + Math.cos(ang + Math.PI / 2) * wob;
      const oy = fy + Math.sin(ang + Math.PI / 2) * wob;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.6 + flow * 0.08));
      ctx.strokeStyle = `rgba(210,245,255,${0.5 * tw})`;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(ox - Math.cos(ang) * 17, P(oy) - Math.sin(ang) * 8);
      ctx.lineTo(ox + Math.cos(ang) * 17, P(oy) + Math.sin(ang) * 8);
      ctx.stroke();
    }
  }
  for (const d of g.decals) {
    const alpha = clamp(1 - d.life / d.maxLife, 0, 1);
    ctx.globalAlpha = alpha * 0.75;
    ctx.fillStyle = d.lava ? '#2c1a12' : '#173d33';
    ctx.beginPath(); ctx.ellipse(d.x, P(d.y), d.r, d.r * 0.38, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = d.lava ? '#ff7b00' : '#38b6ff';
    ctx.lineWidth = 3; ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 12;
    const rng = mulberry(Math.floor(d.seed * 1000) + 5);
    for (let i = 0; i < 7; i++) {
      const a = rng() * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(d.x, P(d.y));
      let cx = d.x, cy = P(d.y);
      for (let k = 0; k < 3; k++) {
        cx += Math.cos(a + (rng() - 0.5) * 0.9) * d.r * 0.34;
        cy += Math.sin(a + (rng() - 0.5) * 0.9) * d.r * 0.13;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  }
  const p = playerOf(g);
  if (g.hasMove && !p.dead) {
    ctx.strokeStyle = '#3ddc84'; ctx.lineWidth = 3;
    const r = 16 + Math.sin(t * 8) * 3.5;
    ctx.beginPath(); ctx.ellipse(g.moveTx, P(g.moveTy), r, r * 0.42, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = '#3ddc84'; ctx.beginPath(); ctx.arc(g.moveTx, P(g.moveTy), 3.4, 0, 7); ctx.fill();
  }
  if (g.attackTarget >= 0) {
    const tgt = byId(g, g.attackTarget);
    if (tgt && !tgt.dead) {
      ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 3; ctx.setLineDash([8, 7]); ctx.lineDashOffset = -t * 34;
      ctx.beginPath(); ctx.ellipse(tgt.x, P(tgt.y) + 3, tgt.radius + 20, (tgt.radius + 20) * 0.4, 0, 0, 7); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const u of g.units) {
    if (isStructure(u) && u.team === 'red' && !u.dead && !p.dead && dist(p.x, p.y, u.x, u.y) < u.range + 170) {
      ctx.strokeStyle = 'rgba(255,71,87,0.42)'; ctx.fillStyle = 'rgba(255,71,87,0.06)'; ctx.lineWidth = 2.4; ctx.setLineDash([11, 10]);
      ctx.beginPath(); ctx.ellipse(u.x, P(u.y), u.range, u.range * 0.34, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  for (const r of g.rings) {
    ctx.globalAlpha = 1 - r.life / 0.55;
    ctx.strokeStyle = r.color; ctx.lineWidth = 7; ctx.shadowColor = r.color; ctx.shadowBlur = 20;
    ctx.beginPath(); ctx.ellipse(r.x, P(r.y), r.r, r.r * 0.38, 0, 0, 7); ctx.stroke();
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  }
  type DrawItem = { y: number; run: () => void };
  const items: DrawItem[] = [];
  for (const d of DECOR) {
    if (d.x < viewL || d.x > viewR) continue;
    const py = P(d.y);
    if (py < -240 || py > effH + 90) continue;
    /* Y-sorting puts this piece in front of anything with a smaller y;
       if it would cover a unit/tower behind it, fade it so nothing is hidden */
    const covering = g.units.some(u => !u.dead && u.y < d.y && d.y - u.y < (isStructure(u) ? 400 : 240)
      && Math.abs(u.x - d.x) < (isStructure(u) ? 150 : 105));
    const alpha = covering ? 0.3 : 1;
    items.push({ y: d.y, run: () => { ctx.globalAlpha = alpha; drawDecor(ctx, d, py, t); ctx.globalAlpha = 1; } });
  }
  const redShield = baseShielded(g, 'red'), blueShield = baseShielded(g, 'blue');
  for (const u of g.units) {
    if (u.x < viewL - 120 || u.x > viewR + 120) continue;
    if (isStructure(u)) items.push({ y: u.y, run: () => drawTower(ctx, u, effH, t, u.team === 'red' ? redShield : blueShield, g.camY) });
    else if (!u.dead) {
      const hidden = hiddenFromBlue(g, u);
      items.push({ y: u.y, run: () => drawSpriteUnit(ctx, u, effH, t, hidden, g.camY, p.team) });
    }
  }
  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.run();
  /* hiding bushes over units, but translucent whenever a visible unit is
     inside/behind one so nobody is ever fully covered */
  for (const b of BUSHES) {
    if (b.x < viewL || b.x > viewR) continue;
    const py = P(b.y);
    const occupied = g.units.some(u => !u.dead && !isStructure(u) && !hiddenFromBlue(g, u)
      && dist(u.x, u.y, b.x, b.y) < b.r + 30);
    ctx.globalAlpha = occupied ? 0.42 : 0.9;
    const rng = mulberry(Math.floor(b.x + b.y));
    for (let i = 0; i < 16; i++) {
      const ox = (rng() - 0.5) * b.r * 1.7, oy = (rng() - 0.5) * b.r * 0.55;
      const r = 30 + rng() * 34;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(38,84,56,0.88)' : i % 3 === 1 ? 'rgba(32,72,48,0.88)' : 'rgba(52,104,68,0.85)';
      ctx.beginPath(); ctx.arc(b.x + ox, py + oy - 14, r, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(175,210,180,0.35)';
    for (let i = 0; i < 10; i++) {
      ctx.beginPath(); ctx.arc(b.x + (rng() - 0.5) * b.r * 1.6, py - 26 + (rng() - 0.5) * 30, 3, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  for (const b of g.beams) {
    const alpha = 1 - b.life / b.maxLife;
    ctx.globalAlpha = alpha; ctx.lineCap = 'round';
    ctx.strokeStyle = b.color; ctx.lineWidth = b.width + 8; ctx.shadowColor = b.color; ctx.shadowBlur = 24;
    ctx.beginPath(); ctx.moveTo(b.x1, E(b.y1)); ctx.lineTo(b.x2, E(b.y2)); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(b.x1, E(b.y1)); ctx.lineTo(b.x2, E(b.y2)); ctx.stroke();
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  }
  for (const pr of g.projs) {
    ctx.save(); ctx.translate(pr.x, E(pr.y)); ctx.rotate(Math.atan2(pr.vy * 0.4, pr.vx));
    ctx.shadowColor = pr.color; ctx.shadowBlur = 18;
    if (pr.kind === 'arrow' || pr.kind === 'dagger') {
      ctx.strokeStyle = '#e8d9b0'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(-17, 0); ctx.lineTo(14, 0); ctx.stroke();
      ctx.fillStyle = pr.kind === 'dagger' ? pr.color : '#ffffff';
      ctx.beginPath(); ctx.moveTo(14, -5); ctx.lineTo(26, 0); ctx.lineTo(14, 5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = pr.team === 'blue' ? '#38b6ff' : '#ff4757';
      ctx.beginPath(); ctx.moveTo(-17, 0); ctx.lineTo(-24, -6); ctx.lineTo(-21, 0); ctx.lineTo(-24, 6); ctx.closePath(); ctx.fill();
    } else if (pr.kind === 'wave') {
      ctx.strokeStyle = pr.color; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, 34, -1.05, 1.05); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(0, 0, 27, -0.95, 0.95); ctx.stroke();
    } else {
      const r = pr.kind === 'fireball' ? 18 : 12;
      const pg = ctx.createRadialGradient(-3, -3, 1, 0, 0, r);
      pg.addColorStop(0, '#fff7c2'); pg.addColorStop(0.45, pr.color); pg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
  for (const pt of g.parts) {
    ctx.globalAlpha = 1 - pt.life / pt.maxLife;
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, E(pt.y), pt.size, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const ft of g.texts) {
    ctx.globalAlpha = 1 - Math.max(0, ft.life - 0.6) / 0.5;
    ctx.font = `800 ${ft.size}px Kanit, sans-serif`;
    ctx.lineWidth = 4.5; ctx.strokeStyle = 'rgba(0,0,0,0.68)';
    ctx.strokeText(ft.text, ft.x, E(ft.y) - 44);
    ctx.fillStyle = ft.color; ctx.fillText(ft.text, ft.x, E(ft.y) - 44);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  ctx.drawImage(getOverlay(w, h), 0, 0, w, h);
  for (let i = 0; i < 36; i++) {
    const mx = ((i * 197.3 + Math.sin(t * 0.6 + i) * 26) % w + w) % w;
    const my = ((i * 131.7 - t * (9 + (i % 5) * 3)) % h + h) % h;
    ctx.globalAlpha = 0.2 + 0.4 * Math.abs(Math.sin(t * 1.7 + i * 1.3));
    ctx.fillStyle = mx < w / 2 ? '#aee9ff' : '#ffd9a0';
    ctx.beginPath(); ctx.arc(mx, my, 1.6 + (i % 3), 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (p.dead) { ctx.fillStyle = 'rgba(60,0,10,0.28)'; ctx.fillRect(0, 0, w, h); }
}

function drawMinimap(ctx: CanvasRenderingContext2D, g: G, w: number, h: number) {
  const sx = w / WORLD_W, sy = h / WORLD_H;
  ctx.fillStyle = '#173d24'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(43,159,216,0.85)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(RIVER[0][0] * sx, RIVER[0][1] * sy);
  for (let i = 1; i < RIVER.length; i++) ctx.lineTo(RIVER[i][0] * sx, RIVER[i][1] * sy);
  ctx.stroke();
  ctx.strokeStyle = '#8b96a3'; ctx.lineWidth = 4.5; ctx.lineJoin = 'round';
  for (const lane of LANES) {
    ctx.beginPath(); ctx.moveTo(lane[0][0] * sx, lane[0][1] * sy);
    for (let i = 1; i < lane.length; i++) ctx.lineTo(lane[i][0] * sx, lane[i][1] * sy);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(39,168,85,0.8)';
  for (const b of BUSHES) { ctx.beginPath(); ctx.arc(b.x * sx, b.y * sy, 4, 0, 7); ctx.fill(); }
  for (const u of g.units) {
    if (u.dead) continue;
    if (hiddenFromBlue(g, u)) continue;
    const x = u.x * sx, y = u.y * sy;
    if (isStructure(u)) {
      ctx.fillStyle = TEAM_COLOR[u.team];
      const s2 = u.kind === 'base' ? 6 : 4;
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.fillRect(-s2, -s2, s2 * 2, s2 * 2); ctx.restore();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.strokeRect(x - s2, y - s2, s2 * 2, s2 * 2);
    } else if (u.isHero) {
      ctx.fillStyle = TEAM_COLOR[u.team];
      ctx.strokeStyle = u.isPlayer ? '#ffe45e' : '#fff'; ctx.lineWidth = u.isPlayer ? 2.4 : 1.3;
      ctx.beginPath(); ctx.arc(x, y, u.isPlayer ? 5.5 : 4.2, 0, 7); ctx.fill(); ctx.stroke();
    } else if (u.kind === 'boss') {
      /* minimap: INKLORD = big dark-purple dot, CRAYLORD = big rainbow dot */
      if (u.bossKind === 'inklord') {
        ctx.fillStyle = '#1a1a1a'; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill();
        ctx.strokeStyle = '#7a4ba8'; ctx.lineWidth = 2.4; ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x - 2, y - 1, 1.4, 0, 7); ctx.arc(x + 2, y - 1, 1.4, 0, 7); ctx.fill();
      } else {
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = SK_RAINBOW[i];
          ctx.beginPath(); ctx.moveTo(x, y);
          ctx.arc(x, y, 7, (i / 6) * Math.PI * 2, ((i + 1) / 6) * Math.PI * 2); ctx.closePath(); ctx.fill();
        }
        ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.stroke();
      }
    } else if (u.kind === 'jungle') {
      /* minimap: small dot in each sketch creep's own colour */
      const jc: Record<string, string> = { inklslime: '#4b2a6b', pencilwolf: '#e8a100', papergolem: '#fbf7ea', erasercrab: '#f28ba8' };
      ctx.fillStyle = jc[u.spr] || '#c77dff';
      ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 7); ctx.fill();
      ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 1; ctx.stroke();
    } else {
      ctx.fillStyle = TEAM_COLOR[u.team]; ctx.globalAlpha = 0.8;
      ctx.beginPath(); ctx.arc(x, y, 1.9, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    }
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.4;
  const vw = (g.viewW / g.zoom) * sx, vh = (CAM_HALF_H_TOP + CAM_HALF_H_BOT) * sy;
  ctx.strokeRect(clamp(g.camX * sx - vw / 2, 0, Math.max(0, w - vw)), clamp(g.camY * sy - vh / 2, 0, Math.max(0, h - vh)), Math.min(vw, w), Math.min(vh, h));
}

/* ============================== isometric pixel-art renderer ==============================
   Rendering only: gameplay still runs in the original world coordinates.
   World -> screen uses the 2:1 dimetric projection
     isoX = (x - y),  isoY = (x + y) / 2
   scaled by ISO_S * zoom, camera centred on the player. Everything is
   drawn with fillRect pixel blocks on a logical low-resolution canvas
   (see the render loop) with imageSmoothingEnabled = false, and entities
   are depth-sorted by isoY (x + y) so units pass in front of / behind
   towers and trees. Walk cycle, bobbing, arm swing and hand-anchored
   weapons reuse the exact same animation state as before. */
const ISO_S = 0.62;
const ISO_CY = 0.57;
/* extra headroom when the camera is up in the top lane: the player sits
   lower on screen so tower crystals / flags / HP bars / names fit */
function isoCenterY(g: G) {
  return ISO_CY + clamp((1500 - g.camY) / 1500, 0, 1) * 0.09;
}
const entityScale = (g: G) => 0.34 + 0.66 * g.zoom;
const PG = 2; /* HD pixel block grid, in CSS px (1px on the ~960x540 logical canvas: half the old size) */
const OUTLINE = '#16100b'; /* 1px dark-brown outline so units/towers/trees pop off the ground */
const snapPx = (v: number) => Math.round(v / PG) * PG;
function hash2(a: number, b: number) {
  let n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
function pxRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(snapPx(x), snapPx(y), Math.max(PG, snapPx(w)), Math.max(PG, snapPx(h)));
}
function pxLine(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, w: number, color: string) {
  const steps = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / (PG * 0.85)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pxRect(ctx, x1 + (x2 - x1) * t - w / 2, y1 + (y2 - y1) * t - w / 2, w, w, color);
  }
}
function pxDiamond(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  for (let y = -h / 2; y < h / 2; y += PG) {
    const half = (w / 2) * (1 - Math.abs(y + PG / 2) / (h / 2));
    if (half < 1) continue;
    ctx.fillRect(snapPx(cx - half), snapPx(cy + y), Math.max(PG, snapPx(half * 2)), PG);
  }
}
function pxEllipse(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, color: string) {
  ctx.fillStyle = color;
  for (let y = -ry; y < ry; y += PG) {
    const f = 1 - Math.pow((y + PG / 2) / ry, 2);
    if (f <= 0) continue;
    const half = rx * Math.sqrt(f);
    ctx.fillRect(snapPx(cx - half), snapPx(cy + y), Math.max(PG, snapPx(half * 2)), PG);
  }
}
function pxEllipseOutline(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, color: string, size = PG) {
  const steps = Math.max(10, Math.floor((rx + ry) / PG));
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    pxRect(ctx, cx + Math.cos(a) * rx - size / 2, cy + Math.sin(a) * ry - size / 2, size, size, color);
  }
}
function worldToScreenIso(g: G, x: number, y: number): [number, number] {
  const S = ISO_S * g.zoom;
  return [
    g.viewW / 2 + ((x - y) - (g.camX - g.camY)) * S,
    g.viewH * isoCenterY(g) + ((x + y) / 2 - (g.camX + g.camY) / 2) * S,
  ];
}
function screenToWorldIso(g: G, sx: number, sy: number): [number, number] {
  const S = ISO_S * g.zoom;
  const dIsoX = (sx - g.viewW / 2) / S;
  const dIsoY = (sy - g.viewH * isoCenterY(g)) / S;
  return [g.camX + dIsoY + dIsoX / 2, g.camY + dIsoY - dIsoX / 2];
}

function drawPixelHpBar(ctx: CanvasRenderingContext2D, u: Unit, cx: number, topY: number, w: number) {
  const x = cx - w / 2;
  pxRect(ctx, x - 4, topY - 4, w + 8, u.isHero ? 22 : 14, 'rgba(4,12,8,0.72)');
  pxRect(ctx, x, topY, w, 7, 'rgba(255,255,255,0.18)');
  const frac = clamp(u.hp / u.maxHp, 0, 1);
  pxRect(ctx, x, topY, Math.max(frac > 0 ? PG : 0, w * frac), 7,
    u.team === 'blue' ? '#3ddc84' : u.team === 'red' ? '#ff5d73' : '#c77dff');
  if (u.shield > 0) pxRect(ctx, x, topY, w * clamp(u.shield / u.maxHp, 0, 1), 3, '#a5f0ff');
  if (u.isHero) {
    pxRect(ctx, x, topY + 9, w, 5, 'rgba(255,255,255,0.15)');
    pxRect(ctx, x, topY + 9, w * clamp(u.mp / u.maxMp, 0, 1), 5, '#3a86ff');
    pxRect(ctx, x - 24, topY - 2, 18, 18, '#0b1c2c');
    pxRect(ctx, x - 24, topY - 2, 18, 3, TEAM_COLOR[u.team]);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px "Noto Sans Thai", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(u.level), x - 15, topY + 8);
    ctx.font = '700 12px "Noto Sans Thai", sans-serif';
    const label = heroLabel(u);
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.strokeText(label, cx, topY - 15, 150);
    ctx.fillStyle = u.isPlayer ? '#ffe45e' : '#ffffff';
    ctx.fillText(label, cx, topY - 15, 150);
  }
  /* ชื่อป้อมซ่อนสนิท: วาดเฉพาะหลอดเลือดป้อม ไม่วาดชื่อป้อมเหนือหัวอีก */
  if (u.grievousT > 0) {
    ctx.fillStyle = '#ff9e00'; ctx.font = 'bold 12px Kanit, sans-serif';
    ctx.textAlign = 'left'; ctx.fillText('ตัดฮีล', x + w + 8, topY + 4);
  }
  if (u.isHero && u.recallT > 0) {
    const prog = 1 - clamp(u.recallT / RECALL_TIME, 0, 1);
    ctx.fillStyle = 'rgba(4,12,8,0.72)';
    pxRect(ctx, x - 4, topY - 26, w + 8, 16, 'rgba(4,12,8,0.72)');
    pxRect(ctx, x, topY - 22, w * prog, 8, '#7ce7ff');
    ctx.fillStyle = '#7ce7ff'; ctx.font = 'bold 12px "Noto Sans Thai", sans-serif';
    ctx.textAlign = 'center'; ctx.fillText(`Recall ${Math.ceil(u.recallT)}`, cx, topY - 32);
  }
}

function drawPixelWeapon(ctx: CanvasRenderingContext2D, u: Unit, hand: [number, number], ang: number,
  hgt: number, t: number, back: boolean, dir: number, col: string, accent: string) {
  const kind = weaponKindOf(u);
  if (back && kind !== 'dagger' && kind !== 'shield') return;
  if (!back && kind === 'shield') return;
  const s = hgt * (u.isHero ? 1 : 0.84) * (back && kind === 'dagger' ? 0.88 : 1);
  const fx = Math.cos(ang), fy = Math.sin(ang);
  const pxn = -fy, pyn = fx;
  const at = (along: number, side = 0): [number, number] =>
    [hand[0] + fx * along * s + pxn * side * s, hand[1] + fy * along * s + pyn * side * s];
  if (kind === 'sword' || kind === 'dagger') {
    const len = kind === 'sword' ? 0.54 : 0.36;
    const g0 = at(-0.13), g1 = at(0.02);
    pxLine(ctx, g0[0], g0[1], g1[0], g1[1], 0.05 * s, '#241a12');
    const q0 = at(0.02, -0.09), q1 = at(0.02, 0.09);
    pxLine(ctx, q0[0], q0[1], q1[0], q1[1], 0.04 * s, '#3a3f47');
    const n = 13;
    for (let i = 0; i < n; i++) {
      const f = i / n;
      const p = at(0.04 + f * len);
      const wdt = (kind === 'sword' ? 0.085 : 0.07) * s * (1 - f * 0.75);
      pxRect(ctx, p[0] - wdt / 2 - 2, p[1] - wdt / 2 - 2, wdt + 4, wdt + 4, OUTLINE);
      pxRect(ctx, p[0] - wdt / 2, p[1] - wdt / 2, wdt, wdt, col);
      pxRect(ctx, p[0] - wdt / 2, p[1] - wdt / 2, wdt, Math.max(2, wdt * 0.34), 'rgba(255,255,255,0.75)');
      pxRect(ctx, p[0] - wdt / 4, p[1] - wdt / 4, wdt / 2, wdt / 2, '#ffffff');
    }
  } else if (kind === 'hammer') {
    const g0 = at(-0.16), g1 = at(0.4);
    pxLine(ctx, g0[0], g0[1], g1[0], g1[1], 0.055 * s, '#241a12');
    const c = at(0.44);
    pxLine(ctx, c[0] + pxn * -0.19 * s, c[1] + pyn * -0.19 * s, c[0] + pxn * 0.19 * s, c[1] + pyn * 0.19 * s, 0.23 * s, OUTLINE);
    pxLine(ctx, c[0] + pxn * -0.18 * s, c[1] + pyn * -0.18 * s, c[0] + pxn * 0.18 * s, c[1] + pyn * 0.18 * s, 0.19 * s, '#39424c');
    pxLine(ctx, c[0] + pxn * -0.18 * s, c[1] + pyn * -0.18 * s, c[0] + pxn * 0.18 * s, c[1] + pyn * 0.18 * s, 0.11 * s, '#6b7681');
    pxLine(ctx, c[0] + pxn * -0.18 * s, c[1] + pyn * -0.18 * s, c[0] + pxn * -0.05 * s, c[1] + pyn * -0.05 * s, 0.11 * s, '#9aa5b1');
    for (const off of [-0.11, -0.03, 0.06, 0.13]) {
      pxRect(ctx, c[0] + pxn * off * s - 3, c[1] + pyn * off * s - 3, 6, 6, '#ff7b00');
    }
    pxDiamond(ctx, c[0], c[1], 0.13 * s, 0.13 * s, '#ffb703');
  } else if (kind === 'bow') {
    const ends: [number, number][] = [];
    for (let i = -4; i <= 4; i++) {
      const f = i / 4;
      const p = at(0.13 * (1 - f * f), f * 0.37);
      if (i === -4 || i === 4) ends.push(p);
      pxRect(ctx, p[0] - 0.035 * s, p[1] - 0.035 * s, 0.07 * s, 0.07 * s, i % 2 ? '#4a2f1a' : accent);
    }
    const pull = at(-0.05);
    pxLine(ctx, ends[0][0], ends[0][1], pull[0], pull[1], 3, 'rgba(255,255,255,0.9)');
    pxLine(ctx, pull[0], pull[1], ends[1][0], ends[1][1], 3, 'rgba(255,255,255,0.9)');
    const a0 = at(-0.08), a1 = at(0.36);
    pxLine(ctx, a0[0], a0[1], a1[0], a1[1], 0.035 * s, '#e8d9b0');
    pxDiamond(ctx, a1[0], a1[1], 0.1 * s, 0.1 * s, '#ffffff');
    pxRect(ctx, a0[0] - 0.04 * s, a0[1] - 0.04 * s, 0.08 * s, 0.08 * s, col);
  } else if (kind === 'staff' || kind === 'fireStaff') {
    const fire = kind === 'fireStaff';
    const glow = fire ? '#ff7b00' : accent;
    const g0 = at(-0.34), g1 = at(0.42);
    pxLine(ctx, g0[0], g0[1], g1[0], g1[1], 0.05 * s, '#2c2118');
    const c = at(0.52);
    ctx.globalAlpha *= 0.35;
    pxEllipse(ctx, c[0], c[1], 0.17 * s, 0.17 * s, glow);
    ctx.globalAlpha /= 0.35;
    if (fire) {
      const fl = Math.sin(t * 13 + u.id * 2.1) * 0.03 * s;
      pxRect(ctx, c[0] - 0.09 * s, c[1] - 0.02 * s, 0.18 * s, 0.16 * s, '#ff5a00');
      pxRect(ctx, c[0] - 0.065 * s, c[1] - 0.14 * s + fl, 0.13 * s, 0.15 * s, '#ff9e00');
      pxRect(ctx, c[0] - 0.04 * s, c[1] - 0.24 * s + fl * 1.6, 0.08 * s, 0.13 * s, '#ffd60a');
      pxRect(ctx, c[0] - 0.025 * s, c[1] - 0.05 * s, 0.05 * s, 0.09 * s, '#fff7c2');
    } else {
      pxEllipse(ctx, c[0], c[1], 0.1 * s + 3, 0.1 * s + 3, OUTLINE);
      pxEllipse(ctx, c[0], c[1], 0.1 * s, 0.1 * s, glow);
      pxEllipse(ctx, c[0] + 0.03 * s, c[1] + 0.04 * s, 0.06 * s, 0.05 * s, 'rgba(0,0,0,0.35)');
      pxRect(ctx, c[0] - 0.035 * s, c[1] - 0.045 * s, 0.07 * s, 0.07 * s, '#ffffff');
      for (const a of [0.6, 2.4, 4.4]) {
        pxDiamond(ctx, c[0] + Math.cos(a + t * 1.6) * 0.17 * s, c[1] + Math.sin(a + t * 1.6) * 0.13 * s, 0.07 * s, 0.07 * s, glow);
      }
    }
  } else if (kind === 'shield') {
    const cx = hand[0] + dir * 0.1 * s, top = hand[1] - 0.36 * s;
    const rows = [0.36, 0.46, 0.48, 0.44, 0.34, 0.18];
    rows.forEach((rw, i) => {
      pxRect(ctx, cx - (rw * s) / 2 - 5, top + i * 0.12 * s - 2, rw * s + 10, 0.12 * s + 5, OUTLINE);
      pxRect(ctx, cx - (rw * s) / 2 - 3, top + i * 0.12 * s, rw * s + 6, 0.12 * s + 2, col);
      pxRect(ctx, cx - (rw * s) / 2, top + i * 0.12 * s + 2, rw * s, 0.12 * s - 2, i % 2 ? '#2b333e' : '#454f5a');
      pxRect(ctx, cx - (rw * s) / 2, top + i * 0.12 * s + 2, rw * s, 3, 'rgba(255,255,255,0.4)');
    });
    pxDiamond(ctx, cx, top + 0.34 * s, 0.24 * s, 0.36 * s, col);
    pxDiamond(ctx, cx, top + 0.3 * s, 0.12 * s, 0.18 * s, '#ffffff');
  }
  /* fist over the grip: the hand visibly holds the weapon */
  pxRect(ctx, hand[0] - 0.05 * s, hand[1] - 0.05 * s, 0.1 * s, 0.1 * s, '#0d1117');
  pxRect(ctx, hand[0] - 0.05 * s, hand[1] - 0.05 * s, 0.1 * s, 3, col);
}

/* ===== Sketch-on-cream drawing: INKLORD / CRAYLORD / 4 jungle creeps =====
   Pure Canvas 2D code, no external images. Thick wobbly ink outline
   #1a1a1a on cream paper #f3ede0, hatching + scribble like a notebook
   sketch. Visual size only — radius/hitbox/stats are never touched. */
const SK_CREAM = '#f3ede0', SK_INK = '#1a1a1a';
const SK_RAINBOW = ['#e63946', '#ff8c00', '#ffd60a', '#2ec4b6', '#4361ee', '#7a4ba8'];
function skJit(seed: number, i: number) { return Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453 % 1; }
function skBlob(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, seed: number, fill: string, lw: number, rot = 0) {
  ctx.beginPath();
  const N = 12;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const j = 1 + skJit(seed, i) * 0.07;
    const x = cx + Math.cos(a) * rx * j, y = cy + Math.sin(a) * ry * j;
    const px = cx + (x - cx) * Math.cos(rot) - (y - cy) * Math.sin(rot);
    const py = cy + (x - cx) * Math.sin(rot) + (y - cy) * Math.cos(rot);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  ctx.strokeStyle = SK_INK; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke();
}
function skLine(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, lw: number, seed = 1, bend = 0) {
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round';
  const mx = (x1 + x2) / 2 + bend + skJit(seed, 1) * lw * 0.6, my = (y1 + y2) / 2 + bend * 0.4 + skJit(seed, 2) * lw * 0.6;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(mx, my, x2, y2); ctx.stroke();
}
function skHatch(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, color: string, lw: number, seed: number, n = 7) {
  ctx.save();
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.clip();
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const f = -1 + (i / Math.max(1, n - 1)) * 2;
    const ox = cx + f * rx * 0.75, oy = cy + skJit(seed, i) * ry * 0.5;
    ctx.beginPath(); ctx.moveTo(ox - rx * 0.22, oy - ry * 0.3); ctx.lineTo(ox + rx * 0.22, oy + ry * 0.3); ctx.stroke();
  }
  ctx.restore();
}
function skDrip(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, w: number, fill: string, lw: number) {
  ctx.beginPath();
  ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x - w, y + len * 0.7, x, y + len);
  ctx.quadraticCurveTo(x + w, y + len * 0.7, x + w, y); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = SK_INK; ctx.lineWidth = lw; ctx.stroke();
}
function skEye(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, glow: boolean) {
  ctx.save();
  if (glow) { ctx.shadowColor = '#ffffff'; ctx.shadowBlur = r * 2.2; }
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 1.25, 0, 0, 7); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = SK_INK; ctx.lineWidth = Math.max(1.5, r * 0.22); ctx.stroke();
  ctx.fillStyle = SK_INK; ctx.beginPath(); ctx.arc(x + r * 0.15, y + r * 0.2, r * 0.42, 0, 7); ctx.fill();
  ctx.restore();
}
function drawSketchUnit(ctx: CanvasRenderingContext2D, u: Unit, sx: number, sy: number, hgt: number, dir: number, t: number) {
  const seed = u.id * 3.7 + 11;
  const bob = -Math.abs(Math.sin(u.walkCycle)) * hgt * 0.035 * clamp(u.moveBlend, 0, 1);
  const sway = Math.sin(t * 2.2 + u.id) * hgt * 0.012;
  ctx.save(); ctx.translate(sx, sy); ctx.scale(dir, 1);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  /* ink shadow on the cream paper */
  ctx.fillStyle = 'rgba(26,26,26,0.28)';
  ctx.beginPath(); ctx.ellipse(4, 6, hgt * 0.34, hgt * 0.09, 0, 0, 7); ctx.fill();
  const LW = Math.max(2.5, hgt * 0.028);
  if (u.kind === 'boss' && u.bossKind === 'inklord') {
    const S = hgt * 1.18; /* ~2.2x a normal hero's drawn height */
    ctx.fillStyle = 'rgba(75,42,107,0.85)';
    ctx.beginPath(); ctx.ellipse(0, 4, S * 0.62, S * 0.17, 0, 0, 7); ctx.fill();
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-S * 0.5 + i * S * 0.24, 2 + skJit(seed, i) * 8, S * 0.05 + skJit(seed, i + 9) * S * 0.04, 0, 7); ctx.fill(); }
    /* long ink arms */
    for (const side of [-1, 1]) {
      const ax = side * S * 0.34, ay = -S * 0.62 + bob;
      const hx = side * S * (0.62 + Math.sin(t * 2 + side) * 0.05), hy = -S * 0.18 + Math.sin(t * 2.4 + side * 2) * S * 0.05;
      skLine(ctx, ax, ay, hx, hy, SK_INK, S * 0.11, seed + side);
      skDrip(ctx, hx, hy, S * 0.16, S * 0.05, '#4b2a6b', LW);
    }
    /* twisted ink body + big round head */
    skBlob(ctx, sway * 0.4, -S * 0.52 + bob, S * 0.44, S * 0.5, seed, SK_INK, LW);
    skBlob(ctx, -S * 0.06, -S * 0.46 + bob, S * 0.3, S * 0.36, seed + 2, '#4b2a6b', LW * 0.7);
    skBlob(ctx, sway * 0.6, -S * 1.02 + bob, S * 0.36, S * 0.33, seed + 4, SK_INK, LW);
    skHatch(ctx, -S * 0.08, -S * 0.5 + bob, S * 0.34, S * 0.42, '#7a4ba8', LW * 0.55, seed, 8);
    skHatch(ctx, S * 0.05, -S * 1.02 + bob, S * 0.26, S * 0.24, '#7a4ba8', LW * 0.5, seed + 5, 5);
    /* drips falling from the body */
    skDrip(ctx, -S * 0.2, -S * 0.12 + bob, S * 0.2, S * 0.05, SK_INK, LW);
    skDrip(ctx, S * 0.08, -S * 0.06 + bob, S * 0.26, S * 0.055, '#4b2a6b', LW);
    skDrip(ctx, S * 0.28, -S * 0.14 + bob, S * 0.15, S * 0.04, SK_INK, LW);
    /* 3-prong ink-drip crown */
    for (let i = -1; i <= 1; i++) {
      const cxp = i * S * 0.2, top = -S * 1.32 + bob + Math.abs(i) * S * 0.06;
      ctx.beginPath(); ctx.moveTo(cxp - S * 0.09, -S * 1.16 + bob);
      ctx.lineTo(cxp + skJit(seed, i + 20) * S * 0.04, top);
      ctx.lineTo(cxp + S * 0.09, -S * 1.16 + bob); ctx.closePath();
      ctx.fillStyle = '#4b2a6b'; ctx.fill(); ctx.strokeStyle = SK_INK; ctx.lineWidth = LW; ctx.stroke();
      skDrip(ctx, cxp, top, S * 0.12, S * 0.035, '#7a4ba8', LW * 0.7);
    }
    /* glowing white eyes + wobbly mouth */
    skEye(ctx, -S * 0.13 + sway * 0.6, -S * 1.05 + bob, S * 0.075, true);
    skEye(ctx, S * 0.15 + sway * 0.6, -S * 1.05 + bob, S * 0.075, true);
    skLine(ctx, -S * 0.12 + sway * 0.6, -S * 0.86 + bob, S * 0.16 + sway * 0.6, -S * 0.88 + bob, '#7a4ba8', LW * 0.8, seed + 7, S * 0.03);
  } else if (u.kind === 'boss') {
    /* CRAYLORD — crayon dragon, ~2.2x hero height, rainbow scales */
    const S = hgt * 1.18;
    const flap = Math.sin(t * 3.2 + u.id) * S * 0.07;
    /* long curving tail (rainbow segments) */
    for (let i = 0; i < 5; i++) {
      const f = i / 5;
      skLine(ctx, -S * (0.34 + f * 0.5), -S * (0.42 - f * 0.1) + bob + Math.sin(t * 2.4 + i) * S * 0.03,
        -S * (0.42 + f * 0.5), -S * (0.4 - f * 0.12) + bob + Math.sin(t * 2.4 + i + 1) * S * 0.03,
        SK_RAINBOW[i], S * 0.075, seed + i, -S * 0.08);
    }
    skDrip(ctx, -S * 0.92, -S * 0.3 + bob, S * 0.14, S * 0.05, '#7a4ba8', LW);
    /* wide triangular scribble wings */
    for (const side of [-1, 1]) {
      const bx = side * S * 0.1, by = -S * 0.72 + bob + flap * side;
      const tipx = side * S * 0.78, tipy = -S * 1.28 + bob + flap * side * 1.6;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(tipx, tipy); ctx.lineTo(side * S * 0.3, -S * 0.38 + bob); ctx.closePath();
      ctx.fillStyle = SK_CREAM; ctx.fill(); ctx.strokeStyle = SK_INK; ctx.lineWidth = LW; ctx.stroke();
      for (let i = 0; i < 4; i++) skLine(ctx, bx + side * S * 0.06 * i, by - S * 0.03 * i, tipx * (0.35 + i * 0.18), tipy * (0.35 + i * 0.18) + S * 0.5, SK_RAINBOW[i], LW * 0.7, seed + side * 10 + i);
    }
    /* 4 legs with walk swing */
    for (let i = 0; i < 4; i++) {
      const lx = (i < 2 ? -1 : 1) * S * (0.2 + (i % 2) * 0.22);
      const sw = Math.sin(u.walkCycle + (i % 2) * Math.PI + (i > 1 ? 0.6 : 0)) * S * 0.09 * clamp(u.moveBlend, 0, 1);
      skLine(ctx, lx, -S * 0.3 + bob, lx + sw, -S * 0.02, SK_INK, S * 0.08, seed + i * 3);
      skLine(ctx, lx + sw - S * 0.06, -S * 0.02, lx + sw + S * 0.09, -S * 0.02, SK_INK, S * 0.05, seed + i * 3 + 1);
    }
    /* scaled body */
    skBlob(ctx, sway * 0.3, -S * 0.42 + bob, S * 0.5, S * 0.32, seed, SK_CREAM, LW);
    ctx.save(); ctx.beginPath(); ctx.ellipse(sway * 0.3, -S * 0.42 + bob, S * 0.5, S * 0.32, 0, 0, 7); ctx.clip();
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) {
      const ex = -S * 0.42 + c * S * 0.16 + (r % 2) * S * 0.07, ey = -S * 0.62 + r * S * 0.16 + bob;
      ctx.strokeStyle = SK_RAINBOW[(r * 2 + c) % 6]; ctx.lineWidth = LW * 0.9;
      ctx.beginPath(); ctx.arc(ex, ey, S * 0.075, 0.15, Math.PI - 0.15); ctx.stroke();
    }
    for (let i = 0; i < 9; i++) skLine(ctx, -S * 0.45 + skJit(seed, i) * S * 0.8, -S * 0.66 + bob + skJit(seed, i + 30) * S * 0.4, -S * 0.3 + skJit(seed, i + 40) * S * 0.7, -S * 0.6 + bob + skJit(seed, i + 50) * S * 0.35, SK_RAINBOW[i % 6], LW * 0.55, seed + i);
    ctx.restore();
    /* back spikes */
    for (let i = 0; i < 5; i++) {
      const bx = -S * 0.36 + i * S * 0.18, by = -S * 0.68 + bob - Math.sin(i / 4 * Math.PI) * S * 0.06;
      ctx.beginPath(); ctx.moveTo(bx - S * 0.05, by); ctx.lineTo(bx, by - S * 0.13); ctx.lineTo(bx + S * 0.05, by); ctx.closePath();
      ctx.fillStyle = SK_RAINBOW[i % 6]; ctx.fill(); ctx.strokeStyle = SK_INK; ctx.lineWidth = LW * 0.7; ctx.stroke();
    }
    /* dragon head + 2 crayon horns */
    const hx = S * 0.46 + sway * 0.5, hy = -S * 0.62 + bob;
    for (const side of [-1, 1]) {
      const hornCol = side < 0 ? '#ffd60a' : '#ff8c00';
      skLine(ctx, hx + side * S * 0.05, hy - S * 0.16, hx + side * S * 0.16, hy - S * 0.42, hornCol, S * 0.09, seed + side * 7);
      skLine(ctx, hx + side * S * 0.05, hy - S * 0.16, hx + side * S * 0.16, hy - S * 0.42, SK_INK, LW * 0.5, seed + side * 8);
    }
    skBlob(ctx, hx, hy, S * 0.25, S * 0.2, seed + 6, SK_CREAM, LW);
    skBlob(ctx, hx + S * 0.2, hy + S * 0.08, S * 0.13, S * 0.1, seed + 8, SK_CREAM, LW * 0.8);
    skEye(ctx, hx + S * 0.05, hy - S * 0.04, S * 0.045, false);
    ctx.fillStyle = SK_INK; ctx.beginPath(); ctx.arc(hx + S * 0.3, hy + S * 0.05, S * 0.025, 0, 7); ctx.fill();
    skLine(ctx, hx - S * 0.05, hy + S * 0.12, hx + S * 0.22, hy + S * 0.13, '#e63946', LW * 0.7, seed + 9);
    skHatch(ctx, hx - S * 0.08, hy - S * 0.08, S * 0.16, S * 0.12, '#4361ee', LW * 0.5, seed + 12, 4);
  } else if (u.kind === 'jungle') {
    const S = hgt; /* same drawn size as before */
    const v = u.spr;
    if (v === 'inkslime') {
      ctx.fillStyle = 'rgba(75,42,107,0.8)'; ctx.beginPath(); ctx.ellipse(0, 4, S * 0.4, S * 0.11, 0, 0, 7); ctx.fill();
      skBlob(ctx, sway * 0.3, -S * 0.34 + bob, S * 0.34, S * 0.3, seed, SK_INK, LW);
      skBlob(ctx, -S * 0.05, -S * 0.3 + bob, S * 0.22, S * 0.2, seed + 2, '#4b2a6b', LW * 0.6);
      skDrip(ctx, -S * 0.18, -S * 0.1 + bob, S * 0.18, S * 0.045, SK_INK, LW);
      skDrip(ctx, S * 0.16, -S * 0.08 + bob, S * 0.24, S * 0.05, '#4b2a6b', LW);
      skHatch(ctx, 0, -S * 0.36 + bob, S * 0.26, S * 0.22, '#7a4ba8', LW * 0.5, seed, 5);
      skEye(ctx, -S * 0.11, -S * 0.42 + bob, S * 0.055, true);
      skEye(ctx, S * 0.12, -S * 0.42 + bob, S * 0.055, true);
    } else if (v === 'pencilwolf') {
      for (let i = 0; i < 4; i++) {
        const lx = -S * 0.24 + i * S * 0.16;
        const sw = Math.sin(u.walkCycle + (i % 2) * Math.PI) * S * 0.08 * clamp(u.moveBlend, 0, 1);
        skLine(ctx, lx, -S * 0.22 + bob, lx + sw, -S * 0.01, SK_INK, S * 0.055, seed + i);
      }
      /* tail = pencil tip */
      skLine(ctx, -S * 0.34, -S * 0.4 + bob, -S * 0.58, -S * 0.52 + bob, '#e8a100', S * 0.09, seed + 3);
      ctx.beginPath(); ctx.moveTo(-S * 0.58, -S * 0.52 + bob); ctx.lineTo(-S * 0.72, -S * 0.56 + bob); ctx.lineTo(-S * 0.58, -S * 0.44 + bob); ctx.closePath();
      ctx.fillStyle = '#2b2b2b'; ctx.fill(); ctx.strokeStyle = SK_INK; ctx.lineWidth = LW * 0.7; ctx.stroke();
      /* body = yellow pencil */
      ctx.save(); ctx.translate(sway * 0.3, -S * 0.36 + bob); ctx.rotate(-0.05);
      ctx.beginPath(); ctx.roundRect(-S * 0.36, -S * 0.13, S * 0.62, S * 0.26, S * 0.06);
      ctx.fillStyle = '#ffd60a'; ctx.fill(); ctx.strokeStyle = SK_INK; ctx.lineWidth = LW; ctx.stroke();
      ctx.fillStyle = '#f28ba8'; ctx.fillRect(S * 0.26, -S * 0.13, S * 0.1, S * 0.26);
      ctx.strokeRect(S * 0.26, -S * 0.13, S * 0.1, S * 0.26);
      skHatch(ctx, -S * 0.05, 0, S * 0.3, S * 0.11, '#c07f00', LW * 0.5, seed, 6);
      ctx.restore();
      /* wolf head with pointed ears */
      const hx = S * 0.38 + sway * 0.4, hy = -S * 0.48 + bob;
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(hx + side * S * 0.02 - S * 0.07, hy - S * 0.1);
        ctx.lineTo(hx + side * S * 0.1, hy - S * 0.3); ctx.lineTo(hx + side * S * 0.14, hy - S * 0.08); ctx.closePath();
        ctx.fillStyle = '#ffd60a'; ctx.fill(); ctx.strokeStyle = SK_INK; ctx.lineWidth = LW * 0.8; ctx.stroke();
      }
      skBlob(ctx, hx, hy, S * 0.17, S * 0.15, seed + 5, SK_CREAM, LW);
      ctx.beginPath(); ctx.moveTo(hx + S * 0.1, hy - S * 0.02); ctx.lineTo(hx + S * 0.26, hy + S * 0.06); ctx.lineTo(hx + S * 0.1, hy + S * 0.13); ctx.closePath();
      ctx.fillStyle = SK_CREAM; ctx.fill(); ctx.strokeStyle = SK_INK; ctx.lineWidth = LW * 0.8; ctx.stroke();
      skEye(ctx, hx + S * 0.03, hy - S * 0.03, S * 0.04, false);
      ctx.fillStyle = SK_INK; ctx.beginPath(); ctx.arc(hx + S * 0.25, hy + S * 0.06, S * 0.03, 0, 7); ctx.fill();
    } else if (v === 'papergolem') {
      for (const side of [-1, 1]) {
        const ax = side * S * 0.3, ay = -S * 0.4 + bob;
        const hx = side * S * (0.48 + Math.sin(t * 2 + side) * 0.03), hy = -S * 0.12 + bob;
        skLine(ctx, ax, ay, hx, hy, SK_INK, S * 0.09, seed + side);
        ctx.strokeStyle = '#8b96a3'; ctx.lineWidth = LW * 0.6;
        ctx.beginPath(); ctx.arc(hx, hy, S * 0.07, 0, Math.PI * 2.4); ctx.stroke();
        ctx.beginPath(); ctx.arc(hx, hy, S * 0.04, 0, Math.PI * 2.4); ctx.stroke();
      }
      skBlob(ctx, sway * 0.3, -S * 0.36 + bob, S * 0.34, S * 0.32, seed, '#fbf7ea', LW);
      /* creases / folds */
      ctx.strokeStyle = '#8b96a3'; ctx.lineWidth = LW * 0.6;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); const fx = -S * 0.2 + i * S * 0.18;
        ctx.moveTo(fx, -S * 0.6 + bob); ctx.lineTo(fx + S * 0.05, -S * 0.4 + bob); ctx.lineTo(fx - S * 0.03, -S * 0.2 + bob); ctx.stroke();
      }
      skHatch(ctx, S * 0.08, -S * 0.2 + bob, S * 0.22, S * 0.2, '#b8ab8f', LW * 0.5, seed, 5);
      for (const side of [-1, 1]) { ctx.fillStyle = SK_INK; ctx.beginPath(); ctx.arc(side * S * 0.11 + sway * 0.3, -S * 0.44 + bob, S * 0.045, 0, 7); ctx.fill(); }
      skLine(ctx, -S * 0.08 + sway * 0.3, -S * 0.28 + bob, S * 0.1 + sway * 0.3, -S * 0.29 + bob, SK_INK, LW * 0.7, seed + 8);
    } else {
      /* eraser crab: pink/blue eraser body, 2 claws, 6 legs, stalk eyes */
      for (let i = 0; i < 6; i++) {
        const side = i < 3 ? -1 : 1, k = i % 3;
        const lx = side * S * (0.2 + k * 0.1);
        const sw = Math.sin(u.walkCycle + k * 1.1 + (side < 0 ? 0 : Math.PI)) * S * 0.07 * clamp(u.moveBlend, 0, 1);
        skLine(ctx, lx, -S * 0.18 + bob, lx + side * S * 0.16 + sw, -S * 0.01, SK_INK, S * 0.05, seed + i);
      }
      for (const side of [-1, 1]) {
        const cxp = side * S * 0.42, cyp = -S * 0.34 + bob + Math.sin(t * 3 + side) * S * 0.02;
        skLine(ctx, side * S * 0.26, -S * 0.3 + bob, cxp, cyp, SK_INK, S * 0.07, seed + side * 4);
        skBlob(ctx, cxp, cyp, S * 0.13, S * 0.11, seed + side * 5, '#f28ba8', LW);
        ctx.beginPath(); ctx.moveTo(cxp, cyp - S * 0.11); ctx.lineTo(cxp + side * S * 0.06, cyp); ctx.lineTo(cxp, cyp + S * 0.11);
        ctx.strokeStyle = SK_INK; ctx.lineWidth = LW * 0.7; ctx.stroke();
      }
      ctx.save(); ctx.translate(sway * 0.3, -S * 0.3 + bob); ctx.rotate(-0.04);
      ctx.beginPath(); ctx.roundRect(-S * 0.3, -S * 0.16, S * 0.6, S * 0.32, S * 0.09);
      ctx.fillStyle = '#f28ba8'; ctx.fill(); ctx.strokeStyle = SK_INK; ctx.lineWidth = LW; ctx.stroke();
      ctx.beginPath(); ctx.roundRect(S * 0.02, -S * 0.16, S * 0.28, S * 0.32, S * 0.09);
      ctx.fillStyle = '#7ce7ff'; ctx.fill(); ctx.stroke();
      skHatch(ctx, -S * 0.12, 0, S * 0.2, S * 0.12, '#c25b7a', LW * 0.5, seed, 5);
      ctx.restore();
      for (const side of [-1, 1]) {
        skLine(ctx, side * S * 0.08 + sway * 0.3, -S * 0.44 + bob, side * S * 0.13 + sway * 0.3, -S * 0.58 + bob, SK_INK, LW * 0.7, seed + side * 6);
        skEye(ctx, side * S * 0.14 + sway * 0.3, -S * 0.62 + bob, S * 0.045, false);
      }
    }
  }
  if (u.flash > 0) {
    ctx.globalAlpha = clamp(u.flash / 0.16, 0, 1) * 0.55;
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(0, -hgt * 0.45, hgt * 0.3, hgt * 0.45, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
function drawPixelUnit(ctx: CanvasRenderingContext2D, g: G, u: Unit, t: number, hidden: boolean, allyTeam: Team) {
  const col = TEAM_COLOR[u.team];
  const accent = u.isHero ? (HERO_INFO[u.kind as HeroKind]?.accent ?? col) : col;
  const [sx, sy] = worldToScreenIso(g, u.x, u.y);
  const depth = (u.x + u.y) / (WORLD_W + WORLD_H);
  const hgt = u.drawH * (u.isHero ? 0.94 : 0.9) * (0.9 + depth * 0.18) * entityScale(g);
  const fxr = Math.cos(u.facing) - Math.sin(u.facing);
  const fyr = (Math.cos(u.facing) + Math.sin(u.facing)) / 2;
  const fl = Math.hypot(fxr, fyr) || 1;
  const fdx = fxr / fl, fdy = fyr / fl;
  const perpx = -fdy, perpy = fdx;
  const dir = fdx >= 0 ? 1 : -1;
  const blend = clamp(u.moveBlend, 0, 1.15);
  const phase = u.walkCycle;
  const baseAlpha = hidden ? 0 : (u.team === allyTeam && u.isHero && inBush(u) ? 0.55 : 1);
  ctx.globalAlpha = baseAlpha;
  /* pixel ellipse shadow + team ring */
  ctx.globalAlpha = baseAlpha * 0.42;
  pxEllipse(ctx, sx + 4, sy + 5, hgt * 0.3, hgt * 0.1, '#041a0c');
  ctx.globalAlpha = baseAlpha * (u.isPlayer ? 0.95 : 0.62);
  pxEllipseOutline(ctx, sx, sy + 4, hgt * (u.isPlayer ? 0.35 : 0.3), hgt * 0.105, col, u.isPlayer ? 6 : 4);
  if (u.isPlayer) {
    const pa = t * 3.2;
    pxDiamond(ctx, sx + Math.cos(pa) * hgt * 0.35, sy + 4 + Math.sin(pa) * hgt * 0.105, 13, 13, '#ffe45e');
  }
  ctx.globalAlpha = baseAlpha;
  if (hidden) { ctx.globalAlpha = 1; return; }
  /* sketch bosses / jungle creeps replace the stickman body entirely */
  if (u.kind === 'boss' || u.kind === 'jungle') {
    drawSketchUnit(ctx, u, sx, sy, hgt, dir, t);
    ctx.globalAlpha = 1;
    drawPixelHpBar(ctx, u, sx, sy - hgt * 1.45 - 14, 46);
    return;
  }

  const bob = -Math.abs(Math.sin(phase)) * hgt * 0.038 * blend
    + Math.sin(t * 2.1 + u.id * 1.7) * hgt * 0.008 * (1 - Math.min(1, blend));
  const hip: [number, number] = [sx, sy - hgt * 0.36 + bob];
  const shoulder: [number, number] = [sx + fdx * hgt * 0.05, sy - hgt * 0.66 + bob];
  const atkP = u.atkAnim > 0 ? 1 - u.atkAnim / 0.42 : 0;
  const lunge = u.atkAnim > 0 ? Math.sin(Math.min(1, atkP) * Math.PI) : 0;
  shoulder[0] += fdx * lunge * hgt * 0.07; shoulder[1] += fdy * lunge * hgt * 0.04;

  const legPts = (side: -1 | 1): [number, number][] => {
    const ph = phase + (side < 0 ? 0 : Math.PI);
    const swing = Math.sin(ph);
    const lift = Math.max(0, Math.cos(ph)) * blend;
    const hipP: [number, number] = [hip[0] + perpx * side * hgt * 0.05, hip[1] + perpy * side * hgt * 0.03];
    const foot: [number, number] = [
      sx + fdx * swing * hgt * 0.3 * blend + perpx * side * hgt * 0.12 + fdx * lunge * hgt * 0.05,
      sy + 3 + fdy * swing * hgt * 0.15 * blend + perpy * side * hgt * 0.05 - lift * hgt * 0.16,
    ];
    const knee: [number, number] = [
      (hipP[0] + foot[0]) / 2 + fdx * hgt * (0.05 + 0.1 * lift),
      (hipP[1] + foot[1]) / 2 - lift * hgt * 0.04,
    ];
    return [hipP, knee, foot];
  };
  const armPts = (side: -1 | 1): [number, number][] => {
    const ph = phase + (side < 0 ? 0 : Math.PI) + Math.PI;
    const swing = Math.sin(ph);
    const shP: [number, number] = [shoulder[0] + perpx * side * hgt * 0.09, shoulder[1] + perpy * side * hgt * 0.04];
    let hand: [number, number];
    if (side > 0 && u.atkAnim > 0) {
      const ang = Math.atan2(fdy, fdx) + dir * (-2.0 + Math.min(1, atkP) * 2.8);
      hand = [shP[0] + Math.cos(ang) * hgt * 0.4, shP[1] + Math.sin(ang) * hgt * 0.4];
    } else {
      hand = [
        shP[0] + fdx * (swing * hgt * 0.24 * blend + hgt * 0.09) + perpx * side * hgt * 0.05,
        shP[1] + hgt * 0.34 + fdy * swing * hgt * 0.1 * blend - Math.max(0, Math.cos(ph)) * hgt * 0.05 * blend,
      ];
    }
    const elbow: [number, number] = [(shP[0] + hand[0]) / 2 - fdx * hgt * 0.06, (shP[1] + hand[1]) / 2 + hgt * 0.03];
    return [shP, elbow, hand];
  };
  const limbW = hgt * (u.isHero ? 0.085 : 0.1);
  const drawLimbPx = (pts: [number, number][], w: number, dark: boolean) => {
    /* dark outline first, then team glow edge, then the black limb */
    pxLine(ctx, pts[0][0], pts[0][1], pts[1][0], pts[1][1], w + 7, OUTLINE);
    pxLine(ctx, pts[1][0], pts[1][1], pts[2][0], pts[2][1], w + 7, OUTLINE);
    pxLine(ctx, pts[0][0], pts[0][1], pts[1][0], pts[1][1], w + 3, col);
    pxLine(ctx, pts[1][0], pts[1][1], pts[2][0], pts[2][1], w + 3, col);
    const body = dark ? '#05070b' : '#0d1117';
    pxLine(ctx, pts[0][0], pts[0][1], pts[1][0], pts[1][1], w, body);
    pxLine(ctx, pts[1][0], pts[1][1], pts[2][0], pts[2][1], w, body);
    pxRect(ctx, pts[1][0] - 3, pts[1][1] - 3, 6, 6, col);
  };

  /* waving pixel cape behind the body */
  ctx.globalAlpha = baseAlpha * 0.55;
  for (let i = 1; i <= 6; i++) {
    const f = i / 6;
    const cx = shoulder[0] - fdx * (hgt * 0.08 + f * hgt * (0.2 + 0.26 * Math.min(1, blend)));
    const cy = shoulder[1] + f * hgt * 0.34 + Math.sin(t * (5 + blend * 7) - f * 5.2 + u.id) * hgt * 0.04 * f;
    const wdt = hgt * (0.32 - f * 0.13);
    pxRect(ctx, cx - wdt / 2, cy, wdt, hgt * 0.1, i % 2 ? col : accent);
  }
  ctx.globalAlpha = baseAlpha;

  const backArm = armPts(-1), frontArm = armPts(1);
  const backLeg = legPts(-1), frontLeg = legPts(1);
  const backHand = backArm[2], frontHand = frontArm[2];
  const backAng = Math.atan2(backHand[1] - backArm[1][1], backHand[0] - backArm[1][0]);
  const frontAng = Math.atan2(frontHand[1] - frontArm[1][1], frontHand[0] - frontArm[1][0]);

  drawLimbPx(backArm, limbW * 0.9, true);
  if (weaponKindOf(u) === 'dagger') drawPixelWeapon(ctx, u, backHand, backAng, hgt, t, true, dir, col, accent);
  drawLimbPx(backLeg, limbW, true);
  pxRect(ctx, backLeg[2][0] - hgt * 0.06, backLeg[2][1] - 3, hgt * 0.13, 6, '#0d1117');

  /* blocky torso: stacked pixel rows, team trim + chest crystal */
  const rows = 6;
  for (let i = 0; i < rows; i++) {
    const f = i / (rows - 1);
    const cx = hip[0] + (shoulder[0] - hip[0]) * f;
    const cy = hip[1] + (shoulder[1] - hip[1]) * f;
    const wdt = hgt * (0.25 + 0.09 * f) * (u.kind === 'shield' || u.kind === 'hammer' ? 1.22 : 1);
    /* dark outline + 3-tone shading: lit top edge, mid tone, shaded bottom */
    pxRect(ctx, cx - wdt / 2 - 3, cy - hgt * 0.055 - 3, wdt + 6, hgt * 0.11 + 5, OUTLINE);
    pxRect(ctx, cx - wdt / 2, cy - hgt * 0.055, wdt, hgt * 0.11, i % 2 ? '#131a26' : '#1b2434');
    pxRect(ctx, cx - wdt / 2, cy - hgt * 0.055, wdt, 3, 'rgba(190,220,255,0.5)');
    pxRect(ctx, cx - wdt / 2, cy + hgt * 0.055 - 4, wdt, 4, 'rgba(0,0,0,0.55)');
    pxRect(ctx, cx + dir * wdt * 0.28, cy - hgt * 0.055, Math.max(4, wdt * 0.16), hgt * 0.11, col);
  }
  pxRect(ctx, hip[0] - hgt * 0.15, hip[1] - 4, hgt * 0.3, 7, accent);
  pxDiamond(ctx, shoulder[0] + fdx * hgt * 0.04, shoulder[1] + hgt * 0.09, hgt * 0.11, hgt * 0.15, accent);

  /* blocky head with glowing team eyes + per-hero headgear */
  const hx = shoulder[0] + fdx * hgt * 0.04, hy = sy - hgt * 0.8 + bob + fdy * lunge * hgt * 0.03;
  const hr = hgt * 0.155;
  pxEllipse(ctx, hx, hy, hr + 3, hr * 0.96 + 3, OUTLINE);
  pxEllipse(ctx, hx, hy, hr, hr * 0.96, '#141b28');
  pxEllipse(ctx, hx - hr * 0.3, hy - hr * 0.42, hr * 0.52, hr * 0.3, 'rgba(190,220,255,0.35)');
  pxEllipse(ctx, hx + hr * 0.25, hy + hr * 0.55, hr * 0.6, hr * 0.3, 'rgba(0,0,0,0.5)');
  pxEllipseOutline(ctx, hx, hy, hr, hr * 0.96, col, 3);
  const baseKind = spriteBaseKind(u);
  if (baseKind === 'mage') {
    pxRect(ctx, hx - hr * 1.5, hy - hr * 0.95, hr * 3, 7, '#7c2d12');
    pxRect(ctx, hx - hr * 0.95, hy - hr * 1.7, hr * 1.9, hr * 0.8, '#9a3412');
    pxRect(ctx, hx - hr * 0.6, hy - hr * 2.35, hr * 1.2, hr * 0.75, '#c2410c');
    pxRect(ctx, hx + dir * hr * 0.2, hy - hr * 2.9, hr * 0.75, hr * 0.65, '#ea580c');
    pxDiamond(ctx, hx + dir * hr * 0.85, hy - hr * 2.75, 11, 11, '#ffd60a');
  } else if (baseKind === 'archer') {
    pxEllipseOutline(ctx, hx, hy - hr * 0.18, hr * 1.12, hr * 1.05, accent, 8);
    pxRect(ctx, hx - hr * 1.15, hy - hr * 0.4, 8, hr * 1.1, accent);
    pxRect(ctx, hx + hr * 1.15 - 8, hy - hr * 0.4, 8, hr * 1.1, accent);
  } else if (baseKind === 'shield') {
    pxRect(ctx, hx - hr * 1.05, hy - hr * 1.25, hr * 2.1, hr * 0.85, '#57626e');
    pxRect(ctx, hx - hr * 1.05, hy - hr * 0.5, hr * 2.1, 6, col);
    for (let i = 0; i < 4; i++) pxRect(ctx, hx - dir * i * hr * 0.42 - 4, hy - hr * (1.55 + i * 0.16), 9, hr * 0.5, col);
  } else if (baseKind === 'hammer') {
    pxLine(ctx, hx - hr * 0.9, hy - hr * 0.7, hx - hr * 1.75, hy - hr * 1.55, 9, '#9aa5b1');
    pxLine(ctx, hx + hr * 0.9, hy - hr * 0.7, hx + hr * 1.75, hy - hr * 1.55, 9, '#9aa5b1');
    pxRect(ctx, hx - hr * 1.05, hy - hr * 0.95, hr * 2.1, 8, '#ff6b35');
  } else if (baseKind === 'assassin') {
    pxRect(ctx, hx - hr * 1.08, hy - hr * 0.42, hr * 2.16, hr * 0.62, col);
    pxRect(ctx, hx - dir * hr * 1.25, hy - hr * 0.2, 7, hr * 0.9, col);
    pxRect(ctx, hx - dir * hr * 1.45, hy + hr * 0.1, 7, hr * 0.7, accent);
  } else if (baseKind === 'healer') {
    pxEllipseOutline(ctx, hx, hy - hr * 1.55, hr * 0.95, hr * 0.34, '#ffd60a', 5);
    pxRect(ctx, hx - hr * 1.02, hy - hr * 0.95, hr * 2.04, 7, accent);
    pxDiamond(ctx, hx, hy - hr * 0.92, 11, 11, '#3ddc84');
  } else if (baseKind === 'bluemage') {
    pxRect(ctx, hx - hr * 1.02, hy - hr * 0.95, hr * 2.04, 7, accent);
    pxDiamond(ctx, hx + fdx * hr * 0.4, hy - hr * 1.25, hr * 0.55, hr * 0.8, '#7ce7ff');
  } else if (u.kind === 'jungle') {
    for (const off of [-0.7, -0.25, 0.25, 0.7]) {
      pxRect(ctx, hx + off * hr - 4, hy - hr * (1.35 - Math.abs(off) * 0.4), 8, hr * 0.65, '#c77dff');
    }
    pxRect(ctx, hx - hr * 0.55, hy + hr * 0.45, hr * 1.1, 6, '#e8ddc8');
  } else {
    for (const off of [-0.65, -0.2, 0.3, 0.75]) {
      pxRect(ctx, hx + off * hr - 4, hy - hr * (1.3 - Math.abs(off) * 0.35), 9, hr * 0.6, accent);
    }
  }
  for (const side of [-1, 1]) {
    const ex = hx + fdx * hr * 0.42 + perpx * side * hr * 0.42;
    const ey = hy - hr * 0.08 + perpy * side * hr * 0.2;
    pxRect(ctx, ex - 4, ey - 3, 8, 6, col);
    pxRect(ctx, ex - 2, ey - 2, 4, 4, '#ffffff');
  }

  if (weaponKindOf(u) === 'shield') drawPixelWeapon(ctx, u, backHand, backAng, hgt, t, true, dir, col, accent);
  drawLimbPx(frontLeg, limbW, false);
  pxRect(ctx, frontLeg[2][0] - hgt * 0.06, frontLeg[2][1] - 3, hgt * 0.13, 6, '#0d1117');
  drawLimbPx(frontArm, limbW * 0.92, false);
  drawPixelWeapon(ctx, u, frontHand, frontAng, hgt, t, false, dir, col, accent);

  if (u.flash > 0) {
    ctx.globalAlpha = baseAlpha * clamp(u.flash / 0.16, 0, 1) * 0.75;
    pxEllipse(ctx, sx, sy - hgt * 0.52, hgt * 0.24, hgt * 0.42, '#ffffff');
    ctx.globalAlpha = baseAlpha;
  }
  if (u.shield > 0) {
    ctx.globalAlpha = baseAlpha * 0.16;
    pxEllipse(ctx, sx, sy - hgt * 0.5, hgt * 0.56, hgt * 0.58, '#78dcff');
    ctx.globalAlpha = baseAlpha * 0.9;
    pxEllipseOutline(ctx, sx, sy - hgt * 0.5, hgt * 0.56, hgt * 0.58, '#8cebff', 4);
    ctx.globalAlpha = baseAlpha;
  }
  if (u.isHero && u.recallT > 0) {
    const prog = 1 - clamp(u.recallT / RECALL_TIME, 0, 1);
    ctx.globalAlpha = baseAlpha * 0.9;
    pxEllipseOutline(ctx, sx, sy + 4, hgt * 0.42, hgt * 0.15, '#7ce7ff', 5);
    pxEllipse(ctx, sx, sy - hgt * 0.5, hgt * (0.3 + prog * 0.28), hgt * (0.32 + prog * 0.3), 'rgba(124,231,255,0.18)');
    ctx.globalAlpha = baseAlpha;
  }
  ctx.globalAlpha = 1;
  drawPixelHpBar(ctx, u, sx, sy - hgt - (u.isHero ? 34 : 20), u.isHero ? 78 : 46);
}

function drawPixelTower(ctx: CanvasRenderingContext2D, g: G, u: Unit, t: number, shielded: boolean) {
  const col = TEAM_COLOR[u.team];
  const [sx, sy] = worldToScreenIso(g, u.x, u.y);
  const big = u.kind === 'base';
  const depth = (u.x + u.y) / (WORLD_W + WORLD_H);
  const s = (big ? 1.34 : 1.02) * (0.92 + depth * 0.16) * entityScale(g);
  ctx.globalAlpha = 0.4;
  pxEllipse(ctx, sx + 4, sy + 8, 72 * s, 20 * s, '#041a0c');
  ctx.globalAlpha = 0.55 + Math.sin(t * 3) * 0.2;
  pxEllipseOutline(ctx, sx, sy + 7, 68 * s, 19 * s, col, 4);
  ctx.globalAlpha = 1;
  if (u.dead) {
    const rubble: [number, number, number, string][] = [
      [-52, -14, 34, '#454b54'], [-24, -34, 30, '#5b646f'], [4, -22, 36, '#4c545e'],
      [30, -42, 26, '#646e79'], [-8, -52, 22, '#525c66'],
    ];
    for (const [ox, oy, wdt, c] of rubble) pxRect(ctx, sx + ox * s, sy + oy * s, wdt * s, Math.abs(oy) * s * 0.8 + 10, c);
    pxDiamond(ctx, sx, sy - 30 * s, 20 * s, 26 * s, col);
    return;
  }
  /* isometric diamond platform with dark outline + lit top face */
  pxDiamond(ctx, sx, sy + 7, 204 * s, 102 * s, OUTLINE);
  pxDiamond(ctx, sx, sy + 6, 196 * s, 98 * s, u.team === 'blue' ? '#2c4a5e' : '#5e2c34');
  pxDiamond(ctx, sx, sy + 4, 168 * s, 84 * s, '#4c565f');
  pxDiamond(ctx, sx, sy + 2, 138 * s, 69 * s, '#76828d');
  pxDiamond(ctx, sx, sy, 104 * s, 52 * s, '#8b96a3');
  /* stepped stone body */
  const bodyRows = 9;
  for (let i = 0; i < bodyRows; i++) {
    const f = i / (bodyRows - 1);
    const wdt = (104 - f * 42) * s;
    const y = sy - (12 + i * 11.5) * s;
    /* dark outline, then 3 tones: lit left face, mid stone, shaded right */
    pxRect(ctx, sx - wdt / 2 - 3, y - 11.5 * s - 2, wdt + 6, 11.5 * s + 4, OUTLINE);
    pxRect(ctx, sx - wdt / 2, y - 11.5 * s, wdt, 11.5 * s + 2, i % 2 ? '#626e7a' : '#76828d');
    pxRect(ctx, sx - wdt / 2, y - 11.5 * s, 11 * s, 11.5 * s, '#9aa5b1');
    pxRect(ctx, sx + wdt / 2 - 11 * s, y - 11.5 * s, 11 * s, 11.5 * s, '#39424c');
    pxRect(ctx, sx - wdt / 2, y - 11.5 * s, wdt, 3, 'rgba(255,255,255,0.35)');
    if (i % 3 === 1) pxRect(ctx, sx - 4 * s, y - 10.5 * s, 8 * s, 9.5 * s, col);
  }
  const topY = sy - 116 * s;
  pxRect(ctx, sx - 42 * s, topY - 14 * s, 84 * s, 15 * s, '#39424c');
  for (let i = -3; i <= 3; i++) pxRect(ctx, sx + i * 12 * s - 4 * s, topY - 26 * s, 8 * s, 13 * s, '#57626e');
  /* floating crystal: layered pixel diamonds, white core */
  const bob = Math.sin(t * 2 + u.id) * 5;
  const cy = topY - 62 * s + bob;
  ctx.globalAlpha = 0.32;
  pxEllipse(ctx, sx, cy, 52 * s, 52 * s, col);
  ctx.globalAlpha = 1;
  pxDiamond(ctx, sx, cy, 62 * s, 108 * s, OUTLINE);
  pxDiamond(ctx, sx, cy, 56 * s, 100 * s, u.flash > 0 ? '#ffffff' : col);
  pxDiamond(ctx, sx - 7 * s, cy - 11 * s, 29 * s, 60 * s, '#ffffff');
  pxDiamond(ctx, sx + 9 * s, cy + 15 * s, 23 * s, 47 * s, u.team === 'blue' ? '#0b4f8a' : '#8a0b1e');
  pxRect(ctx, sx - 3, cy - 44 * s, 6, 26 * s, 'rgba(255,255,255,0.85)');
  for (let i = 0; i < 3; i++) {
    const a = t * 1.7 + (i * Math.PI * 2) / 3;
    pxDiamond(ctx, sx + Math.cos(a) * 54 * s, cy + 22 * s + Math.sin(a) * 15 * s, 15 * s, 24 * s, col);
  }
  /* team flag, pixel wave */
  const flagDir = u.team === 'blue' ? 1 : -1;
  pxLine(ctx, sx + flagDir * 38 * s, topY - 8 * s, sx + flagDir * 38 * s, topY - 88 * s, 5, '#2c333c');
  for (let i = 0; i < 5; i++) {
    const wave = Math.sin(t * 5 + u.id + i * 0.9) * 4;
    pxRect(ctx, sx + flagDir * (40 + i * 9) * s - (flagDir < 0 ? 9 * s : 0),
      topY - (86 - i * 3) * s + wave, 10 * s, (26 - i * 3.4) * s, i % 2 ? col : '#ffffff');
  }
  if (big && shielded) {
    ctx.globalAlpha = 0.13;
    pxEllipse(ctx, sx, sy - 118 * s, 122 * s, 132 * s, '#78dcff');
    ctx.globalAlpha = 0.85;
    pxEllipseOutline(ctx, sx, sy - 118 * s, 122 * s, 132 * s, '#a5f0ff', 5);
    ctx.globalAlpha = 1;
  }
  /* HP bar + name clear above the crystal */
  drawPixelHpBar(ctx, u, sx, cy - 68 * s, big ? 142 : 114);
}

function drawPixelDecor(ctx: CanvasRenderingContext2D, g: G, d: Decor, t: number, alpha: number) {
  const [sx, sy] = worldToScreenIso(g, d.x, d.y);
  const depth = (d.x + d.y) / (WORLD_W + WORLD_H);
  const s = d.s * (0.86 + depth * 0.3) * (0.45 + 0.55 * g.zoom);
  ctx.globalAlpha = alpha;
  ctx.globalAlpha = alpha * 0.36;
  pxEllipse(ctx, sx + 6, sy + 5, 32 * s, 10 * s, '#041a0c');
  ctx.globalAlpha = alpha;
  const sway = Math.sin(t * 1.3 + d.seed * 3) * 2;
  if (d.kind === 'pine') {
    pxRect(ctx, sx - 5 * s, sy - 22 * s, 10 * s, 24 * s, '#4c3420');
    const greens = ['#1d4632', '#26543c', '#2f6447', '#3a7450'];
    for (let layer = 0; layer < 4; layer++) {
      const baseY = sy - (16 + layer * 27) * s;
      const maxW = (62 - layer * 12) * s;
      for (let r = 0; r < 4; r++) {
        const wdt = maxW * (1 - r * 0.24);
        pxRect(ctx, sx - wdt / 2 + sway * layer * 0.4 - 3, baseY - r * 10 * s - 2, wdt + 6, 11 * s + 4, OUTLINE);
        pxRect(ctx, sx - wdt / 2 + sway * layer * 0.4, baseY - r * 10 * s, wdt, 11 * s, greens[layer]);
        pxRect(ctx, sx - wdt / 2 + sway * layer * 0.4, baseY - r * 10 * s, wdt * 0.42, 3, 'rgba(190,230,190,0.45)');
        pxRect(ctx, sx + wdt * 0.18 + sway * layer * 0.4, baseY - r * 10 * s, wdt * 0.32, 11 * s, 'rgba(0,0,0,0.28)');
      }
    }
  } else if (d.kind === 'tree') {
    pxRect(ctx, sx - 6 * s, sy - 48 * s, 12 * s, 50 * s, '#4c3420');
    pxLine(ctx, sx, sy - 34 * s, sx - 24 * s, sy - 58 * s, 8 * s, '#4c3420');
    pxLine(ctx, sx, sy - 38 * s, sx + 25 * s, sy - 62 * s, 8 * s, '#4c3420');
    const blobs: [number, number, number, string][] = [
      [-27, -68, 27, '#234d36'], [27, -74, 29, '#2a5a3e'], [0, -96, 35, '#326848'],
      [-13, -82, 24, '#3a7450'], [17, -90, 22, '#427f57'],
    ];
    for (const [ox, oy, r] of blobs) pxEllipse(ctx, sx + ox * s + sway, sy + oy * s, r * s + 3, r * 0.88 * s + 3, OUTLINE);
    for (const [ox, oy, r, c] of blobs) pxEllipse(ctx, sx + ox * s + sway, sy + oy * s, r * s, r * 0.88 * s, c);
    for (const [ox, oy, r] of blobs) pxEllipse(ctx, sx + (ox - r * 0.3) * s + sway, sy + (oy - r * 0.38) * s, r * 0.45 * s, r * 0.3 * s, 'rgba(190,230,190,0.4)');
    for (let i = 0; i < 8; i++) {
      pxRect(ctx, sx + (-28 + hash2(d.seed, i) * 58) * s + sway, sy + (-112 + hash2(i, d.seed) * 46) * s, 6, 6, 'rgba(170,205,175,0.5)');
    }
  } else if (d.kind === 'bush') {
    const blobs: [number, number, number, string][] = [[-18, -12, 20, '#234d36'], [16, -14, 22, '#2a5a3e'], [0, -28, 22, '#427f57'], [-4, -17, 18, '#326848']];
    for (const [ox, oy, r] of blobs) pxEllipse(ctx, sx + ox * s + sway * 0.5, sy + oy * s, r * s + 3, r * 0.85 * s + 3, OUTLINE);
    for (const [ox, oy, r, c] of blobs) pxEllipse(ctx, sx + ox * s + sway * 0.5, sy + oy * s, r * s, r * 0.85 * s, c);
    pxEllipse(ctx, sx - 6 * s + sway * 0.5, sy - 36 * s, 11 * s, 6 * s, 'rgba(190,230,190,0.45)');
    for (let i = 0; i < 4; i++) pxRect(ctx, sx + (-14 + i * 10) * s, sy + (-16 + (i % 2) * 7) * s, 6, 6, '#ff5d73');
  } else if (d.kind === 'rock') {
    const rows: [number, number, string][] = [[64, 0, '#525c66'], [56, -13, '#78828d'], [42, -25, '#8b96a3'], [24, -36, '#aeb8c2']];
    for (const [wdt, oy] of rows) pxRect(ctx, sx - (wdt * s) / 2 - 3, sy + oy * s - 12 * s - 2, wdt * s + 6, 13 * s + 4, OUTLINE);
    for (const [wdt, oy, c] of rows) {
      pxRect(ctx, sx - (wdt * s) / 2, sy + oy * s - 12 * s, wdt * s, 13 * s, c);
      pxRect(ctx, sx - (wdt * s) / 2, sy + oy * s - 12 * s, wdt * s * 0.4, 3, 'rgba(255,255,255,0.5)');
      pxRect(ctx, sx + (wdt * s) * 0.2, sy + oy * s - 12 * s, wdt * s * 0.3, 13 * s, 'rgba(0,0,0,0.3)');
    }
    pxRect(ctx, sx - 20 * s, sy - 22 * s, 16 * s, 6, 'rgba(72,152,82,0.7)');
  } else if (d.kind === 'crystal') {
    const pulse = 0.72 + Math.sin(t * 2.6 + d.seed * 4) * 0.28;
    ctx.globalAlpha = alpha * 0.3 * pulse;
    pxEllipse(ctx, sx, sy - 18 * s, 54 * s, 30 * s, '#5ccdFF');
    ctx.globalAlpha = alpha;
    pxDiamond(ctx, sx - 16 * s, sy - 20 * s, 29 * s, 50 * s, OUTLINE);
    pxDiamond(ctx, sx + 2 * s, sy - 34 * s, 37 * s, 77 * s, OUTLINE);
    pxDiamond(ctx, sx + 19 * s, sy - 17 * s, 25 * s, 44 * s, OUTLINE);
    pxDiamond(ctx, sx - 16 * s, sy - 20 * s, 24 * s, 44 * s, '#1f8ac4');
    pxDiamond(ctx, sx + 2 * s, sy - 34 * s, 32 * s, 70 * s, '#7ce7ff');
    pxDiamond(ctx, sx + 19 * s, sy - 17 * s, 20 * s, 38 * s, '#4cc9f0');
    pxDiamond(ctx, sx + 8 * s, sy - 22 * s, 14 * s, 36 * s, 'rgba(11,79,138,0.55)');
    pxDiamond(ctx, sx, sy - 44 * s, 12 * s, 22 * s, '#ffffff');
  } else if (d.kind === 'shroom') {
    for (const [ox, sc] of [[-14, 0.8], [3, 1.15], [19, 0.65]] as const) {
      pxRect(ctx, sx + (ox - 4) * s, sy - 14 * sc * s, 8 * sc * s, 15 * sc * s, '#e8ddc8');
      pxEllipse(ctx, sx + ox * s, sy - 15 * sc * s, 14 * sc * s, 8 * sc * s, '#c93b4a');
      pxRect(ctx, sx + (ox - 5) * s, sy - 19 * sc * s, 5, 5, '#ffffff');
    }
  } else {
    for (let i = 0; i < 11; i++) {
      const fx = sx + (-26 + hash2(d.seed * 3, i) * 54) * s;
      const fy = sy + (-4 - hash2(i, d.seed * 7) * 16) * s;
      pxRect(ctx, fx, fy, 4, 12 * s, '#1c7a3f');
      pxRect(ctx, fx - 5 + sway * 0.4, fy - 7, 13, 9, ['#ffd6e8', '#fff3a8', '#ffffff', '#ffb3c9'][i % 4]);
      pxRect(ctx, fx - 1 + sway * 0.4, fy - 4, 5, 5, '#ffb703');
    }
  }
  ctx.globalAlpha = 1;
}

function drawGroundIso(ctx: CanvasRenderingContext2D, g: G, w: number, h: number, t: number) {
  const S = ISO_S * g.zoom;
  const corners = [
    screenToWorldIso(g, -180, -180), screenToWorldIso(g, w + 180, -180),
    screenToWorldIso(g, -180, h + 180), screenToWorldIso(g, w + 180, h + 180),
  ];
  const minX = Math.min(...corners.map(c => c[0])), maxX = Math.max(...corners.map(c => c[0]));
  const minY = Math.min(...corners.map(c => c[1])), maxY = Math.max(...corners.map(c => c[1]));
  const T = 90;
  const i0 = Math.floor(minX / T) - 1, i1 = Math.floor(maxX / T) + 1;
  const j0 = Math.floor(minY / T) - 1, j1 = Math.floor(maxY / T) + 1;
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      const cx = i * T + T / 2, cy = j * T + T / 2;
      const [sx, sy] = worldToScreenIso(g, cx, cy);
      if (sx < -150 || sx > w + 150 || sy < -110 || sy > h + 110) continue;
      const checker = ((i + j) & 1) === 0;
      const hash = hash2(i, j);
      const dLane = distToAnyLane(cx, cy);
      const dRiver = distToSegs(cx, cy, RIVER);
      const dBlue = dist(cx, cy, BLUE_HOME.x, BLUE_HOME.y);
      const dRed = dist(cx, cy, RED_HOME.x, RED_HOME.y);
      const dBase = Math.min(dBlue, dRed);
      const dCamp = Math.min(...CAMPS.map(c => dist(cx, cy, c.x, c.y)));
      const outside = cx < 0 || cx > WORLD_W || cy < 0 || cy > WORLD_H;
      /* soft, low-contrast ground tones so characters and skill FX dominate */
      let tileShade = '#33543f';
      let kind = 'grass';
      if (dLane < 140) {
        kind = 'lane';
        tileShade = checker ? '#646e77' : '#5f6972';
        if (hash < 0.12) tileShade = '#69737c';
      } else if (dLane < 168) {
        kind = 'edge'; tileShade = checker ? '#42544a' : '#46584e';
      } else if (dRiver < 148) {
        kind = 'water';
        tileShade = checker ? '#1e6b9e' : '#1c6696';
        if (hash < 0.14) tileShade = '#22719f';
      } else if (dRiver < 180) {
        kind = 'bank'; tileShade = checker ? '#75684e' : '#70634a';
      } else if (dBase < 375) {
        kind = 'base';
        tileShade = checker ? '#555f69' : '#515b64';
        if (dBase > 330) tileShade = dBlue < dRed ? '#25617f' : '#7c2e38';
      } else if (dCamp < 258) {
        kind = 'camp';
        tileShade = checker ? '#68543e' : '#64503a';
        if (dCamp > 188 && dCamp < 214 && checker) tileShade = '#6d4a86';
      } else if (outside) {
        kind = 'forest'; tileShade = checker ? '#22402f' : '#203c2c';
      } else {
        tileShade = checker ? '#33543f' : '#31503c';
        if (hash < 0.1) tileShade = '#365740';
        if (cy < TOP_PAD + 320) tileShade = checker ? '#32523e' : '#2f4e3b';
      }
      const tileW = T * S * 2 + 4;
      const tileH = T * S + 2;
      /* one crisp diamond per tile at HD logical resolution (pixelated
         upscale keeps the pixel look) instead of many scattered blocks */
      ctx.fillStyle = tileShade;
      ctx.beginPath();
      ctx.moveTo(sx, sy - tileH / 2);
      ctx.lineTo(sx + tileW / 2, sy);
      ctx.lineTo(sx, sy + tileH / 2);
      ctx.lineTo(sx - tileW / 2, sy);
      ctx.closePath(); ctx.fill();
      if (kind === 'lane') {
        /* stone-slab seams + lit top edge on the road */
        ctx.strokeStyle = 'rgba(22,28,34,0.4)'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx, sy - tileH * 0.36); ctx.lineTo(sx + tileW * 0.36, sy);
        ctx.lineTo(sx, sy + tileH * 0.36); ctx.lineTo(sx - tileW * 0.36, sy);
        ctx.closePath(); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.beginPath(); ctx.moveTo(sx - tileW * 0.36, sy); ctx.lineTo(sx, sy - tileH * 0.36);
        ctx.lineTo(sx + tileW * 0.36, sy); ctx.stroke();
      }
      if (kind === 'grass' && hash < 0.42) {
        const ox = (hash2(i * 3, j) - 0.5) * T * S * 1.1;
        const oy = (hash2(i, j * 3) - 0.5) * T * S * 0.55;
        pxRect(ctx, sx + ox, sy + oy, 4, 7, hash < 0.2 ? 'rgba(80,140,95,0.55)' : 'rgba(24,58,40,0.5)');
        if (hash < 0.18) pxRect(ctx, sx - ox * 0.7, sy - oy * 0.7, 4, 6, 'rgba(90,150,100,0.45)');
      } else if (kind === 'lane') {
        if (hash < 0.22) {
          pxRect(ctx, sx - 12, sy - 3, 22, 3, 'rgba(24,30,38,0.35)');
          pxRect(ctx, sx - 2, sy + 2, 14, 3, 'rgba(24,30,38,0.3)');
        }
        if (hash > 0.88) pxRect(ctx, sx + 8, sy + 5, 12, 4, 'rgba(72,152,82,0.4)');
      } else if (kind === 'water') {
        const sparkle = (hash + t * 0.14) % 1;
        if (sparkle < 0.13) pxRect(ctx, sx - 13, sy - 2, 26, 4, 'rgba(210,245,255,0.75)');
        else if (sparkle < 0.2) pxRect(ctx, sx + 4, sy + 6, 15, 4, 'rgba(140,220,250,0.5)');
      } else if (kind === 'forest' && hash < 0.5) {
        pxDiamond(ctx, sx, sy - 12, 30, 42, hash < 0.25 ? '#14301f' : '#1a3d28');
      }
    }
  }
}

function drawGameIso(ctx: CanvasRenderingContext2D, g: G, w: number, h: number, t: number) {
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#16301f';
  ctx.fillRect(0, 0, w, h);
  const S = ISO_S * g.zoom;
  const shakeX = g.shake > 0 ? (Math.random() - 0.5) * g.shake : 0;
  const shakeY = g.shake > 0 ? (Math.random() - 0.5) * g.shake : 0;
  ctx.save();
  ctx.translate(snapPx(shakeX), snapPx(shakeY));
  drawGroundIso(ctx, g, w, h, t);
  const p = playerOf(g);
  const groundEllipse = (x: number, y: number, r: number, color: string, size = 4) => {
    const [sx, sy] = worldToScreenIso(g, x, y);
    pxEllipseOutline(ctx, sx, sy, r * 1.414 * S, r * 0.707 * S, color, size);
  };
  for (const d of g.decals) {
    const [sx, sy] = worldToScreenIso(g, d.x, d.y);
    ctx.globalAlpha = clamp(1 - d.life / d.maxLife, 0, 1) * 0.72;
    pxEllipse(ctx, sx, sy, d.r * 1.414 * S, d.r * 0.707 * S, d.lava ? '#2c1a12' : '#173d33');
    ctx.globalAlpha = clamp(1 - d.life / d.maxLife, 0, 1);
    const rng = mulberry(Math.floor(d.seed * 1000) + 5);
    for (let i = 0; i < 7; i++) {
      const a = rng() * Math.PI * 2;
      pxLine(ctx, sx, sy, sx + Math.cos(a) * d.r * 1.1 * S, sy + Math.sin(a) * d.r * 0.55 * S, 4, d.lava ? '#ff7b00' : '#38b6ff');
    }
    ctx.globalAlpha = 1;
  }
  if (g.hasMove && !p.dead) {
    const [sx, sy] = worldToScreenIso(g, g.moveTx, g.moveTy);
    const r = 17 + Math.sin(t * 8) * 3.5;
    pxEllipseOutline(ctx, sx, sy, r * 1.5, r * 0.75, '#3ddc84', 4);
    pxRect(ctx, sx - 3, sy - 3, 6, 6, '#3ddc84');
  }
  if (g.attackTarget >= 0) {
    const tgt = byId(g, g.attackTarget);
    if (tgt && !tgt.dead) groundEllipse(tgt.x, tgt.y, tgt.radius + 34, '#ffd60a', 5);
  }
  for (const u of g.units) {
    if (isStructure(u) && u.team !== p.team && !u.dead && !p.dead && dist(p.x, p.y, u.x, u.y) < u.range + 190) {
      const [sx, sy] = worldToScreenIso(g, u.x, u.y);
      ctx.globalAlpha = 0.1;
      pxEllipse(ctx, sx, sy, u.range * 1.414 * S, u.range * 0.707 * S, '#ff4757');
      ctx.globalAlpha = 0.55;
      pxEllipseOutline(ctx, sx, sy, u.range * 1.414 * S, u.range * 0.707 * S, '#ff4757', 4);
      ctx.globalAlpha = 1;
    }
  }
  for (const r of g.rings) {
    ctx.globalAlpha = 1 - r.life / 0.55;
    groundEllipse(r.x, r.y, r.r, r.color, 7);
    ctx.globalAlpha = 1;
  }
  /* isometric depth sorting by isoY = (x + y) / 2 */
  type DrawItem = { depth: number; run: () => void };
  const items: DrawItem[] = [];
  const onScreen = (x: number, y: number, pad = 190) => {
    const [sx, sy] = worldToScreenIso(g, x, y);
    return sx > -pad && sx < w + pad && sy > -pad - 130 && sy < h + pad;
  };
  for (const d of DECOR) {
    if (!onScreen(d.x, d.y, 150)) continue;
    const [dsx] = worldToScreenIso(g, d.x, d.y);
    const covering = g.units.some(u => !u.dead && u.x + u.y < d.x + d.y
      && dist(u.x, u.y, d.x, d.y) < (isStructure(u) ? 430 : 270)
      && Math.abs(worldToScreenIso(g, u.x, u.y)[0] - dsx) < (isStructure(u) ? 150 : 105));
    items.push({ depth: d.x + d.y, run: () => drawPixelDecor(ctx, g, d, t, covering ? 0.3 : 1) });
  }
  const redShield = baseShielded(g, 'red'), blueShield = baseShielded(g, 'blue');
  for (const u of g.units) {
    if (!onScreen(u.x, u.y, 230)) continue;
    if (isStructure(u)) {
      items.push({ depth: u.x + u.y, run: () => drawPixelTower(ctx, g, u, t, u.team === 'red' ? redShield : blueShield) });
    } else if (!u.dead) {
      const hidden = hiddenFromBlue(g, u);
      items.push({ depth: u.x + u.y, run: () => drawPixelUnit(ctx, g, u, t, hidden, p.team) });
    }
  }
  for (const b of BUSHES) {
    if (!onScreen(b.x, b.y, 190)) continue;
    items.push({
      depth: b.x + b.y + 170,
      run: () => {
        const [sx, sy] = worldToScreenIso(g, b.x, b.y);
        const occupied = g.units.some(u => !u.dead && !isStructure(u) && !hiddenFromBlue(g, u)
          && dist(u.x, u.y, b.x, b.y) < b.r + 30);
        ctx.globalAlpha = occupied ? 0.42 : 0.92;
        for (let i = 0; i < 15; i++) {
          const ox = (hash2(b.x, i * 7) - 0.5) * b.r * 1.9 * S;
          const oy = (hash2(i * 11, b.y) - 0.5) * b.r * 0.95 * S;
          const r = (30 + hash2(i, b.x + b.y) * 34) * (0.7 + S * 0.5);
          pxEllipse(ctx, sx + ox, sy + oy - 13, r + 3, r * 0.78 + 3, OUTLINE);
          pxEllipse(ctx, sx + ox, sy + oy - 13, r, r * 0.78,
            i % 3 === 0 ? '#2c5c3e' : i % 3 === 1 ? '#265236' : '#3a7450');
          pxEllipse(ctx, sx + ox - r * 0.3, sy + oy - 13 - r * 0.34, r * 0.42, r * 0.26, 'rgba(190,230,190,0.4)');
        }
        for (let i = 0; i < 9; i++) {
          pxRect(ctx, sx + (hash2(b.y, i * 3) - 0.5) * b.r * 1.7 * S,
            sy - 28 + (hash2(i * 5, b.x) - 0.5) * 30, 6, 6, 'rgba(175,210,180,0.5)');
        }
        ctx.globalAlpha = 1;
      },
    });
  }
  items.sort((a, b) => a.depth - b.depth);
  for (const it of items) it.run();

  for (const b of g.beams) {
    const alpha = 1 - b.life / b.maxLife;
    const [x1, y1] = worldToScreenIso(g, b.x1, b.y1);
    const [x2, y2] = worldToScreenIso(g, b.x2, b.y2);
    ctx.globalAlpha = alpha;
    pxLine(ctx, x1, y1 - (b.h1 ?? 52), x2, y2 - (b.h2 ?? 44), b.width + 7, b.color);
    pxLine(ctx, x1, y1 - (b.h1 ?? 52), x2, y2 - (b.h2 ?? 44), 4, '#ffffff');
    ctx.globalAlpha = 1;
  }
  for (const pr of g.projs) {
    const [sx, sy0] = worldToScreenIso(g, pr.x, pr.y + 52);
    const sy = sy0 - 54;
    const svx = pr.vx - pr.vy, svy = (pr.vx + pr.vy) / 2;
    const ang = Math.atan2(svy, svx);
    const fx = Math.cos(ang), fy = Math.sin(ang);
    if (pr.kind === 'arrow' || pr.kind === 'dagger') {
      pxLine(ctx, sx - fx * 19, sy - fy * 19, sx + fx * 15, sy + fy * 15, 5, '#e8d9b0');
      pxDiamond(ctx, sx + fx * 21, sy + fy * 21, 15, 15, pr.kind === 'dagger' ? pr.color : '#ffffff');
      pxRect(ctx, sx - fx * 24 - 5, sy - fy * 24 - 5, 10, 10, pr.team === 'blue' ? '#38b6ff' : '#ff4757');
    } else if (pr.kind === 'wave') {
      for (let i = -4; i <= 4; i++) {
        const a = ang + i * 0.24;
        pxRect(ctx, sx + Math.cos(a) * 36 - 5, sy + Math.sin(a) * 36 - 5, 11, 11, i % 2 ? pr.color : '#ffffff');
      }
    } else {
      const r = pr.kind === 'fireball' ? 19 : 13;
      ctx.globalAlpha = 0.4;
      pxEllipse(ctx, sx, sy, r * 1.5, r * 1.5, pr.color);
      ctx.globalAlpha = 1;
      pxEllipse(ctx, sx, sy, r, r, pr.color);
      pxRect(ctx, sx - 5, sy - 6, 10, 10, '#fff7c2');
    }
  }
  for (const pt of g.parts) {
    const [sx, sy0] = worldToScreenIso(g, pt.x, pt.y + 46);
    ctx.globalAlpha = 1 - pt.life / pt.maxLife;
    const size = Math.max(4, pt.size * 1.7);
    pxRect(ctx, sx - size / 2, sy0 - 48 - size / 2, size, size, pt.color);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const ft of g.texts) {
    const [sx, sy0] = worldToScreenIso(g, ft.x, ft.y + 92);
    ctx.globalAlpha = 1 - Math.max(0, ft.life - 0.6) / 0.5;
    ctx.font = `800 ${ft.size + 3}px "Noto Sans Thai", sans-serif`;
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,0.68)';
    ctx.strokeText(ft.text, sx, sy0 - 122);
    ctx.fillStyle = ft.color; ctx.fillText(ft.text, sx, sy0 - 122);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(getOverlay(w, h), 0, 0, w, h);
  for (let i = 0; i < 30; i++) {
    const mx = ((i * 197.3 + Math.sin(t * 0.6 + i) * 26) % w + w) % w;
    const my = ((i * 131.7 - t * (9 + (i % 5) * 3)) % h + h) % h;
    ctx.globalAlpha = 0.2 + 0.4 * Math.abs(Math.sin(t * 1.7 + i * 1.3));
    pxRect(ctx, mx, my, 4 + (i % 3) * 2, 4 + (i % 3) * 2, mx < w / 2 ? '#aee9ff' : '#ffd9a0');
  }
  ctx.globalAlpha = 1;
  if (p.dead) { ctx.fillStyle = 'rgba(60,0,10,0.28)'; ctx.fillRect(0, 0, w, h); }
}

/* isometric diamond minimap */
function minimapFit(w: number, h: number) {
  const rangeX = WORLD_W + WORLD_H, rangeY = (WORLD_W + WORLD_H) / 2;
  const scale = Math.min((w - 10) / rangeX, (h - 10) / rangeY);
  return { scale, ox: (w - rangeX * scale) / 2, oy: (h - rangeY * scale) / 2 };
}
function minimapPoint(x: number, y: number, w: number, h: number): [number, number] {
  const f = minimapFit(w, h);
  return [f.ox + ((x - y) + WORLD_H) * f.scale, f.oy + ((x + y) / 2) * f.scale];
}
function minimapToWorld(mx: number, my: number, w: number, h: number) {
  const f = minimapSketchFit(w, h);
  return {
    x: clamp(((mx - f.ox) / f.w) * WORLD_W, 0, WORLD_W),
    y: clamp(((my - f.oy) / f.h) * WORLD_H, 0, WORLD_H),
  };
}
function drawMinimapIso(ctx: CanvasRenderingContext2D, g: G, w: number, h: number) {
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#0e2417'; ctx.fillRect(0, 0, w, h);
  const corners: [number, number][] = [[0, 0], [WORLD_W, 0], [WORLD_W, WORLD_H], [0, WORLD_H]];
  ctx.fillStyle = '#1d4a2e';
  ctx.beginPath();
  corners.forEach(([x, y], i) => {
    const [sx, sy] = minimapPoint(x, y, w, h);
    if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
  });
  ctx.closePath(); ctx.fill();
  const strokeWorld = (pts: [number, number][], width: number, color: string) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = minimapPoint(pts[i][0], pts[i][1], w, h);
      const [x2, y2] = minimapPoint(pts[i + 1][0], pts[i + 1][1], w, h);
      pxLine(ctx, x1, y1, x2, y2, width, color);
    }
  };
  strokeWorld(RIVER, 6, 'rgba(43,159,216,0.9)');
  for (const lane of LANES) strokeWorld(lane, 5, '#9aa5b1');
  for (const b of BUSHES) {
    const [sx, sy] = minimapPoint(b.x, b.y, w, h);
    pxRect(ctx, sx - 3, sy - 3, 6, 6, 'rgba(61,220,132,0.85)');
  }
  for (const u of g.units) {
    if (u.dead || hiddenFromBlue(g, u)) continue;
    const [sx, sy] = minimapPoint(u.x, u.y, w, h);
    if (isStructure(u)) {
      pxDiamond(ctx, sx, sy, u.kind === 'base' ? 15 : 11, u.kind === 'base' ? 15 : 11, TEAM_COLOR[u.team]);
      pxRect(ctx, sx - 2, sy - 2, 4, 4, '#ffffff');
    } else if (u.isHero) {
      pxRect(ctx, sx - 5, sy - 5, 10, 10, u.isPlayer ? '#ffe45e' : '#ffffff');
      pxRect(ctx, sx - 4, sy - 4, 8, 8, TEAM_COLOR[u.team]);
    } else if (u.kind === 'jungle') {
      pxRect(ctx, sx - 3, sy - 3, 6, 6, '#c77dff');
    } else {
      ctx.globalAlpha = 0.85;
      pxRect(ctx, sx - 2, sy - 2, 4, 4, TEAM_COLOR[u.team]);
      ctx.globalAlpha = 1;
    }
  }
  const viewCorners = [
    screenToWorldIso(g, 0, 0), screenToWorldIso(g, g.viewW, 0),
    screenToWorldIso(g, g.viewW, g.viewH), screenToWorldIso(g, 0, g.viewH),
  ];
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath();
  viewCorners.forEach(([x, y], i) => {
    const [sx, sy] = minimapPoint(clamp(x, 0, WORLD_W), clamp(y, 0, WORLD_H), w, h);
    if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
  });
  ctx.closePath(); ctx.stroke();
}
/* legacy vector/pixel renderers are no longer used; the sketch renderer below is live */
void drawGame; void drawMinimap; void drawGameIso; void drawMinimapIso;

/* ============================== hand-drawn notebook renderer ==============================
   Round 1: pure Canvas 2D. The sketchbook map (cream paper, ink lanes,
   marker river, pines, rocks, crystal towers, throne Nexus), the eight
   stationery heroes, minions and jungle creeps are all drawn in code.
   One drawStationeryHero() paints both the hero-select thumbnails and
   the in-field heroes, so colours/weapons always match. */
const PAPER = '#f3ede0';
const INK = '#1e1e1e';
const MAP_IMG: { img: HTMLImageElement | null; ready: boolean } = { img: null, ready: false };
function ensureMapImage() { /* no image files: the map is drawn in code */ }
function w2s(g: G, x: number, y: number): [number, number] {
  return [g.viewW / 2 + (x - g.camX) * g.zoom, g.viewH * CAM_CY + (y - g.camY) * g.zoom];
}
/* wobbly hand-drawn ellipse stroke */
function inkEllipse(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number,
  color: string, width: number, seed = 0) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const wob = 1 + Math.sin(a * 3 + seed) * 0.025 + Math.sin(a * 7 + seed * 2) * 0.012;
    const px = cx + Math.cos(a) * rx * wob, py = cy + Math.sin(a) * ry * wob;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
}
function inkLine(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number,
  color: string, width: number) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2 + Math.sin(x1 * 0.7 + y1) * 1.6, (y1 + y2) / 2, x2, y2);
  ctx.stroke();
}
function sketchHpBar(ctx: CanvasRenderingContext2D, u: Unit, cx: number, topY: number, w: number) {
  const x = cx - w / 2, barH = u.isHero ? 8 : 7;
  ctx.fillStyle = 'rgba(251,247,234,0.92)';
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x - 3, topY - 3, w + 6, barH + (u.isHero ? 13 : 6), 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(34,32,28,0.16)';
  ctx.fillRect(x, topY, w, barH);
  const frac = clamp(u.hp / u.maxHp, 0, 1);
  ctx.fillStyle = u.team === 'blue' ? '#2fae5f' : u.team === 'red' ? '#e0323f' : '#8b4fc4';
  if (frac > 0) ctx.fillRect(x, topY, Math.max(2, w * frac), barH);
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  if (frac > 0) ctx.fillRect(x, topY, Math.max(2, w * frac), 2.5);
  if (u.shield > 0) { ctx.fillStyle = 'rgba(90,200,245,0.95)'; ctx.fillRect(x, topY, w * clamp(u.shield / u.maxHp, 0, 1), 3); }
  if (u.isHero) {
    ctx.fillStyle = 'rgba(34,32,28,0.14)'; ctx.fillRect(x, topY + barH + 2, w, 4.5);
    ctx.fillStyle = '#2b6fd8'; ctx.fillRect(x, topY + barH + 2, w * clamp(u.mp / u.maxMp, 0, 1), 4.5);
    ctx.fillStyle = '#fbf7ea'; ctx.strokeStyle = TEAM_COLOR[u.team]; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(x - 11, topY + 6, 11, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK; ctx.font = '700 12px "Noto Sans Thai", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(u.level), x - 11, topY + 7);
    ctx.font = '700 11px "Noto Sans Thai", sans-serif';
    const label = heroLabel(u);
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(244,239,225,0.9)';
    ctx.strokeText(label, cx, topY - 13, 140);
    ctx.fillStyle = u.isPlayer ? '#9a6200' : INK;
    ctx.fillText(label, cx, topY - 13, 140);
  }
  /* ชื่อป้อมซ่อนสนิท: วาดเฉพาะหลอดเลือดป้อม ไม่วาดชื่อป้อมเหนือหัวอีก */
  if (u.grievousT > 0) {
    ctx.fillStyle = '#d97a00'; ctx.font = '700 11px "Noto Sans Thai", sans-serif';
    ctx.textAlign = 'left'; ctx.fillText('ตัดฮีล', x + w + 7, topY + 4);
  }
}
/* ===== วงเตือนสกิลบอสบนพื้น: แดง/ม่วง เห็นชัด เติมสีตามเวลาเตือนที่เหลือ
   วาดใต้ตัวละคร ขนาดวงตรงรัศมีจริง (วงกลมจริง ไม่บีบวงรี) หลบตามวงได้เป๊ะ ===== */
function drawBossFx(ctx: CanvasRenderingContext2D, g: G, t: number) {
  const z = g.zoom;
  for (const fx of g.bossFx) {
    const [sx, sy] = w2s(g, fx.x, fx.y);
    if (sx < -520 || sx > g.viewW + 520 || sy < -520 || sy > g.viewH + 520) continue;
    const prog = fx.warnMax > 0 ? clamp(1 - fx.warnT / fx.warnMax, 0, 1) : 1;
    const active = fx.warnT <= 0;
    const pulse = 0.72 + Math.sin(t * 14) * 0.28;
    ctx.save();
    ctx.fillStyle = `rgba(224,50,63,${active ? 0.34 : 0.13 + prog * 0.2})`;
    ctx.strokeStyle = fx.color;
    ctx.lineWidth = 3.6;
    ctx.globalAlpha = active ? 1 : pulse;
    if (fx.kind === 'circle') {
      ctx.beginPath(); ctx.arc(sx, sy, fx.r * z, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = `rgba(224,50,63,${0.3 + prog * 0.3})`;
      ctx.beginPath(); ctx.arc(sx, sy, fx.r * prog * z, 0, 7); ctx.fill();
      ctx.strokeStyle = '#e0323f'; ctx.lineWidth = 2.2; ctx.setLineDash([9, 7]);
      ctx.beginPath(); ctx.arc(sx, sy, fx.r * z, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    } else if (fx.kind === 'line') {
      ctx.translate(sx, sy); ctx.rotate(fx.angle);
      ctx.beginPath(); ctx.rect(0, -fx.width / 2 * z, fx.len * z, fx.width * z); ctx.fill(); ctx.stroke();
      ctx.fillStyle = `rgba(224,50,63,${0.3 + prog * 0.3})`;
      ctx.fillRect(0, -fx.width / 2 * z, fx.len * prog * z, fx.width * z);
      ctx.strokeStyle = '#e0323f'; ctx.lineWidth = 2.2; ctx.setLineDash([9, 7]);
      ctx.strokeRect(0, -fx.width / 2 * z, fx.len * z, fx.width * z); ctx.setLineDash([]);
    } else if (fx.kind === 'ring') {
      ctx.beginPath();
      ctx.arc(sx, sy, fx.r * z, 0, 7);
      ctx.arc(sx, sy, fx.width * z, 0, 7, true);
      ctx.fill('evenodd');
      ctx.beginPath(); ctx.arc(sx, sy, fx.r * z, 0, 7); ctx.stroke();
      ctx.strokeStyle = '#e0323f';
      ctx.beginPath(); ctx.arc(sx, sy, fx.width * z, 0, 7); ctx.stroke();
      if (active) {
        const waveR = fx.width + (fx.r - fx.width) * (1 - Math.max(0, fx.activeT) / fx.activeMax);
        ctx.strokeStyle = '#ff8c00'; ctx.lineWidth = 20 * z; ctx.globalAlpha = 0.85;
        ctx.beginPath(); ctx.arc(sx, sy, waveR * z, 0, 7); ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(255,140,0,${0.12 + prog * 0.22})`;
        ctx.beginPath();
        ctx.arc(sx, sy, (fx.width + (fx.r - fx.width) * prog) * z, 0, 7);
        ctx.arc(sx, sy, fx.width * z, 0, 7, true);
        ctx.fill('evenodd');
      }
    } else {
      ctx.beginPath(); ctx.moveTo(sx, sy);
      ctx.arc(sx, sy, fx.len * z, fx.angle - fx.width, fx.angle + fx.width);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = `rgba(255,140,0,${active ? 0.3 : 0.1 + prog * 0.22})`;
      ctx.beginPath(); ctx.moveTo(sx, sy);
      ctx.arc(sx, sy, fx.len * (active ? 1 : prog) * z, fx.angle - fx.width, fx.angle + fx.width);
      ctx.closePath(); ctx.fill();
      if (active) {
        for (let i = 0; i < 7; i++) {
          const a = fx.angle - fx.width + (i / 6) * fx.width * 2;
          inkLine(ctx, sx + Math.cos(a) * 40 * z, sy + Math.sin(a) * 40 * z,
            sx + Math.cos(a) * fx.len * z, sy + Math.sin(a) * fx.len * z,
            ['#e0323f', '#ff8c00', '#ffd60a'][i % 3], 5);
        }
      }
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
/* ===== บอสดีไซน์ใหม่ น่าเกรงขาม ธีมเครื่องเขียน ตัวใหญ่ >=2.5 เท่าฮีโร่ =====
   INKLORD ร่างขวดหมึกยักษ์น้ำเงินดำ หัวปลายปากกาหมึกซึมทองเป็นมงกุฎ
   รอยแตกหมึกไหล ตาเรืองแสงม่วงดุ ไม่ยิ้ม หนวดหมึก 4 เส้นเคลื่อนไหวตลอด
   CRAYLORD มังกรสีเทียนแดงส้มแตกลายงา เขาเป็นสีเทียนหัก ปีกเศษกระดาษ
   ระบายสีขาดๆ ตาเรืองแสงส้มดุ ฟันปลายสีเทียน หางพู่กันยักษ์สะบัดตลอด
   ตอนเกิด/โกรธเลือด<30%: ตัวสั่น ตาเรืองแสงแรง เส้นสปีดรอบตัว
   พิกัดสัมพัทธ์ S = ความสูงตัว วาดในกรอบที่ translate/scale มาแล้ว */
function drawBossArt(ctx: CanvasRenderingContext2D, u: Unit, S: number, t: number) {
  const ink = u.bossKind === 'inklord';
  const enraged = u.hp / u.maxHp < 0.3 || u.bossSpawnT > 0;
  const glow = enraged ? 1 : 0.55 + Math.sin(t * 3) * 0.15;
  if (enraged) ctx.translate(Math.sin(t * 46 + u.id) * S * 0.012, Math.cos(t * 39) * S * 0.008);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  /* เส้นสปีดหมึก/สีรอบตัวตอนเกิดและตอนโกรธ */
  if (enraged) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + Math.sin(t * 6 + i) * 0.08;
      const r1 = S * (0.52 + (i % 3) * 0.07), r2 = r1 + S * (0.16 + ((i * 37) % 10) / 60);
      ctx.strokeStyle = ink ? (i % 2 ? '#8b4fc4' : '#1e1e1e') : (i % 2 ? '#ff8c00' : '#e0323f');
      ctx.lineWidth = Math.max(2, S * 0.016);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, -S * 0.48 + Math.sin(a) * r1 * 0.82);
      ctx.lineTo(Math.cos(a) * r2, -S * 0.48 + Math.sin(a) * r2 * 0.82);
      ctx.stroke();
    }
  }
  const angryEye = (ex: number, ey: number, r: number, col: string, side: number) => {
    ctx.save();
    ctx.shadowColor = col; ctx.shadowBlur = r * 3.2 * glow;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(ex, ey, r, r * 0.72, side * 0.35, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff7e0';
    ctx.beginPath(); ctx.arc(ex + side * r * 0.18, ey, r * 0.34, 0, 7); ctx.fill();
    ctx.fillStyle = '#14081f';
    ctx.beginPath(); ctx.ellipse(ex + side * r * 0.18, ey, r * 0.15, r * 0.3, 0, 0, 7); ctx.fill();
    ctx.restore();
    /* คิ้วขมวดเฉียงลงเข้ากลาง */
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(3, S * 0.028);
    ctx.beginPath();
    ctx.moveTo(ex - side * r * 1.5, ey - r * 1.5);
    ctx.lineTo(ex + side * r * 0.9, ey - r * 0.55);
    ctx.stroke();
  };
  if (ink) {
    /* หนวดหมึก 4 เส้นรอบตัว เคลื่อนไหวตลอด (วาดหลังตัว 2 เส้น) */
    const tentacle = (side: number, lift: number, phase: number, front: boolean) => {
      const bx = side * S * 0.27, by = -S * lift;
      const wave = Math.sin(t * 3.1 + phase) * S * 0.09;
      const mx = side * S * 0.55, my = by + S * 0.1 + wave;
      const tx = side * S * 0.72, ty = by - S * 0.16 + Math.cos(t * 2.6 + phase) * S * 0.1;
      ctx.strokeStyle = front ? '#1b2440' : '#0d1226';
      ctx.lineWidth = S * 0.085;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(mx, my, tx, ty); ctx.stroke();
      ctx.lineWidth = S * 0.045;
      ctx.beginPath(); ctx.moveTo(mx, my); ctx.quadraticCurveTo(side * S * 0.68, ty + S * 0.06, tx + side * S * 0.1, ty - S * 0.05); ctx.stroke();
      ctx.fillStyle = '#8b4fc4';
      for (let i = 1; i <= 3; i++) {
        const f = i / 4;
        ctx.beginPath();
        ctx.arc(bx + (tx - bx) * f, by + (ty - by) * f + Math.sin(f * 3 + phase) * S * 0.03, S * 0.018, 0, 7);
        ctx.fill();
      }
    };
    tentacle(-1, 0.52, 0, false); tentacle(1, 0.58, 2.1, false);
    /* ร่างขวดหมึกยักษ์น้ำเงินดำเกือบดำ */
    const bodyG = ctx.createLinearGradient(-S * 0.3, 0, S * 0.3, 0);
    bodyG.addColorStop(0, '#05070f'); bodyG.addColorStop(0.38, '#16203c');
    bodyG.addColorStop(0.62, '#1d2a4d'); bodyG.addColorStop(1, '#04060c');
    ctx.fillStyle = bodyG; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(3, S * 0.034);
    ctx.beginPath();
    ctx.moveTo(-S * 0.3, 0); ctx.lineTo(-S * 0.3, -S * 0.5);
    ctx.quadraticCurveTo(-S * 0.3, -S * 0.68, -S * 0.15, -S * 0.72);
    ctx.lineTo(S * 0.15, -S * 0.72);
    ctx.quadraticCurveTo(S * 0.3, -S * 0.68, S * 0.3, -S * 0.5);
    ctx.lineTo(S * 0.3, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    /* ผิวหมึกในขวด + ฟองหมึก */
    ctx.fillStyle = 'rgba(90,40,160,0.55)';
    ctx.beginPath();
    ctx.moveTo(-S * 0.27, -S * 0.56);
    for (let i = 0; i <= 6; i++) ctx.lineTo(-S * 0.27 + i * S * 0.09, -S * 0.56 + Math.sin(t * 2.4 + i * 1.4) * S * 0.018);
    ctx.lineTo(S * 0.27, -S * 0.02); ctx.lineTo(-S * 0.27, -S * 0.02); ctx.closePath(); ctx.fill();
    /* คอขวด + เกลียวฝา */
    ctx.fillStyle = '#0a0f22'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2.5, S * 0.03);
    ctx.beginPath(); ctx.roundRect(-S * 0.16, -S * 0.84, S * 0.32, S * 0.14, S * 0.03); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#3d4a75'; ctx.lineWidth = Math.max(2, S * 0.02);
    for (const yy of [-0.8, -0.76]) { ctx.beginPath(); ctx.moveTo(-S * 0.16, S * yy); ctx.lineTo(S * 0.16, S * yy); ctx.stroke(); }
    /* มงกุฎปลายปากกาหมึกซึมทองแหลม */
    const nibG = ctx.createLinearGradient(-S * 0.14, 0, S * 0.14, 0);
    nibG.addColorStop(0, '#8a5a00'); nibG.addColorStop(0.5, '#ffd60a'); nibG.addColorStop(1, '#b8860b');
    for (const [ox, hh, ww] of [[-0.15, 0.13, 0.055], [0.15, 0.13, 0.055], [0, 0.24, 0.11]] as const) {
      ctx.fillStyle = nibG; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, S * 0.024);
      ctx.beginPath();
      ctx.moveTo(S * (ox - ww), -S * 0.82);
      ctx.quadraticCurveTo(S * (ox - ww * 0.4), -S * (0.82 + hh * 0.7), S * ox, -S * (0.82 + hh));
      ctx.quadraticCurveTo(S * (ox + ww * 0.4), -S * (0.82 + hh * 0.7), S * (ox + ww), -S * 0.82);
      ctx.quadraticCurveTo(S * ox, -S * 0.78, S * (ox - ww), -S * 0.82);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.strokeStyle = '#5c3d00'; ctx.lineWidth = Math.max(2, S * 0.018);
    ctx.beginPath(); ctx.moveTo(0, -S * 1.04); ctx.lineTo(0, -S * 0.9); ctx.stroke();
    ctx.fillStyle = '#5c3d00'; ctx.beginPath(); ctx.arc(0, -S * 0.9, S * 0.016, 0, 7); ctx.fill();
    /* รอยแตกหมึกไหลเรืองแสงม่วง */
    ctx.strokeStyle = '#b388ff'; ctx.lineWidth = Math.max(2, S * 0.02);
    ctx.save(); ctx.shadowColor = '#8b4fc4'; ctx.shadowBlur = 12 * glow;
    for (const pts of [
      [[-0.2, -0.62], [-0.14, -0.5], [-0.19, -0.38], [-0.12, -0.26]],
      [[0.22, -0.58], [0.16, -0.46], [0.21, -0.33]],
      [[0.02, -0.68], [-0.03, -0.58], [0.03, -0.48]],
    ] as const) {
      ctx.beginPath();
      pts.forEach(([px, py], i) => { if (i === 0) ctx.moveTo(S * px, S * py); else ctx.lineTo(S * px, S * py); });
      ctx.stroke();
    }
    ctx.restore();
    /* ป้ายขวดหมึก */
    ctx.fillStyle = '#e9dfc4'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, S * 0.022);
    ctx.beginPath(); ctx.roundRect(-S * 0.17, -S * 0.3, S * 0.34, S * 0.17, S * 0.02); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#241243';
    ctx.beginPath();
    ctx.moveTo(0, -S * 0.28);
    ctx.quadraticCurveTo(S * 0.045, -S * 0.2, S * 0.03, -S * 0.165);
    ctx.quadraticCurveTo(0, -S * 0.145, -S * 0.03, -S * 0.165);
    ctx.quadraticCurveTo(-S * 0.045, -S * 0.2, 0, -S * 0.28);
    ctx.fill();
    /* ตาเรืองแสงม่วงดุ + ปากคว่ำเขี้ยว ไม่ยิ้ม */
    angryEye(-S * 0.13, -S * 0.44, S * 0.052, '#b388ff', -1);
    angryEye(S * 0.13, -S * 0.44, S * 0.052, '#b388ff', 1);
    ctx.strokeStyle = '#e9dfc4'; ctx.lineWidth = Math.max(3, S * 0.03);
    ctx.beginPath(); ctx.arc(0, -S * 0.3, S * 0.09, Math.PI * 1.18, Math.PI * 1.82); ctx.stroke();
    ctx.fillStyle = '#fbf7ea'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.5, S * 0.016);
    for (const fx of [-0.055, 0.055]) {
      ctx.beginPath();
      ctx.moveTo(S * (fx - 0.02), -S * 0.365); ctx.lineTo(S * (fx + 0.02), -S * 0.365); ctx.lineTo(S * fx, -S * 0.315);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    tentacle(-1, 0.3, 4.2, true); tentacle(1, 0.24, 1.1, true);
    /* หยดหมึกร่วงรอบตัว */
    ctx.fillStyle = '#241243';
    for (let i = 0; i < 7; i++) {
      const fall = (t * 0.55 + i * 0.17) % 1;
      ctx.globalAlpha = 0.9 * (1 - fall);
      const dx = Math.sin(i * 2.7) * S * 0.42;
      ctx.beginPath(); ctx.ellipse(dx, -S * 0.72 + fall * S * 0.72, S * 0.02, S * 0.034, 0, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else {
    /* หางพู่กันยักษ์สะบัดตลอด */
    const swish = Math.sin(t * 2.8) * S * 0.12;
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = S * 0.075;
    ctx.beginPath(); ctx.moveTo(-S * 0.2, -S * 0.2);
    ctx.quadraticCurveTo(-S * 0.52, -S * 0.12 + swish * 0.5, -S * 0.68, -S * 0.34 + swish); ctx.stroke();
    ctx.strokeStyle = '#c9ced6'; ctx.lineWidth = S * 0.09;
    ctx.beginPath(); ctx.moveTo(-S * 0.62, -S * 0.29 + swish * 0.9); ctx.lineTo(-S * 0.7, -S * 0.37 + swish); ctx.stroke();
    for (let i = -3; i <= 3; i++) {
      ctx.strokeStyle = i % 2 ? '#e8542a' : '#c22f1c'; ctx.lineWidth = S * 0.032;
      ctx.beginPath(); ctx.moveTo(-S * 0.7, -S * 0.37 + swish);
      ctx.quadraticCurveTo(-S * 0.82, -S * 0.42 + swish + i * S * 0.035, -S * 0.94, -S * 0.4 + swish * 1.25 + i * S * 0.055);
      ctx.stroke();
    }
    /* ปีกเศษกระดาษระบายสีขาดๆ */
    for (const side of [-1, 1]) {
      const flap = Math.sin(t * 3.4 + (side < 0 ? 0 : 1.2)) * S * 0.05;
      ctx.save(); ctx.translate(side * S * 0.16, -S * 0.56); ctx.scale(side, 1);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(S * 0.34, -S * 0.3 + flap); ctx.lineTo(S * 0.3, -S * 0.12 + flap);
      ctx.lineTo(S * 0.46, -S * 0.16 + flap); ctx.lineTo(S * 0.34, S * 0.02);
      ctx.lineTo(S * 0.44, S * 0.08); ctx.lineTo(S * 0.2, S * 0.14);
      ctx.lineTo(S * 0.24, S * 0.24); ctx.lineTo(0, S * 0.16);
      ctx.closePath();
      ctx.fillStyle = '#f3d9ae'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2.5, S * 0.028); ctx.stroke();
      ctx.clip();
      for (let i = 0; i < 6; i++) {
        ctx.strokeStyle = ['#e0323f', '#ff8c00', '#ffd60a'][i % 3]; ctx.lineWidth = S * 0.03;
        ctx.beginPath();
        ctx.moveTo(S * 0.02, -S * 0.2 + i * S * 0.07 + flap * 0.5);
        ctx.lineTo(S * 0.46, -S * 0.26 + i * S * 0.07 + flap);
        ctx.stroke();
      }
      ctx.restore();
    }
    /* ลำตัวแท่งสีเทียนแดงส้มแตกลายงา */
    const bodyG = ctx.createLinearGradient(-S * 0.24, 0, S * 0.24, 0);
    bodyG.addColorStop(0, '#8f1d0e'); bodyG.addColorStop(0.4, '#e8542a');
    bodyG.addColorStop(0.65, '#f2703a'); bodyG.addColorStop(1, '#7a180a');
    ctx.fillStyle = bodyG; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(3, S * 0.034);
    ctx.beginPath(); ctx.roundRect(-S * 0.24, -S * 0.68, S * 0.48, S * 0.68, S * 0.09); ctx.fill(); ctx.stroke();
    /* ฉลากกระดาษห่อสีเทียน + ลายซิกแซก */
    ctx.fillStyle = '#f7e3b8';
    ctx.fillRect(-S * 0.24, -S * 0.4, S * 0.48, S * 0.2);
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, S * 0.022);
    ctx.strokeRect(-S * 0.24, -S * 0.4, S * 0.48, S * 0.2);
    ctx.strokeStyle = '#c22f1c'; ctx.lineWidth = Math.max(2, S * 0.024);
    ctx.beginPath();
    for (let i = 0; i <= 8; i++) {
      const px = -S * 0.22 + i * S * 0.055, py = -S * 0.3 + (i % 2 ? -S * 0.035 : S * 0.035);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    /* ลายงาแตกบนตัว */
    ctx.strokeStyle = 'rgba(90,18,6,0.75)'; ctx.lineWidth = Math.max(1.8, S * 0.018);
    for (const pts of [
      [[-0.18, -0.64], [-0.1, -0.54], [-0.16, -0.45]],
      [[0.17, -0.6], [0.1, -0.5], [0.15, -0.43]],
      [[-0.14, -0.16], [-0.06, -0.09], [-0.12, -0.03]],
      [[0.13, -0.14], [0.07, -0.07], [0.12, -0.02]],
    ] as const) {
      ctx.beginPath();
      pts.forEach(([px, py], i) => { if (i === 0) ctx.moveTo(S * px, S * py); else ctx.lineTo(S * px, S * py); });
      ctx.stroke();
    }
    /* แขนกรงเล็บปลายสีเทียน + ขา */
    for (const side of [-1, 1]) {
      const swing = Math.sin(t * 2.6 + (side < 0 ? 0 : Math.PI)) * S * 0.04;
      ctx.strokeStyle = '#c23a1c'; ctx.lineWidth = S * 0.085;
      ctx.beginPath(); ctx.moveTo(side * S * 0.22, -S * 0.52);
      ctx.quadraticCurveTo(side * S * 0.4, -S * 0.4 + swing, side * S * 0.42, -S * 0.24 + swing); ctx.stroke();
      ctx.fillStyle = '#ffd60a'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.8, S * 0.02);
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(side * S * 0.42 + i * S * 0.045 - S * 0.02, -S * 0.24 + swing);
        ctx.lineTo(side * S * 0.42 + i * S * 0.045 + S * 0.02, -S * 0.24 + swing);
        ctx.lineTo(side * S * 0.42 + i * S * 0.06, -S * 0.13 + swing);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = '#8f1d0e';
      ctx.beginPath(); ctx.ellipse(side * S * 0.15, -S * 0.015, S * 0.13, S * 0.045, 0, 0, 7); ctx.fill(); ctx.stroke();
    }
    /* หัวมังกร + เขาเป็นสีเทียนหักแหลม 2 ข้าง */
    for (const [ox, col, rot] of [[-0.13, '#ffd60a', -0.5], [0.1, '#e0323f', 0.42]] as const) {
      ctx.save(); ctx.translate(S * ox, -S * 0.9); ctx.rotate(rot);
      ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, S * 0.024);
      ctx.beginPath();
      ctx.moveTo(-S * 0.045, 0); ctx.lineTo(-S * 0.04, -S * 0.15);
      ctx.lineTo(-S * 0.012, -S * 0.11); ctx.lineTo(S * 0.008, -S * 0.19);
      ctx.lineTo(S * 0.03, -S * 0.12); ctx.lineTo(S * 0.045, 0);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#e8542a'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(3, S * 0.032);
    ctx.beginPath(); ctx.ellipse(S * 0.03, -S * 0.8, S * 0.27, S * 0.19, -0.08, 0, 7); ctx.fill(); ctx.stroke();
    /* จมูกยื่น + ควันสีเทียน */
    ctx.fillStyle = '#d63a1f';
    ctx.beginPath(); ctx.roundRect(S * 0.14, -S * 0.86, S * 0.26, S * 0.17, S * 0.06); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5c1408';
    for (const nx of [0.3, 0.37]) { ctx.beginPath(); ctx.arc(S * nx, -S * 0.8, S * 0.018, 0, 7); ctx.fill(); }
    ctx.strokeStyle = 'rgba(90,80,70,0.65)'; ctx.lineWidth = Math.max(2, S * 0.02);
    for (let i = 0; i < 2; i++) {
      const rise = (t * 0.7 + i * 0.5) % 1;
      ctx.globalAlpha = 0.7 * (1 - rise);
      ctx.beginPath();
      ctx.arc(S * 0.38 + Math.sin(t * 3 + i * 2) * S * 0.03, -S * 0.88 - rise * S * 0.16, S * (0.025 + rise * 0.04), 0, 7);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    /* ฟันเป็นปลายสีเทียนแหลม + ปากแยกเขี้ยว ไม่ยิ้ม */
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(3, S * 0.028);
    ctx.beginPath(); ctx.moveTo(-S * 0.1, -S * 0.7); ctx.quadraticCurveTo(S * 0.14, -S * 0.66, S * 0.38, -S * 0.7); ctx.stroke();
    const toothCols = ['#fbf7ea', '#ffd60a', '#ff8c00', '#fbf7ea', '#ffd60a'];
    for (let i = 0; i < 5; i++) {
      const tx = -S * 0.04 + i * S * 0.09;
      ctx.fillStyle = toothCols[i]; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.5, S * 0.016);
      ctx.beginPath();
      ctx.moveTo(tx - S * 0.028, -S * 0.695); ctx.lineTo(tx + S * 0.028, -S * 0.695); ctx.lineTo(tx, -S * 0.615);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    angryEye(-S * 0.08, -S * 0.84, S * 0.05, '#ffb703', -1);
    angryEye(S * 0.14, -S * 0.85, S * 0.05, '#ffb703', 1);
  }
}
/* ===== stationery units: Canvas 2D เส้นขอบ #1e1e1e ไม่ใช้ .png =====
   มินเนี่ยนตีใกล้ = Push Pin Soldier (ตัวกลม สีทีม) · ตีไกล = Mini Pencil Archer
   รถถัง = Sharpener Tank (เหลี่ยม มีล้อ รูเหลาเป็นปืน)
   STAPLE FANG / PAPERCLIP MAW PACK / ORIGAMI TALON FLOCK /
   INKWELL WARDEN / EMBER STAMP BRUTE / CRUMPLED TITAN (ตายแตกเป็นก้อนเล็ก)
   INKLORD = จอมขวดหมึกยักษ์ · CRAYLORD = มังกรสีเทียนยักษ์ (drawBossArt) */
function drawStationeryUnit(ctx: CanvasRenderingContext2D, g: G, u: Unit, t: number, alpha: number): boolean {
  const [sx, sy] = w2s(g, u.x, u.y);
  const hgt = u.drawH * g.zoom * 1.15;
  const dir = u.faceDir;
  const blend = clamp(u.moveBlend, 0, 1.15);
  const phase = u.walkCycle;
  const col = TEAM_COLOR[u.team];
  const bob = -Math.abs(Math.sin(phase)) * 6 * blend + Math.sin(t * 2.2 + u.id) * hgt * 0.01;
  ctx.globalAlpha = alpha;
  /* เงาวงใหญ่ใต้ตัวบอส */
  ctx.fillStyle = u.kind === 'boss' ? 'rgba(30,20,50,0.42)' : 'rgba(70,64,52,0.3)';
  ctx.beginPath(); ctx.ellipse(sx, sy + 3, hgt * (u.kind === 'boss' ? 0.52 : 0.32), hgt * (u.kind === 'boss' ? 0.13 : 0.09), 0, 0, 7); ctx.fill();
  inkEllipse(ctx, sx, sy + 3, hgt * (u.kind === 'boss' ? 0.54 : 0.34), hgt * (u.kind === 'boss' ? 0.14 : 0.1), u.kind === 'boss' || u.kind === 'jungle' ? '#8b4fc4' : col, u.kind === 'boss' ? 3.4 : 2.4, u.id);
  const eye = (ex: number, ey: number, r: number) => {
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.2, r * 0.22);
    ctx.beginPath(); ctx.arc(ex, ey, r, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(ex + r * 0.25, ey, r * 0.5, 0, 7); ctx.fill();
  };
  const smile = (mx: number, my: number, r: number) => {
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.6, r * 0.3); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(mx, my, r, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  };
  /* ครีปป่าหน้าดุ: คิ้วขมวด + ปากคว่ำแยกเขี้ยว ไม่ยิ้มหวาน */
  const grr = (mx: number, my: number, r: number, eyeY: number, eyeDx: number) => {
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, r * 0.34); ctx.lineCap = 'round';
    for (const s2 of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(mx + s2 * eyeDx * 1.7, eyeY - r * 1.15);
      ctx.lineTo(mx + s2 * eyeDx * 0.35, eyeY - r * 0.45);
      ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(mx, my + r * 0.75, r, Math.PI * 1.18, Math.PI * 1.82); ctx.stroke();
    ctx.fillStyle = '#fbf7ea'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.2, r * 0.16);
    for (const s2 of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(mx + s2 * r * 0.62 - r * 0.2, my - r * 0.02);
      ctx.lineTo(mx + s2 * r * 0.62 + r * 0.2, my - r * 0.02);
      ctx.lineTo(mx + s2 * r * 0.62, my + r * 0.42);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  };
  ctx.save();
  ctx.translate(sx, sy + bob);
  ctx.scale(dir, 1);
  const S = hgt;
  if (u.kind === 'boss') {
    drawBossArt(ctx, u, S, t);
  } else if (u.kind === 'jungle') {
    const nm = u.name;
    if (nm.includes('STAPLE FANG')) {
      /* STAPLE FANG: ตัวเครื่องเย็บกระดาษตะแคง ปากเย็บอ้าเห็นเขี้ยวลวดเย็บ */
      ctx.fillStyle = 'rgba(30,30,60,0.5)';
      ctx.beginPath(); ctx.ellipse(S * 0.1, S * 0.02, S * 0.42, S * 0.12, 0, 0, 7); ctx.fill();
      ctx.save(); ctx.translate(0, -S * 0.2); ctx.rotate(-0.5);
      ctx.fillStyle = '#2b2b4a'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, S * 0.04);
      ctx.beginPath(); ctx.roundRect(-S * 0.34, -S * 0.16, S * 0.5, S * 0.32, S * 0.08); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8b4fc4';
      ctx.beginPath(); ctx.roundRect(S * 0.16, -S * 0.09, S * 0.16, S * 0.18, S * 0.03); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e8c766';
      ctx.beginPath(); ctx.roundRect(S * 0.3, -S * 0.06, S * 0.1, S * 0.12, S * 0.02); ctx.fill(); ctx.stroke();
      ctx.restore();
      /* ขากรรไกรเครื่องเย็บ + เขี้ยวลวดเย็บเรียงเป็นฟัน */
      ctx.fillStyle = '#8d99ae'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, S * 0.035);
      ctx.beginPath(); ctx.roundRect(-S * 0.3, -S * 0.62, S * 0.62, S * 0.13, S * 0.04); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d7dee8';
      for (let i = 0; i < 5; i++) {
        const tx = -S * 0.22 + i * S * 0.12;
        ctx.beginPath();
        ctx.moveTo(tx - S * 0.035, -S * 0.49); ctx.lineTo(tx + S * 0.035, -S * 0.49); ctx.lineTo(tx, -S * 0.38);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      eye(S * 0.05, -S * 0.42, S * 0.07);
      eye(S * 0.24, -S * 0.42, S * 0.07);
      grr(S * 0.14, -S * 0.3, S * 0.06, -S * 0.42, S * 0.1);
      for (const s2 of [-1, 1]) {
        ctx.fillStyle = '#2b2b4a'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.6, S * 0.03);
        ctx.beginPath(); ctx.ellipse(s2 * S * 0.22, -S * 0.02, S * 0.11, S * 0.06, 0, 0, 7); ctx.fill(); ctx.stroke();
      }
    } else if (nm.includes('PAPERCLIP MAW PACK')) {
      /* PAPERCLIP MAW PACK: คลิปหนีบกระดาษ 3 ตัว ปากคลิปเป็นเขี้ยว */
      for (let i = -1; i <= 1; i++) {
        const ox = i * S * 0.3, oy = Math.abs(i) * S * 0.06 - S * 0.05 + Math.sin(t * 4 + i * 2) * S * 0.015;
        ctx.strokeStyle = '#8d99ae'; ctx.lineWidth = S * 0.055; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.roundRect(ox - S * 0.09, oy - S * 0.2, S * 0.18, S * 0.4, S * 0.09); ctx.stroke();
        ctx.strokeStyle = '#d7dee8'; ctx.lineWidth = S * 0.035;
        ctx.beginPath(); ctx.roundRect(ox - S * 0.05, oy - S * 0.14, S * 0.1, S * 0.28, S * 0.05); ctx.stroke();
        eye(ox - S * 0.03, oy - S * 0.24, S * 0.035);
        eye(ox + S * 0.05, oy - S * 0.24, S * 0.035);
        grr(ox + S * 0.01, oy - S * 0.13, S * 0.04, oy - S * 0.24, S * 0.045);
      }
    } else if (nm.includes('ORIGAMI TALON FLOCK')) {
      /* ORIGAMI TALON FLOCK: นกโอริกามิกระดาษพับ 4 ตัว กรงเล็บแหลมลอยเหนือพื้น */
      for (let i = 0; i < 4; i++) {
        const ox = (i - 1.5) * S * 0.22, oy = -S * (0.42 + (i % 2) * 0.14) + Math.sin(t * 3 + i * 1.4) * S * 0.04;
        ctx.save(); ctx.translate(ox, oy); ctx.rotate(Math.sin(t * 2 + i) * 0.12);
        ctx.fillStyle = '#fbf7ea'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.6, S * 0.03);
        ctx.beginPath();
        ctx.moveTo(-S * 0.16, 0); ctx.lineTo(S * 0.18, -S * 0.07); ctx.lineTo(S * 0.02, S * 0.08);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-S * 0.16, 0); ctx.lineTo(S * 0.02, S * 0.08); ctx.lineTo(-S * 0.02, -S * 0.02);
        ctx.closePath(); ctx.fillStyle = '#d7dee8'; ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      /* กรงเล็บโอริกามิ + หน้าดุ */
      ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, S * 0.035); ctx.lineCap = 'round';
      for (const s2 of [-1, 1]) {
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(s2 * S * 0.14, -S * 0.16);
          ctx.quadraticCurveTo(s2 * S * 0.2 + i * S * 0.05, -S * 0.06, s2 * S * 0.16 + i * S * 0.07, S * 0.02);
          ctx.stroke();
        }
      }
      eye(-S * 0.05, -S * 0.14, S * 0.04);
      eye(S * 0.09, -S * 0.14, S * 0.04);
      grr(S * 0.02, -S * 0.05, S * 0.045, -S * 0.14, S * 0.07);
    } else if (nm.includes('INKWELL WARDEN') || nm.includes('EMBER STAMP BRUTE')) {
      const blue = nm.includes('INKWELL WARDEN');
      const aura = blue ? '#38b6ff' : '#ff8c00';
      ctx.globalAlpha = alpha * (0.35 + Math.sin(t * 3) * 0.15);
      ctx.strokeStyle = aura; ctx.lineWidth = S * 0.05;
      ctx.beginPath(); ctx.ellipse(0, -S * 0.3, S * 0.52, S * 0.4, 0, 0, 7); ctx.stroke();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = blue ? '#38b6ff' : '#e8641c'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, S * 0.04);
      ctx.beginPath(); ctx.roundRect(-S * 0.3, -S * 0.62, S * 0.6, S * 0.5, S * 0.08); ctx.fill(); ctx.stroke();
      ctx.fillStyle = blue ? '#1d4e89' : '#7a2d12';
      ctx.beginPath(); ctx.roundRect(-S * 0.3, -S * 0.2, S * 0.6, S * 0.12, S * 0.04); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.ellipse(-S * 0.12, -S * 0.5, S * 0.14, S * 0.05, -0.4, 0, 7); ctx.fill();
      if (!blue) {
        ctx.fillStyle = '#7b1fa2'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.8, S * 0.035);
        ctx.beginPath(); ctx.roundRect(-S * 0.08, -S * 0.82, S * 0.16, S * 0.2, S * 0.04); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(0, -S * 0.82, S * 0.09, S * 0.03, 0, 0, 7); ctx.fillStyle = '#9c4dcc'; ctx.fill(); ctx.stroke();
      }
      for (const s2 of [-1, 1]) {
        ctx.strokeStyle = INK; ctx.lineWidth = S * 0.09; ctx.lineCap = 'round';
        const sw = Math.sin(phase + (s2 < 0 ? 0 : Math.PI)) * S * 0.08 * blend;
        ctx.beginPath(); ctx.moveTo(s2 * S * 0.3, -S * 0.5); ctx.lineTo(s2 * S * 0.42 + sw, -S * 0.22); ctx.stroke();
      }
      eye(S * 0.02, -S * 0.44, S * 0.06);
      eye(S * 0.18, -S * 0.44, S * 0.06);
      grr(S * 0.1, -S * 0.34, S * 0.055, -S * 0.44, S * 0.08);
    } else {
      /* CRUMPLED TITAN: ไททันกระดาษขยำ (+ ก้อนเล็กที่แตกออกมา) */
      const lump = nm.includes('ก้อน');
      const r = lump ? S * 0.2 : S * 0.38;
      const cy = lump ? -S * 0.14 : -S * 0.3;
      ctx.fillStyle = '#fbf7ea'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, S * 0.04);
      ctx.beginPath(); ctx.arc(0, cy, r, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(30,30,30,0.45)'; ctx.lineWidth = Math.max(1.4, S * 0.025);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.3 + u.id;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.2, cy + Math.sin(a) * r * 0.2);
        ctx.lineTo(Math.cos(a + 0.7) * r * 0.85, cy + Math.sin(a + 0.7) * r * 0.85); ctx.stroke();
      }
      if (!lump && u.hp / u.maxHp < 0.5) {
        ctx.strokeStyle = 'rgba(30,30,30,0.8)'; ctx.lineWidth = Math.max(2, S * 0.035);
        ctx.beginPath(); ctx.moveTo(-r * 0.3, cy - r * 0.8); ctx.lineTo(0, cy); ctx.lineTo(r * 0.35, cy + r * 0.7); ctx.stroke();
      }
      eye(-r * 0.25, cy - r * 0.15, r * 0.16);
      eye(r * 0.2, cy - r * 0.15, r * 0.16);
      grr(0, cy + r * 0.25, r * 0.2, cy - r * 0.15, r * 0.23);
      if (!lump) for (const s2 of [-1, 1]) {
        ctx.strokeStyle = INK; ctx.lineWidth = S * 0.08; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(s2 * r * 0.8, cy); ctx.lineTo(s2 * r * 1.15, cy + S * 0.18); ctx.stroke();
      }
    }
  } else if (u.kind === 'creep' && u.range <= 120 && (u.spr === 'shield' || u.spr === 'hammer')) {
    /* Sharpener Tank: ทรงเหลี่ยม มีล้อ รูเหลาเป็นปืนใหญ่ */
    ctx.fillStyle = '#8d99ae'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, S * 0.04);
    ctx.beginPath(); ctx.roundRect(-S * 0.36, -S * 0.52, S * 0.72, S * 0.42, S * 0.05); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4c565f';
    ctx.beginPath(); ctx.roundRect(-S * 0.36, -S * 0.24, S * 0.72, S * 0.14, S * 0.04); ctx.fill(); ctx.stroke();
    for (const s2 of [-1, 1]) {
      ctx.fillStyle = '#2b2b2b';
      ctx.beginPath(); ctx.arc(s2 * S * 0.22, -S * 0.06, S * 0.11, 0, 7); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.6, S * 0.03); ctx.stroke();
      ctx.fillStyle = '#d7dee8';
      ctx.beginPath(); ctx.arc(s2 * S * 0.22, -S * 0.06, S * 0.04, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#1e1e1e';
    ctx.beginPath(); ctx.arc(S * 0.3, -S * 0.38, S * 0.1, 0, 7); ctx.fill();
    ctx.strokeStyle = '#d7dee8'; ctx.lineWidth = S * 0.05;
    ctx.beginPath(); ctx.moveTo(S * 0.36, -S * 0.38); ctx.lineTo(S * 0.62, -S * 0.38); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.6, S * 0.03);
    ctx.beginPath(); ctx.moveTo(S * 0.36, -S * 0.38); ctx.lineTo(S * 0.62, -S * 0.38); ctx.stroke();
    eye(-S * 0.12, -S * 0.4, S * 0.055);
    eye(S * 0.02, -S * 0.4, S * 0.055);
    smile(-S * 0.05, -S * 0.3, S * 0.05);
  } else if (u.kind === 'creep' && u.range > 120) {
    /* Mini Pencil Archer: หัวแหลมสีไม้ ยิงไส้ดินสอ */
    const recoil = u.atkAnim > 0 ? Math.sin(Math.min(1, 1 - u.atkAnim / 0.42) * Math.PI) * S * 0.05 : 0;
    ctx.save(); ctx.translate(-recoil, 0);
    ctx.fillStyle = '#e8a100'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, S * 0.04);
    ctx.beginPath(); ctx.roundRect(-S * 0.13, -S * 0.78, S * 0.26, S * 0.62, S * 0.05); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f2d5a0';
    ctx.beginPath(); ctx.moveTo(-S * 0.13, -S * 0.78); ctx.lineTo(S * 0.13, -S * 0.78); ctx.lineTo(0, -S * 0.98); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2b2b2b';
    ctx.beginPath(); ctx.moveTo(-S * 0.035, -S * 0.9); ctx.lineTo(S * 0.035, -S * 0.9); ctx.lineTo(0, -S * 1.0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2a7a7'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.6, S * 0.03);
    ctx.beginPath(); ctx.roundRect(-S * 0.13, -S * 0.16, S * 0.26, S * 0.1, S * 0.03); ctx.fill(); ctx.stroke();
    for (const s2 of [-1, 1]) {
      ctx.strokeStyle = INK; ctx.lineWidth = S * 0.07; ctx.lineCap = 'round';
      const sw = Math.sin(phase + (s2 < 0 ? 0 : Math.PI)) * S * 0.07 * blend;
      ctx.beginPath(); ctx.moveTo(s2 * S * 0.13, -S * 0.55); ctx.lineTo(s2 * S * 0.24 + sw, -S * 0.34); ctx.stroke();
    }
    eye(-S * 0.02, -S * 0.62, S * 0.045);
    eye(S * 0.08, -S * 0.62, S * 0.045);
    smile(S * 0.03, -S * 0.52, S * 0.04);
    ctx.restore();
  } else {
    /* Push Pin Soldier: ตัวกลมแขนขาสั้นเดินได้ สีทีมฟ้า/แดง */
    const body = u.flash > 0 ? '#ffffff' : col;
    ctx.fillStyle = body; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, S * 0.04);
    ctx.beginPath(); ctx.arc(0, -S * 0.34, S * 0.26, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c9ced6';
    ctx.beginPath(); ctx.moveTo(-S * 0.07, -S * 0.12); ctx.lineTo(S * 0.07, -S * 0.12); ctx.lineTo(0, S * 0.02); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath(); ctx.ellipse(-S * 0.09, -S * 0.44, S * 0.08, S * 0.05, -0.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, -S * 0.34, S * 0.09, 0, 7); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.4, S * 0.025); ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(0, -S * 0.34, S * 0.045, 0, 7); ctx.fill();
    for (const s2 of [-1, 1]) {
      ctx.strokeStyle = INK; ctx.lineWidth = S * 0.08; ctx.lineCap = 'round';
      const sw = Math.sin(phase + (s2 < 0 ? 0 : Math.PI)) * S * 0.1 * blend;
      const punch = s2 > 0 && u.atkAnim > 0 ? S * 0.16 : 0;
      ctx.beginPath(); ctx.moveTo(s2 * S * 0.24, -S * 0.36);
      ctx.lineTo(s2 * S * 0.36 + sw + punch, -S * 0.26); ctx.stroke();
    }
    eye(-S * 0.1, -S * 0.58, S * 0.05);
    eye(S * 0.02, -S * 0.58, S * 0.05);
    smile(-S * 0.04, -S * 0.47, S * 0.045);
  }
  ctx.restore();
  if (u.flash > 0) {
    ctx.globalAlpha = alpha * clamp(u.flash / 0.16, 0, 1) * 0.6;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(sx, sy - hgt * 0.4, hgt * 0.3, hgt * 0.42, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = alpha;
  }
  ctx.globalAlpha = 1;
  sketchHpBar(ctx, u, sx, sy - hgt - 16, u.kind === 'boss' ? 176 : 44);
  if (u.kind === 'boss') {
    /* ชื่อบอส + ชื่อสกิลลอยเหนือหัวตอนร่าย ให้รู้ว่ากำลังจะโดนอะไร */
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 16px "Noto Sans Thai", sans-serif';
    ctx.lineWidth = 4.5; ctx.strokeStyle = 'rgba(244,239,225,0.92)';
    ctx.strokeText(u.name, sx, sy - hgt - 32);
    ctx.fillStyle = u.bossKind === 'inklord' ? '#5e35b1' : '#c22f1c';
    ctx.fillText(u.name, sx, sy - hgt - 32);
    const castName = u.bossCastT > 0 ? u.bossCastName
      : g.bossFx.find(fx => fx.bossId === u.id)?.skill || '';
    if (castName) {
      const label = `${castName}!`;
      ctx.font = '800 19px "Noto Sans Thai", sans-serif';
      const tw = ctx.measureText(label).width + 26;
      ctx.fillStyle = 'rgba(251,247,234,0.96)'; ctx.strokeStyle = '#e0323f'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.roundRect(sx - tw / 2, sy - hgt - 74, tw, 30, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c22f1c';
      ctx.fillText(label, sx, sy - hgt - 58);
    }
  }
  return true;
}
/* small ink stickman for creeps / jungle monsters, same walk cycle */
function drawSketchMinion(ctx: CanvasRenderingContext2D, g: G, u: Unit, t: number, hidden: boolean, allyTeam: Team) {
  const col = TEAM_COLOR[u.team];
  const [sx, sy] = w2s(g, u.x, u.y);
  const hgt = u.drawH * g.zoom * 1.15;
  const dir = u.faceDir;
  const blend = clamp(u.moveBlend, 0, 1.15);
  const phase = u.walkCycle;
  const baseAlpha = hidden ? 0 : (u.team === allyTeam && inBush(u) ? 0.55 : 1);
  if (hidden) return;
  ctx.globalAlpha = baseAlpha;
  const bob = -Math.abs(Math.sin(phase)) * 6 * blend + Math.sin(t * 2.2 + u.id) * hgt * 0.01;
  /* stationery dispatch: ครีป/ป่า/บอสทุกตัววาดด้วย drawStationeryUnit (Canvas 2D #1e1e1e) */
  if (drawStationeryUnit(ctx, g, u, t, baseAlpha)) return;
  const liftF = clamp(-bob / 10, 0, 0.4);
  ctx.fillStyle = `rgba(70,64,52,${0.3 * (1 - liftF * 0.8)})`;
  ctx.beginPath(); ctx.ellipse(sx, sy + 3, hgt * 0.3 * (1 - liftF * 0.55), hgt * 0.09 * (1 - liftF * 0.4), 0, 0, 7); ctx.fill();
  inkEllipse(ctx, sx, sy + 3, hgt * 0.32, hgt * 0.1, col, 2.2, u.id);
  /* relaxed upright stance, only a hint of lean while running */
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(dir * (Math.min(1, blend) * 0.02 + (u.atkAnim > 0 ? 0.015 : 0)));
  ctx.translate(-sx, -sy);
  const hipY = sy - hgt * 0.42 + bob, shY = sy - hgt * 0.72 + bob;
  const atkP = u.atkAnim > 0 ? 1 - u.atkAnim / 0.42 : 0;
  const lunge = u.atkAnim > 0 ? Math.sin(Math.min(1, atkP) * Math.PI) : 0;
  const lw = Math.max(2.4, hgt * 0.075);
  for (const side of [-1, 1] as const) {
    const ph = phase + (side < 0 ? 0 : Math.PI);
    const swing = Math.sin(ph), lift = Math.max(0, Math.cos(ph)) * blend;
    const footX = sx + dir * swing * hgt * 0.3 * blend + side * hgt * 0.1;
    const footY = sy + 2 - lift * hgt * 0.16;
    inkLine(ctx, sx + side * hgt * 0.05, hipY, (sx + footX) / 2 + dir * hgt * 0.06, (hipY + footY) / 2, INK, lw);
    inkLine(ctx, (sx + footX) / 2 + dir * hgt * 0.06, (hipY + footY) / 2, footX, footY, INK, lw);
  }
  inkLine(ctx, sx, hipY, sx + dir * lunge * hgt * 0.1, shY, INK, lw * 1.15);
  /* team scarf / crystal */
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(sx - hgt * 0.13, shY + hgt * 0.02);
  ctx.lineTo(sx + hgt * 0.13, shY + hgt * 0.02);
  ctx.lineTo(sx + dir * hgt * 0.04, shY + hgt * 0.2);
  ctx.closePath(); ctx.fill();
  for (const side of [-1, 1] as const) {
    const ph = phase + (side < 0 ? 0 : Math.PI) + Math.PI;
    let handX: number, handY: number;
    if (side > 0 && u.atkAnim > 0) {
      const ang = -2 + Math.min(1, atkP) * 2.8;
      handX = sx + dir * Math.cos(ang) * hgt * 0.38;
      handY = shY + Math.sin(ang) * hgt * 0.38;
    } else {
      handX = sx + side * hgt * 0.16 + dir * Math.sin(ph) * hgt * 0.22 * blend;
      handY = shY + hgt * 0.32;
    }
    inkLine(ctx, sx + side * hgt * 0.06, shY, handX, handY, INK, lw * 0.9);
    if (side > 0) {
      /* tiny ink sword / shield / bow, team-tinted */
      const wa = Math.atan2(handY - shY, handX - sx);
      if (u.kind === 'jungle') {
        inkLine(ctx, handX, handY, handX + Math.cos(wa) * hgt * 0.3, handY + Math.sin(wa) * hgt * 0.3, '#8b4fc4', lw * 0.9);
      } else if (u.spr.includes('shield') || u.spr.includes('hammer')) {
        ctx.save(); ctx.translate(handX + dir * hgt * 0.05, handY); ctx.rotate(wa * 0.2);
        ctx.beginPath();
        ctx.moveTo(-hgt * 0.11, -hgt * 0.17); ctx.lineTo(hgt * 0.11, -hgt * 0.17);
        ctx.quadraticCurveTo(hgt * 0.11, hgt * 0.08, 0, hgt * 0.2);
        ctx.quadraticCurveTo(-hgt * 0.11, hgt * 0.08, -hgt * 0.11, -hgt * 0.17);
        ctx.closePath();
        ctx.fillStyle = col; ctx.globalAlpha = baseAlpha * 0.85; ctx.fill();
        ctx.globalAlpha = baseAlpha;
        ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.6, lw * 0.55); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(0, -hgt * 0.02, hgt * 0.045, 0, 7); ctx.fill();
        ctx.restore();
      } else if (u.range > 120) {
        ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.8, lw * 0.6);
        ctx.beginPath(); ctx.arc(handX, handY, hgt * 0.2, wa - 1.25, wa + 1.25); ctx.stroke();
        inkLine(ctx, handX + Math.cos(wa - 1.25) * hgt * 0.2, handY + Math.sin(wa - 1.25) * hgt * 0.2,
          handX + Math.cos(wa + 1.25) * hgt * 0.2, handY + Math.sin(wa + 1.25) * hgt * 0.2,
          'rgba(30,30,30,0.5)', Math.max(1.2, lw * 0.4));
        inkLine(ctx, handX - Math.cos(wa) * hgt * 0.08, handY - Math.sin(wa) * hgt * 0.08,
          handX + Math.cos(wa) * hgt * 0.26, handY + Math.sin(wa) * hgt * 0.26, col, lw * 0.7);
      } else {
        inkLine(ctx, handX, handY, handX + Math.cos(wa) * hgt * 0.36, handY + Math.sin(wa) * hgt * 0.36, '#c9ced6', lw * 0.95);
        inkLine(ctx, handX, handY, handX + Math.cos(wa) * hgt * 0.36, handY + Math.sin(wa) * hgt * 0.36, col, lw * 0.45);
        inkLine(ctx, handX - Math.sin(wa) * hgt * 0.07, handY + Math.cos(wa) * hgt * 0.07,
          handX + Math.sin(wa) * hgt * 0.07, handY - Math.cos(wa) * hgt * 0.07, INK, lw * 0.6);
      }
    }
  }
  const hx = sx + dir * lunge * hgt * 0.08, hy = sy - hgt * 0.88 + bob, hr = hgt * 0.17;
  if (u.kind === 'jungle') {
    for (const off of [-0.65, 0, 0.65]) {
      ctx.fillStyle = '#8b4fc4';
      ctx.beginPath();
      ctx.moveTo(hx + off * hr - hr * 0.22, hy - hr * 0.75);
      ctx.lineTo(hx + off * hr, hy - hr * 1.55);
      ctx.lineTo(hx + off * hr + hr * 0.22, hy - hr * 0.75);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.fillStyle = u.kind === 'jungle' ? '#9aa0a8' : '#fbf7ea';
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, hgt * 0.045);
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, 7); ctx.fill(); ctx.stroke();
  if (u.kind === 'jungle') {
    /* friendly jungle creep: round clear eyes, curved smile, pink
       cheeks, and two small cute fangs peeking from the smile */
    ctx.fillStyle = 'rgba(255,150,170,0.55)';
    for (const bx of [-0.08, 0.88]) {
      ctx.beginPath(); ctx.ellipse(hx + dir * hr * bx, hy + hr * 0.3, hr * 0.17, hr * 0.11, 0, 0, 7); ctx.fill();
    }
    for (const ex of [0.16, 0.64]) {
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.4, hr * 0.09);
      ctx.beginPath(); ctx.arc(hx + dir * hr * ex, hy - hr * 0.08, hr * 0.16, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(hx + dir * hr * (ex + 0.04), hy - hr * 0.06, hr * 0.085, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(hx + dir * hr * (ex + 0.07), hy - hr * 0.12, hr * 0.035, 0, 7); ctx.fill();
    }
    const jmx = hx + dir * hr * 0.4, jmy = hy + hr * 0.22;
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, hr * 0.13); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(jmx, jmy, hr * 0.24, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 1.1;
    for (const off of [-0.14, 0.14]) {
      ctx.beginPath();
      ctx.moveTo(jmx + off * hr - hr * 0.07, jmy + hr * 0.16);
      ctx.lineTo(jmx + off * hr + hr * 0.07, jmy + hr * 0.16);
      ctx.lineTo(jmx + off * hr, jmy + hr * 0.35);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  } else {
    /* cute minion face: round clear eyes, curved smile, soft pink
       cheeks — no angry brows, no glowing slits, no gritted teeth */
    ctx.fillStyle = 'rgba(255,150,170,0.55)';
    for (const bx of [-0.08, 0.88]) {
      ctx.beginPath(); ctx.ellipse(hx + dir * hr * bx, hy + hr * 0.3, hr * 0.17, hr * 0.11, 0, 0, 7); ctx.fill();
    }
    for (const ex of [0.16, 0.64]) {
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.4, hr * 0.09);
      ctx.beginPath(); ctx.arc(hx + dir * hr * ex, hy - hr * 0.08, hr * 0.16, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(hx + dir * hr * (ex + 0.04), hy - hr * 0.06, hr * 0.085, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(hx + dir * hr * (ex + 0.07), hy - hr * 0.12, hr * 0.035, 0, 7); ctx.fill();
    }
    const mx = hx + dir * hr * 0.4, my = hy + hr * 0.22;
    if (u.atkAnim > 0) {
      /* open happy smile while attacking */
      ctx.fillStyle = '#8a3b46'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.6, hr * 0.1); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(mx, my, hr * 0.22, 0.08 * Math.PI, 0.92 * Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff9eb0';
      ctx.beginPath(); ctx.ellipse(mx, my + hr * 0.13, hr * 0.11, hr * 0.055, 0, 0, 7); ctx.fill();
    } else {
      ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, hr * 0.13); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(mx, my, hr * 0.24, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    }
  }
  if (u.flash > 0) {
    ctx.globalAlpha = baseAlpha * clamp(u.flash / 0.16, 0, 1) * 0.7;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(sx, sy - hgt * 0.5, hgt * 0.26, hgt * 0.46, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = baseAlpha;
  }
  if (u.shield > 0) inkEllipse(ctx, sx, sy - hgt * 0.5, hgt * 0.52, hgt * 0.56, 'rgba(60,170,225,0.9)', 2.6, u.id + t);
  ctx.restore();
  ctx.globalAlpha = 1;
  sketchHpBar(ctx, u, sx, sy - hgt - 16, 44);
}
/* ===== stationery heroes: ONE code-drawn function for cards + field =====
   Drawn in unit space: feet at (0,0), height 1, facing +x (flipped by dir).
   Idle = breathing bob, Walk = alternating legs + counter-swinging arms
   (phase/blend from the real walk cycle), Attack = weapon swing (melee)
   or aim + recoil (ranged). Pencil shadow under the feet. */
interface HeroAnim { phase: number; blend: number; atkP: number; t: number; flash?: boolean; hpFrac?: number; }
/* cute smiling faces for every stationery hero (cards + field + bots) */
function drawStationeryHero(ctx: CanvasRenderingContext2D, kind: HeroKind, x: number, y: number,
  hgt: number, dir: number, team: Team, anim: HeroAnim) {
  const accent = HERO_INFO[kind]?.accent ?? '#888888';
  const teamCol = TEAM_COLOR[team];
  const blend = clamp(anim.blend, 0, 1.15), blendC = Math.min(1, blend);
  const phase = anim.phase, t = anim.t;
  /* per-hero posture: compass mage floats, ninja crouches ready to dash,
     samurai leans into the cut, sniper stands side-on */
  const crouch = kind === 'assassin' ? 0.055 : kind === 'scissor' ? 0.04 : 0;
  const floatY = kind === 'bluemage' ? 0.065 + Math.sin(t * 2.4) * 0.016 : 0;
  const bob = -Math.abs(Math.sin(phase)) * 0.05 * blend
    + Math.sin(t * 2.2) * 0.01 * (1 - blendC) - floatY + crouch;
  const hipY = -0.36 + bob, shY = -0.64 + bob;
  const melee = kind === 'shield' || kind === 'hammer' || kind === 'sword' || kind === 'assassin' || kind === 'scissor' || kind === 'sharpener';
  ctx.save();
  ctx.translate(x, y);
  /* pencil shadow: shrinks/fades as the body rises */
  const liftF = clamp(-bob / 0.09, 0, 0.5);
  ctx.fillStyle = `rgba(70,64,52,${0.30 * (1 - liftF * 0.8)})`;
  ctx.beginPath();
  ctx.ellipse(0, hgt * 0.012, hgt * (kind === 'sharpener' ? 0.44 : 0.30) * (1 - liftF * 0.55), hgt * (kind === 'sharpener' ? 0.095 : 0.075) * (1 - liftF * 0.4), 0, 0, 7);
  ctx.fill();
  ctx.strokeStyle = `rgba(70,64,52,${0.4 * (1 - liftF * 0.8)})`;
  ctx.lineWidth = Math.max(1.2, hgt * 0.014);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(hgt * (i * 0.1 - 0.06), hgt * 0.03);
    ctx.lineTo(hgt * (i * 0.1 + 0.06), hgt * 0.005);
    ctx.stroke();
  }
  ctx.scale(dir * hgt, hgt);
  const lean = kind === 'sword' ? 0.085 : kind === 'assassin' || kind === 'scissor' ? 0.07
    : kind === 'archer' ? -0.025 : kind === 'shield' ? 0.008 : kind === 'sharpener' ? 0.045 : 0.02;
  ctx.rotate(lean + blendC * 0.02 + (anim.atkP >= 0 ? 0.02 : 0));
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const lw = 0.043;
  const line = (x1: number, y1: number, x2: number, y2: number, col: string, w = lw) => {
    ctx.strokeStyle = col; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + 0.008, x2, y2); ctx.stroke();
  };
  const rr = (rx: number, ry: number, rw: number, rh: number, rad: number, fill: string, stroke = true) => {
    ctx.beginPath(); ctx.roundRect(rx, ry, rw, rh, rad);
    ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke(); }
  };
  const circ = (cx: number, cy: number, r: number, fill: string, stroke = true) => {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7);
    ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke(); }
  };
  const poly = (pts: [number, number][], fill: string, stroke = true) => {
    ctx.beginPath();
    pts.forEach(([px, py], i) => { if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke(); }
  };
  /* cute smiling face: round clear eyes with a sparkle, curved smile,
     soft pink cheeks — no angry brows, no glowing slits, no gritted
     teeth. Attacking just opens the smile a little wider. */
  const face = (cx: number, cy: number, s = 1) => {
    const e1 = cx, e2 = cx + 0.105 * s, noseX = cx + 0.052 * s;
    /* soft pink cheeks */
    ctx.fillStyle = 'rgba(255,150,170,0.55)';
    for (const bx of [cx - 0.06 * s, cx + 0.165 * s]) {
      ctx.beginPath(); ctx.ellipse(bx, cy + 0.05 * s, 0.033 * s, 0.02 * s, 0, 0, 7); ctx.fill();
    }
    /* round clear eyes: white, ink pupil, tiny sparkle */
    for (const ex of [e1, e2]) {
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 0.015 * s;
      ctx.beginPath(); ctx.arc(ex, cy, 0.032 * s, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(ex + 0.008 * s, cy + 0.004 * s, 0.017 * s, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(ex + 0.014 * s, cy - 0.006 * s, 0.006 * s, 0, 7); ctx.fill();
    }
    /* tiny round nose */
    ctx.fillStyle = 'rgba(30,30,30,0.55)';
    ctx.beginPath(); ctx.arc(noseX, cy + 0.038 * s, 0.008 * s, 0, 7); ctx.fill();
    /* curved smile */
    const mx = noseX, my = cy + 0.055 * s;
    if (anim.atkP >= 0) {
      /* open happy smile while attacking / casting */
      ctx.fillStyle = '#8a3b46'; ctx.strokeStyle = INK; ctx.lineWidth = 0.02 * s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(mx, my, 0.042 * s, 0.08 * Math.PI, 0.92 * Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ff9eb0';
      ctx.beginPath(); ctx.ellipse(mx, my + 0.026 * s, 0.022 * s, 0.011 * s, 0, 0, 7); ctx.fill();
    } else {
      ctx.strokeStyle = INK; ctx.lineWidth = 0.024 * s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(mx, my - 0.012 * s, 0.045 * s, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    }
  };
  /* legs: alternating stride; compass legs ARE the compass points */
  const footOf = (side: -1 | 1): [number, number] => {
    const ph = phase + (side < 0 ? 0 : Math.PI);
    if (kind === 'sharpener') {
      /* heavy wide tank stance, short stomping strides */
      return [Math.sin(ph) * 0.13 * blend + side * 0.21,
        -Math.max(0, Math.cos(ph)) * blend * 0.07];
    }
    return [Math.sin(ph) * 0.21 * blend + side * 0.095,
      -Math.max(0, Math.cos(ph)) * blend * 0.14];
  };
  const drawLegs = () => {
    for (const side of [-1, 1] as const) {
      const [fx, fy] = footOf(side);
      if (kind === 'bluemage') {
        line(side * 0.05, hipY + 0.06, fx, fy - 0.02, side < 0 ? '#5b4a8a' : accent, 0.045);
        poly([[fx - 0.03, fy - 0.05], [fx + 0.03, fy - 0.05], [fx, fy + 0.015]], '#c9ced6');
        circ(side * 0.05, hipY + 0.06, 0.035, '#e8c766');
      } else {
        const kneeX = fx / 2 + (kind === 'assassin' || kind === 'scissor' ? 0.13 : 0.055), kneeY = (hipY + fy) / 2;
        const legW = kind === 'sharpener' ? 0.1 : kind === 'shield' ? 0.075 : kind === 'tape' ? 0.068 : 0.052;
        const legCol = kind === 'sharpener' ? '#2e333b' : INK;
        line(side * (kind === 'sharpener' ? 0.2 : kind === 'shield' || kind === 'tape' ? 0.13 : 0.06), hipY, kneeX, kneeY, legCol, legW);
        line(kneeX, kneeY, fx, fy, legCol, legW);
        line(fx - 0.015, fy, fx + (kind === 'sharpener' ? 0.13 : 0.085), fy, legCol, kind === 'sharpener' ? 0.07 : 0.045);
      }
    }
  };
  /* arms: counter-swing while walking; front arm attacks */
  const shXBase = kind === 'sharpener' ? 0.38 : kind === 'shield' ? 0.3 : kind === 'hammer' ? 0.25
    : kind === 'tape' ? 0.26 : kind === 'assassin' || kind === 'scissor' ? 0.13
    : kind === 'archer' || kind === 'sling' ? 0.15 : 0.17;
  const armOf = (side: -1 | 1): [number, number] => {
    const shx = side * shXBase, shy = shY + 0.05;
    if (side > 0 && anim.atkP >= 0) {
      if (melee) {
        const ang = -2.35 + anim.atkP * 3.05;
        return [shx + Math.cos(ang) * 0.37, shy + Math.sin(ang) * 0.37];
      }
      const recoil = Math.sin(Math.min(1, anim.atkP) * Math.PI) * 0.07;
      return [shx + 0.34 - recoil, shy - 0.06];
    }
    const ph = phase + (side < 0 ? 0 : Math.PI) + Math.PI;
    const swing = Math.sin(ph) * blend;
    const lift = Math.max(0, Math.cos(ph)) * blend * 0.05;
    /* relaxed stance: both hands hang naturally by the sides,
       still counter-swinging while walking */
    if (side > 0) {
      return [shx + 0.16 + swing * 0.13,
        shy + 0.24 - lift + Math.sin(t * 2.2) * 0.014 * (1 - blendC)];
    }
    return [shx + 0.02 + swing * 0.16, shy + 0.27 - lift];
  };
  const backHand = armOf(-1), frontHand = armOf(1);
  const drawArm = (side: -1 | 1, hand: [number, number]) => {
    const shx = side * shXBase, shy = shY + 0.05;
    const ex = (shx + hand[0]) / 2 - 0.05, ey = (shy + hand[1]) / 2 + 0.04;
    const armW = kind === 'sharpener' ? 0.095 : kind === 'shield' ? 0.08 : kind === 'tape' ? 0.066 : 0.052;
    const armCol = kind === 'sharpener' ? '#343a44' : INK;
    line(shx, shy, ex, ey, armCol, armW);
    line(ex, ey, hand[0], hand[1], armCol, armW);
    if (kind === 'sharpener') {
      /* riveted steel fist, maroon knuckle band */
      circ(hand[0], hand[1], 0.068, '#454d59');
      line(hand[0] - 0.055, hand[1] - 0.02, hand[0] + 0.055, hand[1] - 0.02, '#6e1423', 0.035);
      circ(hand[0] + 0.03, hand[1] + 0.03, 0.014, '#c9ced6', false);
    } else {
      circ(hand[0], hand[1], 0.042, '#fbf7ea');
    }
  };
  const drawShuriken = (cx: number, cy: number, r: number, rot: number) => {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      poly([[0, -r * 0.26], [r, 0], [0, r * 0.26]], i % 2 ? '#fbf7ea' : '#9d2235');
      line(0, 0, r * 0.82, 0, 'rgba(30,30,30,0.45)', 0.018);
    }
    circ(0, 0, r * 0.18, '#c22f45');
    ctx.restore();
  };
  const drawWeapon = () => {
    const [hx, hy] = frontHand;
    const wa = anim.atkP >= 0 && melee ? -2.35 + anim.atkP * 3.05
      : anim.atkP >= 0 ? -0.06 : Math.atan2(hy - (shY + 0.05), hx - 0.17) - 0.55;
    const ux = Math.cos(wa), uy = Math.sin(wa);
    const at = (d: number, s = 0): [number, number] => [hx + ux * d - uy * s, hy + uy * d + ux * s];
    if (kind === 'sword') {
      /* giant ink brush */
      const tip = at(0.58), base = at(0.34);
      line(...at(-0.1), ...base, '#8a5a33', 0.055);
      line(...at(0.3), ...at(0.38), '#e8c766', 0.075);
      poly([at(0.36, -0.075), at(0.36, 0.075), tip], '#14213d');
      poly([at(0.47, -0.04), at(0.47, 0.04), tip], accent, false);
      /* ink dripping from the soaked brush tip */
      for (let i = 0; i < 3; i++) {
        const fall = (t * 0.55 + i * 0.37) % 1;
        ctx.globalAlpha = 0.85 * (1 - fall);
        circ(tip[0] - i * 0.035, tip[1] + 0.03 + fall * 0.17, 0.02 - fall * 0.008, '#14213d', false);
        ctx.globalAlpha = 1;
      }
      if (anim.atkP >= 0) {
        ctx.globalAlpha = 0.5 * (1 - anim.atkP);
        ctx.strokeStyle = accent; ctx.lineWidth = 0.07;
        ctx.beginPath(); ctx.arc(0.1, shY, 0.72, -2.2, -2.2 + anim.atkP * 3); ctx.stroke();
        ctx.globalAlpha = 1;
      }
    } else if (kind === 'hammer') {
      /* paperclip-wire blade: two nested bent-wire loops, clearly a clip */
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(wa);
      line(-0.1, 0, 0.04, 0, '#2b2b2b', 0.055);
      ctx.strokeStyle = accent; ctx.lineWidth = 0.042; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0.02, 0.045);
      ctx.quadraticCurveTo(0.5, 0.1, 0.64, 0.01);
      ctx.quadraticCurveTo(0.5, -0.09, 0.08, -0.05);
      ctx.stroke();
      ctx.strokeStyle = '#d7dee8'; ctx.lineWidth = 0.03;
      ctx.beginPath();
      ctx.moveTo(0.1, 0.028);
      ctx.quadraticCurveTo(0.44, 0.062, 0.55, 0.005);
      ctx.quadraticCurveTo(0.44, -0.055, 0.14, -0.032);
      ctx.stroke();
      ctx.restore();
    } else if (kind === 'shield') {
      /* giant eraser chunk held ready to slam the ground */
      ctx.save(); ctx.translate(hx + 0.1, hy - 0.02); ctx.rotate(wa * 0.35 + 0.15);
      rr(-0.08, -0.19, 0.36, 0.38, 0.035, '#f2f2ee');
      rr(-0.08, 0.05, 0.36, 0.14, 0.03, team === 'red' ? '#f2a7a7' : '#a8cdf0');
      line(-0.08, 0.05, 0.28, 0.05, INK, 0.03);
      ctx.fillStyle = 'rgba(120,124,130,0.55)';
      for (const [ox, oy] of [[0.02, -0.1], [0.16, -0.05], [0.08, 0.0]] as const) {
        ctx.beginPath(); ctx.ellipse(ox, oy, 0.045, 0.022, 0.4, 0, 7); ctx.fill();
      }
      ctx.restore();
    } else if (kind === 'assassin') {
      /* folded-paper shurikens in BOTH hands, spinning */
      const rot = t * 6 + (anim.atkP >= 0 ? anim.atkP * 9 : 0);
      drawShuriken(backHand[0] - 0.03, backHand[1], 0.17, -rot * 0.8);
      drawShuriken(hx + 0.06, hy, 0.2, rot);
    } else if (kind === 'archer') {
      /* long mechanical-pencil sniper rifle: gold barrel, sharp lead tip,
         click button at the rear, little scope on top */
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(wa);
      rr(-0.24, -0.045, 0.1, 0.09, 0.02, '#2b2b2b');          /* click button */
      rr(-0.15, -0.055, 0.62, 0.11, 0.03, '#e8a100');         /* barrel */
      line(-0.15, -0.02, 0.47, -0.02, '#2b2b2b', 0.028);
      line(0.05, -0.055, 0.05, 0.055, 'rgba(30,30,30,0.5)', 0.025);
      line(0.3, -0.055, 0.3, 0.055, 'rgba(30,30,30,0.5)', 0.025);
      poly([[0.47, -0.05], [0.47, 0.05], [0.66, 0]], '#f2d5a0'); /* wood cone */
      poly([[0.58, -0.022], [0.58, 0.022], [0.7, 0]], '#2b2b2b', false); /* lead */
      rr(0.02, -0.13, 0.2, 0.055, 0.02, '#2b2b2b');           /* scope */
      circ(0.22, -0.102, 0.032, '#7ce7ff');
      line(0.1, -0.075, 0.1, -0.05, INK, 0.03);
      ctx.restore();
    } else if (kind === 'bluemage') {
      /* big steel compass staff: hinge + two needle legs, geometric
         rings slowly rotating around the tip */
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(wa - 0.55);
      line(-0.3, 0, 0.34, 0, '#5b4a8a', 0.05);
      line(0.34, 0, 0.68, -0.17, '#8d99ae', 0.042);
      line(0.34, 0, 0.68, 0.17, accent, 0.042);
      poly([[0.64, -0.2], [0.72, -0.15], [0.63, -0.12]], '#d7dee8');
      poly([[0.64, 0.12], [0.72, 0.15], [0.63, 0.2]], '#d7dee8');
      circ(0.34, 0, 0.065, '#e8c766');
      circ(0.34, 0, 0.028, accent, false);
      ctx.strokeStyle = accent; ctx.lineWidth = 0.028;
      ctx.beginPath(); ctx.arc(0.52, 0, 0.21, t * 0.9, t * 0.9 + 4.4); ctx.stroke();
      ctx.strokeStyle = '#4cc9f0';
      ctx.beginPath(); ctx.arc(0.52, 0, 0.15, -t * 1.3, -t * 1.3 + 3.6); ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const a = t * 0.9 + (i * Math.PI * 2) / 3;
        circ(0.52 + Math.cos(a) * 0.21, Math.sin(a) * 0.21, 0.026, '#7ce7ff');
      }
      ctx.restore();
    } else if (kind === 'mage') {
      /* fat highlighter pen with a glowing chisel tip */
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(wa);
      rr(-0.2, -0.085, 0.48, 0.17, 0.04, '#ff8c00');
      rr(-0.2, -0.085, 0.12, 0.17, 0.04, '#ffb703');
      line(-0.02, -0.085, -0.02, 0.085, 'rgba(30,30,30,0.45)', 0.025);
      ctx.globalAlpha = 0.4; ctx.fillStyle = '#ffe600';
      ctx.beginPath(); ctx.ellipse(0.42, 0, 0.17, 0.13, 0, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
      poly([[0.28, -0.075], [0.36, 0.075], [0.5, 0.03], [0.42, -0.09]], '#ffe600');
      ctx.restore();
      if (anim.atkP >= 0) {
        ctx.globalAlpha = 0.55;
        line(hx + 0.3, hy + 0.1, hx + 0.62, hy - 0.16, '#ffe600', 0.11);
        ctx.globalAlpha = 1;
      }
    } else if (kind === 'sling') {
      /* giant wooden Y slingshot: handle, two prongs, and a rubber band
         that stretches back while aiming (atkP<0.45) then snaps forward */
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(wa + 0.12);
      line(0, 0.16, 0.02, -0.14, '#8a5a33', 0.075);            /* handle */
      line(0.02, -0.12, -0.17, -0.42, '#a06a3b', 0.062);       /* left prong */
      line(0.02, -0.12, 0.21, -0.42, '#a06a3b', 0.062);        /* right prong */
      circ(-0.17, -0.42, 0.045, '#6e4525');
      circ(0.21, -0.42, 0.045, '#6e4525');
      const stretch = anim.atkP >= 0
        ? (anim.atkP < 0.45 ? anim.atkP / 0.45 : Math.max(0, 1 - (anim.atkP - 0.45) / 0.18))
        : 0.25 + Math.sin(t * 2.4) * 0.06;
      const pouchX = 0.02 - stretch * 0.34, pouchY = -0.4 + stretch * 0.1;
      line(-0.17, -0.42, pouchX, pouchY, '#e8641c', 0.04);     /* rubber band L */
      line(0.21, -0.42, pouchX, pouchY, '#f07f2e', 0.04);      /* rubber band R */
      rr(pouchX - 0.055, pouchY - 0.035, 0.11, 0.07, 0.025, '#7c4a21');
      if (stretch > 0.12) {
        /* crumpled paper ball loaded in the pouch */
        circ(pouchX, pouchY - 0.055, 0.062, '#fbf7ea');
        line(pouchX - 0.04, pouchY - 0.09, pouchX + 0.035, pouchY - 0.03, 'rgba(30,30,30,0.45)', 0.02);
        line(pouchX + 0.04, pouchY - 0.095, pouchX - 0.03, pouchY - 0.025, 'rgba(30,30,30,0.35)', 0.018);
      }
      ctx.restore();
    } else if (kind === 'tape') {
      /* big tape dispenser: silver body, clear roll, serrated cutter,
         a translucent tape strip peeling off the front */
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(wa - 0.08);
      rr(-0.16, -0.1, 0.52, 0.2, 0.05, '#c9d6de');
      rr(-0.16, 0.02, 0.52, 0.08, 0.03, '#8fa8b5');
      circ(0.02, -0.12, 0.15, 'rgba(190,235,248,0.92)');       /* clear roll */
      circ(0.02, -0.12, 0.085, '#eef7fa');
      circ(0.02, -0.12, 0.04, accent, false);
      ctx.fillStyle = '#5b6b75';                                /* serrated cutter */
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(0.34, -0.1 + i * 0.045);
        ctx.lineTo(0.43, -0.078 + i * 0.045);
        ctx.lineTo(0.34, -0.055 + i * 0.045);
        ctx.closePath(); ctx.fill();
      }
      poly([[0.36, -0.06], [0.62, -0.16 + Math.sin(t * 5) * 0.02], [0.64, -0.05], [0.38, 0.03]],
        'rgba(174,233,245,0.75)');
      line(0.4, -0.03, 0.6, -0.1, 'rgba(255,255,255,0.9)', 0.022);
      ctx.restore();
    } else if (kind === 'scissor') {
      /* giant scissors: two metallic blades that open then SNAP shut
         through the attack swing, red finger loops, yellow-black
         cutter grip under the pivot screw */
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(wa);
      const open = anim.atkP >= 0
        ? 0.52 * Math.sin(Math.min(1, anim.atkP) * Math.PI) + 0.04
        : 0.16 + Math.sin(t * 2.6) * 0.05;
      rr(-0.2, -0.045, 0.24, 0.09, 0.03, '#f5b301');           /* cutter grip */
      line(-0.16, 0, 0.0, 0, '#2b2b2b', 0.035);
      for (const sgn of [-1, 1] as const) {
        ctx.save(); ctx.rotate(sgn * open);
        poly([[0.02, -0.045], [0.62, -0.012], [0.7, 0.012], [0.02, 0.05]],
          sgn < 0 ? '#d7dee8' : '#aeb8c2');
        line(0.08, 0.012, 0.6, 0.004, 'rgba(255,255,255,0.9)', 0.018);
        line(0.02, 0.0, -0.14, sgn * 0.1, '#8d99ae', 0.045);
        ctx.strokeStyle = accent; ctx.lineWidth = 0.042;
        ctx.beginPath(); ctx.ellipse(-0.21, sgn * 0.14, 0.085, 0.06, sgn * 0.5, 0, 7); ctx.stroke();
        ctx.restore();
      }
      circ(0.03, 0, 0.045, '#f5b301');                          /* pivot screw */
      circ(0.03, 0, 0.018, INK, false);
      if (anim.atkP >= 0) {
        ctx.globalAlpha = 0.55 * (1 - anim.atkP);
        line(0.2, -0.34, 0.68, 0.3, '#d7dee8', 0.05);
        line(0.2, 0.34, 0.68, -0.3, accent, 0.05);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    } else if (kind === 'stamp') {
      /* giant stamp: turned-wood/purple handle knob, gold collar, wide
         base block with a purple ink face + approval check */
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(wa - 0.35);
      const press = anim.atkP >= 0 ? Math.sin(Math.min(1, anim.atkP) * Math.PI) * 0.08 : 0;
      ctx.translate(press, 0);
      circ(-0.16, 0, 0.11, '#5e35b1');                          /* handle knob */
      circ(-0.19, -0.035, 0.04, 'rgba(255,255,255,0.65)', false);
      rr(-0.1, -0.055, 0.2, 0.11, 0.04, '#7b1fa2');             /* handle stem */
      rr(0.08, -0.09, 0.09, 0.18, 0.03, '#f5b301');             /* gold collar */
      rr(0.17, -0.19, 0.24, 0.38, 0.04, '#4a148c');             /* stamp base */
      rr(0.17, -0.19, 0.24, 0.1, 0.04, '#7b1fa2');
      rr(0.38, -0.16, 0.07, 0.32, 0.02, '#b388ff');             /* ink face */
      line(0.24, 0.02, 0.3, 0.09, '#f5b301', 0.04);             /* approval check */
      line(0.3, 0.09, 0.4, -0.08, '#f5b301', 0.04);
      for (let i = 0; i < 3; i++) {
        const fall = (t * 0.6 + i * 0.33) % 1;
        ctx.globalAlpha = 0.8 * (1 - fall);
        circ(0.44, -0.08 + i * 0.08 + fall * 0.14, 0.018, '#7b1fa2', false);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    } else if (kind === 'sharpener') {
      /* no held weapon at all: the blade mouth on the body IS the weapon,
         the riveted steel fist (drawArm) does the punching */
    } else if (kind === 'liquid') {
      /* แปรงป้ายลิควิด: ด้ามแดง ปลอกเงิน ขนแปรงขาวชุ่มน้ำยา หยดขาวปลายแปรง */
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(wa - 0.12);
      rr(-0.14, -0.038, 0.36, 0.076, 0.03, '#e0323f');        /* red handle */
      line(-0.1, -0.012, 0.18, -0.012, 'rgba(255,255,255,0.65)', 0.022);
      rr(0.22, -0.058, 0.1, 0.116, 0.02, '#c9ced6');          /* ferrule */
      line(0.27, -0.058, 0.27, 0.058, 'rgba(30,30,30,0.45)', 0.02);
      poly([[0.32, -0.075], [0.32, 0.075], [0.56, 0.035], [0.6, 0.0], [0.52, -0.045]], '#ffffff');
      line(0.36, -0.03, 0.52, -0.008, 'rgba(30,30,30,0.35)', 0.018);
      line(0.36, 0.035, 0.5, 0.02, 'rgba(30,30,30,0.28)', 0.018);
      for (let i = 0; i < 3; i++) {
        const fall = (t * 0.55 + i * 0.37) % 1;
        ctx.globalAlpha = 0.9 * (1 - fall);
        circ(0.58 - i * 0.03, 0.04 + fall * 0.16, 0.02 - fall * 0.008, '#ffffff');
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      if (anim.atkP >= 0) {
        ctx.globalAlpha = 0.55 * (1 - anim.atkP);
        line(hx + 0.28, hy + 0.12, hx + 0.66, hy - 0.14, '#ffffff', 0.1);
        line(hx + 0.28, hy + 0.12, hx + 0.66, hy - 0.14, accent, 0.03);
        ctx.globalAlpha = 1;
      }
    } else {
      /* long emerald ruler with clear centimetre ticks */
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(wa - 0.12);
      rr(-0.12, -0.075, 0.72, 0.15, 0.02, '#cdeeda');
      ctx.strokeStyle = accent; ctx.lineWidth = 0.026;
      ctx.beginPath(); ctx.roundRect(-0.12, -0.075, 0.72, 0.15, 0.02); ctx.stroke();
      for (let i = 0; i <= 10; i++) {
        const tx = -0.06 + i * 0.062;
        line(tx, 0.075, tx, 0.075 - (i % 2 === 0 ? 0.07 : 0.042), accent, 0.02);
      }
      circ(0.5, -0.02, 0.032, PAPER);
      ctx.restore();
    }
  };
  /* fluttering back accessories: scarf / shoulder cape / quiver / robe */
  const drawBackAccessory = () => {
    const wave = Math.sin(t * (5 + blendC * 6)) * 0.045;
    const wave2 = Math.sin(t * (5 + blendC * 6) - 1.4) * 0.06;
    if (kind === 'assassin') {
      /* long red scarf streaming behind */
      const pts: [number, number][] = [
        [-0.05, -0.62 + bob], [-0.3, -0.6 + bob + wave],
        [-0.52, -0.52 + bob + wave2], [-0.72, -0.58 + bob + wave],
      ];
      for (let i = 0; i < pts.length - 1; i++) {
        line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], '#c22f45', 0.11 - i * 0.018);
      }
      poly([[-0.72, -0.63 + bob + wave], [-0.86, -0.56 + bob + wave2], [-0.72, -0.5 + bob + wave]], '#9d2235');
    } else if (kind === 'sword') {
      /* shoulder cape + headband tails fluttering */
      poly([[-0.14, -0.66 + bob], [-0.44, -0.58 + bob + wave], [-0.5, -0.3 + bob + wave2], [-0.18, -0.34 + bob]], '#14639f');
      line(-0.12, -0.86 + bob, -0.34, -0.8 + bob + wave, accent, 0.045);
      line(-0.12, -0.83 + bob, -0.3, -0.72 + bob + wave2, '#7ce7ff', 0.04);
    } else if (kind === 'archer') {
      /* lead-refill tube slung on the back, rods poking out */
      ctx.save(); ctx.translate(-0.24, -0.52 + bob); ctx.rotate(0.5);
      rr(-0.07, -0.24, 0.14, 0.44, 0.04, '#2b2b2b');
      rr(-0.07, -0.24, 0.14, 0.09, 0.03, '#e8a100');
      for (const ox of [-0.035, 0.01, 0.045]) line(ox, -0.24, ox, -0.36, '#3a3a3a', 0.028);
      ctx.restore();
    } else if (kind === 'healer') {
      /* emerald shoulder cape */
      poly([[-0.16, -0.68 + bob], [-0.42, -0.6 + bob + wave], [-0.44, -0.32 + bob + wave2], [-0.16, -0.36 + bob]], accent);
      poly([[-0.16, -0.68 + bob], [-0.34, -0.62 + bob + wave], [-0.34, -0.4 + bob], [-0.16, -0.42 + bob]], '#0b7a55', false);
    } else if (kind === 'mage') {
      /* short puffy neon cape */
      poly([[-0.18, -0.66 + bob], [-0.4, -0.56 + bob + wave], [-0.36, -0.34 + bob + wave2], [-0.16, -0.38 + bob]], '#ffb703');
    } else if (kind === 'bluemage') {
      poly([[-0.16, -0.68 + bob], [-0.4, -0.2 + bob + wave2], [-0.14, -0.24 + bob]], '#5b4a8a');
    } else if (kind === 'sling') {
      /* orange headband tails + pouch of spare paper balls at the back */
      line(-0.14, -0.88 + bob, -0.42, -0.8 + bob + wave, '#e8641c', 0.055);
      line(-0.14, -0.84 + bob, -0.38, -0.68 + bob + wave2, '#f59e0b', 0.045);
      rr(-0.34, -0.42 + bob, 0.2, 0.24, 0.05, '#8a5a33');
      circ(-0.28, -0.44 + bob, 0.055, '#fbf7ea');
      circ(-0.19, -0.46 + bob, 0.05, '#f3ede0');
    } else if (kind === 'tape') {
      /* translucent cyan-silver cape streaming behind the round body */
      ctx.globalAlpha = 0.72;
      poly([[-0.2, -0.7 + bob], [-0.56, -0.6 + bob + wave], [-0.6, -0.2 + bob + wave2], [-0.22, -0.26 + bob]], '#aee9f5');
      poly([[-0.2, -0.7 + bob], [-0.44, -0.62 + bob + wave], [-0.46, -0.3 + bob + wave2], [-0.22, -0.34 + bob]], '#d8f4fb', false);
      ctx.globalAlpha = 1;
      line(-0.56, -0.6 + bob + wave, -0.6, -0.2 + bob + wave2, '#c9d6de', 0.035);
    } else if (kind === 'scissor') {
      /* short metallic-gray cloak with dark-red lining + scarf tails */
      poly([[-0.14, -0.68 + bob], [-0.46, -0.58 + bob + wave], [-0.42, -0.3 + bob + wave2], [-0.14, -0.36 + bob]], '#8d99ae');
      poly([[-0.14, -0.68 + bob], [-0.34, -0.6 + bob + wave], [-0.32, -0.38 + bob], [-0.14, -0.42 + bob]], accent, false);
      line(-0.1, -0.84 + bob, -0.4, -0.78 + bob + wave, accent, 0.055);
      line(-0.1, -0.8 + bob, -0.36, -0.66 + bob + wave2, '#c9ced6', 0.045);
    } else if (kind === 'sharpener') {
      /* torn blood-maroon back plate / cape behind the metal box */
      poly([[-0.36, -0.72 + bob], [-0.62, -0.6 + bob + wave], [-0.56, -0.34 + bob + wave2],
        [-0.64, -0.18 + bob + wave], [-0.44, -0.24 + bob], [-0.38, -0.4 + bob]], '#57101e');
      poly([[-0.36, -0.72 + bob], [-0.5, -0.62 + bob + wave], [-0.46, -0.36 + bob + wave2], [-0.38, -0.42 + bob]], '#6e1423', false);
      line(-0.62, -0.6 + bob + wave, -0.56, -0.34 + bob + wave2, '#8c1d2f', 0.035);
    } else if (kind === 'liquid') {
      /* ผ้าคลุมขาวนักบุญ ขอบแดงปลิวด้านหลังขวด */
      poly([[-0.18, -0.68 + bob], [-0.46, -0.58 + bob + wave], [-0.5, -0.2 + bob + wave2], [-0.18, -0.26 + bob]], '#ffffff');
      poly([[-0.18, -0.68 + bob], [-0.36, -0.6 + bob + wave], [-0.38, -0.3 + bob + wave2], [-0.18, -0.34 + bob]], '#f2e8e8', false);
      line(-0.5, -0.2 + bob + wave2, -0.18, -0.26 + bob, accent, 0.04);
    } else if (kind === 'stamp') {
      /* long deep-purple robe cape with gold hem streaming behind */
      poly([[-0.16, -0.7 + bob], [-0.48, -0.6 + bob + wave], [-0.52, -0.12 + bob + wave2], [-0.16, -0.2 + bob]], '#4a148c');
      poly([[-0.16, -0.7 + bob], [-0.36, -0.62 + bob + wave], [-0.38, -0.24 + bob], [-0.16, -0.3 + bob]], '#6a1b9a', false);
      line(-0.52, -0.12 + bob + wave2, -0.16, -0.2 + bob, '#f5b301', 0.04);
    }
  };
  /* floating aura marks that orbit the hero */
  const drawAura = () => {
    if (kind === 'mage') {
      for (let i = 0; i < 3; i++) {
        const a = t * 1.7 + (i * Math.PI * 2) / 3;
        const ox = Math.cos(a) * 0.4, oy = -0.52 + bob + Math.sin(a) * 0.3;
        ctx.globalAlpha = 0.75;
        line(ox - 0.09, oy + 0.03, ox + 0.09, oy - 0.03, i % 2 ? '#ffe600' : '#ff8c00', 0.055);
        ctx.globalAlpha = 1;
      }
    } else if (kind === 'healer') {
      for (let i = 0; i < 3; i++) {
        const a = t * 1.2 + (i * Math.PI * 2) / 3;
        const ox = Math.cos(a) * 0.42, oy = -0.55 + bob + Math.sin(a) * 0.32;
        line(ox - 0.045, oy, ox + 0.045, oy, '#0a9367', 0.032);
        line(ox, oy - 0.045, ox, oy + 0.045, '#0a9367', 0.032);
      }
      for (let i = 0; i < 4; i++) {
        const a = -t * 0.9 + (i * Math.PI) / 2;
        line(Math.cos(a) * 0.48, -0.5 + bob + Math.sin(a) * 0.36,
          Math.cos(a) * 0.54, -0.5 + bob + Math.sin(a) * 0.4, accent, 0.024);
      }
    } else if (kind === 'bluemage') {
      for (let i = 0; i < 3; i++) {
        const a = t * 1.1 + (i * Math.PI * 2) / 3;
        const ox = Math.cos(a) * 0.44, oy = -0.58 + bob + Math.sin(a) * 0.34;
        poly([[ox, oy - 0.045], [ox + 0.035, oy], [ox, oy + 0.045], [ox - 0.035, oy]], '#7ce7ff');
      }
    } else if (kind === 'sling') {
      /* spare rubber-band loops bobbing beside the marksman */
      for (let i = 0; i < 2; i++) {
        const ox = -0.44 + i * 0.1, oy = -0.62 + bob + Math.sin(t * 2.6 + i * 2.1) * 0.045;
        ctx.strokeStyle = i ? '#f59e0b' : '#e8641c'; ctx.lineWidth = 0.032;
        ctx.beginPath(); ctx.ellipse(ox, oy, 0.075, 0.05, 0.5 + i * 0.4, 0, 7); ctx.stroke();
      }
    } else if (kind === 'tape') {
      /* clear tape roll floating and slowly spinning beside the warden */
      const ox = 0.52, oy = -0.78 + bob + Math.sin(t * 2.2) * 0.05;
      circ(ox, oy, 0.13, 'rgba(190,235,248,0.92)');
      circ(ox, oy, 0.075, '#eef7fa');
      circ(ox, oy, 0.035, accent, false);
      const sa = t * 1.8;
      line(ox + Math.cos(sa) * 0.1, oy + Math.sin(sa) * 0.1,
        ox + Math.cos(sa) * 0.16, oy + Math.sin(sa) * 0.16, 'rgba(255,255,255,0.95)', 0.028);
      poly([[ox + 0.1, oy + 0.06], [ox + 0.3, oy + 0.14 + Math.sin(t * 4) * 0.02], [ox + 0.3, oy + 0.2], [ox + 0.1, oy + 0.12]],
        'rgba(174,233,245,0.7)');
    } else if (kind === 'stamp') {
      /* gold approval checks + purple ink drops orbiting */
      for (let i = 0; i < 3; i++) {
        const a = t * 1.3 + (i * Math.PI * 2) / 3;
        const ox = Math.cos(a) * 0.44, oy = -0.56 + bob + Math.sin(a) * 0.32;
        line(ox - 0.045, oy, ox - 0.01, oy + 0.045, '#f5b301', 0.038);
        line(ox - 0.01, oy + 0.045, ox + 0.06, oy - 0.055, '#f5b301', 0.038);
        circ(ox + 0.09, oy + 0.07, 0.02, '#7b1fa2', false);
      }
    } else if (kind === 'sharpener') {
      /* pencil shavings curling down around the box, all the time */
      for (let i = 0; i < 7; i++) {
        const fall = (t * 0.32 + i * 0.17) % 1;
        const ox = -0.52 + (i % 4) * 0.34 + Math.sin(t * 2.4 + i * 1.7) * 0.05;
        const oy = -0.62 + bob + fall * 0.62;
        ctx.globalAlpha = 0.9 * (1 - fall * 0.75);
        ctx.strokeStyle = i % 2 ? '#c99a5b' : '#e8c98f';
        ctx.lineWidth = 0.028; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(ox, oy, 0.042, t * 2 + i * 1.3, t * 2 + i * 1.3 + 4.4);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    } else if (kind === 'liquid') {
      /* หยดลิควิดขาว + กากบาทแดงลอยวนรอบตัว */
      for (let i = 0; i < 3; i++) {
        const a = t * 1.25 + (i * Math.PI * 2) / 3;
        const ox = Math.cos(a) * 0.44, oy = -0.56 + bob + Math.sin(a) * 0.32;
        line(ox - 0.04, oy, ox + 0.04, oy, accent, 0.032);
        line(ox, oy - 0.04, ox, oy + 0.04, accent, 0.032);
        circ(ox + 0.09, oy + 0.08, 0.026, '#ffffff');
      }
    } else if (kind === 'scissor') {
      for (let i = 0; i < 3; i++) {
        const a = -t * 1.8 + (i * Math.PI * 2) / 3;
        const ox = Math.cos(a) * 0.42, oy = -0.54 + bob + Math.sin(a) * 0.3;
        line(ox - 0.05, oy - 0.05, ox + 0.05, oy + 0.05, '#c9ced6', 0.03);
        line(ox - 0.05, oy + 0.05, ox + 0.05, oy - 0.05, accent, 0.03);
      }
    }
  };
  const drawBody = () => {
    if (kind === 'shield') {
      /* Eraser Tank: thick rectangular eraser block, paper sleeve over
         the lower half, small round head sitting on top of the block */
      rr(-0.33, -0.8 + bob, 0.66, 0.54, 0.03, '#f2f2ee');
      rr(-0.33, -0.52 + bob, 0.66, 0.26, 0.02, team === 'red' ? '#f2a7a7' : '#a8cdf0');
      line(-0.33, -0.52 + bob, 0.33, -0.52 + bob, INK, 0.032);
      line(-0.33, -0.34 + bob, 0.33, -0.34 + bob, 'rgba(30,30,30,0.35)', 0.025);
      ctx.fillStyle = 'rgba(120,124,130,0.5)';
      for (const [ox, oy, r] of [[-0.2, -0.68, 0.07], [0.18, -0.62, 0.055], [-0.05, -0.74, 0.045], [0.24, -0.72, 0.04]] as const) {
        ctx.beginPath(); ctx.ellipse(ox, oy + bob, r, r * 0.5, 0.4, 0, 7); ctx.fill();
      }
      circ(0.03, -0.92 + bob, 0.125, '#fbf7ea');
      face(-0.015, -0.94 + bob, 0.82);
    } else if (kind === 'hammer') {
      /* Clip Knight: wide navy torso, curved helmet with plume crest,
         giant paperclip shield held in front */
      rr(-0.28, -0.68 + bob, 0.56, 0.4, 0.07, accent);
      rr(-0.28, -0.68 + bob, 0.56, 0.12, 0.05, '#457b9d');
      line(-0.28, -0.36 + bob, 0.28, -0.36 + bob, '#e8c766', 0.055);
      circ(0.02, -0.8 + bob, 0.155, '#fbf7ea');
      face(-0.03, -0.82 + bob);
      /* curved helmet dome */
      ctx.beginPath();
      ctx.arc(0.02, -0.84 + bob, 0.185, Math.PI * 1.02, Math.PI * 1.98);
      ctx.quadraticCurveTo(0.02, -0.78 + bob, -0.165, -0.84 + bob);
      ctx.closePath();
      ctx.fillStyle = '#d7dee8'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke();
      line(-0.16, -0.85 + bob, 0.2, -0.85 + bob, accent, 0.04);
      /* plume crest sweeping back */
      for (let i = 0; i < 5; i++) {
        const px2 = 0.14 - i * 0.09, py2 = -1.0 + bob + Math.sin(i * 1.1 + t * 3) * 0.012 - i * i * 0.006;
        circ(px2, py2, 0.055 - i * 0.006, teamCol, false);
      }
      /* giant paperclip shield: nested bent-wire loops in front */
      ctx.fillStyle = 'rgba(215,222,232,0.35)';
      ctx.beginPath(); ctx.roundRect(0.08, -0.74 + bob, 0.36, 0.56, 0.16); ctx.fill();
      ctx.strokeStyle = accent; ctx.lineWidth = 0.05;
      ctx.beginPath(); ctx.roundRect(0.08, -0.74 + bob, 0.36, 0.56, 0.16); ctx.stroke();
      ctx.strokeStyle = '#d7dee8'; ctx.lineWidth = 0.04;
      ctx.beginPath(); ctx.roundRect(0.16, -0.66 + bob, 0.22, 0.42, 0.11); ctx.stroke();
      ctx.strokeStyle = accent; ctx.lineWidth = 0.035;
      ctx.beginPath(); ctx.roundRect(0.23, -0.58 + bob, 0.1, 0.28, 0.05); ctx.stroke();
    } else if (kind === 'sword') {
      /* Ink Samurai: wide conical straw hat, headband, indigo robe */
      poly([[-0.24, -0.28 + bob], [-0.17, -0.66 + bob], [0.19, -0.66 + bob], [0.27, -0.28 + bob]], '#1f3a5f');
      poly([[-0.05, -0.66 + bob], [0.1, -0.66 + bob], [0.02, -0.48 + bob]], '#fbf7ea', false);
      line(-0.2, -0.42 + bob, 0.23, -0.42 + bob, accent, 0.055);
      circ(0.02, -0.79 + bob, 0.15, '#fbf7ea');
      face(-0.03, -0.8 + bob);
      line(-0.13, -0.88 + bob, 0.17, -0.88 + bob, accent, 0.05);
      /* conical hat */
      poly([[-0.46, -0.86 + bob], [0.5, -0.86 + bob], [0.03, -1.1 + bob]], '#e3c98a');
      line(-0.3, -0.865 + bob, 0.03, -1.06 + bob, 'rgba(120,90,40,0.55)', 0.022);
      line(0.34, -0.865 + bob, 0.03, -1.06 + bob, 'rgba(120,90,40,0.55)', 0.022);
      line(-0.46, -0.86 + bob, 0.5, -0.86 + bob, '#b98d4a', 0.035);
      circ(0.03, -1.1 + bob, 0.035, accent);
    } else if (kind === 'assassin') {
      /* Origami Ninja: folded-paper polygons */
      poly([[-0.22, -0.28 + bob], [-0.14, -0.64 + bob], [0.2, -0.6 + bob], [0.26, -0.28 + bob]], accent);
      poly([[-0.14, -0.64 + bob], [0.02, -0.42 + bob], [-0.22, -0.28 + bob]], '#7c1d2e', false);
      poly([[0.2, -0.6 + bob], [0.02, -0.42 + bob], [0.26, -0.28 + bob]], '#c22f45', false);
      poly([[-0.16, -0.72 + bob], [0.02, -1.0 + bob], [0.2, -0.72 + bob], [0.14, -0.6 + bob], [-0.1, -0.6 + bob]], '#a62639');
      /* happy curved eyes + pink cheeks above the face mask */
      rr(-0.1, -0.78 + bob, 0.26, 0.11, 0.03, '#fbf7ea');
      ctx.strokeStyle = INK; ctx.lineWidth = 0.03; ctx.lineCap = 'round';
      for (const ex of [-0.02, 0.08]) {
        ctx.beginPath(); ctx.arc(ex, -0.715 + bob, 0.032, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,150,170,0.65)';
      for (const bx of [-0.075, 0.135]) {
        ctx.beginPath(); ctx.ellipse(bx, -0.7 + bob, 0.026, 0.016, 0, 0, 7); ctx.fill();
      }
      rr(-0.1, -0.67 + bob, 0.26, 0.07, 0.025, '#7c1d2e');
      line(-0.11, -0.64 + bob, 0.15, -0.64 + bob, 'rgba(251,247,234,0.7)', 0.02);
      line(-0.16, -0.4 + bob, 0.22, -0.4 + bob, '#fbf7ea', 0.04);
    } else if (kind === 'bluemage') {
      /* Compass Mage: tall pointed wizard hat, long triangular robe
         covering the legs, floating above the ground */
      poly([[-0.36, -0.14 + bob], [-0.16, -0.68 + bob], [0.2, -0.68 + bob], [0.38, -0.14 + bob]], '#6d3fc0');
      poly([[-0.16, -0.68 + bob], [0.2, -0.68 + bob], [0.02, -0.4 + bob]], '#4cc9f0', false);
      line(-0.3, -0.2 + bob, 0.32, -0.2 + bob, '#ffd60a', 0.04);
      for (const [ox, oy] of [[-0.18, -0.34], [0.14, -0.3], [0.0, -0.24]] as const) {
        poly([[ox, oy - 0.04 + bob], [ox + 0.03, oy + bob], [ox, oy + 0.04 + bob], [ox - 0.03, oy + bob]], '#ffe45e', false);
      }
      circ(0.02, -0.8 + bob, 0.155, '#fbf7ea');
      face(-0.03, -0.82 + bob);
      /* tall bent wizard hat */
      poly([[-0.2, -0.9 + bob], [0.24, -0.9 + bob], [0.1, -1.22 + bob], [0.3, -1.3 + bob], [-0.02, -1.18 + bob]], accent);
      ctx.beginPath(); ctx.ellipse(0.02, -0.9 + bob, 0.27, 0.055, 0, 0, 7);
      ctx.fillStyle = '#5b4a8a'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke();
      line(-0.14, -0.98 + bob, 0.18, -0.98 + bob, '#ffd60a', 0.04);
      circ(0.3, -1.3 + bob, 0.04, '#7ce7ff');
    } else if (kind === 'mage') {
      /* Highlighter Mage: chisel-cut hood, short puffy robe */
      rr(-0.27, -0.64 + bob, 0.54, 0.4, 0.17, '#ffb703');
      rr(-0.27, -0.4 + bob, 0.54, 0.16, 0.08, '#ff8c00');
      line(-0.2, -0.52 + bob, 0.2, -0.52 + bob, '#ffe600', 0.045);
      circ(0.02, -0.79 + bob, 0.15, '#fbf7ea');
      face(-0.03, -0.81 + bob);
      /* hood sliced diagonally like a highlighter tip */
      poly([[-0.2, -0.72 + bob], [-0.16, -1.02 + bob], [0.14, -0.94 + bob], [0.24, -0.72 + bob], [0.14, -0.86 + bob], [-0.1, -0.9 + bob]], '#ff8c00');
      poly([[-0.16, -1.02 + bob], [0.14, -0.94 + bob], [0.1, -0.86 + bob], [-0.12, -0.92 + bob]], '#ffe600', false);
    } else if (kind === 'archer') {
      /* Pencil Sniper: gold-black jacket, narrow-brim cap + eye band,
         side-on aiming stance (quiver on the back) */
      rr(-0.18, -0.68 + bob, 0.36, 0.4, 0.05, '#f4b41a');
      rr(-0.18, -0.68 + bob, 0.13, 0.4, 0.04, '#2b2b2b');
      line(-0.18, -0.36 + bob, 0.18, -0.36 + bob, '#2b2b2b', 0.05);
      circ(0.02, -0.81 + bob, 0.15, '#fbf7ea');
      face(-0.03, -0.83 + bob);
      /* cap dome + narrow brim pointing forward */
      ctx.beginPath();
      ctx.arc(0.0, -0.88 + bob, 0.17, Math.PI * 1.0, Math.PI * 2.0);
      ctx.quadraticCurveTo(0.0, -0.82 + bob, -0.17, -0.88 + bob);
      ctx.closePath();
      ctx.fillStyle = '#2b2b2b'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke();
      poly([[0.1, -0.9 + bob], [0.34, -0.87 + bob], [0.12, -0.83 + bob]], '#e8a100');
      line(-0.15, -0.9 + bob, 0.16, -0.9 + bob, '#e8a100', 0.035);
    } else if (kind === 'sling') {
      /* Rubber Band Marksman: orange-brown jacket, bright orange headband,
         wind goggles pushed up on the forehead, smiling face visible */
      rr(-0.19, -0.68 + bob, 0.38, 0.4, 0.06, '#c25e1e');
      rr(-0.19, -0.68 + bob, 0.14, 0.4, 0.05, '#8a5a33');
      line(-0.19, -0.5 + bob, 0.19, -0.42 + bob, '#f59e0b', 0.05);
      line(-0.19, -0.36 + bob, 0.19, -0.36 + bob, '#6e4525', 0.05);
      circ(0.02, -0.81 + bob, 0.15, '#fbf7ea');
      face(-0.03, -0.83 + bob);
      /* headband across the forehead */
      rr(-0.16, -0.95 + bob, 0.36, 0.09, 0.03, '#e8641c');
      circ(0.04, -0.905 + bob, 0.032, '#fbf7ea', false);
      /* wind goggles resting above the headband: strap + two orange lenses */
      line(-0.15, -1.0 + bob, 0.2, -1.0 + bob, '#6e4525', 0.035);
      for (const gx of [-0.045, 0.115]) {
        circ(gx, -1.02 + bob, 0.062, '#f59e0b');
        circ(gx, -1.02 + bob, 0.042, '#ffe1b3', false);
        circ(gx - 0.015, -1.04 + bob, 0.014, '#ffffff', false);
      }
      line(0.017, -1.02 + bob, 0.053, -1.02 + bob, '#6e4525', 0.03);
    } else if (kind === 'tape') {
      /* Scotch Tape Warden: round plump cyan-silver body, silver collar,
         tape-roll emblem on the belly, small smiling head on top */
      ctx.beginPath(); ctx.ellipse(0, -0.48 + bob, 0.33, 0.27, 0, 0, 7);
      ctx.fillStyle = '#bfe9f4'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, -0.4 + bob, 0.33, 0.19, 0, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.fillStyle = 'rgba(140,200,220,0.65)'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(-0.13, -0.6 + bob, 0.13, 0.07, -0.5, 0, 7);
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fill();
      line(-0.3, -0.52 + bob, 0.3, -0.52 + bob, 'rgba(14,157,181,0.55)', 0.03);
      /* tape-roll emblem */
      circ(0.03, -0.42 + bob, 0.11, 'rgba(238,247,250,0.95)');
      circ(0.03, -0.42 + bob, 0.06, '#d8f4fb');
      circ(0.03, -0.42 + bob, 0.028, accent, false);
      /* silver collar + head */
      rr(-0.17, -0.76 + bob, 0.36, 0.09, 0.04, '#c9d6de');
      circ(0.02, -0.88 + bob, 0.145, '#fbf7ea');
      face(-0.03, -0.9 + bob);
      /* little clear-tape crest on top of the head */
      circ(0.02, -1.06 + bob, 0.07, 'rgba(190,235,248,0.92)');
      circ(0.02, -1.06 + bob, 0.038, '#eef7fa');
      circ(0.02, -1.06 + bob, 0.018, accent, false);
    } else if (kind === 'scissor') {
      /* Scissor Assassin: metallic-gray short cloak torso with dark-red
         diagonal sash, sharp scarf band over the forehead, smiling face */
      poly([[-0.2, -0.28 + bob], [-0.15, -0.66 + bob], [0.19, -0.64 + bob], [0.25, -0.28 + bob]], '#8d99ae');
      poly([[-0.15, -0.66 + bob], [0.02, -0.42 + bob], [-0.2, -0.28 + bob]], '#6e7a88', false);
      line(-0.16, -0.6 + bob, 0.22, -0.36 + bob, accent, 0.07);
      line(-0.18, -0.36 + bob, 0.23, -0.36 + bob, '#2b2b2b', 0.05);
      circ(0.02, -0.79 + bob, 0.15, '#fbf7ea');
      face(-0.03, -0.8 + bob);
      /* sharp scarf / eye band across the forehead (eyes stay visible) */
      rr(-0.15, -0.95 + bob, 0.35, 0.1, 0.03, accent);
      poly([[0.2, -0.95 + bob], [0.34, -0.9 + bob], [0.2, -0.85 + bob]], '#6e1423');
      line(-0.15, -0.9 + bob, 0.2, -0.9 + bob, '#d7dee8', 0.025);
      circ(0.03, -0.9 + bob, 0.032, '#d7dee8');
    } else if (kind === 'stamp') {
      /* Stamp Summoner: long deep-purple robe with gold trim, short
         cylinder hat like a stamp handle, ink pad hanging at the waist */
      poly([[-0.34, -0.12 + bob], [-0.17, -0.68 + bob], [0.2, -0.68 + bob], [0.36, -0.12 + bob]], '#5e35b1');
      poly([[-0.17, -0.68 + bob], [0.2, -0.68 + bob], [0.02, -0.42 + bob]], '#f5b301', false);
      line(-0.28, -0.18 + bob, 0.3, -0.18 + bob, '#f5b301', 0.045);
      line(-0.18, -0.38 + bob, 0.21, -0.38 + bob, '#f5b301', 0.05);
      circ(0.02, -0.8 + bob, 0.155, '#fbf7ea');
      face(-0.03, -0.82 + bob);
      /* short cylinder hat = stamp handle, knob on top */
      rr(-0.14, -1.08 + bob, 0.32, 0.2, 0.05, '#7b1fa2');
      ctx.beginPath(); ctx.ellipse(0.02, -1.08 + bob, 0.16, 0.045, 0, 0, 7);
      ctx.fillStyle = '#9c4dcc'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke();
      circ(0.02, -1.16 + bob, 0.07, '#4a148c');
      circ(-0.005, -1.185 + bob, 0.025, 'rgba(255,255,255,0.7)', false);
      line(-0.14, -0.92 + bob, 0.18, -0.92 + bob, '#f5b301', 0.04);
      /* purple ink pad hanging at the waist on a gold chain */
      line(-0.16, -0.42 + bob, -0.27, -0.3 + bob, '#f5b301', 0.028);
      rr(-0.36, -0.32 + bob, 0.19, 0.13, 0.03, '#4a148c');
      rr(-0.36, -0.32 + bob, 0.19, 0.05, 0.02, '#b388ff');
    } else if (kind === 'sharpener') {
      /* Sharpener Executioner: a thick, squat dark-metal sharpener BOX —
         no long bar, no ruler ticks/numbers anywhere. The wide-open blade
         mouth on the front face (round pencil hole + steel blade teeth)
         is the hero of the silhouette; big screw on its back, blood-maroon
         bands against dark gray metal, shavings stuck to the hull. */
      ctx.save(); ctx.translate(0, bob);
      const chomp = anim.atkP >= 0
        ? 1 + Math.sin(Math.min(1, anim.atkP) * Math.PI) * 0.4
        : 1 + Math.sin(t * 2.2) * 0.06;
      /* squat box hull: much wider than tall, heavy tank mass */
      rr(-0.44, -0.74, 0.8, 0.56, 0.05, '#3d434c');
      /* sloped top plate */
      poly([[-0.44, -0.74], [-0.32, -0.88], [0.26, -0.88], [0.36, -0.74]], '#59626e');
      /* the sharpener blade screwed flat across the top, bright steel edge */
      poly([[-0.08, -0.875], [0.24, -0.875], [0.33, -0.755], [0.01, -0.755]], '#c9ced6');
      line(0.01, -0.755, 0.33, -0.755, '#f4f7fa', 0.03);
      line(-0.02, -0.845, 0.2, -0.845, 'rgba(70,78,90,0.7)', 0.02);
      /* big round screw on the back, cross slot */
      circ(-0.2, -0.815, 0.085, '#9aa3ae');
      circ(-0.2, -0.815, 0.058, '#7d8794', false);
      line(-0.255, -0.815, -0.145, -0.815, INK, 0.028);
      line(-0.2, -0.87, -0.2, -0.76, INK, 0.028);
      circ(0.13, -0.815, 0.032, '#8d99ae');
      line(0.108, -0.815, 0.152, -0.815, INK, 0.02);
      /* inset side panel with corner rivets + diagonal scuffs (never ticks) */
      rr(-0.38, -0.67, 0.42, 0.36, 0.03, '#4b525c');
      for (const [rx2, ry2] of [[-0.335, -0.625], [-0.005, -0.625], [-0.335, -0.355], [-0.005, -0.355]] as const) {
        circ(rx2, ry2, 0.02, '#aeb8c4', false);
        circ(rx2, ry2, 0.008, INK, false);
      }
      line(-0.32, -0.45, -0.16, -0.56, 'rgba(200,208,218,0.55)', 0.02);
      line(-0.28, -0.4, -0.12, -0.5, 'rgba(200,208,218,0.4)', 0.018);
      line(-0.33, -0.6, -0.22, -0.52, 'rgba(20,22,26,0.6)', 0.02);
      /* shavings stuck to the hull */
      for (const [sx2, sy2, sa] of [[-0.26, -0.5, 0.4], [-0.1, -0.42, 2.2], [-0.3, -0.38, 4.1]] as const) {
        ctx.strokeStyle = '#e8c98f'; ctx.lineWidth = 0.026; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(sx2, sy2, 0.04, sa, sa + 4.2); ctx.stroke();
      }
      /* blood-maroon lower band + rivets, the colour break vs the ruler */
      rr(-0.44, -0.32, 0.8, 0.14, 0.03, '#6e1423');
      line(-0.44, -0.32, 0.36, -0.32, '#8c1d2f', 0.03);
      for (let i = 0; i < 5; i++) circ(-0.34 + i * 0.15, -0.25, 0.016, '#c9ced6', false);
      /* front face plate, maroon-framed, jutting toward the enemy */
      rr(0.04, -0.8, 0.38, 0.64, 0.05, '#2e333b');
      ctx.strokeStyle = '#8c1d2f'; ctx.lineWidth = 0.032;
      ctx.beginPath(); ctx.roundRect(0.075, -0.765, 0.31, 0.57, 0.04); ctx.stroke();
      /* angry eyes glaring over the mouth, maroon brows */
      for (const ex of [0.155, 0.315]) {
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 0.018;
        ctx.beginPath(); ctx.arc(ex, -0.685, 0.04, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#a31621';
        ctx.beginPath(); ctx.arc(ex + 0.012, -0.68, 0.02, 0, 7); ctx.fill();
        ctx.fillStyle = INK;
        ctx.beginPath(); ctx.arc(ex + 0.016, -0.68, 0.01, 0, 7); ctx.fill();
      }
      line(0.1, -0.755, 0.2, -0.715, '#6e1423', 0.045);
      line(0.37, -0.755, 0.27, -0.715, '#6e1423', 0.045);
      /* THE MOUTH: wide-open dark maw, maroon throat, round pencil hole */
      const mx = 0.235, my = -0.44, mrx = 0.135, mry = 0.165 * chomp;
      ctx.fillStyle = '#12060a'; ctx.strokeStyle = INK; ctx.lineWidth = lw;
      ctx.beginPath(); ctx.ellipse(mx, my, mrx, mry, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#5c0f1d';
      ctx.beginPath(); ctx.ellipse(mx, my + 0.02, mrx * 0.74, mry * 0.74, 0, 0, 7); ctx.fill();
      /* steel blade teeth ringing the maw, points inward */
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + 0.13;
        const bx1 = mx + Math.cos(a - 0.16) * mrx * 1.02, by1 = my + Math.sin(a - 0.16) * mry * 1.02;
        const bx2 = mx + Math.cos(a + 0.16) * mrx * 1.02, by2 = my + Math.sin(a + 0.16) * mry * 1.02;
        const tx2 = mx + Math.cos(a) * mrx * 0.62, ty2 = my + Math.sin(a) * mry * 0.62;
        ctx.beginPath();
        ctx.moveTo(bx1, by1); ctx.lineTo(bx2, by2); ctx.lineTo(tx2, ty2); ctx.closePath();
        ctx.fillStyle = i % 2 ? '#aeb8c4' : '#d7dee8'; ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 0.014; ctx.stroke();
      }
      /* round pencil hole at the centre of the throat, steel ring */
      circ(mx, my, 0.052, '#05070a');
      ctx.strokeStyle = '#c9ced6'; ctx.lineWidth = 0.022;
      ctx.beginPath(); ctx.arc(mx, my, 0.052, 0, 7); ctx.stroke();
      ctx.strokeStyle = 'rgba(244,247,250,0.85)'; ctx.lineWidth = 0.014;
      ctx.beginPath(); ctx.arc(mx, my, 0.062, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();
      /* shaving curls spilling from the mouth corners */
      for (const [sx2, sy2, sa] of [[0.08, -0.26, 1.2], [0.39, -0.28, 3.4], [0.24, -0.2, 5.2]] as const) {
        ctx.strokeStyle = '#e8c98f'; ctx.lineWidth = 0.028; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(sx2, sy2, 0.045, sa, sa + 4.4); ctx.stroke();
      }
      ctx.restore();
    } else if (kind === 'liquid') {
      /* นักบุญลิควิด: ขวดลิควิดขาวตัวป้อม ฝาแดงมีร่อง ฉลากครีมกากบาทแดง
         รัศมีทองนักบุญลอยเหนือฝา หน้าอยู่บนตัวขวดเหนือฉลาก */
      ctx.save();
      ctx.globalAlpha = 0.35; ctx.fillStyle = '#ffd60a';
      ctx.beginPath(); ctx.ellipse(0, -1.14 + bob, 0.2, 0.06, 0, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#e8a100'; ctx.lineWidth = 0.032;
      ctx.beginPath(); ctx.ellipse(0, -1.14 + bob + Math.sin(t * 2.4) * 0.012, 0.17, 0.045, 0, 0, 7); ctx.stroke();
      ctx.restore();
      /* bottle shoulders + neck */
      poly([[-0.27, -0.64 + bob], [-0.14, -0.84 + bob], [0.14, -0.84 + bob], [0.27, -0.64 + bob]], '#ffffff');
      rr(-0.13, -0.88 + bob, 0.26, 0.09, 0.025, '#f2f2ee');
      /* red cap with grip ridges */
      rr(-0.175, -1.08 + bob, 0.35, 0.22, 0.045, '#e0323f');
      rr(-0.175, -1.08 + bob, 0.35, 0.07, 0.04, '#f2606e');
      for (let i = 0; i < 5; i++) {
        line(-0.12 + i * 0.06, -1.04 + bob, -0.12 + i * 0.06, -0.9 + bob, 'rgba(120,10,25,0.55)', 0.024);
      }
      line(-0.175, -0.88 + bob, 0.175, -0.88 + bob, INK, 0.03);
      /* white bottle body */
      rr(-0.27, -0.68 + bob, 0.54, 0.42, 0.09, '#ffffff');
      rr(0.13, -0.68 + bob, 0.14, 0.42, 0.07, 'rgba(190,200,215,0.45)', false);
      ctx.beginPath(); ctx.ellipse(-0.15, -0.6 + bob, 0.07, 0.13, -0.25, 0, 7);
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fill();
      face(-0.055, -0.6 + bob, 0.92);
      /* cream label with red stripe + red cross + ink text lines */
      rr(-0.2, -0.5 + bob, 0.4, 0.2, 0.03, '#fbf7ea');
      line(-0.2, -0.44 + bob, 0.2, -0.44 + bob, accent, 0.035);
      line(-0.13, -0.4 + bob, -0.13, -0.33 + bob, accent, 0.04);
      line(-0.165, -0.365 + bob, -0.095, -0.365 + bob, accent, 0.04);
      line(-0.04, -0.39 + bob, 0.15, -0.39 + bob, 'rgba(30,30,30,0.55)', 0.022);
      line(-0.04, -0.35 + bob, 0.11, -0.35 + bob, 'rgba(30,30,30,0.4)', 0.022);
      /* white drips running down the bottle */
      for (const [dx2, dl] of [[-0.22, 0.1], [0.23, 0.14]] as const) {
        ctx.beginPath();
        ctx.moveTo(dx2 - 0.025, -0.66 + bob);
        ctx.quadraticCurveTo(dx2 - 0.025, -0.66 + bob + dl, dx2, -0.64 + bob + dl);
        ctx.quadraticCurveTo(dx2 + 0.025, -0.66 + bob + dl, dx2 + 0.025, -0.66 + bob);
        ctx.closePath();
        ctx.fillStyle = '#ffffff'; ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 0.02; ctx.stroke();
      }
    } else {
      /* Ruler Tactician: round glasses, emerald shoulder cape over a
         white outfit, correction-tape roll hanging at the waist */
      rr(-0.2, -0.68 + bob, 0.4, 0.4, 0.06, '#fbf7ea');
      poly([[-0.2, -0.68 + bob], [0.2, -0.68 + bob], [0.12, -0.48 + bob], [-0.12, -0.48 + bob]], accent);
      line(-0.2, -0.36 + bob, 0.2, -0.36 + bob, accent, 0.05);
      circ(0.02, -0.81 + bob, 0.155, '#fbf7ea');
      face(-0.03, -0.83 + bob);
      /* round glasses over both eyes */
      ctx.strokeStyle = INK; ctx.lineWidth = 0.028;
      for (const ex of [-0.03, 0.075]) {
        ctx.beginPath(); ctx.arc(ex, -0.83 + bob, 0.052, 0, 7); ctx.stroke();
      }
      line(0.022, -0.84 + bob, 0.023, -0.84 + bob, INK, 0.028);
      line(-0.082, -0.85 + bob, -0.14, -0.88 + bob, INK, 0.024);
      /* correction-tape roll at the waist */
      circ(-0.24, -0.32 + bob, 0.095, '#ffffff');
      circ(-0.24, -0.32 + bob, 0.045, accent, false);
      circ(-0.24, -0.32 + bob, 0.02, '#fbf7ea', false);
      poly([[-0.17, -0.36 + bob], [-0.02, -0.3 + bob], [-0.02, -0.24 + bob], [-0.16, -0.27 + bob]], 'rgba(255,255,255,0.85)');
    }
    /* team badge so blue/red copies read instantly */
    circ(-0.2, -0.34 + bob, 0.05, teamCol);
    circ(-0.2, -0.34 + bob, 0.022, '#ffffff', false);
  };
  drawBackAccessory();
  drawArm(-1, backHand);
  drawLegs();
  drawBody();
  drawArm(1, frontHand);
  drawWeapon();
  drawAura();
  if (anim.flash) {
    ctx.globalAlpha = 0.55; ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, -0.55, 0.3, 0.48, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
/* ink summon: purple blob body, gold approval check, team ring,
   small HP bar; golem is the same shape scaled up with stamp shoulders */
function drawSketchSummon(ctx: CanvasRenderingContext2D, g: G, u: Unit, t: number, hidden: boolean, allyTeam: Team) {
  if (hidden) return;
  const col = TEAM_COLOR[u.team];
  const [sx, sy] = w2s(g, u.x, u.y);
  const hgt = u.drawH * g.zoom;
  const dir = u.faceDir;
  const blend = clamp(u.moveBlend, 0, 1.15);
  ctx.globalAlpha = u.team === allyTeam && inBush(u) ? 0.55 : 1;
  const bob = -Math.abs(Math.sin(u.walkCycle)) * hgt * 0.07 * blend + Math.sin(t * 3 + u.id) * hgt * 0.015;
  ctx.fillStyle = 'rgba(70,64,52,0.3)';
  ctx.beginPath(); ctx.ellipse(sx, sy + 3, hgt * 0.34, hgt * 0.09, 0, 0, 7); ctx.fill();
  inkEllipse(ctx, sx, sy + 3, hgt * 0.36, hgt * 0.105, col, 2.8, u.id);
  const squash = 1 + Math.sin(u.walkCycle * 2) * 0.05 * blend;
  ctx.save(); ctx.translate(sx, sy + bob); ctx.scale(dir, squash);
  /* stubby ink feet */
  for (const side of [-1, 1] as const) {
    const ph = u.walkCycle + (side < 0 ? 0 : Math.PI);
    ctx.fillStyle = '#4a148c'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.6, hgt * 0.03);
    ctx.beginPath();
    ctx.ellipse(side * hgt * 0.16 + Math.sin(ph) * hgt * 0.14 * blend, -Math.max(0, Math.cos(ph)) * blend * hgt * 0.08,
      hgt * 0.13, hgt * 0.06, 0, 0, 7);
    ctx.fill(); ctx.stroke();
  }
  /* blob body */
  ctx.beginPath();
  ctx.moveTo(-hgt * 0.34, -hgt * 0.04);
  ctx.quadraticCurveTo(-hgt * 0.4, -hgt * 0.62, 0, -hgt * 0.78);
  ctx.quadraticCurveTo(hgt * 0.4, -hgt * 0.62, hgt * 0.34, -hgt * 0.04);
  ctx.quadraticCurveTo(0, hgt * 0.05, -hgt * 0.34, -hgt * 0.04);
  ctx.closePath();
  ctx.fillStyle = u.flash > 0 ? '#e1bee7' : '#7b1fa2'; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, hgt * 0.04); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.ellipse(-hgt * 0.14, -hgt * 0.58, hgt * 0.13, hgt * 0.07, -0.5, 0, 7); ctx.fill();
  if (u.summonBig) {
    /* stamp-block shoulders + gold collar on the golem */
    ctx.fillStyle = '#4a148c'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, hgt * 0.035);
    for (const side of [-1, 1] as const) {
      ctx.beginPath(); ctx.roundRect(side * hgt * 0.34 - hgt * 0.13, -hgt * 0.72, hgt * 0.26, hgt * 0.2, hgt * 0.04);
      ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = '#f5b301';
    ctx.fillRect(-hgt * 0.2, -hgt * 0.8, hgt * 0.4, hgt * 0.07);
    ctx.strokeRect(-hgt * 0.2, -hgt * 0.8, hgt * 0.4, hgt * 0.07);
  }
  /* arms: swing while walking, punch on attack */
  for (const side of [-1, 1] as const) {
    const ph = u.walkCycle + (side < 0 ? 0 : Math.PI) + Math.PI;
    let hx = side * hgt * 0.4 + Math.sin(ph) * hgt * 0.12 * blend;
    let hy = -hgt * 0.3;
    if (side > 0 && u.atkAnim > 0) {
      const atkP = 1 - u.atkAnim / 0.42;
      hx = hgt * (0.34 + Math.sin(Math.min(1, atkP) * Math.PI) * 0.3);
      hy = -hgt * 0.42;
    }
    inkLine(ctx, side * hgt * 0.3, -hgt * 0.46, hx, hy, '#5e35b1', Math.max(3, hgt * 0.09));
    ctx.fillStyle = '#4a148c'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.5, hgt * 0.028);
    ctx.beginPath(); ctx.arc(hx, hy, hgt * 0.09, 0, 7); ctx.fill(); ctx.stroke();
  }
  /* smiling face + gold approval check on the belly */
  for (const ex of [0.02, 0.2]) {
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.2, hgt * 0.02);
    ctx.beginPath(); ctx.arc(hgt * ex, -hgt * 0.56, hgt * 0.055, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(hgt * (ex + 0.015), -hgt * 0.55, hgt * 0.028, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.8, hgt * 0.032); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(hgt * 0.11, -hgt * 0.46, hgt * 0.07, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.fillStyle = 'rgba(255,150,170,0.6)';
  for (const bx of [-0.06, 0.28]) {
    ctx.beginPath(); ctx.ellipse(hgt * bx, -hgt * 0.47, hgt * 0.045, hgt * 0.028, 0, 0, 7); ctx.fill();
  }
  inkLine(ctx, -hgt * 0.1, -hgt * 0.22, -hgt * 0.02, -hgt * 0.13, '#f5b301', Math.max(3, hgt * 0.055));
  inkLine(ctx, -hgt * 0.02, -hgt * 0.13, hgt * 0.16, -hgt * 0.32, '#f5b301', Math.max(3, hgt * 0.055));
  ctx.restore();
  ctx.globalAlpha = 1;
  sketchHpBar(ctx, u, sx, sy - hgt - 14, u.summonBig ? 64 : 42);
}
function drawSketchHero(ctx: CanvasRenderingContext2D, g: G, u: Unit, t: number, hidden: boolean, allyTeam: Team) {
  const col = TEAM_COLOR[u.team];
  const accent = HERO_INFO[u.kind as HeroKind]?.accent ?? '#888888';
  const [sx, sy] = w2s(g, u.x, u.y);
  const hgt = u.drawH * g.zoom; /* ~90-120px tall in world units */
  const dir = u.faceDir;
  const blend = clamp(u.moveBlend, 0, 1.15);
  const phase = u.walkCycle;
  /* เพื่อนร่วมทีมในพุ่มเห็นแบบโปร่งแสง 60% ตัวผู้เล่นเองเห็นชัดปกติ */
  const baseAlpha = hidden ? 0 : (u.team === allyTeam && !u.isPlayer && inBush(u) ? 0.6 : 1);
  if (hidden) return;
  ctx.globalAlpha = baseAlpha;
  /* procedural animation state, anchored at the feet (sx, sy) */
  const blendC = Math.min(1, blend);
  const bob = -Math.abs(Math.sin(phase)) * 8 * blend * clamp(g.zoom + 0.25, 0.65, 1.15)
    + Math.sin(t * 2.1 + u.id * 1.7) * hgt * 0.009 * (1 - blendC);
  const atkP = u.atkAnim > 0 ? 1 - u.atkAnim / 0.42 : 0;
  /* spring lunge toward the facing/target, then snap back with overshoot */
  const lunge = u.atkAnim > 0
    ? Math.sin(Math.min(1, atkP) * Math.PI) + Math.sin(Math.min(1, atkP) * Math.PI * 2) * 0.16 * (1 - atkP)
    : 0;
  const shakeAmp = u.atkAnim > 0.3 ? (u.atkAnim - 0.3) / 0.12 : 0;
  const jx = shakeAmp > 0 ? (Math.random() - 0.5) * 3 * shakeAmp : 0;
  const jy = shakeAmp > 0 ? (Math.random() - 0.5) * 2.4 * shakeAmp : 0;
  /* pencil ellipse shadow + hatch: smaller & fainter while the body is up,
     bigger & darker when it lands */
  const liftF = clamp(-bob / 12, 0, 0.45);
  ctx.fillStyle = `rgba(70,64,52,${0.32 * (1 - liftF * 0.85)})`;
  ctx.beginPath();
  ctx.ellipse(sx + 3, sy + 4, hgt * 0.32 * (1 - liftF * 0.6), hgt * 0.095 * (1 - liftF * 0.45), 0, 0, 7);
  ctx.fill();
  ctx.strokeStyle = `rgba(70,64,52,${0.45 * (1 - liftF * 0.8)})`; ctx.lineWidth = 1.6;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(sx + i * hgt * 0.11 * (1 - liftF * 0.4) - hgt * 0.07, sy + 6 + Math.abs(i) * 1.5);
    ctx.lineTo(sx + i * hgt * 0.11 * (1 - liftF * 0.4) + hgt * 0.07, sy + 2 + Math.abs(i) * 1.5);
    ctx.stroke();
  }
  inkEllipse(ctx, sx, sy + 4, hgt * (u.isPlayer ? 0.4 : 0.35), hgt * 0.11, col, u.isPlayer ? 3.4 : 2.6, u.id);
  if (u.isPlayer) {
    const pa = t * 3.2;
    const mx = sx + Math.cos(pa) * hgt * 0.4, my = sy + 4 + Math.sin(pa) * hgt * 0.11;
    ctx.fillStyle = '#f5b301'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(mx, my - 7); ctx.lineTo(mx - 5.5, my + 4); ctx.lineTo(mx + 5.5, my + 4); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  /* code-drawn stationery hero (same function as the select cards),
     flipped by walk direction, lunging toward the target on attack */
  ctx.save();
  ctx.translate(Math.cos(u.facing) * lunge * hgt * 0.13 + jx,
    Math.sin(u.facing) * lunge * hgt * 0.07 + jy);
  ctx.translate(sx, sy);
  ctx.rotate(Math.sin(phase) * 0.05 * blendC + dir * lunge * 0.08);
  ctx.translate(-sx, -sy);
  drawStationeryHero(ctx, u.kind as HeroKind, sx, sy, hgt, dir, u.team, {
    phase, blend, atkP: u.atkAnim > 0 ? atkP : -1, t: t + u.id * 0.37,
    flash: u.flash > 0, hpFrac: u.hp / u.maxHp,
  });
  ctx.restore();
  void accent; void bob;
  if (u.shield > 0) {
    ctx.globalAlpha = baseAlpha * 0.16;
    ctx.fillStyle = '#5ac8f5';
    ctx.beginPath(); ctx.ellipse(sx, sy - hgt * 0.52, hgt * 0.54, hgt * 0.58, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = baseAlpha;
    inkEllipse(ctx, sx, sy - hgt * 0.52, hgt * 0.54, hgt * 0.58, 'rgba(40,150,215,0.9)', 2.8, u.id + t * 0.7);
  }
  ctx.globalAlpha = 1;
  const tallHat = u.kind === 'bluemage' || u.kind === 'sword' || u.kind === 'mage' || u.kind === 'hammer';
  const barY = sy - hgt * (tallHat ? 1.24 : 1.08) - 24;
  sketchHpBar(ctx, u, sx, barY, 76);
  /* ไอคอนใบไม้เหนือหัวฮีโร่ในพุ่ม · ผู้เล่นซ่อนสำเร็จมีป้าย "ซ่อนอยู่"
     เปิดตัวเพราะโจมตี/โดนสกิล = ใบไม้แตกให้เห็นชัด */
  if (!g.training && inBush(u)) {
    const revealed = (u.bushRevealT ?? 0) > 0;
    if (u.isPlayer && playerHiddenInBush(g)) {
      const label = 'ซ่อนอยู่';
      ctx.font = '800 14px "Noto Sans Thai", sans-serif';
      const tw = ctx.measureText(label).width + 34;
      ctx.fillStyle = 'rgba(220,245,220,0.95)'; ctx.strokeStyle = '#2e7d46'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(sx - tw / 2, barY - 52, tw, 24, 8); ctx.fill(); ctx.stroke();
      drawLeafIcon(ctx, sx - tw / 2 + 15, barY - 40, 9);
      ctx.fillStyle = '#1e5c33'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(label, sx - tw / 2 + 27, barY - 39);
    } else {
      drawLeafIcon(ctx, sx + 56, barY - 16, 10, revealed);
    }
  }
}
/* กำแพงหินร่างดินสอ: หินก้อนยาวสีเทา-ครีมเรียงตามแนว WALLS ชุดเดียวกับ
   collision เป๊ะ เส้นขอบหมึกดำหนาไม่เรียบ + รอยแรเงาขีดดินสอ + ตะไคร่
   วาดด้วย Canvas 2D ล้วน ไม่ใช้ .png */
function drawStoneWalls(ctx: CanvasRenderingContext2D, g: G, w: number, h: number) {
  const z = g.zoom;
  const palette = ['#cfc6b2', '#bfb6a2', '#d8d0bd', '#b3aa97'];
  WALLS.forEach((wall, wi) => {
    const mx = (wall.x1 + wall.x2) / 2, my = (wall.y1 + wall.y2) / 2;
    const [msx, msy] = w2s(g, mx, my);
    if (msx < -340 || msx > w + 340 || msy < -260 || msy > h + 260) return;
    const len = dist(wall.x1, wall.y1, wall.x2, wall.y2);
    const ang = Math.atan2(wall.y2 - wall.y1, wall.x2 - wall.x1);
    const n = Math.max(2, Math.round(len / 74));
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n;
      const wx = wall.x1 + (wall.x2 - wall.x1) * f;
      const wy = wall.y1 + (wall.y2 - wall.y1) * f;
      const [sx, sy] = w2s(g, wx, wy);
      if (sx < -180 || sx > w + 180 || sy < -160 || sy > h + 160) continue;
      const rng = mulberry(wi * 131 + i * 17 + 7);
      const sl = (len / n + 18) * z, sw = 58 * z;
      /* เงาพื้นดินสอใต้ก้อนหิน */
      ctx.save(); ctx.translate(sx + 5 * z, sy + 13 * z); ctx.rotate(ang);
      ctx.fillStyle = 'rgba(70,64,52,0.32)';
      ctx.beginPath(); ctx.ellipse(0, 0, sl / 2, sw * 0.34, 0, 0, 7); ctx.fill();
      ctx.restore();
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang);
      /* ตัวก้อนหินยาว ขอบไม่เรียบแบบร่างดินสอ */
      const j = () => (rng() - 0.5) * 7 * z;
      ctx.beginPath();
      ctx.moveTo(-sl / 2 + j(), sw * 0.18 + j());
      ctx.lineTo(-sl / 2 + 8 * z + j(), -sw * 0.3 + j());
      ctx.lineTo(-sl / 4 + j(), -sw * 0.46 - rng() * 6 * z);
      ctx.lineTo(sl / 4 + j(), -sw * 0.48 - rng() * 6 * z);
      ctx.lineTo(sl / 2 - 7 * z + j(), -sw * 0.26 + j());
      ctx.lineTo(sl / 2 + j(), sw * 0.16 + j());
      ctx.lineTo(sl / 4 + j(), sw * 0.34 + j());
      ctx.lineTo(-sl / 4 + j(), sw * 0.36 + j());
      ctx.closePath();
      ctx.fillStyle = palette[(wi + i) % palette.length]; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, 3.4 * z); ctx.lineJoin = 'round'; ctx.stroke();
      /* หน้าบนก้อนหินสว่างกว่า + เส้นสันหิน */
      ctx.beginPath();
      ctx.moveTo(-sl / 2 + 10 * z, -sw * 0.24);
      ctx.lineTo(-sl / 4, -sw * 0.42);
      ctx.lineTo(sl / 4, -sw * 0.44);
      ctx.lineTo(sl / 2 - 10 * z, -sw * 0.2);
      ctx.lineTo(sl / 4, -sw * 0.05);
      ctx.lineTo(-sl / 4, -sw * 0.04);
      ctx.closePath();
      ctx.fillStyle = 'rgba(251,247,234,0.5)'; ctx.fill();
      inkLine(ctx, -sl / 4, -sw * 0.04, sl / 4, -sw * 0.05, 'rgba(30,30,30,0.45)', Math.max(1.4, 2.2 * z));
      /* รอยแรเงาขีดดินสอด้านข้าง */
      for (let k = 0; k < 3; k++) {
        const hx = -sl * 0.32 + k * sl * 0.3 + rng() * 8 * z;
        inkLine(ctx, hx, sw * 0.28, hx + 16 * z, sw * 0.02, 'rgba(30,30,30,0.38)', Math.max(1.3, 2 * z));
      }
      /* รอยแตก + ตะไคร่เขียวบางก้อน */
      if (rng() < 0.55) {
        inkLine(ctx, -sl * 0.1, -sw * 0.4, -sl * 0.02, -sw * 0.08, 'rgba(30,30,30,0.5)', Math.max(1.3, 2 * z));
        inkLine(ctx, -sl * 0.02, -sw * 0.08, sl * 0.08, sw * 0.1, 'rgba(30,30,30,0.4)', Math.max(1.2, 1.8 * z));
      }
      if (rng() < 0.4) {
        ctx.fillStyle = 'rgba(90,150,90,0.55)';
        ctx.beginPath();
        ctx.ellipse(sl * (rng() - 0.5) * 0.6, -sw * 0.3, 13 * z, 5 * z, rng() - 0.5, 0, 7);
        ctx.fill();
      }
      ctx.restore();
    }
  });
}
/* ===== sketchbook map, painted in code: stone lanes, marker river,
   pines, rocks, ink hatching. Lanes stay clear (decor clearance). ===== */
function drawSketchMap(ctx: CanvasRenderingContext2D, g: G, w: number, h: number, t: number) {
  const z = g.zoom;
  const strokeWorld = (pts: [number, number][], width: number, color: string) => {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      const [px, py] = w2s(g, x, y);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
  };
  /* jungle camp clearings: วงเส้นประม่วงเฉพาะภาพรัศมี CAMP_VISUAL_R=200
     (= CAMP_R 125 x 1.6 ใหญ่ขึ้นอย่างเห็นได้ชัด อยู่กลางกองเดิมทุกกอง
     เป็นเส้นประอย่างเดียว ไม่บังตัวครีป) ส่วนระยะ Aggro จริงยังใช้
     CAMP_R=125 เดิม ไม่แตะเกมเพลย์ วงบอสแยกค่าอยู่แล้วไม่เกี่ยวกัน
     ชื่อกองวาดแยกหลังกำแพงหินด้านล่าง จะได้ไม่โดนต้นไม้/หินทับ */
  for (const c of CAMPS) {
    const [sx, sy] = w2s(g, c.x, c.y);
    if (sx < -320 || sx > w + 320 || sy < -240 || sy > h + 240) continue;
    ctx.fillStyle = 'rgba(214,198,160,0.5)';
    ctx.beginPath(); ctx.ellipse(sx, sy, 190 * z, 114 * z, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(139,79,196,0.65)'; ctx.lineWidth = 2.6; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.ellipse(sx, sy, CAMP_VISUAL_R * z, CAMP_VISUAL_R * 0.6 * z, 0, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
  }
  /* boss pits: แท่นบ่อบอสเห็นชัดตั้งแต่เริ่มเกม (BOSS_PITS ชุดเดียวกับ Minimap/บอสตัวจริง) */
  for (const pit of BOSS_PITS) {
    const [px, py] = w2s(g, pit.x, pit.y);
    if (px < -320 || px > w + 320 || py < -240 || py > h + 240) continue;
    const pc = pit.kind === 'inklord' ? '#7b1fa2' : '#c07f00';
    ctx.fillStyle = 'rgba(244,239,225,0.55)';
    ctx.beginPath(); ctx.ellipse(px, py, 250 * z, 150 * z, 0, 0, 7); ctx.fill();
    inkEllipse(ctx, px, py, 250 * z, 150 * z, pc, 3.4, pit.x);
    ctx.setLineDash([12 * z, 10 * z]);
    inkEllipse(ctx, px, py, 205 * z, 122 * z, pc, 2.4, pit.y);
    ctx.setLineDash([]);
    ctx.fillStyle = pc; ctx.font = '700 13px "Noto Sans Thai", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(pit.kind === 'inklord' ? 'บ่อ INKLORD' : 'บ่อ CRAYLORD', px, py + 168 * z);
  }
  /* blue marker river, diagonal through the middle, with hatch strokes */
  strokeWorld(RIVER, 330 * z, 'rgba(90,170,225,0.40)');
  strokeWorld(RIVER, 262 * z, 'rgba(70,155,220,0.55)');
  strokeWorld(RIVER, 176 * z, 'rgba(110,190,240,0.55)');
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, ay] = RIVER[i], [bx, by] = RIVER[i + 1];
    const segLen = dist(ax, ay, bx, by), ang = Math.atan2(by - ay, bx - ax);
    for (let s = 40; s < segLen; s += 92) {
      const fx = ax + Math.cos(ang) * s, fy = ay + Math.sin(ang) * s;
      const [sx, sy] = w2s(g, fx, fy);
      if (sx < -160 || sx > w + 160 || sy < -120 || sy > h + 120) continue;
      const off = Math.sin(s * 0.02 + i * 2.1) * 62 * z;
      const ox = sx + Math.cos(ang + Math.PI / 2) * off, oy = sy + Math.sin(ang + Math.PI / 2) * off;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.2 + s * 0.05));
      inkLine(ctx, ox - 26 * z, oy + 8 * z, ox + 26 * z, oy - 8 * z,
        `rgba(240,250,255,${0.65 * tw})`, Math.max(2, 5 * z));
    }
  }
  /* stone lanes: ink edge, stone fill, slab seams, dashed centre (count follows active map) */
  for (let lane = 0; lane < LANES.length; lane++) {
    if (!LANES[lane] || !LANE_LEN[lane]) continue;
    strokeWorld(LANES[lane], 272 * z, 'rgba(30,30,30,0.75)');
    strokeWorld(LANES[lane], 252 * z, '#ddd5c0');
    strokeWorld(LANES[lane], 214 * z, '#e6dfcb');
    for (let s = 90; s < LANE_LEN[lane] - 60; s += 185) {
      const [x, y] = lanePointAt(lane, s);
      const [x2, y2] = lanePointAt(lane, s + 40);
      const [sx, sy] = w2s(g, x, y);
      if (sx < -220 || sx > w + 220 || sy < -160 || sy > h + 160) continue;
      const ang = Math.atan2(y2 - y, x2 - x) + Math.PI / 2;
      const hw = 118 * z;
      inkLine(ctx, sx - Math.cos(ang) * hw, sy - Math.sin(ang) * hw,
        sx + Math.cos(ang) * hw, sy + Math.sin(ang) * hw, 'rgba(30,30,30,0.30)', Math.max(1.6, 3 * z));
      const hash = hash2(lane * 31, s);
      if (hash < 0.4) {
        inkLine(ctx, sx - 30 * z, sy + (hash - 0.2) * 90 * z, sx + 6 * z, sy + (hash - 0.2) * 90 * z + 14 * z,
          'rgba(30,30,30,0.28)', Math.max(1.4, 2.4 * z));
      }
    }
    ctx.setLineDash([16 * z, 20 * z]);
    strokeWorld(LANES[lane], Math.max(2, 5 * z), 'rgba(30,30,30,0.35)');
    ctx.setLineDash([]);
  }
  /* home platforms under the thrones */
  for (const [home, col] of [[BLUE_HOME, '#1d7fd1'], [RED_HOME, '#e0323f']] as const) {
    const [sx, sy] = w2s(g, home.x, home.y);
    if (sx < -520 || sx > w + 520 || sy < -420 || sy > h + 420) continue;
    ctx.fillStyle = 'rgba(205,196,172,0.85)';
    ctx.beginPath(); ctx.ellipse(sx, sy + 70 * z, 360 * z, 150 * z, 0, 0, 7); ctx.fill();
    inkEllipse(ctx, sx, sy + 70 * z, 360 * z, 150 * z, 'rgba(30,30,30,0.55)', 3, home.x);
    inkEllipse(ctx, sx, sy + 70 * z, 272 * z, 112 * z, col, 3.4, home.y);
    inkEllipse(ctx, sx, sy + 70 * z, 190 * z, 78 * z, 'rgba(30,30,30,0.4)', 2.4, home.x + 9);
  }
  /* pines, rocks, bushes, crystals, flowers — jungle pockets only */
  for (const d of DECOR) {
    const [sx, sy] = w2s(g, d.x, d.y);
    if (sx < -190 || sx > w + 190 || sy < -230 || sy > h + 120) continue;
    const s = d.s * z * 1.25;
    const sway = Math.sin(t * 1.3 + d.seed * 3) * 2.2 * z;
    ctx.fillStyle = 'rgba(70,64,52,0.25)';
    ctx.beginPath(); ctx.ellipse(sx + 5 * s, sy + 4 * s, 30 * s, 9 * s, 0, 0, 7); ctx.fill();
    if (d.kind === 'pine' || d.kind === 'tree') {
      inkLine(ctx, sx, sy, sx, sy - 26 * s, '#6b4a2f', Math.max(2.4, 8 * s));
      const greens = ['#2e5d3a', '#386e45', '#448252', '#51965f'];
      for (let i = 0; i < 4; i++) {
        const ww = (62 - i * 12) * s, baseY = sy - (14 + i * 27) * s;
        ctx.beginPath();
        ctx.moveTo(sx - ww / 2 + sway * i * 0.4, baseY);
        ctx.lineTo(sx + sway * (i + 1) * 0.5, baseY - 44 * s);
        ctx.lineTo(sx + ww / 2 + sway * i * 0.4, baseY);
        ctx.quadraticCurveTo(sx, baseY + 9 * s, sx - ww / 2 + sway * i * 0.4, baseY);
        ctx.closePath();
        ctx.fillStyle = greens[i]; ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.6, 2.6 * s); ctx.stroke();
      }
    } else if (d.kind === 'rock') {
      ctx.beginPath();
      ctx.moveTo(sx - 34 * s, sy + 4 * s); ctx.lineTo(sx - 20 * s, sy - 24 * s);
      ctx.lineTo(sx - 2 * s, sy - 38 * s); ctx.lineTo(sx + 20 * s, sy - 27 * s);
      ctx.lineTo(sx + 34 * s, sy - 5 * s); ctx.lineTo(sx + 28 * s, sy + 4 * s);
      ctx.closePath();
      ctx.fillStyle = '#a8adb3'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.6, 2.6 * s); ctx.stroke();
      inkLine(ctx, sx - 20 * s, sy - 24 * s, sx - 4 * s, sy - 2 * s, 'rgba(30,30,30,0.4)', Math.max(1.4, 2.2 * s));
      ctx.fillStyle = 'rgba(90,150,90,0.6)';
      ctx.beginPath(); ctx.ellipse(sx - 14 * s, sy - 17 * s, 10 * s, 4.5 * s, -0.4, 0, 7); ctx.fill();
    } else if (d.kind === 'crystal') {
      const pulse = 0.75 + Math.sin(t * 2.6 + d.seed * 4) * 0.25;
      ctx.globalAlpha = 0.3 * pulse; ctx.fillStyle = '#5ac8f5';
      ctx.beginPath(); ctx.ellipse(sx, sy - 16 * s, 46 * s, 26 * s, 0, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
      for (const [ox, hh, ww, col] of [[-16, 42, 15, '#2b8fc4'], [2, 66, 19, '#7ce7ff'], [19, 36, 13, '#4cc9f0']] as const) {
        ctx.beginPath();
        ctx.moveTo(sx + (ox - ww / 2) * s, sy + 4 * s);
        ctx.lineTo(sx + ox * s, sy - hh * s);
        ctx.lineTo(sx + (ox + ww / 2) * s, sy + 4 * s);
        ctx.closePath(); ctx.fillStyle = col; ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.4, 2.2 * s); ctx.stroke();
      }
    } else if (d.kind === 'bush') {
      for (const [ox, oy, r, col] of [[-18, -11, 20, '#386e45'], [16, -13, 22, '#448252'], [0, -27, 22, '#51965f']] as const) {
        ctx.beginPath(); ctx.arc(sx + ox * s + sway * 0.5, sy + oy * s, r * s, 0, 7);
        ctx.fillStyle = col; ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.4, 2.2 * s); ctx.stroke();
      }
      ctx.fillStyle = '#e0323f';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(sx + (-13 + i * 9) * s, sy + (-15 + (i % 2) * 7) * s, 2.8 * s, 0, 7); ctx.fill(); }
    } else if (d.kind === 'shroom') {
      for (const [ox, sc] of [[-13, 0.8], [3, 1.15], [18, 0.65]] as const) {
        ctx.fillStyle = '#efe6d0';
        ctx.fillRect(sx + (ox - 4) * s, sy - 14 * sc * s, 8 * sc * s, 15 * sc * s);
        ctx.beginPath(); ctx.ellipse(sx + ox * s, sy - 14 * sc * s, 14 * sc * s, 8.5 * sc * s, 0, Math.PI, 0);
        ctx.fillStyle = '#b04a5a'; ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.3, 2 * s); ctx.stroke();
      }
    } else {
      for (let i = 0; i < 9; i++) {
        const fx = sx + (-24 + hash2(d.seed * 3, i) * 50) * s;
        const fy = sy + (-3 - hash2(i, d.seed * 7) * 15) * s;
        inkLine(ctx, fx, fy + 9 * s, fx + sway * 0.4, fy, '#386e45', Math.max(1.3, 2.2 * s));
        ctx.fillStyle = ['#f2a7c3', '#f7e08a', '#ffffff', '#f2b8c6'][i % 4];
        ctx.beginPath(); ctx.arc(fx + sway * 0.4, fy - 3 * s, 4.4 * s, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(30,30,30,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
      }
    }
  }
  /* กำแพงหินในป่า (ตัว C ล้อมหลุมครีป + แนวกั้น) วาดทับพื้น/เลน/ของตกแต่ง
     แต่ใต้ตัวละคร ชุดพิกัดเดียวกับ collision */
  drawStoneWalls(ctx, g, w, h);
  /* ชื่อกลุ่มครีปป่าใต้ขอบล่างของวงเส้นประม่วงทุกกอง ทั้งสองฝั่ง
     ฟอนต์/สีม่วง/ขนาด/สไตล์เดียวกับชื่อ บ่อ INKLORD เป๊ะ
     (700 13px Noto Sans Thai, สี #7b1fa2, จัดกลาง) ใช้ชื่อเดิมของกอง
     จาก CAMPS (คู่สะท้อนฝั่งแดงชื่อเดียวกัน) อยู่ใต้วง ไม่ทับตัวครีป/
     หลอดเลือด วาดหลังพื้น/ต้นไม้/กำแพงหินจึงอ่านออกตอนซูมปกติ */
  for (const c of CAMPS) {
    const [sx, sy] = w2s(g, c.x, c.y);
    if (sx < -320 || sx > w + 320 || sy < -240 || sy > h + 240) continue;
    ctx.fillStyle = '#7b1fa2'; ctx.font = '700 13px "Noto Sans Thai", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(243,237,224,0.9)';
    ctx.strokeText(c.name, sx, sy + (CAMP_VISUAL_R * 0.6 + 20) * z);
    ctx.fillText(c.name, sx, sy + (CAMP_VISUAL_R * 0.6 + 20) * z);
  }
  /* ink border of the page */
  const [bx, by] = w2s(g, 0, 0);
  ctx.strokeStyle = 'rgba(30,30,30,0.8)'; ctx.lineWidth = 4;
  ctx.strokeRect(bx, by, WORLD_W * z, WORLD_H * z);
  ctx.strokeStyle = 'rgba(30,30,30,0.35)'; ctx.lineWidth = 2;
  ctx.strokeRect(bx + 14 * z, by + 14 * z, (WORLD_W - 28) * z, (WORLD_H - 28) * z);
}
/* crystal tower + throne Nexus, drawn in code */
function drawSketchTowerArt(ctx: CanvasRenderingContext2D, sx: number, sy: number, z: number,
  team: Team, t: number, id: number, flash: boolean) {
  const col = TEAM_COLOR[team];
  const s = z * 1.55;
  ctx.globalAlpha = 0.16 + Math.sin(t * 3 + id) * 0.05;
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.ellipse(sx, sy - 70 * s, 86 * s, 96 * s, 0, 0, 7); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(70,64,52,0.3)';
  ctx.beginPath(); ctx.ellipse(sx + 4 * s, sy + 8 * s, 62 * s, 15 * s, 0, 0, 7); ctx.fill();
  /* stone steps + tapered body */
  for (const [ww, yy, hh, fill] of [[118, -4, 16, '#b9b0a0'], [98, -19, 15, '#c6bda9']] as const) {
    ctx.beginPath(); ctx.roundRect(sx - ww / 2 * s, sy + (yy - hh) * s, ww * s, (hh + 6) * s, 5 * s);
    ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.8, 2.6 * s); ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(sx - 44 * s, sy - 30 * s); ctx.lineTo(sx - 30 * s, sy - 122 * s);
  ctx.lineTo(sx + 30 * s, sy - 122 * s); ctx.lineTo(sx + 44 * s, sy - 30 * s);
  ctx.closePath();
  ctx.fillStyle = '#d3cab6'; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, 3 * s); ctx.stroke();
  for (const yy of [-56, -80, -104]) {
    const half = (44 - ((-yy - 30) / 92) * 14) * s;
    inkLine(ctx, sx - half, sy + yy * s, sx + half, sy + yy * s, 'rgba(30,30,30,0.35)', Math.max(1.5, 2.2 * s));
  }
  inkLine(ctx, sx, sy - 108 * s, sx, sy - 58 * s, col, Math.max(3, 7 * s));
  ctx.fillStyle = '#a89d88';
  ctx.fillRect(sx - 39 * s, sy - 136 * s, 78 * s, 15 * s);
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.8, 2.6 * s);
  ctx.strokeRect(sx - 39 * s, sy - 136 * s, 78 * s, 15 * s);
  ctx.fillStyle = '#b9b0a0';
  for (let i = -3; i <= 3; i++) ctx.fillRect(sx + (i * 11.5 - 4) * s, sy - 147 * s, 8 * s, 12 * s);
  /* floating crystal */
  const bob = Math.sin(t * 2 + id) * 5 * s;
  const cy = sy - 188 * s + bob;
  ctx.globalAlpha = 0.3; ctx.fillStyle = col;
  ctx.beginPath(); ctx.ellipse(sx, cy, 52 * s, 58 * s, 0, 0, 7); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.moveTo(sx, cy - 58 * s); ctx.lineTo(sx + 28 * s, cy - 8 * s);
  ctx.lineTo(sx + 14 * s, cy + 46 * s); ctx.lineTo(sx - 14 * s, cy + 46 * s);
  ctx.lineTo(sx - 28 * s, cy - 8 * s);
  ctx.closePath();
  ctx.fillStyle = flash ? '#ffffff' : col; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, 3 * s); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(sx, cy - 58 * s); ctx.lineTo(sx + 28 * s, cy - 8 * s); ctx.lineTo(sx + 2 * s, cy + 6 * s);
  ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
  for (let i = 0; i < 3; i++) {
    const a = t * 1.7 + (i * Math.PI * 2) / 3;
    const ox = sx + Math.cos(a) * 50 * s, oy = cy + 24 * s + Math.sin(a) * 15 * s;
    ctx.beginPath();
    ctx.moveTo(ox, oy - 12 * s); ctx.lineTo(ox + 6.5 * s, oy);
    ctx.lineTo(ox, oy + 12 * s); ctx.lineTo(ox - 6.5 * s, oy);
    ctx.closePath(); ctx.fillStyle = col; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.3, 2 * s); ctx.stroke();
  }
  /* team flag */
  const fd = team === 'blue' ? 1 : -1;
  inkLine(ctx, sx + fd * 35 * s, sy - 128 * s, sx + fd * 35 * s, sy - 202 * s, INK, Math.max(2, 3.4 * s));
  const wave = Math.sin(t * 5 + id) * 4.5 * s;
  ctx.beginPath();
  ctx.moveTo(sx + fd * 35 * s, sy - 202 * s);
  ctx.quadraticCurveTo(sx + fd * 58 * s, sy - 198 * s + wave, sx + fd * 77 * s, sy - 187 * s + wave * 1.6);
  ctx.quadraticCurveTo(sx + fd * 56 * s, sy - 180 * s + wave, sx + fd * 35 * s, sy - 174 * s);
  ctx.closePath(); ctx.fillStyle = col; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.6, 2.4 * s); ctx.stroke();
}
function drawSketchNexusArt(ctx: CanvasRenderingContext2D, sx: number, sy: number, z: number,
  team: Team, t: number, flash: boolean) {
  const col = TEAM_COLOR[team];
  const s = z * 1.9;
  const fd = team === 'blue' ? 1 : -1;
  /* aura */
  ctx.globalAlpha = 0.15 + Math.sin(t * 2.4) * 0.05;
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.ellipse(sx, sy - 78 * s, 128 * s, 128 * s, 0, 0, 7); ctx.fill();
  ctx.globalAlpha = 1;
  inkEllipse(ctx, sx, sy + 66 * s, 118 * s, 34 * s, col, 3.4, t);
  /* stone steps */
  for (const [ww, yy, hh] of [[196, 58, 18], [162, 40, 17], [128, 23, 16]] as const) {
    ctx.beginPath(); ctx.roundRect(sx - ww / 2 * s, sy + (yy - hh) * s, ww * s, hh * s, 5 * s);
    ctx.fillStyle = '#c6bda9'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, 2.8 * s); ctx.stroke();
  }
  /* throne back + armrests */
  ctx.beginPath();
  ctx.moveTo(sx - 58 * s, sy + 24 * s); ctx.lineTo(sx - 50 * s, sy - 128 * s);
  ctx.quadraticCurveTo(sx, sy - 152 * s, sx + 50 * s, sy - 128 * s);
  ctx.lineTo(sx + 58 * s, sy + 24 * s);
  ctx.closePath();
  ctx.fillStyle = '#d3cab6'; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2.2, 3.2 * s); ctx.stroke();
  inkLine(ctx, sx - 40 * s, sy - 96 * s, sx + 40 * s, sy - 96 * s, 'rgba(30,30,30,0.3)', Math.max(1.6, 2.4 * s));
  inkLine(ctx, sx - 44 * s, sy - 52 * s, sx + 44 * s, sy - 52 * s, 'rgba(30,30,30,0.3)', Math.max(1.6, 2.4 * s));
  for (const side of [-1, 1] as const) {
    ctx.beginPath(); ctx.roundRect(sx + side * 52 * s - 11 * s, sy - 34 * s, 22 * s, 58 * s, 6 * s);
    ctx.fillStyle = '#b9b0a0'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, 2.8 * s); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx + side * 52 * s, sy - 58 * s);
    ctx.lineTo(sx + side * 62 * s, sy - 34 * s); ctx.lineTo(sx + side * 42 * s, sy - 34 * s);
    ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.stroke();
  }
  /* crystal above the throne */
  const bob = Math.sin(t * 2) * 4 * s;
  ctx.beginPath();
  ctx.moveTo(sx, sy - 196 * s + bob); ctx.lineTo(sx + 22 * s, sy - 156 * s + bob);
  ctx.lineTo(sx + 11 * s, sy - 122 * s + bob); ctx.lineTo(sx - 11 * s, sy - 122 * s + bob);
  ctx.lineTo(sx - 22 * s, sy - 156 * s + bob);
  ctx.closePath();
  ctx.fillStyle = flash ? '#ffffff' : col; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, 3 * s); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(sx, sy - 196 * s + bob); ctx.lineTo(sx + 22 * s, sy - 156 * s + bob); ctx.lineTo(sx, sy - 148 * s + bob);
  ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
  /* stickman statue sitting on the throne */
  const breathe = Math.sin(t * 1.8) * 1.6 * s;
  const headY = sy - 96 * s + breathe;
  ctx.strokeStyle = INK; ctx.lineCap = 'round';
  inkLine(ctx, sx, headY + 17 * s, sx, sy - 34 * s, INK, Math.max(3.4, 7 * s));
  for (const side of [-1, 1] as const) {
    inkLine(ctx, sx, headY + 26 * s, sx + side * 46 * s, sy - 38 * s, INK, Math.max(3, 6 * s));
    inkLine(ctx, sx, sy - 34 * s, sx + side * 30 * s, sy - 30 * s, INK, Math.max(3.4, 7 * s));
    inkLine(ctx, sx + side * 30 * s, sy - 30 * s, sx + side * 32 * s, sy + 16 * s, INK, Math.max(3.4, 7 * s));
    inkLine(ctx, sx + side * 32 * s, sy + 16 * s, sx + side * 32 * s + fd * 14 * s, sy + 16 * s, INK, Math.max(3, 5.5 * s));
  }
  ctx.beginPath(); ctx.arc(sx, headY, 18 * s, 0, 7);
  ctx.fillStyle = '#fbf7ea'; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2.4, 3.6 * s); ctx.stroke();
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.arc(sx + fd * 6 * s, headY - 2 * s, 3.2 * s, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(sx + fd * 14 * s, headY - 2 * s, 3.2 * s, 0, 7); ctx.fill();
  /* crown */
  ctx.beginPath();
  ctx.moveTo(sx - 15 * s, headY - 15 * s); ctx.lineTo(sx - 15 * s, headY - 28 * s);
  ctx.lineTo(sx - 6 * s, headY - 19 * s); ctx.lineTo(sx, headY - 31 * s);
  ctx.lineTo(sx + 6 * s, headY - 19 * s); ctx.lineTo(sx + 15 * s, headY - 28 * s);
  ctx.lineTo(sx + 15 * s, headY - 15 * s);
  ctx.closePath(); ctx.fillStyle = '#f5b301'; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.8, 2.6 * s); ctx.stroke();
  /* team scarf */
  ctx.beginPath();
  ctx.moveTo(sx - 13 * s, headY + 18 * s); ctx.lineTo(sx + 13 * s, headY + 18 * s);
  ctx.lineTo(sx + fd * 4 * s, headY + 42 * s);
  ctx.closePath(); ctx.fillStyle = col; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.6, 2.4 * s); ctx.stroke();
}
function drawSketchStructure(ctx: CanvasRenderingContext2D, g: G, u: Unit, t: number, shielded: boolean) {
  const col = TEAM_COLOR[u.team];
  const [sx, sy] = w2s(g, u.x, u.y);
  const big = u.kind === 'base';
  if (u.dead) {
    ctx.globalAlpha = 0.75;
    inkEllipse(ctx, sx, sy + 6, (big ? 120 : 78) * g.zoom, (big ? 34 : 22) * g.zoom, 'rgba(90,84,72,0.8)', 3, u.id);
    const r = (big ? 46 : 32) * g.zoom;
    inkLine(ctx, sx - r, sy - r * 1.5, sx + r, sy - r * 0.2, 'rgba(70,64,52,0.85)', 5);
    inkLine(ctx, sx + r, sy - r * 1.5, sx - r, sy - r * 0.2, 'rgba(70,64,52,0.85)', 5);
    ctx.globalAlpha = 1;
    return;
  }
  if (big) drawSketchNexusArt(ctx, sx, sy, g.zoom, u.team, t, u.flash > 0);
  else drawSketchTowerArt(ctx, sx, sy, g.zoom, u.team, t, u.id, u.flash > 0);
  inkEllipse(ctx, sx, sy + (big ? 118 : 10) * g.zoom, (big ? 132 : 84) * g.zoom, (big ? 38 : 24) * g.zoom, col, 3, u.id + Math.sin(t * 2) * 0.2);
  if (big && shielded) {
    ctx.globalAlpha = 0.13;
    ctx.fillStyle = '#5ac8f5';
    ctx.beginPath(); ctx.ellipse(sx, sy - 120 * g.zoom, 175 * g.zoom, 195 * g.zoom, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
    inkEllipse(ctx, sx, sy - 120 * g.zoom, 175 * g.zoom, 195 * g.zoom, 'rgba(40,150,215,0.85)', 3.4, t * 0.6);
  }
  if (u.flash > 0) {
    ctx.globalAlpha = clamp(u.flash / 0.16, 0, 1) * 0.5;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(sx, sy - (big ? 130 : 95) * g.zoom, (big ? 105 : 62) * g.zoom, (big ? 150 : 105) * g.zoom, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }
  sketchHpBar(ctx, u, sx, sy - (big ? 398 : 402) * g.zoom, big ? 150 : 116);
}
/* training field: open cream sketchbook page, measuring grid (200-unit
   cells, labelled from the centre), one short lane, spawn pad, and the
   range rings around the player (basic attack + selected Q/W/E/R) */
function drawTrainingMap(ctx: CanvasRenderingContext2D, g: G, w: number, h: number, t: number) {
  const z = g.zoom;
  const p = playerOf(g);
  const tlX = g.camX - w / (2 * z) - 220, tlY = g.camY - h / z - 220;
  const brX = g.camX + w / (2 * z) + 220, brY = g.camY + h / z + 220;
  /* short lane through the centre */
  const [laneL, laneT] = w2s(g, TRAIN_CENTER.x - 1900, TRAIN_CENTER.y - 135);
  ctx.fillStyle = '#e6dfcb';
  ctx.fillRect(laneL, laneT, 3800 * z, 270 * z);
  ctx.strokeStyle = 'rgba(30,30,30,0.75)'; ctx.lineWidth = 3;
  ctx.strokeRect(laneL, laneT, 3800 * z, 270 * z);
  ctx.setLineDash([18 * z, 22 * z]);
  ctx.strokeStyle = 'rgba(30,30,30,0.35)'; ctx.lineWidth = Math.max(2, 5 * z);
  const [, laneMidY] = w2s(g, TRAIN_CENTER.x, TRAIN_CENTER.y);
  ctx.beginPath(); ctx.moveTo(laneL, laneMidY); ctx.lineTo(laneL + 3800 * z, laneMidY); ctx.stroke();
  ctx.setLineDash([]);
  for (let s = -1800; s <= 1800; s += 300) {
    const [sx] = w2s(g, TRAIN_CENTER.x + s, TRAIN_CENTER.y);
    inkLine(ctx, sx, laneT + 6, sx, laneT + 270 * z - 6, 'rgba(30,30,30,0.22)', 2);
  }
  /* measuring grid */
  ctx.font = '600 11px "Noto Sans Thai", sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  for (let gx = Math.floor(tlX / 200) * 200; gx <= brX; gx += 200) {
    const [sx] = w2s(g, gx, TRAIN_CENTER.y);
    const major = ((gx - TRAIN_CENTER.x) % 1000 + 1000) % 1000 === 0;
    ctx.strokeStyle = major ? 'rgba(90,130,180,0.5)' : 'rgba(110,150,190,0.28)';
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, h); ctx.stroke();
    if (major) {
      ctx.fillStyle = 'rgba(70,100,140,0.75)';
      ctx.fillText(String(Math.round((gx - TRAIN_CENTER.x) / 200)), sx + 4, 6);
    }
  }
  for (let gy = Math.floor(tlY / 200) * 200; gy <= brY; gy += 200) {
    const [, sy] = w2s(g, TRAIN_CENTER.x, gy);
    const major = ((gy - TRAIN_CENTER.y) % 1000 + 1000) % 1000 === 0;
    ctx.strokeStyle = major ? 'rgba(200,110,110,0.42)' : 'rgba(224,110,110,0.22)';
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath(); ctx.moveTo(0, sy); ctx.lineTo(w, sy); ctx.stroke();
    if (major) {
      ctx.fillStyle = 'rgba(160,80,80,0.75)';
      ctx.fillText(String(Math.round((gy - TRAIN_CENTER.y) / 200)), 6, sy + 4);
    }
  }
  /* spawn pad + centre mark */
  const [hx, hy] = w2s(g, TRAIN_HOME.x, TRAIN_HOME.y);
  inkEllipse(ctx, hx, hy, 190 * z, 92 * z, '#1d7fd1', 3, 3);
  inkEllipse(ctx, hx, hy, 120 * z, 58 * z, 'rgba(29,127,209,0.55)', 2.4, 7);
  ctx.fillStyle = '#14639f'; ctx.font = '700 13px "Noto Sans Thai", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('จุดเกิด', hx, hy + 104 * z);
  const [cx2, cy2] = w2s(g, TRAIN_CENTER.x, TRAIN_CENTER.y);
  inkEllipse(ctx, cx2, cy2, 150 * z, 74 * z, 'rgba(30,30,30,0.5)', 2.6, 5);
  ctx.fillStyle = 'rgba(30,30,30,0.65)';
  ctx.fillText('กลางแมพ (0,0)', cx2, cy2 + 84 * z);
  /* a few sketch pines/rocks at the field edges for scale */
  for (const [ox, oy] of [[-1500, -700], [1500, -700], [-1500, 700], [1500, 700], [0, -850], [0, 850]] as const) {
    const [sx, sy] = w2s(g, TRAIN_CENTER.x + ox, TRAIN_CENTER.y + oy);
    if (sx < -160 || sx > w + 160 || sy < -200 || sy > h + 120) continue;
    const s = z * 1.2;
    inkLine(ctx, sx, sy, sx, sy - 26 * s, '#6b4a2f', Math.max(2.4, 8 * s));
    for (let i = 0; i < 3; i++) {
      const ww = (58 - i * 13) * s, baseY = sy - (14 + i * 26) * s;
      ctx.beginPath();
      ctx.moveTo(sx - ww / 2, baseY);
      ctx.lineTo(sx + Math.sin(t * 1.3 + ox) * 2 * s, baseY - 42 * s);
      ctx.lineTo(sx + ww / 2, baseY);
      ctx.closePath();
      ctx.fillStyle = ['#386e45', '#448252', '#51965f'][i]; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.6, 2.6 * s); ctx.stroke();
    }
  }
  /* range rings around the player */
  if (g.train?.showHitbox && !p.dead) {
    const [px2, py2] = w2s(g, p.x, p.y);
    const ringSlot = g.train.ringSlot;
    ctx.globalAlpha = ringSlot < 0 ? 0.95 : 0.45;
    inkEllipse(ctx, px2, py2, p.range * z, p.range * 0.62 * z, '#2fae5f', 3, t * 1.2);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#1e7a44'; ctx.font = '700 12px "Noto Sans Thai", sans-serif';
    ctx.fillText(`ระยะโจมตี ${Math.round(p.range)}`, px2, py2 - p.range * 0.62 * z - 16);
    if (ringSlot >= 0) {
      const accent = HERO_INFO[p.kind as HeroKind]?.accent ?? '#888888';
      inkEllipse(ctx, px2, py2, SKILL_RANGE[ringSlot] * z, SKILL_RANGE[ringSlot] * 0.62 * z, accent, 3.2, -t * 1.4);
      ctx.globalAlpha = 0.1; ctx.fillStyle = accent;
      ctx.beginPath(); ctx.ellipse(px2, py2, SKILL_RANGE[ringSlot] * z, SKILL_RANGE[ringSlot] * 0.62 * z, 0, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = accent;
      ctx.fillText(`ระยะสกิล ${'QWER'[ringSlot]} ${SKILL_RANGE[ringSlot]}`,
        px2, py2 - SKILL_RANGE[ringSlot] * 0.62 * z - 16);
    }
  }
  /* page border */
  const [bx, by] = w2s(g, 0, 0);
  ctx.strokeStyle = 'rgba(30,30,30,0.8)'; ctx.lineWidth = 4;
  ctx.strokeRect(bx, by, WORLD_W * z, WORLD_H * z);
}
/* ไอคอนใบไม้เล็กเหนือหัวฮีโร่ในพุ่ม (broken = เปิดตัวแล้ว ใบแตกเป็นสองซีก) */
function drawLeafIcon(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, broken = false) {
  ctx.save(); ctx.translate(x, y);
  for (const side of broken ? [-1, 1] : [0]) {
    ctx.save();
    if (broken) { ctx.translate(side * s * 0.42, s * 0.18); ctx.rotate(side * 0.7); }
    else ctx.rotate(-0.5);
    ctx.beginPath();
    ctx.moveTo(0, s * 0.7);
    ctx.quadraticCurveTo(s * 0.85, s * 0.25, s * 0.55, -s * 0.75);
    ctx.quadraticCurveTo(-s * 0.35, -s * 0.45, 0, s * 0.7);
    ctx.closePath();
    ctx.fillStyle = broken ? 'rgba(127,176,105,0.75)' : '#4c9959'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.2, s * 0.14); ctx.stroke();
    inkLine(ctx, 0, s * 0.62, s * 0.42, -s * 0.58, 'rgba(30,30,30,0.55)', Math.max(1, s * 0.11));
    ctx.restore();
  }
  if (broken) {
    inkLine(ctx, -s * 0.75, -s * 0.75, s * 0.75, s * 0.75, '#e0323f', Math.max(1.6, s * 0.2));
    inkLine(ctx, s * 0.75, -s * 0.75, -s * 0.75, s * 0.75, '#e0323f', Math.max(1.6, s * 0.2));
  }
  ctx.restore();
}
/* ===== พุ่มหญ้าระบายสีไม้บนสมุดสเก็ตช์ วาด 2 ชั้น =====
   ขนาด 3 แบบตามพื้นที่ล่องหนจริง: ยาว 280x96 / กลาง 190x118 / เล็ก 118x92
   ชั้นหลัง (front=false) ใต้ตัวฮีโร่: พื้นเงาเขียวเข้มรูปหยดน้ำขอบหยัก
   เส้นขีดสีไม้ทแยง 3 โทน (#2f6b3a / #4c9a52 / #8fce6e) ใบหญ้า 2 ชั้น
   (หลังใบใหญ่สีเข้มสูง + กลางใบโค้งสีกลาง) กอใบไม้กระดาษ ดอกไม้
   เหลือง/ชมพู/ขาว เห็ดกระดาษ ผีเสื้อเหนือพุ่มยาวบางพุ่ม
   ชั้นหน้า (front=true) ใบแหลมสีอ่อนโปร่งแสงทับเฉพาะช่วงขาถึงเอว
   เห็นหัว/หลอดเลือด/ชื่อชัด ใบไหวเป็นคลื่นไล่ซ้ายไปขวา
   เดินเข้าออกใบแหวกออกแล้วดีดกลับ (BUSH_RUSTLE) + ใบไม้ปลิว */
function drawBushLayer(ctx: CanvasRenderingContext2D, g: G, w: number, h: number, t: number, front: boolean) {
  if (g.training) return;
  const z = g.zoom;
  BUSHES.forEach((b, bi) => {
    const [sx, sy] = w2s(g, b.x, b.y);
    if (sx < -340 || sx > w + 340 || sy < -280 || sy > h + 220) return;
    const rx = b.rx * z, ry = b.ry * z;
    const rustle = BUSH_RUSTLE[bi] ?? 0;
    const ca = Math.cos(b.angle), sa = Math.sin(b.angle);
    const rng = mulberry(bi * 977 + (front ? 331 : 13));
    const P = (lx: number, ly: number): [number, number] =>
      [sx + lx * ca - ly * sa, sy + lx * sa + ly * ca];
    /* ขอบหยักรูปหยดน้ำต่อเนื่อง (พุ่มยาวเป็นแนวเดียว ไม่มีรอยต่อกอ) */
    const scallop = (scale: number, lyOff: number) => {
      ctx.beginPath();
      for (let i = 0; i <= 56; i++) {
        const a = (i / 56) * Math.PI * 2;
        const mod = 1 + 0.055 * Math.sin(a * 7 + bi * 2.1) + 0.04 * Math.sin(a * 13 + bi * 5.3)
          + 0.05 * Math.cos(a) * (b.size === 'small' ? 0.4 : 1);
        const [px, py] = P(Math.cos(a) * rx * scale * mod, Math.sin(a) * ry * scale * mod + lyOff);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };
    if (!front) {
      /* เงาขีดดินสอสั้นๆ ใต้ขอบล่าง ให้พุ่มวางอยู่บนกระดาษ ไม่ลอย */
      for (let i = -4; i <= 4; i++) {
        const [hx, hy] = P((i / 4.4) * rx, ry * 0.94);
        inkLine(ctx, hx - 15 * z, hy + 5 * z, hx + 15 * z, hy + 1 * z,
          'rgba(70,64,52,0.4)', Math.max(1.4, 2.6 * z));
      }
      /* พื้นพุ่ม: โคนเขียวเข้มโปร่งแสง ไล่ไปกลางเขียวกลาง */
      ctx.globalAlpha = 0.44; ctx.fillStyle = '#2f6b3a';
      scallop(1, 0); ctx.fill();
      ctx.globalAlpha = 0.4; ctx.fillStyle = '#4c9a52';
      scallop(0.8, ry * 0.1); ctx.fill();
      ctx.globalAlpha = 1;
      /* เส้นขีดสีไม้ทแยงซ้อน 3 โทนในพื้นพุ่ม */
      ctx.save();
      scallop(0.97, 0); ctx.clip();
      ctx.translate(sx, sy); ctx.rotate(b.angle);
      const tones = ['rgba(47,107,58,0.5)', 'rgba(76,154,82,0.45)', 'rgba(143,206,110,0.42)'];
      for (let k = -12; k <= 12; k++) {
        ctx.strokeStyle = tones[((k % 3) + 3) % 3];
        ctx.lineWidth = Math.max(1.6, 3.4 * z); ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-rx, k * 13 * z + ry * 0.4);
        ctx.lineTo(rx, k * 13 * z - ry * 0.4);
        ctx.stroke();
      }
      ctx.restore();
      /* ขอบเส้นหมึกขาดๆ ตามรูปหยัก */
      ctx.setLineDash([14 * z, 10 * z]); ctx.lineDashOffset = bi * 7;
      ctx.strokeStyle = 'rgba(30,30,30,0.55)'; ctx.lineWidth = Math.max(1.6, 2.4 * z);
      scallop(1, 0); ctx.stroke();
      ctx.setLineDash([]);
    } else {
      /* ชายพุ่มชั้นหน้าโปร่งแสงเฉพาะครึ่งล่าง (ทับขาถึงเอวเท่านั้น) */
      ctx.save();
      scallop(1, 0); ctx.clip();
      ctx.translate(sx, sy); ctx.rotate(b.angle);
      ctx.globalAlpha = 0.2; ctx.fillStyle = '#4c9a52';
      ctx.fillRect(-rx * 1.1, ry * 0.18, rx * 2.2, ry * 0.95);
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    /* ใบหญ้า 3 ชั้น: 0 หลังใบใหญ่เข้มสูง / 1 กลางใบโค้ง / 2 หน้าใบแหลม
       สีอ่อนโปร่งแสงขอบหมึกบาง แต่ละใบโค้งคนละทิศ ไหวเป็นคลื่น
       ไล่จากซ้ายไปขวา (เฟสตาม lx) แหวกออกตอนมีคนเดินเข้าออก */
    const drawBlades = (count: number, layer: 0 | 1 | 2) => {
      const hMul = b.size === 'small' ? 0.82 : b.size === 'long' ? 1.02 : 0.94;
      for (let i = 0; i < count; i++) {
        const lx = (rng() * 2 - 1) * rx * 0.94;
        const maxLy = ry * Math.sqrt(Math.max(0, 1 - (lx / rx) * (lx / rx)));
        const ly = (rng() * 2 - 1) * maxLy * 0.8 + ry * (layer === 2 ? 0.42 : 0.2);
        const [bx, by] = P(lx, ly);
        const bh = ((layer === 0 ? 60 + rng() * 38 : layer === 1 ? 46 + rng() * 30 : 32 + rng() * 26)
          * hMul) * z;
        const lean = (rng() - 0.5) * 30 * z;
        const wave = Math.sin(t * 2.3 - (lx / Math.max(0.2, z)) * 0.02 + bi * 1.7 + layer * 0.9)
          * (2.4 + layer * 1.1) * z;
        const part = rustle * Math.sign(lx || 1) * (9 + rng() * 15) * z;
        const tipX = bx + lean + wave + part;
        const tipY = by - bh * (1 - rustle * 0.1);
        const wid = (layer === 0 ? 4.6 : layer === 1 ? 3.8 : 3) * z;
        ctx.beginPath();
        ctx.moveTo(bx - wid, by);
        ctx.quadraticCurveTo(bx - wid * 0.4 + (tipX - bx) * 0.4, by - bh * 0.6, tipX, tipY);
        ctx.quadraticCurveTo(bx + wid * 0.4 + (tipX - bx) * 0.4, by - bh * 0.55, bx + wid, by);
        ctx.closePath();
        ctx.fillStyle = layer === 0 ? 'rgba(47,107,58,0.92)'
          : layer === 1 ? 'rgba(76,154,82,0.9)' : 'rgba(143,206,110,0.55)';
        ctx.fill();
        if (layer > 0) {
          ctx.strokeStyle = layer === 2 ? 'rgba(30,30,30,0.35)' : 'rgba(30,30,30,0.45)';
          ctx.lineWidth = Math.max(0.9, 1.3 * z); ctx.stroke();
        }
      }
    };
    const nMul = b.size === 'long' ? 1.35 : b.size === 'small' ? 0.68 : 1;
    if (!front) {
      drawBlades(Math.round(42 * nMul), 0);
      drawBlades(Math.round(36 * nMul), 1);
    } else {
      drawBlades(Math.round(30 * nMul), 2);
    }
    if (!front) {
      /* กอใบไม้กระดาษทรงหยดน้ำ ขอบเส้นหมึกขาดๆ แทรกในกอ */
      for (let i = 0; i < 7; i++) {
        const lx = (rng() * 2 - 1) * rx * 0.82;
        const ly = (rng() * 2 - 1) * ry * 0.55;
        const [px, py] = P(lx, ly);
        const s = (11 + rng() * 9) * z;
        const sway = Math.sin(t * 2.3 - (lx / Math.max(0.2, z)) * 0.02 + bi) * 2.4 * z;
        ctx.save(); ctx.translate(px + sway, py - 14 * z); ctx.rotate((rng() - 0.5) * 1.7);
        ctx.beginPath();
        ctx.moveTo(0, s * 0.75);
        ctx.quadraticCurveTo(s * 0.9, s * 0.2, s * 0.5, -s * 0.8);
        ctx.quadraticCurveTo(-s * 0.4, -s * 0.45, 0, s * 0.75);
        ctx.closePath();
        ctx.fillStyle = i % 2 ? 'rgba(76,154,82,0.9)' : 'rgba(143,206,110,0.85)'; ctx.fill();
        ctx.setLineDash([4 * z, 3 * z]);
        ctx.strokeStyle = 'rgba(30,30,30,0.6)'; ctx.lineWidth = Math.max(1, 1.5 * z); ctx.stroke();
        ctx.setLineDash([]);
        inkLine(ctx, 0, s * 0.65, s * 0.4, -s * 0.62, 'rgba(30,30,30,0.5)', Math.max(0.9, 1.3 * z));
        ctx.restore();
      }
      /* ดอกไม้เล็กเหลือง/ชมพู/ขาว เกสรจุดหมึก */
      const flowerCols = ['#f7e08a', '#f2a7c3', '#ffffff'];
      for (let i = 0; i < 6; i++) {
        const lx = (rng() * 2 - 1) * rx * 0.8;
        const ly = (rng() * 2 - 1) * ry * 0.6;
        const [fx0, fy0] = P(lx, ly);
        const fx = fx0 + Math.sin(t * 2.3 - (lx / Math.max(0.2, z)) * 0.02 + bi) * 2 * z;
        const fy = fy0 - (18 + rng() * 26) * z;
        const fr = Math.max(2.4, 4.8 * z);
        ctx.fillStyle = flowerCols[i % 3];
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2 + i;
          ctx.beginPath(); ctx.arc(fx + Math.cos(a) * fr, fy + Math.sin(a) * fr, fr * 0.72, 0, 7); ctx.fill();
          ctx.strokeStyle = 'rgba(30,30,30,0.4)'; ctx.lineWidth = 0.9; ctx.stroke();
        }
        ctx.fillStyle = '#e8a100';
        ctx.beginPath(); ctx.arc(fx, fy, fr * 0.52, 0, 7); ctx.fill();
        ctx.fillStyle = INK;
        ctx.beginPath(); ctx.arc(fx, fy, Math.max(1, fr * 0.2), 0, 7); ctx.fill();
      }
      /* เห็ดกระดาษเล็กๆ ที่โคนพุ่ม */
      for (let i = 0; i < 3; i++) {
        const lx = (rng() * 2 - 1) * rx * 0.78;
        const [mx, my] = P(lx, ry * 0.72);
        const s = (0.75 + rng() * 0.5) * z;
        ctx.fillStyle = '#efe6d0'; ctx.strokeStyle = 'rgba(30,30,30,0.6)'; ctx.lineWidth = Math.max(1, 1.4 * z);
        ctx.beginPath(); ctx.roundRect(mx - 4 * s, my - 13 * s, 8 * s, 13 * s, 3 * s); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(mx, my - 13 * s, 13 * s, 8 * s, 0, Math.PI, 0); ctx.closePath();
        ctx.fillStyle = i % 2 ? '#d98a4a' : '#b04a5a'; ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(251,247,234,0.9)';
        ctx.beginPath(); ctx.arc(mx - 5 * s, my - 17 * s, 2.2 * s, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(mx + 4 * s, my - 15 * s, 1.7 * s, 0, 7); ctx.fill();
      }
      /* ผีเสื้อกระดาษบินวนเหนือพุ่มยาวเป็นบางพุ่ม */
      if (b.size === 'long' && bi % 2 === 0) {
        const orbit = t * 0.65 + bi * 2.3;
        const [fx, fy] = P(Math.cos(orbit) * rx * 0.55,
          -ry - 52 * z + Math.sin(t * 1.8 + bi) * 13 * z);
        const flap = 0.35 + Math.abs(Math.sin(t * 13 + bi)) * 0.75;
        ctx.save(); ctx.translate(fx, fy); ctx.rotate(Math.sin(orbit) * 0.4);
        for (const side of [-1, 1] as const) {
          ctx.beginPath();
          ctx.ellipse(side * 9 * z * flap, -3 * z, 10 * z * flap, 7 * z, side * 0.55, 0, 7);
          ctx.fillStyle = side < 0 ? 'rgba(242,167,195,0.92)' : 'rgba(247,224,138,0.92)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(30,30,30,0.65)'; ctx.lineWidth = Math.max(1, 1.4 * z); ctx.stroke();
        }
        inkLine(ctx, 0, -8 * z, 0, 8 * z, INK, Math.max(1.6, 2.6 * z));
        ctx.restore();
      }
      /* ใบไม้กระดาษปลิว 4 ใบตอนเดินเข้าออกพุ่ม */
      if (rustle > 0.06) {
        ctx.globalAlpha = rustle * 0.9;
        for (let i = 0; i < 4; i++) {
          const lx = (rng() * 2 - 1) * rx * 0.85;
          const [px, py] = P(lx, -ry * 0.4);
          const lift = (1 - rustle) * (26 + i * 9) * z;
          ctx.save();
          ctx.translate(px + Math.sin(t * 6 + i * 2.1) * 9 * z, py - 22 * z - lift);
          ctx.rotate(t * 4 + i * 1.7 + bi);
          const s = 8 * z;
          ctx.beginPath();
          ctx.moveTo(0, s * 0.75);
          ctx.quadraticCurveTo(s * 0.9, s * 0.2, s * 0.5, -s * 0.8);
          ctx.quadraticCurveTo(-s * 0.4, -s * 0.45, 0, s * 0.75);
          ctx.closePath();
          ctx.fillStyle = i % 2 ? '#8fce6e' : '#4c9a52'; ctx.fill();
          ctx.strokeStyle = 'rgba(30,30,30,0.55)'; ctx.lineWidth = Math.max(0.9, 1.3 * z); ctx.stroke();
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
    }
  });
}
function drawGameSketch(ctx: CanvasRenderingContext2D, g: G, w: number, h: number, t: number) {
  ctx.imageSmoothingEnabled = true;
  /* notebook paper everywhere the picture does not cover */
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(110,150,190,0.20)'; ctx.lineWidth = 1;
  for (let y = 28; y < h; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  const shakeX = g.shake > 0 ? (Math.random() - 0.5) * g.shake : 0;
  const shakeY = g.shake > 0 ? (Math.random() - 0.5) * g.shake : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  if (g.training) drawTrainingMap(ctx, g, w, h, t);
  else drawSketchMap(ctx, g, w, h, t);
  const p = playerOf(g);
  for (const d of g.decals) {
    const [sx, sy] = w2s(g, d.x, d.y);
    ctx.globalAlpha = clamp(1 - d.life / d.maxLife, 0, 1) * 0.8;
    ctx.fillStyle = d.lava ? 'rgba(60,32,20,0.55)' : 'rgba(30,80,70,0.45)';
    ctx.beginPath(); ctx.ellipse(sx, sy, d.r * g.zoom, d.r * 0.42 * g.zoom, 0, 0, 7); ctx.fill();
    const rng = mulberry(Math.floor(d.seed * 1000) + 5);
    for (let i = 0; i < 7; i++) {
      const a = rng() * Math.PI * 2;
      inkLine(ctx, sx, sy, sx + Math.cos(a) * d.r * 0.95 * g.zoom, sy + Math.sin(a) * d.r * 0.4 * g.zoom,
        d.lava ? '#ff7b00' : '#1d7fd1', 3);
    }
    ctx.globalAlpha = 1;
  }
  if (g.hasMove && !p.dead) {
    /* right-click destination marker: pulsing ring + X on the ground */
    const [sx, sy] = w2s(g, g.moveTx, g.moveTy);
    const r = 16 + Math.sin(t * 8) * 3.5;
    inkEllipse(ctx, sx, sy, r, r * 0.45, '#2fae5f', 3, t * 2);
    inkLine(ctx, sx - 9, sy - 5, sx + 9, sy + 5, '#2fae5f', 3.4);
    inkLine(ctx, sx - 9, sy + 5, sx + 9, sy - 5, '#2fae5f', 3.4);
    ctx.fillStyle = '#2fae5f'; ctx.beginPath(); ctx.arc(sx, sy, 3.4, 0, 7); ctx.fill();
  }
  if (g.attackTarget >= 0) {
    const tgt = byId(g, g.attackTarget);
    if (tgt && !tgt.dead && !hiddenFromBlue(g, tgt)) {
      const [sx, sy] = w2s(g, tgt.x, tgt.y);
      if (g.attackRight) {
        /* คลิกขวาล็อกเป้า: วงแดงใต้เท้า + กากบาทแดงกลางตัว เห็นชัดว่าล็อก
           ตัวไหนอยู่ จนกว่าเป้าตาย/คลิกขวาพื้น/คลิกขวาเลือกตัวอื่น */
        const rr2 = (tgt.radius + 36) * g.zoom;
        inkEllipse(ctx, sx, sy + 4, rr2, rr2 * 0.42, '#e0323f', 4.2, t * 3);
        const cy2 = sy - tgt.drawH * g.zoom * 0.5;
        const cr = Math.max(10, tgt.radius * g.zoom * 0.55);
        inkLine(ctx, sx - cr, cy2, sx + cr, cy2, '#e0323f', 4);
        inkLine(ctx, sx, cy2 - cr, sx, cy2 + cr, '#e0323f', 4);
        ctx.fillStyle = '#e0323f';
        ctx.beginPath(); ctx.arc(sx, cy2, 3.6, 0, 7); ctx.fill();
      } else {
        inkEllipse(ctx, sx, sy + 4, (tgt.radius + 34) * g.zoom, (tgt.radius + 34) * 0.42 * g.zoom, '#f5b301', 3.4, t * 3);
      }
    }
  }
  /* ===== manual-aim indicator (เป้าซ่อนในพุ่มไม่มีวงมาร์กบอกตำแหน่ง) =====
     PC: follows the mouse world point. Mobile: follows the drag vector.
     While a skill is held, the max-range circle shows too. */
  if (!p.dead && !g.over && (g.aimActive || g.hasMouseAim)) {
    const slot = g.aimSlot >= 0 ? g.aimSlot : 0;
    const rawX = g.aimActive ? g.aimX : g.mouseWX;
    const rawY = g.aimActive ? g.aimY : g.mouseWY;
    const adx = rawX - p.x, ady = rawY - p.y;
    const ad = Math.hypot(adx, ady) || 1;
    /* เส้นเล็งยาวเท่าระยะสกิลเดิมเป๊ะ (skillRangeFor ชุดเดียวกับที่
       castSkill ใช้ตัดระยะ) หมุนตามองศาที่เล็งต่อเนื่อง 360 องศา
       ส่วนวง AoE ยังอยู่ที่จุดเล็งจริง (ตัดระยะแล้ว) เหมือนเดิม */
    const aimRange = skillRangeFor(p, slot);
    const clamped = Math.min(ad, aimRange);
    const tx = p.x + (adx / ad) * clamped, ty = p.y + (ady / ad) * clamped;
    const lineLen = g.aimActive ? aimRange : clamped;
    const lx = p.x + (adx / ad) * lineLen, ly = p.y + (ady / ad) * lineLen;
    const [px2, py2] = w2s(g, p.x, p.y);
    const [tx2, ty2] = w2s(g, tx, ty);
    const [lx2, ly2] = w2s(g, lx, ly);
    const marker = HERO_INFO[p.kind as HeroKind]?.accent ?? '#888888';
    if (g.aimActive) {
      ctx.globalAlpha = 0.5;
      inkEllipse(ctx, px2, py2, aimRange * g.zoom, aimRange * 0.62 * g.zoom, marker, 2.2, t * 1.5);
      ctx.globalAlpha = 1;
      /* แถบกว้างตามขนาดกระสุนเดิมของสกิลนั้น (รัศมีกระสุน x2) โปร่งแสง
         เส้นหมึกเดิม ไม่บังปุ่ม/ตัวละคร */
      const bandW = Math.max(5, aimProjRadius(p.kind as HeroKind, slot) * 2 * g.zoom);
      ctx.globalAlpha = 0.16; ctx.strokeStyle = marker;
      ctx.lineWidth = bandW; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(px2, py2 - 14); ctx.lineTo(lx2, ly2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = marker; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 46;
    ctx.beginPath(); ctx.moveTo(px2, py2 - 14); ctx.lineTo(lx2, ly2); ctx.stroke();
    ctx.setLineDash([]);
    const aa = Math.atan2(ly2 - (py2 - 14), lx2 - px2);
    ctx.fillStyle = marker; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(lx2 + Math.cos(aa) * 16, ly2 + Math.sin(aa) * 16);
    ctx.lineTo(lx2 + Math.cos(aa + 2.5) * 13, ly2 + Math.sin(aa + 2.5) * 13);
    ctx.lineTo(lx2 + Math.cos(aa - 2.5) * 13, ly2 + Math.sin(aa - 2.5) * 13);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = 0.16; ctx.fillStyle = marker;
    ctx.beginPath(); ctx.ellipse(tx2, ty2, SKILL_AOE_R[slot] * g.zoom, SKILL_AOE_R[slot] * 0.45 * g.zoom, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
    inkEllipse(ctx, tx2, ty2, SKILL_AOE_R[slot] * g.zoom, SKILL_AOE_R[slot] * 0.45 * g.zoom, marker, 2.8, t * 2.4);
    if (g.aimActive && slot === 1 && p.kind === 'healer') {
      /* ruler-wall ghost preview at the aim point: translucent bar with
         cm ticks. กำแพงเป็นแนวตั้งเสมอ (บนลงล่างตามแกน Y) ทั้งพรีวิว
         ตัวจริง และ collision — มุมล็อก PI/2 ไม่สนมุมเล็ง/wheel/drag */
      const wang = Math.PI / 2;
      void g.wallTouch; void g.wallOffset;
      const halfLen = WALL_HALF_LEN * g.zoom;
      ctx.save(); ctx.translate(tx2, ty2); ctx.rotate(wang);
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = '#cdeeda'; ctx.strokeStyle = '#0a9367'; ctx.lineWidth = 2.6;
      ctx.setLineDash([9, 6]); ctx.lineDashOffset = -t * 30;
      ctx.beginPath(); ctx.roundRect(-halfLen, -16, halfLen * 2, 32, 6); ctx.fill(); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#0a9367'; ctx.lineWidth = 2;
      for (let i = -8; i <= 8; i++) {
        const tx3 = i * halfLen * 0.11;
        ctx.beginPath(); ctx.moveTo(tx3, 16); ctx.lineTo(tx3, 16 - (i % 2 === 0 ? 13 : 8)); ctx.stroke();
      }
      ctx.restore();
      ctx.globalAlpha = 1;
      const deg = Math.round(((wang * 180 / Math.PI) % 180 + 180) % 180);
      ctx.font = '800 15px "Noto Sans Thai", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const label = `${deg}°`;
      const tw2 = ctx.measureText(label).width + 16;
      ctx.fillStyle = 'rgba(251,247,234,0.94)'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(tx2 - tw2 / 2, ty2 - 52, tw2, 24, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0a6e4c';
      ctx.fillText(label, tx2, ty2 - 39);
    }
  }
  for (const u of g.units) {
    if (isStructure(u) && u.team !== p.team && !u.dead && !p.dead && dist(p.x, p.y, u.x, u.y) < u.range + 200) {
      const [sx, sy] = w2s(g, u.x, u.y);
      ctx.globalAlpha = 0.09; ctx.fillStyle = '#e0323f';
      ctx.beginPath(); ctx.ellipse(sx, sy, u.range * g.zoom, u.range * 0.62 * g.zoom, 0, 0, 7); ctx.fill();
      ctx.globalAlpha = 0.65;
      inkEllipse(ctx, sx, sy, u.range * g.zoom, u.range * 0.62 * g.zoom, '#e0323f', 2.6, t);
      ctx.globalAlpha = 1;
    }
  }
  for (const r of g.rings) {
    const [sx, sy] = w2s(g, r.x, r.y);
    ctx.globalAlpha = 1 - r.life / 0.55;
    inkEllipse(ctx, sx, sy, r.r * g.zoom, r.r * 0.45 * g.zoom, r.color, 5, r.x * 0.01 + t * 2);
    ctx.globalAlpha = 1;
  }
  /* พุ่มหญ้าชั้นหลังอยู่ใต้ตัวฮีโร่ (ชั้นหน้าโปร่งแสงวาดหลังตัวละคร) */
  drawBushLayer(ctx, g, w, h, t, false);
  /* วงเตือนสกิลบอสบนพื้น วาดใต้ตัวละครทุกตัว */
  drawBossFx(ctx, g, t);
  /* ===== วงขอบเขตการโจมตีปกติ: เฉพาะฮีโร่ตัวที่ผู้เล่นเล่นอยู่เท่านั้น (แสดงผลอย่างเดียว) =====
     รัศมี = u.range เดิมของตัวนั้นเป๊ะ (+ รัศมีตัว*0.7 ตามสูตรตีเดิม)
     ตีใกล้ <=200 ส้มทองวงเล็ก · ตีไกล >200 ฟ้าวงใหญ่
     วาดใต้ตัวผู้เล่น เหนือพื้นแผนที่/วงม่วงครีปป่า/วงบอส (ไม่แตะวงเหล่านั้น)
     ซ่อนวงของเพื่อนและศัตรูทั้งหมด ไม่ว่าจะเล่นปกติ/Training/ห้องเพื่อน */
  for (const u of g.units) {
    if (!u.isPlayer || !u.isHero || u.dead || hiddenFromBlue(g, u)) continue;
    const [sx, sy] = w2s(g, u.x, u.y);
    if (sx < -420 || sx > w + 420 || sy < -420 || sy > h + 420) continue;
    const ranged = !isMeleeRange(u.range);
    const col = ranged ? '#1d7fd1' : '#f59e0b';
    const rr = (u.range + u.radius * 0.7) * g.zoom;
    ctx.globalAlpha = ranged ? 0.06 : 0.08;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(sx, sy, rr, rr * 0.5, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = 0.85;
    inkEllipse(ctx, sx, sy, rr, rr * 0.5, col, ranged ? 2.6 : 2.4, u.id + t * 0.6);
    ctx.globalAlpha = 1;
  }
  /* เพชฌฆาตกบเหลา W ผงขี้ดินสอ (Toggle เปิด): วงละอองสีดำ/เทาเข้ม
     รอบตัว เห็นชัดบนพื้นครีม + จุดละอองวน + ขอบหมึกหนา */
  for (const u of g.units) {
    if (!u.dustOn || u.dead || u.kind !== 'sharpener' || hiddenFromBlue(g, u)) continue;
    const [dx2, dy2] = w2s(g, u.x, u.y);
    const dr = skillAoeFor(u, 1) * g.zoom;
    if (dx2 < -dr - 60 || dx2 > w + dr + 60 || dy2 < -dr - 60 || dy2 > h + dr + 60) continue;
    const pulse = 0.3 + Math.sin(t * 5 + u.id) * 0.06;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#141414';
    ctx.beginPath(); ctx.ellipse(dx2, dy2, dr, dr * 0.45, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#3a3a3a';
    ctx.beginPath(); ctx.ellipse(dx2, dy2, dr * 0.72, dr * 0.32, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
    inkEllipse(ctx, dx2, dy2, dr, dr * 0.45, '#1e1e1e', 4, t * 1.6 + u.id);
    inkEllipse(ctx, dx2, dy2, dr * 0.78, dr * 0.35, 'rgba(30,30,30,0.65)', 2.4, -t * 2.2);
    for (let i = 0; i < 10; i++) {
      const a2 = t * 0.9 + (i * Math.PI * 2) / 10 + u.id;
      const rr3 = dr * (0.3 + hash2(i * 7, u.id) * 0.6);
      const ox = dx2 + Math.cos(a2) * rr3, oy = dy2 + Math.sin(a2) * rr3 * 0.45 - 8;
      ctx.fillStyle = i % 2 ? '#1e1e1e' : '#4a4a4a';
      ctx.beginPath(); ctx.arc(ox, oy, 3.4 + hash2(i, u.id * 3) * 3, 0, 7); ctx.fill();
    }
    if (u.isPlayer) {
      ctx.font = '800 13px "Noto Sans Thai", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(244,239,225,0.92)';
      ctx.strokeText('ผงขี้ดินสอเปิดอยู่', dx2, dy2 - dr * 0.45 - 30);
      ctx.fillStyle = '#1e1e1e'; ctx.fillText('ผงขี้ดินสอเปิดอยู่', dx2, dy2 - dr * 0.45 - 30);
    }
  }
  const redShield = baseShielded(g, 'red'), blueShield = baseShielded(g, 'blue');
  const drawList = g.units
    .filter(u => {
      const [sx, sy] = w2s(g, u.x, u.y);
      return sx > -340 && sx < w + 340 && sy > -560 && sy < h + 220;
    })
    .sort((a, b) => a.y - b.y);
  for (const u of drawList) {
    /* กันยูนิต/ฮีโร่ตัวเดียววาดพังจนทั้งเฟรมดับ: try/catch รายตัว ตัวไหนพัง
       ข้ามตัวนั้นไป ตัวอื่นและทั้งหน้าเกมยังวาดต่อได้ปกติ */
    try {
      if (isStructure(u)) drawSketchStructure(ctx, g, u, t, u.team === 'red' ? redShield : blueShield);
      else if (!u.dead && u.isHero) drawSketchHero(ctx, g, u, t, hiddenFromBlue(g, u), p.team);
      else if (!u.dead && u.kind === 'summon') drawSketchSummon(ctx, g, u, t, hiddenFromBlue(g, u), p.team);
      else if (!u.dead) drawSketchMinion(ctx, g, u, t, hiddenFromBlue(g, u), p.team);
    } catch { ctx.globalAlpha = 1; }
  }
  /* พุ่มหญ้าชั้นหน้า: ใบโปร่งแสงทับตัวฮีโร่บางส่วน ให้รู้ว่าอยู่ในพุ่ม */
  drawBushLayer(ctx, g, w, h, t, true);
  /* ผู้เล่นซ่อนสำเร็จ: วงเขียวอ่อนใต้เท้า + ขอบจอเขียวอ่อน */
  if (playerHiddenInBush(g)) {
    const [px3, py3] = w2s(g, p.x, p.y);
    inkEllipse(ctx, px3, py3 + 5, 62 * g.zoom, 20 * g.zoom, 'rgba(76,200,110,0.95)', 3.6, t * 2.2);
    ctx.globalAlpha = 0.32 + Math.sin(t * 3) * 0.07;
    ctx.strokeStyle = '#4cc86e'; ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.globalAlpha = 1;
  }
  /* Recall cast ring + time bar (ร่าย 3 วินาที): วาดให้ฮีโร่ทุกคนทั้งเพื่อนร่วมทีม
     และฝั่งตรงข้ามที่อยู่บนจอ — ไม่ซ่อนของศัตรูแม้จะอยู่ในพุ่ม/พ้นสายตา
     (ไม่กรอง hiddenFromBlue) ขอแค่ตำแหน่งอยู่บนจอก็เห็นวง+แถบช่อง Recall */
  for (const ru of g.units) {
    if (!ru.isHero || ru.dead || ru.recallT <= 0) continue;
    const [rx, ry] = w2s(g, ru.x, ru.y);
    if (rx < -220 || rx > w + 220 || ry < -320 || ry > h + 220) continue;
    const frac = clamp(ru.recallT / 3, 0, 1);
    ctx.globalAlpha = 0.25; ctx.fillStyle = '#7ce7ff';
    ctx.beginPath(); ctx.ellipse(rx, ry, 90 * g.zoom, 42 * g.zoom, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
    inkEllipse(ctx, rx, ry, (90 * frac + 20) * g.zoom, (42 * frac + 10) * g.zoom, '#1d7fd1', 3.4, t * 4);
    const bw = 110;
    ctx.fillStyle = 'rgba(251,247,234,0.92)'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(rx - bw / 2 - 3, ry - 168 * g.zoom, bw + 6, 16, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1d7fd1'; ctx.fillRect(rx - bw / 2, ry - 168 * g.zoom + 3, bw * (1 - frac), 10);
    ctx.fillStyle = INK; ctx.font = '700 12px "Noto Sans Thai", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`Recall ${ru.recallT.toFixed(1)}s`, rx, ry - 168 * g.zoom + 8);
  }
  /* training hitboxes: body radius of every unit + projectile radius */
  if (g.training && g.train?.showHitbox) {
    for (const u of g.units) {
      if (u.dead) continue;
      const [sx, sy] = w2s(g, u.x, u.y);
      inkEllipse(ctx, sx, sy, u.radius * g.zoom, u.radius * 0.62 * g.zoom,
        u.isPlayer ? '#f5b301' : u.team === 'red' ? '#e0323f' : '#1d7fd1', 2.2, u.id);
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(sx, sy, 3, 0, 7); ctx.fill();
    }
    for (const pr of g.projs) {
      const [sx, sy] = w2s(g, pr.x, pr.y);
      ctx.strokeStyle = 'rgba(224,50,63,0.85)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(sx, sy - 26 * g.zoom, Math.max(4, pr.radius * g.zoom), 0, 7); ctx.stroke();
    }
  }
  /* skill zones on the ground */
  for (const z of g.zones) {
    const [zx, zy] = w2s(g, z.x, z.y);
    const zr = z.r * g.zoom;
    const fade = clamp(1 - z.life / z.maxLife, 0, 1);
    ctx.globalAlpha = 0.4 * fade;
    ctx.fillStyle = z.kind === 'ink' ? '#14213d' : z.kind === 'compass' ? '#7b2cbf' : z.kind === 'burn' ? '#ff8c00'
      : z.kind === 'healzone' ? '#0a9367' : z.kind === 'rulerwall' ? '#cdeeda' : z.kind === 'eraserfield' ? '#d7d7d2'
      : z.kind === 'bandbundle' ? '#e8641c' : z.kind === 'stickytape' ? '#aee9f5'
      : z.kind === 'tornpaper' ? '#fbf7ea' : z.kind === 'inkpad' ? '#7b1fa2' : z.kind === 'liquidpool' ? '#ffffff' : '#c22f45';
    ctx.beginPath(); ctx.ellipse(zx, zy, zr, zr * 0.45, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = fade;
    if (z.kind === 'rulerwall') {
      /* emerald ruler bar rotated to its placed angle, cm ticks along it;
         in its last moments it dissolves into sketch hatch lines */
      ctx.save(); ctx.translate(zx, zy); ctx.rotate(z.angle ?? 0);
      const dissolving = z.maxLife - z.life < 0.65;
      ctx.globalAlpha = fade * (dissolving ? 0.45 : 1);
      ctx.fillStyle = '#cdeeda'; ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.roundRect(-zr * 0.9, -16, zr * 1.8, 32, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(10,147,103,0.35)';
      ctx.fillRect(-zr * 0.9, 6, zr * 1.8, 10);
      ctx.strokeStyle = '#0a9367'; ctx.lineWidth = 2;
      for (let i = -8; i <= 8; i++) {
        const tx = i * zr * 0.1;
        ctx.beginPath(); ctx.moveTo(tx, 16); ctx.lineTo(tx, 16 - (i % 2 === 0 ? 13 : 8)); ctx.stroke();
        if (i % 2 === 0) {
          ctx.fillStyle = '#0a6e4c'; ctx.font = '700 10px "Noto Sans Thai", sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(String(Math.abs(i)), tx, -6);
        }
      }
      if (dissolving) {
        ctx.strokeStyle = 'rgba(30,30,30,0.7)'; ctx.lineWidth = 1.8;
        for (let i = -7; i <= 7; i++) {
          ctx.beginPath();
          ctx.moveTo(i * zr * 0.11 - 9, 18);
          ctx.lineTo(i * zr * 0.11 + 9, -18);
          ctx.stroke();
        }
      }
      ctx.restore();
      ctx.globalAlpha = fade;
    } else if (z.kind === 'bandbundle') {
      /* bundle of stretched orange rubber bands knotted at the centre */
      inkEllipse(ctx, zx, zy, zr, zr * 0.45, '#e8641c', 3, t * 2);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + t * 0.8;
        ctx.strokeStyle = i % 2 ? '#f59e0b' : '#e8641c'; ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(zx + Math.cos(a) * zr * 0.45, zy + Math.sin(a) * zr * 0.2,
          zr * 0.34, zr * 0.15, a, 0, 7);
        ctx.stroke();
      }
      ctx.fillStyle = '#8a5a33'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(zx, zy, 13, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fbf7ea';
      ctx.beginPath(); ctx.arc(zx - 4, zy - 4, 5, 0, 7); ctx.fill();
    } else if (z.kind === 'stickytape') {
      /* translucent sticky tape sheet with shine streaks + torn edges */
      inkEllipse(ctx, zx, zy, zr, zr * 0.45, '#0e9db5', 3, z.x * 0.01 + t);
      ctx.save();
      ctx.beginPath(); ctx.ellipse(zx, zy, zr, zr * 0.45, 0, 0, 7); ctx.clip();
      for (let i = -3; i <= 3; i++) {
        inkLine(ctx, zx - zr * 0.85, zy + i * zr * 0.15, zx + zr * 0.85, zy + i * zr * 0.15 - 14,
          i % 2 ? 'rgba(255,255,255,0.75)' : 'rgba(120,220,240,0.65)', 5);
      }
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      for (let i = 0; i < 6; i++) {
        const a = hash2(z.x, i * 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(zx + Math.cos(a) * zr * 0.7, zy + Math.sin(a) * zr * 0.3, 4, 0, 7);
        ctx.fill();
      }
    } else if (z.kind === 'compass') {
      inkEllipse(ctx, zx, zy, zr, zr * 0.45, '#7b2cbf', 3, t * 2);
      inkEllipse(ctx, zx, zy, zr * 0.6, zr * 0.27, '#4cc9f0', 2.4, -t * 3);
      inkLine(ctx, zx - zr, zy, zx + zr, zy, '#7ce7ff', 2);
      inkLine(ctx, zx, zy - zr * 0.45, zx, zy + zr * 0.45, '#7ce7ff', 2);
    } else if (z.kind === 'ink') {
      /* samurai ink trail puddle with splatter drops */
      inkEllipse(ctx, zx, zy, zr, zr * 0.45, '#14213d', 3, z.x * 0.01 + t);
      ctx.fillStyle = 'rgba(20,33,61,0.8)';
      for (let i = 0; i < 7; i++) {
        const a = hash2(z.x, i * 3) * Math.PI * 2, rr2 = zr * (0.35 + hash2(i, z.y) * 0.55);
        ctx.beginPath(); ctx.ellipse(zx + Math.cos(a) * rr2, zy + Math.sin(a) * rr2 * 0.45, 7 + hash2(i * 7, z.x) * 9, 4.5, a, 0, 7); ctx.fill();
      }
    } else if (z.kind === 'paper') {
      /* origami decoy: folded-paper ninja silhouette with crease lines */
      inkEllipse(ctx, zx, zy, zr, zr * 0.45, '#9d2235', 2.6, z.x * 0.01 + t);
      const s2 = Math.min(1.15, g.zoom + 0.35);
      ctx.save(); ctx.translate(zx, zy + 6); ctx.scale(s2, s2);
      ctx.beginPath();
      ctx.moveTo(-16, 0); ctx.lineTo(-9, -38); ctx.lineTo(4, -58); ctx.lineTo(17, -38); ctx.lineTo(15, 0);
      ctx.closePath();
      ctx.fillStyle = 'rgba(251,247,234,0.92)'; ctx.fill();
      ctx.strokeStyle = '#9d2235'; ctx.lineWidth = 2.4; ctx.stroke();
      inkLine(ctx, -9, -38, 4, -14, 'rgba(157,34,53,0.6)', 1.8);
      inkLine(ctx, 17, -38, 4, -14, 'rgba(157,34,53,0.6)', 1.8);
      inkLine(ctx, -13, -22, 16, -22, 'rgba(30,30,30,0.4)', 1.6);
      ctx.fillStyle = '#c22f45';
      ctx.beginPath(); ctx.arc(0, -44, 3, 0, 7); ctx.arc(9, -44, 3, 0, 7); ctx.fill();
      ctx.restore();
    } else if (z.kind === 'eraserfield') {
      /* eraser field: gray-white dust that deletes enemy projectiles */
      inkEllipse(ctx, zx, zy, zr, zr * 0.45, '#8d99ae', 3, z.x * 0.01 + t);
      inkEllipse(ctx, zx, zy, zr * 0.72, zr * 0.32, 'rgba(141,153,174,0.7)', 2.4, -t * 2);
      for (let i = 0; i < 6; i++) {
        const a = t * 1.4 + (i * Math.PI) / 3;
        const ox = zx + Math.cos(a) * zr * 0.62, oy = zy + Math.sin(a) * zr * 0.28 - 12;
        ctx.save(); ctx.translate(ox, oy); ctx.rotate(a);
        ctx.fillStyle = '#f2f2ee'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(-13, -8, 26, 16, 4); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#a8cdf0'; ctx.fillRect(-13, 2, 26, 6);
        ctx.restore();
      }
    } else if (z.kind === 'burn') {
      /* highlighter stroke burning on the paper */
      inkEllipse(ctx, zx, zy, zr, zr * 0.45, '#ff8c00', 2.8, z.x * 0.01 + t);
      for (let i = -2; i <= 2; i++) {
        inkLine(ctx, zx - zr * 0.7, zy + i * zr * 0.16, zx + zr * 0.7, zy + i * zr * 0.16 - 8,
          i % 2 ? 'rgba(255,230,0,0.85)' : 'rgba(255,140,0,0.8)', 6);
      }
    } else if (z.kind === 'tornpaper') {
      /* torn paper strips scattered on the ground */
      inkEllipse(ctx, zx, zy, zr, zr * 0.45, '#9d2c3f', 2.6, z.x * 0.01 + t);
      for (let i = 0; i < 8; i++) {
        const ox = (hash2(z.x, i * 3) - 0.5) * zr * 1.5, oy = (hash2(i, z.y) - 0.5) * zr * 0.65;
        ctx.save(); ctx.translate(zx + ox, zy + oy); ctx.rotate(hash2(i * 7, z.x) * 3);
        ctx.fillStyle = 'rgba(251,247,234,0.95)'; ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-22, -6); ctx.lineTo(14, -9); ctx.lineTo(24, 2); ctx.lineTo(6, 8); ctx.lineTo(-16, 7);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        inkLine(ctx, -14, 0, 14, -2, 'rgba(157,44,63,0.7)', 2);
        ctx.restore();
      }
    } else if (z.kind === 'inkpad') {
      /* purple ink pad: dark pad, gold rim, glossy ink shine */
      inkEllipse(ctx, zx, zy, zr, zr * 0.45, '#f5b301', 3.4, z.x * 0.01 + t);
      inkEllipse(ctx, zx, zy, zr * 0.78, zr * 0.35, '#b388ff', 2.4, -t * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.ellipse(zx - zr * 0.3, zy - zr * 0.14, zr * 0.3, zr * 0.09, -0.4, 0, 7); ctx.fill();
      for (let i = 0; i < 5; i++) {
        const a = t * 1.1 + (i * Math.PI * 2) / 5;
        ctx.fillStyle = '#e1bee7';
        ctx.beginPath(); ctx.arc(zx + Math.cos(a) * zr * 0.55, zy + Math.sin(a) * zr * 0.25 - 8, 4, 0, 7); ctx.fill();
      }
    } else if (z.kind === 'healzone') {
      inkEllipse(ctx, zx, zy, zr, zr * 0.45, '#0a9367', 3, z.x * 0.01 + t);
      for (let i = 0; i < 5; i++) {
        const a = t * 0.9 + (i * Math.PI * 2) / 5;
        const ox = zx + Math.cos(a) * zr * 0.6, oy = zy + Math.sin(a) * zr * 0.27 - 14;
        inkLine(ctx, ox - 8, oy, ox + 8, oy, '#0a9367', 4);
        inkLine(ctx, ox, oy - 8, ox, oy + 8, '#0a9367', 4);
      }
    } else if (z.kind === 'liquidpool') {
      /* W นักบุญลิควิด บ่อลิควิดขาว: วงขาวขอบหมึก — พื้นขาวทึบแสง
         ขอบหมึกหนาไม่เรียบ + วงในจาง + หยดลิควิดเยิ้มในวง */
      inkEllipse(ctx, zx, zy, zr, zr * 0.45, INK, 4, z.x * 0.01 + t);
      inkEllipse(ctx, zx, zy, zr * 0.88, zr * 0.4, 'rgba(30,30,30,0.5)', 2.4, -t * 1.6);
      for (let i = 0; i < 6; i++) {
        const a = hash2(z.x, i * 5) * Math.PI * 2;
        const rr2 = zr * (0.35 + hash2(i, z.y) * 0.5);
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath(); ctx.ellipse(zx + Math.cos(a) * rr2, zy + Math.sin(a) * rr2 * 0.45, 8 + hash2(i * 7, z.x) * 8, 5, a, 0, 7); ctx.fill();
      }
    } else {
      inkEllipse(ctx, zx, zy, zr, zr * 0.45, INK, 2.6, z.x * 0.01 + t);
    }
    ctx.globalAlpha = 1;
  }
  /* paperclip icon clamped at the feet of rooted enemies + stun stars */
  for (const u of g.units) {
    if (u.dead || isStructure(u)) continue;
    if (u.rootT <= 0 && u.stunT <= 0 && (u.biteT ?? 0) <= 0) continue;
    const [ux, uy] = w2s(g, u.x, u.y);
    if ((u.biteT ?? 0) > 0) {
      /* R กบเหลา: ปากงับดำเข้มค้างบนตัวเหยื่อตลอด 2 วิ — เงากัดดำใต้เท้า
         ขากรรไกรบน-ล่างอ้า-งับสลับ ฟันดำชี้เข้าหาตัว ละอองดำรอบตัว
         โทนดำล้วนเห็นชัดบนพื้นครีม (แทนไอคอน root เดิมเฉพาะเหยื่อที่โดนงับ) */
      const s = g.zoom;
      const chomp = Math.abs(Math.sin(t * 9)) * 9 * s;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.beginPath(); ctx.ellipse(ux, uy + 3 * s, 56 * s, 16 * s, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#0a0a0a'; ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(5, 11 * s);
      ctx.beginPath(); ctx.ellipse(ux, uy - 62 * s - chomp, 57 * s, 58 * s, 0, Math.PI * 1.04, Math.PI * 1.96); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(ux, uy - 62 * s + chomp, 57 * s, 58 * s, 0, Math.PI * 0.04, Math.PI * 0.96); ctx.stroke();
      ctx.fillStyle = '#0a0a0a';
      for (let i = -2; i <= 2; i++) {
        const tx = ux + i * 21 * s;
        ctx.beginPath();
        ctx.moveTo(tx - 8 * s, uy - 116 * s - chomp); ctx.lineTo(tx + 8 * s, uy - 116 * s - chomp); ctx.lineTo(tx, uy - 90 * s - chomp);
        ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(tx - 8 * s, uy - 8 * s + chomp); ctx.lineTo(tx + 8 * s, uy - 8 * s + chomp); ctx.lineTo(tx, uy - 34 * s + chomp);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = 'rgba(10,10,10,0.85)';
      for (let i = 0; i < 6; i++) {
        const ma = t * 3.2 + (i * Math.PI * 2) / 6;
        ctx.beginPath();
        ctx.arc(ux + Math.cos(ma) * 64 * s, uy - 58 * s + Math.sin(ma) * 52 * s, 4.5 * s, 0, 7);
        ctx.fill();
      }
    } else if (u.rootT > 0) {
      ctx.strokeStyle = '#1d3557'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.roundRect(ux - 7, uy - 26, 14, 24, 7); ctx.stroke();
      ctx.strokeStyle = '#457b9d'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.roundRect(ux - 4, uy - 22, 8, 16, 4); ctx.stroke();
    }
    if (u.stunT > 0) {
      ctx.fillStyle = '#ffd60a'; ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
      for (let i = 0; i < 3; i++) {
        const sa = t * 5 + (i * Math.PI * 2) / 3;
        const px2 = ux + Math.cos(sa) * 16, py2 = uy - 52 + Math.sin(sa) * 6;
        ctx.beginPath();
        ctx.moveTo(px2, py2 - 6); ctx.lineTo(px2 + 3, py2); ctx.lineTo(px2, py2 + 6); ctx.lineTo(px2 - 3, py2);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    }
  }
  for (const b of g.beams) {
    const alpha = 1 - b.life / b.maxLife;
    const [x1, y1] = w2s(g, b.x1, b.y1);
    const [x2, y2] = w2s(g, b.x2, b.y2);
    ctx.globalAlpha = alpha;
    inkLine(ctx, x1, y1 - (b.h1 ?? 60) * g.zoom, x2, y2 - (b.h2 ?? 50) * g.zoom, b.color, b.width + 5);
    inkLine(ctx, x1, y1 - (b.h1 ?? 60) * g.zoom, x2, y2 - (b.h2 ?? 50) * g.zoom, 'rgba(255,255,255,0.9)', 2.6);
    ctx.globalAlpha = 1;
  }
  for (const pr of g.projs) {
    const [sx, sy0] = w2s(g, pr.x, pr.y);
    const sy = sy0 - 26 * g.zoom;
    const ang = Math.atan2(pr.vy, pr.vx);
    const fx = Math.cos(ang), fy = Math.sin(ang);
    if (pr.kind === 'shuriken') {
      /* Origami Ninja: spinning 4-point folded-paper star, blood-red + white */
      const rot = t * 14 + pr.x * 0.05;
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(rot);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, -4); ctx.lineTo(17, 0); ctx.lineTo(0, 4);
        ctx.closePath();
        ctx.fillStyle = i % 2 ? '#c22f45' : '#fbf7ea';
        ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
      }
      ctx.fillStyle = '#9d2235';
      ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, 7); ctx.fill();
      ctx.restore();
    } else if (pr.kind === 'lead' || pr.kind === 'leadbig') {
      /* Pencil Sniper: black graphite lead rod with a sharp point */
      const big = pr.kind === 'leadbig';
      const len = big ? 46 : 30, wid = big ? 9 : 5;
      inkLine(ctx, sx - fx * len, sy - fy * len, sx + fx * len * 0.7, sy + fy * len * 0.7, '#2b2b2b', wid);
      inkLine(ctx, sx - fx * len, sy - fy * len, sx + fx * len * 0.7, sy + fy * len * 0.7, '#e8a100', wid * 0.4);
      ctx.fillStyle = '#2b2b2b'; ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(sx + fx * (len + (big ? 16 : 11)), sy + fy * (len + (big ? 16 : 11)));
      ctx.lineTo(sx + fx * len * 0.7 - fy * wid, sy + fy * len * 0.7 + fx * wid);
      ctx.lineTo(sx + fx * len * 0.7 + fy * wid, sy + fy * len * 0.7 - fx * wid);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (pr.kind === 'neon' || pr.kind === 'neonball' || pr.kind === 'neonbeam') {
      /* Highlighter Mage: glowing orange-yellow neon stroke, never a fireball */
      const big = pr.kind === 'neonbeam';
      const len = big ? 52 : pr.kind === 'neonball' ? 20 : 30;
      ctx.globalAlpha = 0.35; ctx.fillStyle = '#ffe600';
      ctx.beginPath(); ctx.arc(sx, sy, big ? 26 : 15, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
      inkLine(ctx, sx - fx * len, sy - fy * len, sx + fx * len, sy + fy * len, '#ff8c00', big ? 15 : 8);
      inkLine(ctx, sx - fx * len, sy - fy * len, sx + fx * len, sy + fy * len, '#ffe600', big ? 7 : 3.6);
    } else if (pr.kind === 'geo') {
      /* Compass Mage: purple-blue geometric light line with diamond nodes */
      inkLine(ctx, sx - fx * 30, sy - fy * 30, sx + fx * 30, sy + fy * 30, '#7b2cbf', 7);
      inkLine(ctx, sx - fx * 30, sy - fy * 30, sx + fx * 30, sy + fy * 30, '#4cc9f0', 3);
      ctx.fillStyle = '#7ce7ff'; ctx.strokeStyle = INK; ctx.lineWidth = 1.3;
      for (const off of [-18, 0, 18]) {
        ctx.save(); ctx.translate(sx + fx * off, sy + fy * off); ctx.rotate(ang + Math.PI / 4);
        ctx.fillRect(-4.5, -4.5, 9, 9); ctx.strokeRect(-4.5, -4.5, 9, 9);
        ctx.restore();
      }
    } else if (pr.kind === 'rulerwave') {
      /* Ruler Tactician: emerald parallel lines */
      for (const off of [-8, 0, 8]) {
        inkLine(ctx, sx - fx * 24 - fy * off, sy - fy * 24 + fx * off, sx + fx * 24 - fy * off, sy + fy * 24 + fx * off, '#0a9367', 3.4);
      }
      inkLine(ctx, sx - fx * 24, sy - fy * 24, sx + fx * 24, sy + fy * 24, '#3ddc84', 1.8);
    } else if (pr.kind === 'arrow' || pr.kind === 'dagger') {
      /* ranged creeps only — no hero uses this any more */
      inkLine(ctx, sx - fx * 19, sy - fy * 19, sx + fx * 15, sy + fy * 15, '#8a6d3b', 3.4);
      ctx.fillStyle = pr.color; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sx + fx * 26, sy + fy * 26);
      ctx.lineTo(sx + fx * 13 - fy * 6, sy + fy * 13 + fx * 6);
      ctx.lineTo(sx + fx * 13 + fy * 6, sy + fy * 13 - fx * 6);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pr.team === 'blue' ? '#1d7fd1' : '#e0323f';
      ctx.beginPath(); ctx.arc(sx - fx * 20, sy - fy * 20, 5, 0, 7); ctx.fill();
    } else if (pr.kind === 'paperball' || pr.kind === 'paperballbig') {
      /* sling: crumpled paper ball with crease lines (giant on R) */
      const big = pr.kind === 'paperballbig';
      const r = big ? 21 : 11;
      ctx.globalAlpha = 0.3; ctx.fillStyle = '#e8641c';
      ctx.beginPath(); ctx.arc(sx - fx * r, sy - fy * r, r * 0.8, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#fbf7ea'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, 7); ctx.fill(); ctx.stroke();
      const rot = t * 9 + pr.x * 0.04;
      for (let i = 0; i < 3; i++) {
        const a2 = rot + (i * Math.PI * 2) / 3;
        inkLine(ctx, sx + Math.cos(a2) * r * 0.85, sy + Math.sin(a2) * r * 0.85,
          sx - Math.cos(a2 + 0.7) * r * 0.6, sy - Math.sin(a2 + 0.7) * r * 0.6,
          'rgba(30,30,30,0.5)', 1.6);
      }
      if (big) {
        ctx.strokeStyle = '#e8641c'; ctx.lineWidth = 3.4;
        ctx.beginPath(); ctx.ellipse(sx, sy, r * 1.05, r * 0.62, rot * 0.4, 0, 7); ctx.stroke();
      }
    } else if (pr.kind === 'band') {
      /* sling Q: stretched orange rubber-band loop */
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang);
      ctx.strokeStyle = '#e8641c'; ctx.lineWidth = 4.4;
      ctx.beginPath(); ctx.ellipse(0, 0, 19, 7.5, 0, 0, 7); ctx.stroke();
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(0, 0, 15, 5, 0, 0, 7); ctx.stroke();
      ctx.restore();
    } else if (pr.kind === 'chain') {
      /* เพชฌฆาตกบเหลา Q: เส้นสลิงจากตัวผู้ร่ายถึงหัวสลิงที่พุ่งไป */
      const src = byId(g, pr.srcId);
      if (src) {
        const [hx2, hy2] = w2s(g, src.x, src.y);
        inkLine(ctx, hx2, hy2 - 62 * g.zoom, sx, sy, '#141414', 5);
        inkLine(ctx, hx2, hy2 - 62 * g.zoom, sx, sy, 'rgba(255,255,255,0.9)', 2);
      }
      /* หัวสลิงเหล็ก: ตะขอแหลมหมุนตามทิศพุ่ง */
      inkLine(ctx, sx - fx * 22, sy - fy * 22, sx + fx * 14, sy + fy * 14, '#454d59', 7);
      inkLine(ctx, sx - fx * 22, sy - fy * 22, sx + fx * 14, sy + fy * 14, '#c9ced6', 2.6);
      ctx.fillStyle = '#6e1423'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sx + fx * 26, sy + fy * 26);
      ctx.lineTo(sx + fx * 12 - fy * 7, sy + fy * 12 + fx * 7);
      ctx.lineTo(sx + fx * 12 + fy * 7, sy + fy * 12 - fx * 7);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (pr.kind === 'tapebit' || pr.kind === 'tapeline') {
      /* tape: translucent cyan strip with a bright shine edge */
      const len = pr.kind === 'tapeline' ? 34 : 24;
      inkLine(ctx, sx - fx * len, sy - fy * len, sx + fx * len, sy + fy * len, 'rgba(120,220,240,0.85)', 11);
      inkLine(ctx, sx - fx * len, sy - fy * len, sx + fx * len, sy + fy * len, '#0e9db5', 3);
      inkLine(ctx, sx - fx * len * 0.7 - fy * 3, sy - fy * len * 0.7 + fx * 3,
        sx + fx * len * 0.7 - fy * 3, sy + fy * len * 0.7 + fx * 3, 'rgba(255,255,255,0.95)', 2.4);
    } else if (pr.kind === 'taperoll') {
      /* tape R: giant clear tape roll rolling forward, strip trailing */
      const r = 30;
      inkLine(ctx, sx - fx * 70, sy - fy * 70 + 16, sx - fx * r * 0.6, sy - fy * r * 0.6 + 14,
        'rgba(174,233,245,0.8)', 13);
      ctx.fillStyle = 'rgba(190,235,248,0.95)'; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#eef7fa';
      ctx.beginPath(); ctx.arc(sx, sy, r * 0.58, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0e9db5';
      ctx.beginPath(); ctx.arc(sx, sy, r * 0.26, 0, 7); ctx.fill();
      const rot = t * 7 + pr.x * 0.03;
      for (let i = 0; i < 3; i++) {
        const a2 = rot + (i * Math.PI * 2) / 3;
        inkLine(ctx, sx + Math.cos(a2) * r * 0.3, sy + Math.sin(a2) * r * 0.3,
          sx + Math.cos(a2) * r * 0.92, sy + Math.sin(a2) * r * 0.92,
          'rgba(255,255,255,0.9)', 3);
      }
    } else if (pr.kind === 'inkblob') {
      /* stamp ink blob with a gold sparkle */
      ctx.globalAlpha = 0.35; ctx.fillStyle = '#b388ff';
      ctx.beginPath(); ctx.arc(sx - fx * 14, sy - fy * 14, 11, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#7b1fa2'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(sx, sy, 14, 11, ang, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e1bee7';
      ctx.beginPath(); ctx.arc(sx - 4, sy - 4, 4.5, 0, 7); ctx.fill();
      inkLine(ctx, sx + 2, sy + 2, sx + 6, sy + 6, '#f5b301', 3);
      inkLine(ctx, sx + 6, sy + 6, sx + 12, sy - 4, '#f5b301', 3);
    } else if (pr.kind === 'wave') {
      ctx.strokeStyle = pr.color; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(sx, sy, 34, ang - 1.05, ang + 1.05); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(sx, sy, 27, ang - 0.95, ang + 0.95); ctx.stroke();
    } else {
      const r = pr.kind === 'fireball' ? 17 : 12;
      ctx.globalAlpha = 0.35; ctx.fillStyle = pr.color;
      ctx.beginPath(); ctx.arc(sx, sy, r * 1.55, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, 7); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = '#fff7c2';
      ctx.beginPath(); ctx.arc(sx - 3, sy - 3, r * 0.42, 0, 7); ctx.fill();
    }
  }
  for (const pt of g.parts) {
    const [sx, sy] = w2s(g, pt.x, pt.y);
    ctx.globalAlpha = 1 - pt.life / pt.maxLife;
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(sx, sy - 30 * g.zoom, Math.max(2, pt.size * 0.9), 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const ft of g.texts) {
    const [sx, sy] = w2s(g, ft.x, ft.y);
    ctx.globalAlpha = 1 - Math.max(0, ft.life - 0.6) / 0.5;
    ctx.font = `700 ${ft.size + 3}px "Noto Sans Thai", sans-serif`;
    ctx.lineWidth = 4.5; ctx.strokeStyle = 'rgba(244,239,225,0.92)';
    ctx.strokeText(ft.text, sx, sy - 60 * g.zoom);
    ctx.fillStyle = ft.color; ctx.fillText(ft.text, sx, sy - 60 * g.zoom);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  if (p.dead) { ctx.fillStyle = 'rgba(120,20,30,0.20)'; ctx.fillRect(0, 0, w, h); }
}
function minimapSketchFit(w: number, h: number) {
  const scale = Math.min(w / WORLD_W, h / WORLD_H);
  const mw = WORLD_W * scale, mh = WORLD_H * scale;
  return { ox: (w - mw) / 2, oy: (h - mh) / 2, w: mw, h: mh };
}
function drawMinimapSketch(ctx: CanvasRenderingContext2D, g: G, w: number, h: number) {
  ctx.imageSmoothingEnabled = true;
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, w, h);
  const f = minimapSketchFit(w, h);
  const mp = (x: number, y: number): [number, number] =>
    [f.ox + (x / WORLD_W) * f.w, f.oy + (y / WORLD_H) * f.h];
  /* sketch minimap in code: marker river, stone lanes, jungle dots */
  const strokeMp = (pts: [number, number][], width: number, color: string) => {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      const [px, py] = mp(x, y);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
  };
  ctx.strokeStyle = 'rgba(30,30,30,0.7)'; ctx.lineWidth = 1.6;
  ctx.strokeRect(f.ox, f.oy, f.w, f.h);
  strokeMp(RIVER, Math.max(4, f.w * 0.035), 'rgba(70,155,220,0.75)');
  for (const lane of LANES) {
    strokeMp(lane, Math.max(3.4, f.w * 0.03), 'rgba(30,30,30,0.65)');
    strokeMp(lane, Math.max(2.4, f.w * 0.022), '#ddd5c0');
  }
  /* แนวกำแพงหินในป่า: เส้นเทาเข้มบางๆ ตำแหน่งเดียวกับแผนที่จริง (WALLS) */
  if (!g.training) {
    for (const wall of WALLS) {
      strokeMp([[wall.x1, wall.y1], [wall.x2, wall.y2]], 1.7, 'rgba(70,64,52,0.9)');
    }
  }
  /* พุ่มหญ้า 14 พุ่มบนมินิแมพ: วงรีเขียวหมุนตามทิศเลน ชุดเดียวกับฉากจริง
     (ฮีโร่ซ่อนในพุ่มไม่มีจุดบนมินิแมพฝั่งตรงข้าม — ลูป units ด้านล่างกรองแล้ว) */
  if (!g.training) for (const b of BUSHES) {
    const [px, py] = mp(b.x, b.y);
    ctx.fillStyle = 'rgba(56,140,80,0.85)';
    ctx.strokeStyle = 'rgba(30,30,30,0.55)'; ctx.lineWidth = 0.8;
    ctx.beginPath();
    /* มินิแมพโชว์ขนาดจริง 3 แบบ: ยาว/กลาง/เล็ก สัดส่วนเดียวกับฉากจริง */
    ctx.ellipse(px, py, Math.max(2.6, (b.rx / WORLD_W) * f.w), Math.max(1.8, (b.ry / WORLD_H) * f.h), b.angle, 0, 7);
    ctx.fill(); ctx.stroke();
  }
  for (const [home, col] of [[BLUE_HOME, '#1d7fd1'], [RED_HOME, '#e0323f']] as const) {
    const [px, py] = mp(home.x, home.y);
    ctx.globalAlpha = 0.35; ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(px, py, 9, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }
  /* jungle camps + boss pits: ดึงพิกัดจากชุดสัดส่วนชุดเดียวกับแผนที่หลัก
     (CAMPS / BOSS_PITS) — minimapX = normalizedX * minimapWidth โดย mp() */
  for (const camp of CAMPS) {
    const [px, py] = mp(camp.x, camp.y);
    ctx.fillStyle = camp.color; ctx.strokeStyle = INK; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(px, py, 2.2, 0, 7); ctx.fill(); ctx.stroke();
    /* แผนที่ขยาย (ปุ่ม M): โชว์ชื่อกองชุดเดียวกันสีม่วงข้างจุดกอง */
    if (w >= 250) {
      ctx.fillStyle = '#7b1fa2'; ctx.font = '700 8.5px "Noto Sans Thai", sans-serif';
      ctx.textAlign = px > w * 0.62 ? 'right' : 'left'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(243,237,224,0.9)';
      const lx = px + (px > w * 0.62 ? -5 : 5);
      ctx.strokeText(camp.name, lx, py + 7);
      ctx.fillText(camp.name, lx, py + 7);
    }
  }
  /* บ่อบอส: วาดแท่น/บ่อให้เห็นชัดตั้งแต่เริ่มเกมเสมอ (BOSS_PITS ชุดเดียวกับฉากจริง)
     ไอคอนตัวบอสเองวาดเฉพาะตอน alive ในลูป units ด้านล่าง — ห้ามวาดตอน !alive */
  for (const pit of BOSS_PITS) {
    const [px, py] = mp(pit.x, pit.y);
    ctx.strokeStyle = pit.kind === 'inklord' ? '#8b4fc4' : '#c07f00'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(px, py, 7, 0, 7); ctx.stroke();
    ctx.setLineDash([3, 2]);
    ctx.beginPath(); ctx.arc(px, py, 4.4, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const u of g.units) {
    if (u.dead || hiddenFromBlue(g, u)) continue;
    const sx = f.ox + (u.x / WORLD_W) * f.w, sy = f.oy + (u.y / WORLD_H) * f.h;
    if (isStructure(u)) {
      ctx.fillStyle = TEAM_COLOR[u.team]; ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
      const s2 = u.kind === 'base' ? 5 : 3.6;
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(Math.PI / 4);
      ctx.fillRect(-s2, -s2, s2 * 2, s2 * 2); ctx.strokeRect(-s2, -s2, s2 * 2, s2 * 2);
      ctx.restore();
    } else if (u.isHero) {
      ctx.fillStyle = TEAM_COLOR[u.team];
      ctx.strokeStyle = u.isPlayer ? '#f5b301' : INK; ctx.lineWidth = u.isPlayer ? 2.4 : 1.3;
      ctx.beginPath(); ctx.arc(sx, sy, u.isPlayer ? 5 : 4, 0, 7); ctx.fill(); ctx.stroke();
    } else if (u.kind === 'boss') {
      /* บอสบน Minimap: พิกัดเดียวกับฉากจริง 100% (u.x/u.y เกิดที่ BOSS_PITS)
         วาดเฉพาะตอน alive — ลูปนี้ข้าม dead ไปแล้ว */
      if (u.bossKind === 'inklord') {
        ctx.fillStyle = '#1e1e1e'; ctx.strokeStyle = '#8b4fc4'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(sx, sy, 6, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#8b4fc4';
        ctx.beginPath(); ctx.arc(sx, sy, 2.6, 0, 7); ctx.fill();
      } else {
        const rgCols = ['#e0323f', '#ff8c00', '#ffd60a', '#3ddc84', '#38b6ff', '#8b4fc4'];
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = rgCols[i];
          ctx.beginPath(); ctx.moveTo(sx, sy);
          ctx.arc(sx, sy, 6, (i / 6) * Math.PI * 2, ((i + 1) / 6) * Math.PI * 2); ctx.closePath(); ctx.fill();
        }
        ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(sx, sy, 6, 0, 7); ctx.stroke();
      }
    } else if (u.kind === 'jungle') {
      /* คริปป่า: จุดเล็กตามสีของแต่ละกอง (ชุดเดียวกับ CAMPS) */
      ctx.fillStyle = CAMPS[u.campId]?.color ?? '#8b4fc4';
      ctx.beginPath(); ctx.arc(sx, sy, 2.8, 0, 7); ctx.fill();
    } else {
      ctx.globalAlpha = 0.85; ctx.fillStyle = TEAM_COLOR[u.team];
      ctx.beginPath(); ctx.arc(sx, sy, 1.8, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    }
  }
  const vw = (g.viewW / g.zoom / WORLD_W) * f.w, vh = (g.viewH / g.zoom / WORLD_H) * f.h;
  const vx = f.ox + ((g.camX - g.viewW / (2 * g.zoom)) / WORLD_W) * f.w;
  const vy = f.oy + ((g.camY - g.viewH * CAM_CY / g.zoom) / WORLD_H) * f.h;
  ctx.strokeStyle = 'rgba(34,32,28,0.75)'; ctx.lineWidth = 1.8;
  ctx.strokeRect(clamp(vx, f.ox, f.ox + f.w - 4), clamp(vy, f.oy, f.oy + f.h - 4),
    Math.min(vw, f.w), Math.min(vh, f.h));
}

/* ============================== audio ============================== */
function makeAudio() {
  let ac: AudioContext | null = null;
  const lastPlay: Record<string, number> = {};
  const tone = (f0: number, f1: number, dur: number, type: OscillatorType, vol: number) => {
    if (!ac) return;
    const o = ac.createOscillator(), gn = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, ac.currentTime);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), ac.currentTime + dur);
    gn.gain.setValueAtTime(vol, ac.currentTime);
    gn.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.connect(gn); gn.connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
  };
  const noise = (dur: number, vol: number, freq: number) => {
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource(); src.buffer = buf;
    const filter = ac.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = freq;
    const gn = ac.createGain(); gn.gain.value = vol;
    src.connect(filter); filter.connect(gn); gn.connect(ac.destination); src.start();
  };
  return {
    unlock() { if (!ac) { try { ac = new AudioContext(); } catch { ac = null; } } if (ac && ac.state === 'suspended') void ac.resume(); },
    play(name: string) {
      if (!ac) return;
      const now = performance.now();
      if (lastPlay[name] && now - lastPlay[name] < 80) return;
      lastPlay[name] = now;
      switch (name) {
        case 'slash': noise(0.12, 0.14, 3200); tone(880, 240, 0.1, 'sawtooth', 0.04); break;
        case 'shoot': tone(1200, 500, 0.09, 'triangle', 0.06); break;
        case 'magic': tone(520, 980, 0.16, 'sine', 0.08); break;
        case 'laser': tone(1600, 300, 0.18, 'sawtooth', 0.06); break;
        case 'hurt': tone(190, 110, 0.12, 'square', 0.05); break;
        case 'dash': noise(0.18, 0.11, 1600); break;
        case 'heal': tone(523, 784, 0.22, 'sine', 0.09); setTimeout(() => tone(784, 1046, 0.22, 'sine', 0.08), 90); break;
        case 'boom': noise(0.4, 0.26, 500); tone(140, 40, 0.4, 'sine', 0.2); break;
        case 'ult': tone(220, 880, 0.3, 'sawtooth', 0.09); noise(0.55, 0.3, 700); tone(120, 36, 0.55, 'sine', 0.24); break;
        case 'towerdown': noise(0.8, 0.32, 420); tone(90, 30, 0.8, 'sine', 0.28); break;
        case 'herodie': tone(660, 220, 0.3, 'triangle', 0.1); break;
        case 'levelup': [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, f, 0.16, 'triangle', 0.09), i * 80)); break;
        case 'buy': tone(988, 1319, 0.14, 'triangle', 0.1); break;
        case 'skillup': tone(1175, 1568, 0.14, 'triangle', 0.11); setTimeout(() => tone(1568, 2093, 0.16, 'triangle', 0.1), 70); break;
        case 'deny': tone(220, 180, 0.16, 'square', 0.06); break;
        case 'win': [523, 659, 784, 1046, 1319].forEach((f, i) => setTimeout(() => tone(f, f, 0.3, 'triangle', 0.12), i * 140)); break;
        case 'lose': [440, 349, 294, 220].forEach((f, i) => setTimeout(() => tone(f, f * 0.94, 0.34, 'triangle', 0.11), i * 170)); break;
      }
    },
  };
}

/* ============================== ห้องเล่นกับเพื่อน (client-side ล้วน) ==============================
   เดิมโหมดสร้างห้องพึ่ง Socket.IO + เซิร์ฟเวอร์ภายนอก: เซิร์ฟเวอร์ไม่ตอบ =
   กดสร้างห้องแล้วค้างรอจนหมดเวลา (บั๊กโหมดสร้างห้อง) แก้ใหม่เป็น client-side
   ล้วน ไม่เรียกเซิร์ฟเวอร์/เน็ต/WebRTC/records API ใดๆ — ดู RoomSocket ด้านล่าง */
const CONNECT_WAIT_MS = 70000; /* transport ใหม่เชื่อมต่อทันที ไม่รอถึงค่านี้ */
/* RoomSocket: ตัวส่งข้อความห้องแบบ client-side ล้วน แทน socket.io + เซิร์ฟเวอร์
   รหัสห้อง sketch-legends-XXXX = ชื่อช่อง BroadcastChannel (ทำหน้าที่เป็น
   Peer ID): แท็บโฮสต์เปิดช่องคอยรับ แท็บแขกเปิดช่องเดียวกันเพื่อคุยกับโฮสต์
   (คนละแท็บในเบราว์เซอร์เดียวกัน) event ที่เกมใช้ครบเหมือนเดิม: connect /
   disconnect, createRoom->roomCreated, joinRoom->roomState/errorMsg,
   input->guestInput, roomState, snapshot, lobbyUpdate, roomClosed,
   resumeRoom(ack), leaveRoom — ลอจิกเกม/ล็อบบี้/ซิงก์ไม่แตะเลย */
type SocketHandler = (...args: any[]) => void;
class RoomSocket {
  id = `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  connected = false;
  disconnected = true;
  sendBuffer: any[] = [];
  volatile = { emit: (event: string, ...args: any[]) => this.emit(event, ...args) };
  private handlers = new Map<string, Set<SocketHandler>>();
  private channel: BroadcastChannel | null = null;
  private roomCode = '';
  private isHost = false;
  private roomValue: any = null; /* โฮสต์: สถานะห้องล่าสุด ฝากให้แขกที่เพิ่งเข้า */
  private members = new Map<string, string>(); /* โฮสต์: socketId แขก -> identity */
  private joinTimer: number | null = null;
  private resumeAck: ((res: { ok: boolean }) => void) | null = null;
  private resumeTimer: number | null = null;
  private unloadBound = false;
  private onUnload = () => { if (this.isHost) this.post('roomClosed'); };

  on(event: string, fn: SocketHandler) {
    if (!this.handlers.has(event)) this.handlers.set(event, new Set());
    this.handlers.get(event)!.add(fn);
    return this;
  }
  off(event?: string, fn?: SocketHandler) {
    if (!event) this.handlers.clear();
    else if (fn) this.handlers.get(event)?.delete(fn);
    else this.handlers.delete(event);
    return this;
  }
  private fire(event: string, ...args: any[]) {
    const set = this.handlers.get(event);
    if (set) for (const fn of [...set]) { try { fn(...args); } catch { /* ignore */ } }
  }
  private post(kind: string, data?: any, to?: string) {
    try { this.channel?.postMessage({ from: this.id, kind, data, to }); } catch { /* ช่องปิดแล้ว */ }
  }
  private openChannel(code: string) {
    this.closeChannel();
    this.roomCode = code;
    const ch = new BroadcastChannel(`sketch-legends-${code}`);
    ch.onmessage = (e: MessageEvent) => this.onChannelMessage(e.data);
    this.channel = ch;
  }
  private closeChannel() {
    if (this.channel) { try { this.channel.close(); } catch { /* noop */ } this.channel = null; }
  }
  private onChannelMessage(m: any) {
    if (!m || typeof m !== 'object' || m.from === this.id) return;
    if (m.to && m.to !== this.id) return;
    if (this.isHost) this.hostOnMessage(m); else this.guestOnMessage(m);
  }
  private fireLobbyUpdate() {
    this.fire('lobbyUpdate', { players: [...this.members.values()].map(key => ({ key })) });
  }
  /* ===== ฝั่งโฮสต์: รับแขกในช่องของตัวเอง ===== */
  private hostOnMessage(m: any) {
    switch (m.kind) {
      case 'probe': /* แท็บอื่นกำลังสุ่มรหัส: ตอบว่ามีห้องนี้อยู่แล้ว */
        this.post('roomAlive', { code: this.roomCode });
        break;
      case 'joinRoom': {
        this.members.set(m.from, m.data?.key || m.from);
        if (this.roomValue) this.post('roomState', this.roomValue, m.from);
        else this.post('errorMsg', 'ห้องกำลังเตรียมตัว ลองอีกครั้ง', m.from);
        this.fireLobbyUpdate();
        break;
      }
      case 'input': {
        const v = m.data?.value ?? m.data;
        const key = v?.identity || this.members.get(m.from) || m.from;
        if (!this.members.has(m.from)) { this.members.set(m.from, key); this.fireLobbyUpdate(); }
        this.fire('guestInput', { key, value: v });
        break;
      }
      case 'guestLeft':
        if (this.members.delete(m.from)) this.fireLobbyUpdate();
        break;
      case 'resumeRoom':
        this.post('resumeAck', { ok: true }, m.from);
        this.fireLobbyUpdate();
        break;
    }
  }
  /* ===== ฝั่งแขก: รับสถานะห้อง/snapshot จากโฮสต์ ===== */
  private guestOnMessage(m: any) {
    switch (m.kind) {
      case 'roomState':
        this.clearJoinTimer();
        this.fire('roomState', m.data);
        break;
      case 'snapshot':
        this.fire('snapshot', m.data);
        break;
      case 'roomClosed':
        this.fire('roomClosed');
        break;
      case 'errorMsg':
        this.clearJoinTimer();
        this.fire('errorMsg', m.data);
        break;
      case 'resumeAck':
        if (this.resumeAck) {
          const ack = this.resumeAck;
          this.resumeAck = null;
          this.clearResumeTimer();
          ack({ ok: true });
        }
        break;
    }
  }
  private clearJoinTimer() {
    if (this.joinTimer !== null) { window.clearTimeout(this.joinTimer); this.joinTimer = null; }
  }
  private clearResumeTimer() {
    if (this.resumeTimer !== null) { window.clearTimeout(this.resumeTimer); this.resumeTimer = null; }
  }
  /* โฮสต์สุ่มรหัส 4 หลักเอง: เช็กก่อนว่าอีกแท็บไม่ได้เปิดห้องนี้อยู่แล้ว */
  private probeFree(code: string): Promise<boolean> {
    return new Promise(resolve => {
      let ch: BroadcastChannel;
      try { ch = new BroadcastChannel(`sketch-legends-${code}`); }
      catch { resolve(true); return; }
      let done = false;
      let to = 0;
      const finish = (free: boolean) => {
        if (done) return;
        done = true;
        window.clearTimeout(to);
        try { ch.close(); } catch { /* noop */ }
        resolve(free);
      };
      to = window.setTimeout(() => finish(true), 300);
      ch.onmessage = (e: MessageEvent) => { if (e.data?.kind === 'roomAlive') finish(false); };
      try { ch.postMessage({ from: this.id, kind: 'probe', code }); } catch { finish(true); }
    });
  }
  private async genRoomCode(): Promise<string> {
    for (let i = 0; i < 25; i++) {
      const code = String(1000 + Math.floor(Math.random() * 9000));
      if (await this.probeFree(code)) return code;
    }
    return String(1000 + Math.floor(Math.random() * 9000));
  }
  private async hostCreateRoom() {
    const code = await this.genRoomCode();
    this.isHost = true;
    this.members.clear();
    this.openChannel(code);
    if (!this.unloadBound) {
      this.unloadBound = true;
      window.addEventListener('beforeunload', this.onUnload);
    }
    this.fire('roomCreated', { code });
  }
  private guestJoinRoom(data: any) {
    const code = String(data?.code ?? '').replace(/[^0-9]/g, '');
    if (!code) { this.fire('errorMsg', 'รหัสห้องไม่ถูกต้อง'); return; }
    this.isHost = false;
    this.openChannel(code);
    this.post('joinRoom', data);
    this.clearJoinTimer();
    this.joinTimer = window.setTimeout(() => {
      this.joinTimer = null;
      this.fire('errorMsg', `ไม่พบห้องรหัส ${code} (ไม่มีโฮสต์เปิดห้องนี้อยู่ — โฮสต์ต้องเปิดเกมค้างไว้ในแท็บของเบราว์เซอร์เดียวกัน)`);
    }, 2500);
  }
  private guestResume(data: any, ack: ((res: { ok: boolean }) => void) | null) {
    const code = String(data?.code ?? this.roomCode).replace(/[^0-9]/g, '');
    if (!code || !ack) { ack?.({ ok: false }); return; }
    this.isHost = false;
    if (!this.channel || this.roomCode !== code) this.openChannel(code);
    this.resumeAck = ack;
    this.clearResumeTimer();
    this.post('resumeRoom', data);
    this.resumeTimer = window.setTimeout(() => {
      this.resumeTimer = null;
      if (this.resumeAck) { const a = this.resumeAck; this.resumeAck = null; a({ ok: false }); }
    }, 3000);
  }
  private leaveChannel() {
    if (this.isHost) {
      this.post('roomClosed');
      this.isHost = false;
      this.roomValue = null;
      this.members.clear();
      if (this.unloadBound) {
        this.unloadBound = false;
        window.removeEventListener('beforeunload', this.onUnload);
      }
    } else if (this.channel) {
      this.post('guestLeft');
    }
    this.clearJoinTimer();
    this.closeChannel();
    this.roomCode = '';
  }
  emit(event: string, ...args: any[]) {
    /* resumeRoom มากับ ack callback เป็นอาร์กิวเมนต์สุดท้าย */
    let ack: ((res: { ok: boolean }) => void) | null = null;
    if (args.length && typeof args[args.length - 1] === 'function') ack = args.pop();
    switch (event) {
      case 'createRoom': void this.hostCreateRoom(); break;
      case 'joinRoom': this.guestJoinRoom(args[0]); break;
      case 'input': this.post('input', args[0]); break;
      case 'roomState':
        if (this.isHost) { this.roomValue = args[0]; this.post('roomState', args[0]); }
        break;
      case 'snapshot':
        if (this.isHost) this.post('snapshot', args[0]);
        break;
      case 'startGame':
        if (this.isHost) this.post('startGame');
        break;
      case 'leaveRoom': this.leaveChannel(); break;
      case 'resumeRoom': this.guestResume(args[0], ack); break;
    }
    return this;
  }
  timeout(ms: number) {
    return {
      emitWithAck: (event: string, ...args: any[]) => new Promise<any>((resolve, reject) => {
        const to = window.setTimeout(() => reject(new Error('timeout')), ms);
        try {
          this.emit(event, ...args);
          /* โฮสต์เก็บ roomState ไว้เอง = ตอบรับทันที (ไม่ต้องรอเซิร์ฟเวอร์) */
          window.setTimeout(() => { window.clearTimeout(to); resolve({}); }, 0);
        } catch (e) { window.clearTimeout(to); reject(e); }
      }),
    };
  }
  connect() {
    if (this.connected) return this;
    this.connected = true;
    this.disconnected = false;
    window.setTimeout(() => { if (this.connected) this.fire('connect'); }, 0);
    return this;
  }
  disconnect() {
    if (this.channel) this.leaveChannel();
    this.connected = false;
    this.disconnected = true;
    this.fire('disconnect', 'io client disconnect');
    return this;
  }
}
const createSocket = (): Socket => new RoomSocket() as unknown as Socket;
function connectSocket(socket: Socket): Promise<void> {
  if (socket.connected) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const done = () => { window.clearTimeout(timer); socket.off('connect', ok); };
    const ok = () => { done(); resolve(); };
    const timer = window.setTimeout(() => { done(); socket.disconnect(); reject(new Error('connect timeout')); }, CONNECT_WAIT_MS);
    socket.on('connect', ok);
    socket.connect();
  });
}
/* รอ event คำตอบจากเซิร์ฟเวอร์ (หรือ errorMsg) แล้วถอด listener ทิ้งเสมอ */
function request<T>(socket: Socket, emit: () => void, replyEvent: string, ms = 10000): Promise<T> {
  return new Promise((resolve, reject) => {
    const done = () => { window.clearTimeout(timer); socket.off(replyEvent, ok); socket.off('errorMsg', fail); };
    const ok = (data: T) => { done(); resolve(data); };
    const fail = (msg: string) => { done(); reject(new ServerError(msg)); };
    const timer = window.setTimeout(() => { done(); reject(new Error('reply timeout')); }, ms);
    socket.on(replyEvent, ok);
    socket.on('errorMsg', fail);
    emit();
  });
}
class ServerError extends Error {}
/* ค่าลับประจำเครื่อง ใช้ขอกลับเข้าห้องเดิมหลังเน็ตหลุด (ไม่ถูกส่งให้ผู้เล่นอื่น) */
const SESSION_TOKEN = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
interface GuestRec { id: string; value: any; }
interface MatchRecord { result: string; hero: string; kills: number; deaths: number; assists: number; duration: number; scoreBlue: number; scoreRed: number; difficulty: Difficulty; }
const isConnTimeout = (e: unknown) =>
  e instanceof Error && /timeout|timed out/i.test(e.message);

/* ============================== multiplayer (room sync ผ่าน BroadcastChannel) ==============================
   Host-authoritative: เครื่อง Host จำลองเกมทั้งหมด (ฟิสิกส์ ครีป ป้อม ป่า
   สกิล ดาเมจ แพ้/ชนะ) และส่ง 'snapshot' ~20 ครั้ง/วิ ส่วน Guest ส่ง 'input'
   (ทิศเดิน + คิวสกิล/ไอเทม) แล้ว predict ฮีโร่ตัวเองเทียบกับ ack
   ข้อมูลล็อบบี้ (โหมด ช่องทีม ฮีโร่) ส่งด้วย 'roomState' จาก Host */
type MpRole = 'bot' | 'host' | 'guest' | 'join';
interface MpAction { seq: number; type: 'skill' | 'buy' | 'sell' | 'upgrade' | 'recall'; slot: number; aim?: number; aimDist?: number; wall?: number; }
/* Room wire messages. Movement/snapshot traffic is latest-wins (each new
   packet overwrites the previous one and stale packets are dropped by
   seq/timestamp, so a lost packet never blocks newer ones — no
   head-of-line blocking), while reliable control traffic (lobby roster,
   hero picks, start, leave/closed) travels in the separate room/lobby
   records and latched, seq-deduped actions, never in the movement packet.
   t:'in'   guest -> host input, seq increases by 1 per sent packet.
   t:'snap' host -> guests snapshot (~20/s), timestamp = host wall clock,
            ack = latest applied input seq PER GUEST (guestAck[guestKey]). */
type RoomMessage =
  | { t: 'in'; seq: number; id: string; mx: number; my: number; ax: number; ay: number; atk: number; s1: number; s2: number; s3: number; ult: number; dt?: number }
  | { t: 'snap'; timestamp: number; time: number; ack: Record<string, number> };
/* ===== room lobby (RoomValue = host-written room, GuestRec = latest packet
   per guest: lobby choice first, then live input during the match) ===== */
interface LobbyPlayer {
  key: string; name: string; team: 'blue' | 'red'; slot: number;
  hero: HeroKind; ready: boolean; isHost?: boolean; t?: number;
}
interface RoomSetup {
  difficulty: Difficulty; hostSide: 'blue' | 'red';
  mine: HeroKind[]; foe: HeroKind[]; playerSlot: number;
  mode?: GameMode; /* โหมด/แมพที่โฮสต์เลือก (5v5/3v3/1v1) — แขกใช้แมพเดียวกันเป๊ะ */
}
interface RoomValue {
  code: string; hostHero?: string; hostName?: string; setup?: RoomSetup;
  status: 'lobby' | 'playing' | 'closed'; players?: LobbyPlayer[];
  blueDraft?: HeroKind[]; redDraft?: HeroKind[];
  snapshot: Snapshot | null; t: number; created: number;
  /* heartbeat ล่าสุดของโฮสต์ (ms) — อัปเดตทุก 2-3 วิตราบที่ยังอยู่หน้าล็อบบี้ */
  heartbeat?: number;
}
/* ===== รหัสห้องตัวเลข 4-6 หลัก: normalize ทั้งสองฝั่งเสมอ =====
   ตัดช่องว่างหน้า/หลัง ลบช่องว่างและขีดกลางข้างใน และตัดคำนำหน้า
   sketch-legends- ที่เพื่อนอาจวางมาทั้งก้อน เหลือเฉพาะตัวเลข
   ใช้ก่อนค้นหาและก่อนบันทึกตอนสร้างห้องทุกครั้ง */
const normalizeRoomCode = (raw: string) =>
  String(raw ?? '').trim().toLowerCase()
    .replace(/^sketch-legends-?/, '')
    .replace(/[\s-]+/g, '')
    .replace(/[^0-9]/g, '');
const isValidRoomCode = (code: string) => /^[0-9]{4,6}$/.test(code);
/* ห้องถือว่า active ถ้าโฮสต์ heartbeat มาไม่เกิน 60 วิ (กันห้องหายทันที
   ที่โฮสต์สลับหน้าหรือโหลดใหม่สั้นๆ) */
const ROOM_HEARTBEAT_MS = 60000;
const roomLastSeen = (v: RoomValue | undefined) =>
  v ? (v.heartbeat ?? v.t ?? v.created ?? 0) : 0;
const roomIsExpired = (v: RoomValue | undefined) =>
  !v || Date.now() - roomLastSeen(v) > ROOM_HEARTBEAT_MS;
const sideLabel = (s: 'blue' | 'red') => s === 'blue' ? 'น้ำเงิน ล่างซ้าย' : 'แดง บนขวา';
function makeSnapshot(g: G) {
  const now = Date.now();
  return {
    t: 'snap' as const, /* snapshot packet tag (host -> all guests, ~20/s) */
    /* timestamp/wall = wall-clock order of this snapshot; guests drop any
       snap whose timestamp/time is not newer than lastSnapshotTime.
       Canonical map space only: every x/y below is already a map
       coordinate (0..WORLD_W, 0..WORLD_H), never a screen / camera /
       viewport / scroll coordinate. */
    timestamp: now,
    wall: now,
    time: Math.round(g.time * 10) / 10, scoreBlue: g.scoreBlue, scoreRed: g.scoreRed,
    /* ack = latest input seq the host has applied, per guest identity
       (guestAck[guestKey] — never one shared ack for everybody).
       `acks` kept as a read-compatible alias of the same map. */
    ack: { ...(g.guestAck ?? {}) },
    acks: { ...(g.guestAck ?? {}) },
    over: g.over, announce: g.announceT > 0 ? g.announce : '',
    inklordNext: Number.isFinite(g.inklordNext) ? Math.round(g.inklordNext * 10) / 10 : -1, inklordAlive: g.inklordAlive,
    campRespawn: g.campRespawn.map(v => Math.round(v * 10) / 10),
    craylordNext: Number.isFinite(g.craylordNext) ? Math.round(g.craylordNext * 10) / 10 : -1, craylordAlive: g.craylordAlive,
    units: g.units.map(u => [
      u.id, u.team, u.kind, u.spr, Math.round(u.x), Math.round(u.y),
      Math.round(u.hp), u.maxHp, u.level, u.faceDir,
      Math.round(u.walkCycle * 100) / 100, Math.round(u.moveBlend * 100) / 100,
      u.dead ? 1 : 0, u.isHero ? u.name : '', u.lane, u.isHero ? u.role : '',
      Math.round(u.mp), u.maxMp, Math.round(u.shield), Math.round(u.atkAnim * 100) / 100,
      Math.floor(u.gold), u.kills, u.deaths, u.assists, u.items,
      u.cds.map(c => Math.round(c * 10) / 10), Math.round(u.xp), Math.ceil(u.respawn),
      Math.round(u.facing * 100) / 100, u.isGuest ? 1 : 0, u.isPlayer ? 1 : 0,
      [...(u.skillLevels ?? [1, 0, 0, 0])], u.skillPoints ?? 0,
      u.playerName ?? '', u.guestKey ?? '', u.slotIdx ?? -1,
      /* boss/jungle identity so guests draw the right art + new camp names */
      (u.kind === 'boss' || u.kind === 'jungle') ? u.name : '', u.bossKind ?? '',
      u.drawH, u.radius, u.bossCastT > 0 ? u.bossCastName : '',
      /* bush reveal timer so guests hide/show bush heroes identically */
      Math.round((u.bushRevealT ?? 0) * 100) / 100,
      /* jungle buff timers so guests see the same buffs */
      Math.round((u.blueBuffT || 0) * 10) / 10, Math.round((u.redBuffT || 0) * 10) / 10,
      /* เพชฌฆาตกบเหลา W ผงขี้ดินสอ: สถานะเปิดให้แขกเห็นวงละอองด้วย */
      u.dustOn ? 1 : 0,
    ]),
    bossFx: g.bossFx.map(fx => [fx.kind, Math.round(fx.x), Math.round(fx.y), fx.r,
      Math.round(fx.angle * 100) / 100, fx.len, Math.round(fx.width * 100) / 100,
      Math.round(fx.warnT * 100) / 100, Math.round(fx.warnMax * 100) / 100,
      Math.round(fx.activeT * 100) / 100, fx.activeMax, fx.color, fx.skill, fx.bossId]),
    projs: g.projs.slice(0, 40).map(pr => [Math.round(pr.x), Math.round(pr.y), pr.kind, pr.color, pr.team, pr.srcId]),
  };
}
type Snapshot = ReturnType<typeof makeSnapshot>;
/* Delta snapshot: units = only units whose fields changed since the last
   host write; removed = unit ids that left the world. applySnapshot must
   never delete units the delta did not mention, and must never rewrite
   the local player's locked team/slot from a snapshot. */
/* ===== Join-room canonical positions (fix for the 00:05 pile-up) =====
   One canonical map space for every position: 0..WORLD_W / 0..WORLD_H.
   Stored state, snapshots and deltas all carry map coords only — never
   screen, camera, viewport or scroll coords, and drawing (w2s) is the
   single map->screen transform, applied identically to local + remote
   units with no per-team flip/mirror of remote positions. */
const isMapCoord = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
/* Fallback spawn for a unit whose snapshot position is missing/invalid:
   never (0,0), never a map edge, never the enemy tower. Heroes use the
   per-team/per-slot spawn (blue = bottom-left base, red = top-right
   base, slots offset so teammates never stack). Creeps use their own
   lane at their own Nexus. Towers/bases use their own fixed anchor. */
function joinFallbackPos(team: Team, kind: Kind, lane: number, slotIdx: number, id: number, name: string): [number, number] {
  if (kind === 'base') return [team === 'blue' ? BLUE_HOME.x : RED_HOME.x, team === 'blue' ? BLUE_HOME.y : RED_HOME.y];
  if (kind === 'tower') {
    const defs = TOWER_DEFS[team]?.[clamp(lane, 0, Math.max(0, TOWER_DEFS[team]?.length - 1))] ?? [];
    if (defs.length) return [defs[0][0], defs[0][1]];
    return [team === 'blue' ? BLUE_HOME.x : RED_HOME.x, team === 'blue' ? BLUE_HOME.y : RED_HOME.y];
  }
  if (kind === 'boss') {
    const pit = BOSS_PITS.find(p => name.includes('INKLORD') ? p.kind === 'inklord' : p.kind === 'craylord')
      ?? BOSS_PITS.find(p => (name.includes('CRAYLORD') ? p.kind === 'craylord' : p.kind === 'inklord'));
    if (pit) return [pit.x, pit.y];
    return [WORLD_W / 2, WORLD_H / 2];
  }
  if (kind === 'jungle') {
    const camp = CAMPS.find(c => c.name === name) ?? CAMPS.find(c => name && c.name.includes(name.split(' (')[0]));
    if (camp) return [camp.x, camp.y];
    return [team === 'blue' ? BLUE_HOME.x : RED_HOME.x, team === 'blue' ? BLUE_HOME.y : RED_HOME.y];
  }
  if (kind === 'creep') {
    const useLane = clamp(lane, 0, Math.max(0, LANES.length - 1));
    const s = team === 'blue' ? 240 + (id % 4) * 74 : LANE_LEN[useLane] - 240 - (id % 4) * 74;
    const [x, y] = lanePointAt(useLane, s);
    return [clamp(x, WORLD_MARGIN, WORLD_W - WORLD_MARGIN), clamp(y, WORLD_MARGIN, WORLD_H - WORLD_MARGIN)];
  }
  /* hero (incl. summon): per-team, per-slot spawn — never one shared point */
  const useLane = kind === 'summon' ? 1 : clamp(lane === 3 ? 1 : lane, 0, Math.max(0, LANES.length - 1));
  return laneSpawnPoint(team === 'neutral' ? 'blue' : team, useLane, Math.max(0, slotIdx));
}
function canonicalSnapPos(team: Team, kind: Kind, lane: number, slotIdx: number, id: number, name: string, rawX: unknown, rawY: unknown): [number, number] {
  if (isMapCoord(rawX) && isMapCoord(rawY) && !(rawX === 0 && rawY === 0)
    && rawX >= WORLD_MARGIN && rawX <= WORLD_W - WORLD_MARGIN
    && rawY >= WORLD_MARGIN && rawY <= WORLD_H - WORLD_MARGIN) return [rawX, rawY];
  return joinFallbackPos(team, kind, lane, slotIdx, id, name);
}
function applySnapshot(g: G, snap: Snapshot) {
  /* Resync ordering (req. 7): a snapshot that is older than the newest
     one already applied is stale — ignore it entirely, so a late
     snapshot can never drag units back / respawn duplicates. A newer
     snapshot always overwrites, then newer deltas follow on top. */
  const snapWall = (snap as unknown as { timestamp?: unknown; wall?: unknown }).timestamp
    ?? (snap as unknown as { wall?: unknown }).wall;
  const wall = isMapCoord(snapWall) ? snapWall : -1;
  /* lastSnapshotTime guard: only a strictly newer snap may overwrite
     state (and only then may netPending entries <= ack be dropped).
     An older snap, or the same snap polled again, is ignored whole. */
  if (isMapCoord(snap.time) && (g.lastSnapshotTime ?? -1) > snap.time) return;
  if (wall >= 0 && (g.lastSnapshotWall ?? -1) >= wall) return;
  const isFirstSnapshot = !g.guestView;
  const isDelta = (snap as unknown as { delta?: boolean }).delta === true;
  g.time = snap.time; g.scoreBlue = snap.scoreBlue; g.scoreRed = snap.scoreRed;
  if (typeof snap.inklordNext === 'number') g.inklordNext = snap.inklordNext < 0 ? Number.POSITIVE_INFINITY : snap.inklordNext;
  if (typeof snap.craylordNext === 'number') g.craylordNext = snap.craylordNext < 0 ? Number.POSITIVE_INFINITY : snap.craylordNext;
  if (typeof snap.inklordAlive === 'boolean') g.inklordAlive = snap.inklordAlive;
  if (typeof snap.craylordAlive === 'boolean') g.craylordAlive = snap.craylordAlive;
  if (Array.isArray((snap as unknown as { campRespawn?: unknown[] }).campRespawn)) {
    (snap as unknown as { campRespawn: number[] }).campRespawn.forEach((v, i) => { if (typeof v === 'number') g.campRespawn[i] = v; });
  }
  if (snap.over) g.over = snap.over as G['over'];
  if (snap.announce && snap.announce !== g.announce) { g.announce = snap.announce; g.announceT = 2.8; }
  const seen = new Set<number>();
  for (const t of snap.units as unknown[][]) {
    const id = t[0] as number; seen.add(id);
    /* Canonical coords first; a stale / wrong-kind local unit with the
       same id is dropped so it can never pile on another unit's spot. */
    const snapTeam = (t[1] === 'blue' || t[1] === 'red' || t[1] === 'neutral') ? t[1] as Team : 'neutral';
    const snapKind = t[2] as Kind;
    const snapLane = isMapCoord(t[14]) ? (t[14] as number) : 1;
    const snapSlot = isMapCoord(t[35]) ? (t[35] as number) : -1;
    const snapName = ((t[36] as string) || (t[13] as string) || String(snapKind));
    const [canonX, canonY] = canonicalSnapPos(snapTeam, snapKind, snapLane, snapSlot, id, snapName, t[4], t[5]);
    let u = g.units.find(x => x.id === id);
    if (u && u.kind !== snapKind) { g.units = g.units.filter(x => x.id !== id); u = undefined; }
    const justCreated = !u; /* เพิ่งปรากฏครั้งแรกฝั่ง guest: วางตรงจุด ไม่ Lerp จากที่อื่น */
    if (!u) {
      /* Create only when the unit is really absent from state (req. 4):
         never re-run spawn logic for a unit already in the snapshot. */
      u = makeUnit(snapTeam, snapKind, canonX, canonY,
        (t[13] as string) || String(snapKind), t[3] as string, snapLane, t[15] as string, false);
      u.id = id; u.x = canonX; u.y = canonY;
      u.prevX = u.x; u.prevY = u.y;
      if (snapKind === 'jungle') {
        const campIdx = CAMPS.findIndex(c => c.name === snapName || (snapName && c.name.includes(snapName.split(' (')[0])));
        if (campIdx >= 0) { u.campId = campIdx; u.homeX = CAMPS[campIdx].x; u.homeY = CAMPS[campIdx].y; }
      }
      g.units.push(u);
    }
    /* Remote team/lane come from the host snapshot (req. 6) — never
       reassigned to one shared lane. The local hero's locked slot is
       the only exception (see slot handling below). */
    const isLocalHero = !!(g.localGuestKey && u.guestKey === g.localGuestKey) || u.isPlayer;
    if (!isLocalHero) { u.team = snapTeam; if (isMapCoord(t[14])) u.lane = snapLane; }
    /* Guest display rule: a snapshot NEVER writes x/y of another unit
       directly — it only stores the target. clientTick lerps the drawn
       position toward targetX/targetY every rAF frame (warp only when
       farther than 180px). The local hero keeps prediction +
       reconciliation below and is never lerped to the snapshot. */
    u.tx = canonX; u.ty = canonY;
    u.targetX = canonX; u.targetY = canonY;
    /* Guest Snapshot Buffer: เก็บ snapshot แยกตาม id พร้อมเวลาได้รับ
       (performance.now) เก็บแค่ 3 ตัวล่าสุด — clientTick ใช้ renderTime
       ย้อนหลัง ~100ms interpolate ระหว่าง 2 ตัวที่คร่อม ไม่วิ่งไล่ target ตรงๆ */
    if (!isStructure(u)) {
      const anyG = g as unknown as { snapshotsById?: Record<number, { x: number; y: number; hp: number; dir: number; t: number }[]> };
      if (!anyG.snapshotsById) anyG.snapshotsById = {};
      const buf = anyG.snapshotsById[id] ?? (anyG.snapshotsById[id] = []);
      buf.push({ x: canonX, y: canonY, hp: t[6] as number, dir: t[28] as number, t: performance.now() });
      while (buf.length > 10) buf.shift();
    }
    const snapDead = !!(t[12] as number);
    /* Place exactly at the snapshot spot only when there is nothing to
       interpolate from: first snapshot on join, a unit that just
       appeared, a structure, an invalid current pos, a corpse, or a
       hero that just respawned (u.dead is still last snap's state). */
    const curInvalid = !isMapCoord(u.x) || !isMapCoord(u.y) || u.x === 0 || u.y === 0
      || u.x < WORLD_MARGIN || u.x > WORLD_W - WORLD_MARGIN || u.y < WORLD_MARGIN || u.y > WORLD_H - WORLD_MARGIN;
    if (isStructure(u) || isFirstSnapshot || curInvalid || justCreated
      || snapDead || u.dead) {
      u.x = canonX; u.y = canonY; u.prevX = canonX; u.prevY = canonY;
    }
    u.hp = t[6] as number; u.maxHp = t[7] as number; u.level = t[8] as number;
    u.faceDir = t[9] as 1 | -1;
    /* ตัวอื่น: ไม่เซ็ต walkCycle/moveBlend ทับจาก snap (ขาค้างแล้วกระโดด)
       clientTick คิดจากระยะที่ Lerp เลื่อนจริงทุกเฟรมแทน */
    if (isFirstSnapshot || justCreated || isStructure(u)) {
      u.walkCycle = t[10] as number; u.moveBlend = t[11] as number;
    }
    u.dead = !!(t[12] as number);
    if (t[13]) u.name = t[13] as string;
    if (t[15]) u.role = t[15] as string;
    u.mp = t[16] as number; u.maxMp = t[17] as number; u.shield = t[18] as number;
    /* ท่าของตัวเองที่เล่นไปแล้ว: ไม่ให้ snapshot ที่มาช้าเล่นซ้ำหรือหันกลับ */
    const ownPose = isLocalHero && performance.now() < (g.predPoseUntil ?? 0)
      ? { atkAnim: u.atkAnim, facing: u.facing, faceDir: u.faceDir } : null;
    u.atkAnim = Math.max(u.atkAnim, t[19] as number);
    u.gold = t[20] as number; u.kills = t[21] as number; u.deaths = t[22] as number;
    u.assists = t[23] as number; u.items = [...(t[24] as number[])];
    u.cds = [...(t[25] as number[])]; u.xp = t[26] as number; u.respawn = t[27] as number;
    u.facing = t[28] as number; u.isGuest = !!(t[29] as number); u.isHost = !!(t[30] as number);
    if (Array.isArray(t[31])) u.skillLevels = [...(t[31] as number[])];
    if (typeof t[32] === 'number') u.skillPoints = t[32] as number;
    if (typeof t[33] === 'string' && t[33]) u.playerName = t[33] as string;
    if (typeof t[34] === 'string' && t[34]) u.guestKey = t[34] as string;
    if (ownPose) Object.assign(u, ownPose);
    if (isLocalHero && g.predSkills?.length) {
      /* คงคูลดาวน์/มานาที่เดาไว้จนกว่า snapshot จะรวมคำสั่งนั้นแล้ว (ack >= seq)
         หลังจากนั้นใช้ค่าของ Host ทั้งหมด รวมกรณี Host ปฏิเสธสกิล */
      const acks = (snap as unknown as { ack?: Record<string, number>; acks?: Record<string, number> });
      const acked = (acks.ack ?? acks.acks)?.[g.localGuestKey ?? ''] ?? -1;
      const at = performance.now();
      g.predSkills = g.predSkills.filter(k => acked < k.seq && at < k.expires);
      for (const k of g.predSkills) {
        u.cds[k.slot] = Math.max(u.cds[k.slot], (k.readyAt - at) / 1000);
        u.mp = Math.max(0, u.mp - k.cost);
      }
    }
    /* ack ใช้แค่วัด Ping: Guest ไม่แก้พิกัดตัวเอง ตำแหน่งมาจาก Host เท่านั้น */
    if (g.localGuestKey && u.guestKey === g.localGuestKey) {
      const ack = (snap as unknown as { ack?: Record<string, number> }).ack?.[g.localGuestKey]
        ?? (snap as unknown as { acks?: Record<string, number> }).acks?.[g.localGuestKey];
      if (typeof ack === 'number') {
        if (!g.guestAck) g.guestAck = {};
        g.guestAck[g.localGuestKey] = ack;
        const sentAt = (g.netPending ?? []).find(e => e.seq === ack)?.at;
        if (sentAt !== undefined) {
          const rtt = performance.now() - sentAt;
          g.netRtt = g.netRtt === undefined ? rtt : g.netRtt * 0.8 + rtt * 0.2;
        }
        g.netPending = (g.netPending ?? []).filter(e => e.seq > ack);
      }
    }
    /* locked assignment: a snapshot never rewrites the local player's slot */
    if (typeof t[35] === 'number' && !(g.localGuestKey && u.guestKey === g.localGuestKey)) u.slotIdx = t[35] as number;
    if (typeof t[36] === 'string' && t[36]) u.name = t[36] as string;
    if (t[37] === 'inklord' || t[37] === 'craylord') u.bossKind = t[37] as 'inklord' | 'craylord';
    if (typeof t[38] === 'number' && t[38] > 0) u.drawH = t[38] as number;
    if (typeof t[39] === 'number' && t[39] > 0) u.radius = t[39] as number;
    if (typeof t[40] === 'string' && t[40]) { u.bossCastName = t[40] as string; u.bossCastT = Math.max(u.bossCastT, 0.6); }
    if (typeof t[41] === 'number') u.bushRevealT = t[41] as number;
    if (typeof t[42] === 'number') u.blueBuffT = t[42] as number;
    if (typeof t[43] === 'number') u.redBuffT = t[43] as number;
    if (typeof t[44] === 'number') u.dustOn = !!t[44];
    /* exactly one isPlayer on this device: the unit whose guestKey is mine */
    if (g.localGuestKey) u.isPlayer = !!u.guestKey && u.guestKey === g.localGuestKey;
    else if (u.isGuest) u.isPlayer = true;
    clampUnitToWorld(u);
  }
  if (isDelta) {
    const removed = (snap as unknown as { removed?: number[] }).removed;
    if (Array.isArray(removed) && removed.length) {
      const gone = new Set(removed);
      g.units = g.units.filter(u => !gone.has(u.id) || u.isHero || isStructure(u));
    }
  } else {
    g.units = g.units.filter(u => seen.has(u.id) || u.isHero || isStructure(u));
  }
  /* Clamp every unit that survived the snapshot (req. 8): anything
     still outside the playable bounds is pulled to its own team's
     nearest spawn — never left stuck on the top edge / outside a lane. */
  for (const u of g.units) {
    if (!isMapCoord(u.x) || !isMapCoord(u.y) || u.x === 0 || u.y === 0
      || u.x < WORLD_MARGIN || u.x > WORLD_W - WORLD_MARGIN || u.y < WORLD_MARGIN || u.y > WORLD_H - WORLD_MARGIN) {
      const [fx, fy] = joinFallbackPos(u.team, u.kind, u.lane, u.slotIdx ?? -1, u.id, u.name);
      u.x = fx; u.y = fy; u.tx = fx; u.ty = fy; u.targetX = fx; u.targetY = fy; u.prevX = fx; u.prevY = fy;
    }
    clampUnitToWorld(u);
  }
  if (wall >= 0) g.lastSnapshotWall = wall;
  if (isMapCoord(snap.time)) g.lastSnapshotTime = snap.time;
  g.netRecvAt = performance.now();
  /* boss telegraphs from the host: guests see the same warning circles */
  g.guestView = true;
  const snapFx = (snap as unknown as { bossFx?: unknown[][] }).bossFx;
  if (Array.isArray(snapFx)) {
    g.bossFx = snapFx.map((f, i) => ({
      id: i + 1, bossId: f[13] as number, kind: f[0] as BossFx['kind'],
      x: f[1] as number, y: f[2] as number, r: f[3] as number, angle: f[4] as number,
      len: f[5] as number, width: f[6] as number, warnT: f[7] as number, warnMax: f[8] as number,
      activeT: f[9] as number, activeMax: f[10] as number, dmg: 0, dtype: 'magic' as const,
      color: f[11] as string, skill: f[12] as string, tickT: 0, applied: false,
      slow: false, knock: false, burn: false, hitIds: [],
    }));
  }
  /* Projectiles arrive only via snap (no local simulation on the guest),
     so they get the same treatment as units: match each snap projectile
     to the nearest same kind/color/team one already on screen and store
     ONLY targetX/targetY — clientTick lerps it there. A projectile with
     no match just appeared: place it at the snap spot immediately.
     Unmatched old ones are dropped (hit/expired on the host), never
     left behind as ghosts. */
  const prevProjs = g.projs;
  const usedProjs = new Set<Proj>();
  g.projs = (snap.projs as unknown[][]).map(pr => {
    const nx = pr[0] as number, ny = pr[1] as number;
    const kind = pr[2] as string, color = pr[3] as string, team = pr[4] as Team;
    let best: Proj | undefined; let bestD = Infinity;
    for (const old of prevProjs) {
      if (usedProjs.has(old) || old.kind !== kind || old.color !== color || old.team !== team) continue;
      const d = Math.hypot((old.targetX ?? old.x) - nx, (old.targetY ?? old.y) - ny);
      if (d < bestD) { bestD = d; best = old; }
    }
    if (best && bestD <= 420) {
      usedProjs.add(best);
      best.targetX = nx; best.targetY = ny; best.life = 0; best.srcId = (pr[5] as number) ?? -1;
      return best;
    }
    return {
      x: nx, y: ny, targetX: nx, targetY: ny, vx: 0, vy: 0, team, srcId: (pr[5] as number) ?? -1,
      dmg: 0, kind, color, radius: 8, pierce: false,
      life: 0, maxLife: 9, targetId: -1, explode: 0, dtype: 'phys' as const, hitIds: new Set<number>(),
    };
  });
}
/* ===== netcode fixes: guest warp / 18FPS stutter / netPending bloat =====
   FIXED_DT = dt คงที่ที่ guest ส่งแนบใน t:'in' และใช้เป็นก้าวเดินแบบ
   fixed-step ใน clientTick เพื่อให้ Guest กับ Host เดินระยะทางเท่ากันเป๊ะ
   NET_PENDING_MAX = คิว netPending สูงสุด 30 รายการ (เกิน = ตัดเก่าสุดทิ้ง
   กันคิวบวมเวลาเน็ตกระตุก) */
const FIXED_DT = 1 / 60;
const NET_PENDING_MAX = 30;
/* ===== guest display interpolation (guest only) =====
   The guest runs NO simulation for other units: the rAF loop calls
   clientTick (never updateGame) when role === 'guest', so no bot AI,
   creep/jungle AI, separation push-out or wall collision ever moves
   another hero/creep/jungle monster on this device — the host is the
   only simulation. applySnapshot stores each snap position as
   targetX/targetY only, and clientTick lerps the drawn x/y toward it
   every frame: u.x += (u.targetX - u.x) * Math.min(1, dt * 15),
   warping straight to the target only when farther than 180px
   (respawn / flash / long stall). The local hero is exempt: it keeps
   prediction + soft reconciliation exactly as before. */
const INTERP_MIN = 80, INTERP_MAX = 150, INTERP_START = 120;
/* รันฟังก์ชันเกมตัวจริงบน "สำเนา" แล้วเก็บเฉพาะภาพและเสียง: เลือด คูลดาวน์ และ
   ตำแหน่งจริงไม่ถูกแตะ ตัวเลขดาเมจไม่เอามาแสดง และไม่มีใครตายในสำเนา */
function playLocalFx(g: G, p: Unit, run: (sim: G, actor: Unit) => void): boolean {
  try {
    const sim = structuredClone({ ...g, projs: [], zones: [], rings: [], parts: [], beams: [], texts: [], events: [], ghostProjs: [], ghostZones: [] }) as G;
    const actor = sim.units.find(u => u.id === p.id); if (!actor) return false;
    for (const u of sim.units) { u.flash = 0; if (u !== actor) u.hp = u.maxHp = 1e9; }
    run(sim, actor);
    const now = performance.now(), rtt = g.netRtt ?? 300;
    (g.ghostProjs ??= []).push(...sim.projs);
    (g.ghostZones ??= []).push(...sim.zones);
    for (const pr of sim.projs) (g.ownShots ??= {})[pr.kind] = Math.max(g.ownShots[pr.kind] ?? 0, now + rtt + pr.maxLife * 1000 + 300);
    g.rings.push(...sim.rings); g.parts.push(...sim.parts); g.beams.push(...sim.beams);
    g.events.push(...sim.events); g.shake = Math.max(g.shake, sim.shake);
    for (const u of sim.units) if (u !== actor && u.flash > 0) { const real = g.units.find(x => x.id === u.id); if (real) real.flash = u.flash; }
    return true;
  } catch (err) { console.warn('local fx', err); return false; }
}
function tickGhosts(g: G, dt: number) {
  g.ghostZones = (g.ghostZones ?? []).filter(z => (z.life += dt) < z.maxLife);
  g.ghostProjs = (g.ghostProjs ?? []).filter(pr => {
    pr.life += dt;
    const t = pr.targetId >= 0 ? g.units.find(u => u.id === pr.targetId && !u.dead) : undefined;
    if (t) {
      const v = Math.hypot(pr.vx, pr.vy), a = Math.atan2(t.y - 44 - pr.y, t.x - pr.x);
      pr.vx = Math.cos(a) * v; pr.vy = Math.sin(a) * v;
    }
    pr.x += pr.vx * dt; pr.y += pr.vy * dt;
    const hit = !pr.pierce && g.units.find(u => !u.dead && u.team !== pr.team
      && (pr.targetId < 0 || u.id === pr.targetId) && Math.hypot(u.x - pr.x, u.y - 44 - pr.y) < u.radius + pr.radius);
    if (hit) { hit.flash = 0.12; burst(g, pr.x, pr.y, pr.color, 8, 160, 3); return false; }
    return pr.life < pr.maxLife;
  });
}
const poseHold = (g: G) => { g.predPoseUntil = performance.now() + (g.netRtt ?? 300) + 500; };
/* ตีปกติฝั่ง Guest: เล่นท่า+เสียงอย่างเดียว ไม่สร้างกระสุน ไม่คิดดาเมจ (Host ตัดสิน)
   เลือกเป้าและระยะแบบเดียวกับ updatePlayerAttack */
function previewLocalAttack(g: G, p: Unit) {
  if (p.dead || g.over || p.dashT > 0 || p.stunT > 0 || p.recallT > 0) return;
  let target: Unit | null = g.attackTarget >= 0 ? byId(g, g.attackTarget) ?? null : null;
  if (target && (target.dead || target.team === p.team || (target.isHero && hiddenFromBlue(g, target)))) {
    g.attackTarget = -1; target = null;
  }
  if (!target && g.attackHeld) target = nearestAttackable(g, p, 640);
  if (!target) {
    target = nearestEnemy(g, p, p.range + 30)
      || g.units.find(e => (e.kind === 'jungle' || e.kind === 'boss') && !e.dead && dist(e.x, e.y, p.x, p.y) < p.range + 30)
      || structureNear(g, p, 20) || null;
  }
  if (!target || dist(p.x, p.y, target.x, target.y) > p.range + target.radius * 0.7 + 8) return;
  if (wallsActive && losBlocked(p.x, p.y, target.x, target.y, 38)) return;
  p.facing = Math.atan2(target.y - p.y, target.x - p.x);
  faceDirFromDx(p, target.x - p.x);
  poseHold(g);
  if (p.atkTimer > 0) return;
  const info = HERO_INFO[p.kind as HeroKind];
  const speed = p.items.reduce((v, i) => v * (1 + (ITEMS[i]?.stats.as ?? 0)), info?.atkSpeed ?? p.atkSpeed);
  const id = target.id;
  playLocalFx(g, p, (sim, actor) => {
    const t = sim.units.find(u => u.id === id);
    if (t) basicAttack(sim, actor, t);
  });
  p.atkAnim = 0.36; p.atkTimer = 1 / (speed * (p.atkBuffT > 0 ? 1.45 : 1));
}

/* ===== Client-Side Prediction เฉพาะฮีโร่ของ Guest =====
   ตำแหน่งจาก Host (targetX/Y) ช้ากว่าบนจอเท่ากับเวลาไปกลับเสมอ จึงไม่เทียบกับ
   จุดปัจจุบัน แต่เทียบกับ "เส้นทางที่เพิ่งเดินผ่าน": Host อยู่บนเส้นทาง = แค่ตามหลัง
   ไม่ต้องแก้, Host หลุดจากเส้นทาง = ผิดจริง (ชน/สตัน/ถูกผลัก) ค่อยดึงเข้า
   การแก้จะเลื่อนเส้นทางไปด้วยกัน จึงไม่สะสมค่าผิดซ้ำ */
const PRED_LERP = 0.12;   /* ดึงเข้า 12% ต่อเฟรม (อ้างอิง 60fps) */
const PRED_SNAP = 150;    /* ห่างเกินนี้ = วาร์ปไปตำแหน่ง Host */
const PRED_IGNORE = 4;
function predictLocalHero(g: G, p: Unit, input: Input, dt: number) {
  const now = performance.now();
  const hostX = p.targetX ?? p.tx ?? p.x, hostY = p.targetY ?? p.ty ?? p.y;
  const reset = (x: number, y: number) => {
    g.renderX = p.x = x; g.renderY = p.y = y; g.netTrail = [{ x, y, t: now }];
  };
  if (g.renderX === undefined || g.renderY === undefined || p.dead || g.over) { reset(hostX, hostY); p.moveBlend = 0; return; }
  p.x = g.renderX; p.y = g.renderY;

  let mx = input.joyX, my = input.joyY;
  if (input.keys.has('arrowleft')) mx -= 1;
  if (input.keys.has('arrowright')) mx += 1;
  if (input.keys.has('arrowup')) my -= 1;
  if (input.keys.has('arrowdown')) my += 1;
  if (Math.hypot(mx, my) <= 0.12 && (g.hasMove || g.attackTarget >= 0)) {
    /* คลิกเดิน / ไล่ตีเป้า: คิดทิศแบบเดียวกับที่ส่งให้ Host */
    const tgt = g.attackTarget >= 0 ? byId(g, g.attackTarget) : null;
    const tx = tgt ? tgt.x : g.moveTx, ty = tgt ? tgt.y : g.moveTy;
    const d = Math.hypot(tx - p.x, ty - p.y);
    if (d > (tgt ? p.range * 0.85 : 26)) { mx = (tx - p.x) / d; my = (ty - p.y) / d; }
  }
  const mag = Math.min(1, Math.hypot(mx, my));
  const linkAlive = now - (g.netRecvAt ?? now) < 500; /* Host เงียบ = ไม่เดาต่อ */
  const canMove = linkAlive && p.recallT <= 0 && p.rootT <= 0 && p.stunT <= 0 && p.dashT <= 0;
  if (mag > 0.12 && canMove) {
    const [wx, wy] = screenDirToWorld(mx, my);
    /* snapshot ไม่ส่ง speed มา: คิดจากฮีโร่ + ไอเทมที่ Host บอกว่าถืออยู่ */
    const base = (HERO_INFO[p.kind as HeroKind]?.speed ?? p.speed)
      + p.items.reduce((n, i) => n + (ITEMS[i]?.stats.speed ?? 0), 0);
    const spd = base * (p.stickyT > 0 ? 0.32 : p.slowT > 0 ? 0.55 : p.inkSlowT > 0 ? 0.7 : 1) * (p.atkBuffT > 0 ? 1.18 : 1) * mag;
    p.x += wx * spd * dt; p.y += wy * spd * dt;
    clampUnitToWorld(p); resolveWallCollision(p);
    p.facing = Math.atan2(wy, wx);
    if (Math.abs(wx) > 0.18) p.faceDir = wx >= 0 ? 1 : -1;
    p.walkCycle += dt * spd * 0.042;
    p.moveBlend = Math.min(1.1, p.moveBlend + dt * 6);
  } else {
    p.moveBlend = Math.max(0, p.moveBlend - dt * 6);
  }

  /* เก็บเส้นทางย้อนหลังให้ยาวกว่าเวลาไปกลับเล็กน้อย */
  const keep = clamp((g.netRtt ?? 300) + 250, 350, 1500);
  const trail = g.netTrail ?? (g.netTrail = []);
  trail.push({ x: p.x, y: p.y, t: now });
  while (trail.length > 1 && now - trail[0].t > keep) trail.shift();

  /* จุดบนเส้นทางที่ใกล้ตำแหน่ง Host ที่สุด */
  let gx = hostX - p.x, gy = hostY - p.y, gap = Math.hypot(gx, gy);
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1], b = trail[i];
    const sx = b.x - a.x, sy = b.y - a.y, len = sx * sx + sy * sy;
    const k = len > 0 ? clamp(((hostX - a.x) * sx + (hostY - a.y) * sy) / len, 0, 1) : 0;
    const dx = hostX - (a.x + sx * k), dy = hostY - (a.y + sy * k), d = Math.hypot(dx, dy);
    if (d < gap) { gap = d; gx = dx; gy = dy; }
  }
  if (gap > PRED_SNAP) { reset(hostX, hostY); return; }
  if (gap > PRED_IGNORE) {
    const f = 1 - Math.pow(1 - PRED_LERP, dt * 60);
    p.x += gx * f; p.y += gy * f;
    for (const pt of trail) { pt.x += gx * f; pt.y += gy * f; }
  }
  g.renderX = p.x; g.renderY = p.y;
}
/* guest-side frame: local prediction + interpolation of everyone else */
function clientTick(g: G, dt: number, input: Input) {
  dt = clamp(dt, 0, 0.05); /* dt เป็นวินาที clamp กันกระโดดเมื่อแท็บค้าง */
  if (g.announceT > 0) g.announceT -= dt;
  /* ===== guest interpolation: ฮีโร่คนอื่น/ครีป/มอนป่า/บอส/ซัมมอน =====
     ลูปแยกอยู่ด้านบนสุดของ clientTick — นอกเงื่อนไข host/guest และ
     นอกโค้ด prediction/โจมตีของผู้เล่น เพื่อให้ Lerp ทำงานทุกเฟรม
     ฝั่ง guest เสมอ (ไม่มี if (role === 'guest') return มาบล็อก):
       u.x += (u.targetX - u.x) * Math.min(1, dt * 15)
     applySnapshot เขียนเฉพาะ targetX/targetY (และ hp/facing/faceDir)
     ของทุกยูนิตจาก snap — ไม่เขียน x/y ทับตรงๆ ยกเว้นตัวที่เพิ่งเกิด
     ใหม่ (justCreated: x = targetX, y = targetY ทันทีในเฟรมแรก) กับ
     snap แรกหลังเข้าเกม (isFirstSnapshot) ห่างเกิน 180px (เกิดใหม่ /
     Flash / เน็ตค้างนาน) ค่อยวาร์ปทันที */
  /* Guest Snapshot Buffer + Interpolation Delay (แก้เฉพาะ Guest sync):
     renderTime = now - 100ms, interpolate ระหว่าง snapshot 2 ตัวที่คร่อม
     renderTime ตามสัดส่วนเวลา (ไม่ใช่ lerp ไล่ target ล่าสุดแบบ dt*15).
     snapshot ขาด 1-2 เฟรม = extrapolation สั้นๆ จากความเร็วล่าสุด
     (สูงสุด 250ms) แล้ว blend กลับเมื่อ snapshot ใหม่มา. snap ทันทีเฉพาะ
     ตัวเพิ่งเกิดเฟรมแรก / ระยะห่างผิดปกติ > 220px. */
  const anyG = g as unknown as {
    snapshotsById?: Record<number, { x: number; y: number; hp: number; dir: number; t: number }[]>;
    guestSnapSeen?: Record<number, boolean>;
    guestVel?: Record<number, { vx: number; vy: number }>;
  };
  if (!anyG.snapshotsById) anyG.snapshotsById = {};
  if (!anyG.guestSnapSeen) anyG.guestSnapSeen = {};
  if (!anyG.guestVel) anyG.guestVel = {};
  const renderTime = performance.now() - (g.interpMs ?? INTERP_START);
  for (const u of g.units) {
    if (u.isPlayer || isStructure(u)) continue; /* ฮีโร่ตัวเองใช้ prediction */
    const targetX = u.targetX ?? u.tx;
    const targetY = u.targetY ?? u.ty;
    if (targetX === undefined || targetY === undefined) continue;
    const prevX0 = u.x, prevY0 = u.y;
    if (u.dead) {
      u.x = targetX; u.y = targetY; /* ศพไม่ Lerp ค้าง */
      u.moveBlend = Math.max(0, u.moveBlend - dt * 11);
      u.curSpeed = 0; u.moving = false;
    } else {
      const buf = anyG.snapshotsById[u.id];
      let warped = false;
      let ix = targetX, iy = targetY;
      if (buf && buf.length > 0) {
        /* อัปเดตความเร็วล่าสุดจาก snapshot 2 ตัวท้าย (ใช้ extrapolation) */
        if (buf.length >= 2) {
          const a = buf[buf.length - 2], b = buf[buf.length - 1];
          const span = Math.max(50, b.t - a.t);
          anyG.guestVel[u.id] = { vx: (b.x - a.x) / span, vy: (b.y - a.y) / span };
        }
        if (!anyG.guestSnapSeen[u.id]) {
          /* ตัวเพิ่งเกิดใหม่: snap ทันทีเฉพาะเฟรมแรก */
          ix = buf[buf.length - 1].x; iy = buf[buf.length - 1].y;
          u.x = ix; u.y = iy; warped = true;
          anyG.guestSnapSeen[u.id] = true;
        } else if (renderTime <= buf[0].t) {
          ix = buf[0].x; iy = buf[0].y;
        } else if (renderTime >= buf[buf.length - 1].t) {
          /* snapshot ขาดหาย: extrapolate สั้นๆ จากความเร็วล่าสุด (<=250ms) */
          const last = buf[buf.length - 1];
          const vel = anyG.guestVel[u.id] ?? { vx: 0, vy: 0 };
          const gap = Math.min(250, renderTime - last.t);
          ix = last.x + vel.vx * gap; iy = last.y + vel.vy * gap;
        } else {
          let i = 0;
          while (i < buf.length - 2 && buf[i + 1].t < renderTime) i++;
          const a = buf[i], b = buf[i + 1];
          const span = Math.max(1, b.t - a.t);
          const f = clamp((renderTime - a.t) / span, 0, 1);
          ix = a.x + (b.x - a.x) * f; iy = a.y + (b.y - a.y) * f;
        }
        if (!warped) {
          /* ลดวาร์ป: snap เฉพาะเมื่อห่างผิดปกติ > 220px นอกนั้น interpolate เนียนๆ */
          if (Math.hypot(ix - u.x, iy - u.y) > 220) { u.x = ix; u.y = iy; warped = true; }
          else { u.x = ix; u.y = iy; }
        }
      } else {
        /* fallback (ไม่มี buffer): lerp เบาๆ dt*8 ไม่กระชาก */
        const dx = targetX - u.x, dy = targetY - u.y;
        if (Math.hypot(dx, dy) > 220) { u.x = targetX; u.y = targetY; warped = true; }
        else { const f = Math.min(1, dt * 8); u.x += dx * f; u.y += dy * f; }
      }
      /* walk cycle จากระยะที่เลื่อนจริงเฟรมนี้ (สูตรเดียวกับฝั่ง host)
         เฟรมที่วาร์ปไม่นับระยะ กันขากระโดด */
      const moved = warped ? 0 : dist(u.x, u.y, prevX0, prevY0);
      const speedNow = Math.min(900, dt > 0 ? moved / dt : 0);
      u.curSpeed += (speedNow - u.curSpeed) * Math.min(1, dt * 14);
      u.moving = u.curSpeed > 16;
      if (u.moving) u.walkCycle += dt * u.curSpeed * 0.042;
      const targetBlend = u.moving ? clamp(u.curSpeed / 255, 0.35, 1.15) : 0;
      u.moveBlend += (targetBlend - u.moveBlend) * Math.min(1, dt * 11);
      if (u.moveBlend < 0.01) u.moveBlend = 0;
    }
    clampUnitToWorld(u);
    u.prevX = u.x; u.prevY = u.y;
  }
  const p = playerOf(g);
  predictLocalHero(g, p, input, dt);
  const shownX = p.x, shownY = p.y; /* โค้ดด้านล่างห้ามย้ายฮีโร่ตัวเอง */
  /* Recall (guest ฝั่งห้อง): tick local เพื่อ feedback ทันที โฮสต์ tick ซ้ำฝั่งเซิร์ฟเวอร์ */
  p.recallCd = Math.max(0, (p.recallCd || 0) - dt);
  if (p.recallT > 0 && !p.dead) {
    p.recallT -= dt;
    if (p.recallT <= 0) finishRecall(g, p);
  }
  if (!p.dead && !g.over) {
    let mx = input.joyX, my = input.joyY;
    if (input.keys.has('arrowleft')) mx -= 1;
    if (input.keys.has('arrowright')) mx += 1;
    if (input.keys.has('arrowup')) my -= 1;
    if (input.keys.has('arrowdown')) my += 1;
    let mag = Math.hypot(mx, my);
    if (p.recallT > 0 && mag > 0.12) cancelRecall(g, p, 'Recall ถูกยกเลิก (ขยับ)');
    if (p.recallT > 0 || p.rootT > 0 || p.stunT > 0 || p.dashT > 0) mag = 0; /* ติด Dash/Stun/Root = หยุด prediction ใช้ตำแหน่ง Host */
    if (mag > 0.12) { g.attackTarget = -1; g.hasMove = false; /* ขยับเอง = ยกเลิกเป้า */ }
  }
  /* guest ฝั่งห้อง: โจมตีปกติแบบโค้ดเก่าเหมือนโฮสต์ทุกประการ
     (ศัตรูในระยะตีเองอัตโนมัติ / ล็อกเป้าหรือกดปุ่มโจมตีค้างเดินเข้าหา) */
  p.atkTimer -= dt;
  previewLocalAttack(g, p);
  for (const u of g.units) {
    if (u.tx === undefined || u.ty === undefined || isStructure(u)) continue;
    clampUnitToWorld(u);
    u.prevX = u.x; u.prevY = u.y;
    u.atkAnim = Math.max(0, u.atkAnim - dt);
    u.flash = Math.max(0, u.flash - dt);
    u.bushRevealT = Math.max(0, (u.bushRevealT || 0) - dt);
    for (let i = 0; i < 4; i++) u.cds[i] = Math.max(0, u.cds[i] - dt);
  }
  /* กระสุนจาก snap: Lerp เข้าหา targetX/targetY สูตรเดียวกับยูนิต
     (dt*15, วาร์ปเมื่อห่างเกิน 180px) ไม่เซ็ตตำแหน่งทับตอน snap มา */
  for (const pr of g.projs) {
    if (pr.targetX === undefined || pr.targetY === undefined) continue;
    const dx = pr.targetX - pr.x, dy = pr.targetY - pr.y;
    if (Math.hypot(dx, dy) > 180) { pr.x = pr.targetX; pr.y = pr.targetY; }
    else {
      const f = Math.min(1, dt * 15);
      pr.x += dx * f;
      pr.y += dy * f;
    }
  }
  p.x = shownX; p.y = shownY;
  tickGhosts(g, dt);
  updateFx(g, dt);
  if (g.camLocked) { g.camX = p.x; g.camY = p.y; }
  clampCamera(g);
}

/* ============================== component ============================== */
interface HeroRow { name: string; playerName?: string; role: string; team: Team; level: number; kills: number; deaths: number; assists: number; gold: number; items: number[]; dead: boolean; isPlayer: boolean; isFriend: boolean; }
interface Hud {
  mode: GameMode;
  difficulty: Difficulty;
  hp: number; maxHp: number; mp: number; maxMp: number; level: number; xpFrac: number;
  gold: number; kills: number; deaths: number; assists: number;
  scoreBlue: number; scoreRed: number; time: number; cds: number[]; items: number[];
  dragonAlive: boolean; baronAlive: boolean; dragonIn: number; baronIn: number;
  /* บัฟป่าเฉพาะทีมตัวเอง: บัฟฟ้า = INKWELL WARDEN, บัฟแดง = EMBER STAMP BRUTE
     in = วินาทีที่เหลือจนฟื้น (นับจาก campRespawn จริง) -1 = มีตัวอยู่/ไม่มีกองนี้ */
  buffShow: boolean;
  buffBlueHas: boolean; buffBlueAlive: boolean; buffBlueIn: number; buffBlueTotal: number;
  buffRedHas: boolean; buffRedAlive: boolean; buffRedIn: number; buffRedTotal: number;
  /* เวลาที่เหลือของบัฟที่ผู้เล่นถืออยู่เอง (0 = ไม่มี) */
  buffBlueT: number; buffRedT: number;
  skillLevels: number[]; skillPoints: number;
  dead: boolean; respawn: number; announce: string; over: string; shopMsg: string; manaWarn: boolean;
  recallCd: number; recallT: number;
  redTowers: number; blueTowers: number; redBaseFrac: number; redBaseShielded: boolean; camLocked: boolean;
  rows: HeroRow[];
  /* training debug panel (live) */
  fps: number; heroCount: number; playerCount: number; unitCount: number;
  aimDeg: number; lastSkill: string; playerName: string;
}
const fmtTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const HERO_ICONS: Record<HeroKind, LucideIcon> = {
  sword: Sword, archer: Crosshair, bluemage: Sparkles, shield: ShieldHalf,
  healer: HeartPulse, assassin: Ghost, hammer: Hammer, mage: Flame,
  sling: Target, tape: Shield, scissor: Scissors, stamp: Stamp, sharpener: Axe,
  glue: Sparkles,
} as Record<HeroKind, LucideIcon>;
/* ===== วงระยะโจมตีปกติ (แสดงผลอย่างเดียว ไม่แตะค่าจริง) =====
   รัศมี = u.range / HERO_INFO.range เดิมของตัวนั้นเป๊ะ
   ตีใกล้ (range <= 200) = ส้มทอง · ตีไกล (range > 200) = ฟ้า */
const ATK_MELEE_MAX = 200;
const isMeleeRange = (r: number) => r <= ATK_MELEE_MAX;
const atkRangeColor = (r: number) => isMeleeRange(r) ? '#f59e0b' : '#1d7fd1';
const atkRangeLabel = (r: number) => isMeleeRange(r) ? 'ตีใกล้' : 'ตีไกล';
/* hero thumbnail: same drawStationeryHero() as the field, animated
   idle/walk/attack cycle, devicePixelRatio-aware */
function HeroThumb({ kind, team = 'blue', dir = 1, className, style }: {
  kind: HeroKind; team?: Team; dir?: 1 | -1; className?: string; style?: React.CSSProperties;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let raf = 0;
    const seed = kind.length * 1.37 + (team === 'red' ? 2.1 : 0);
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const canvas = ref.current;
      if (!canvas) return;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (w < 4 || h < 4) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const lw = Math.round(w * dpr), lh = Math.round(h * dpr);
      if (canvas.width !== lw || canvas.height !== lh) { canvas.width = lw; canvas.height = lh; }
      const ctx = canvas.getContext('2d')!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const t = now / 1000 + seed;
      const cyc = t % 2.8;
      const atkP = cyc < 0.45 ? cyc / 0.45 : -1;
      const hgt = Math.min(h * 0.8, w * 0.92); /* headroom for tall hats / scarves */
      /* ไม่วาดวงกลมระยะตีบนการ์ด/ภาพฮีโร่ในเมนูแล้ว (ป้ายข้อความ
         "ตีไกล/ตีใกล้ • ระยะ" ยังอยู่แยกต่างหากเหมือนเดิม) */
      /* กันพรีวิวฮีโร่ตัวเดียวพังทั้งหน้า: วาดไม่ติดให้ข้ามเฟรมนั้นไป
         การ์ด/เมนูที่เหลือยังแสดงและกดได้ตามปกติ */
      try {
        drawStationeryHero(ctx, kind, w / 2 - dir * hgt * 0.06, h - Math.max(4, h * 0.045),
          hgt, dir, team, { phase: t * 6.4, blend: atkP >= 0 ? 0.25 : 0.8, atkP, t });
      } catch { /* วาดพรีวิวตัวนี้ไม่ได้: ข้ามไป ไม่แตะตัวอื่น */ }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [kind, team, dir]);
  return <canvas ref={ref} className={className} style={style} aria-label={HERO_INFO[kind].name} role="img" />;
}

/* ===== บัฟที่ถืออยู่ เหนือช่องไอเทม (เฉพาะบัฟที่ผู้เล่นถือจริง) =====
   แสดงผลอย่างเดียว: อ่าน buffBlueT/buffRedT จาก HUD (60 วิ นับถอยหลัง)
   สถานะกองครีปป่า (พร้อมเก็บ/ฟื้นในกี่วิ) ย้ายไปแถบบนแล้ว ไม่แสดงที่นี่
   ชื่อใช้ชื่อครีปป่าจริง: INKWELL WARDEN (ฟ้า) / EMBER STAMP BRUTE (แดง)
   เหลือ <=10 วิ = กะพริบเตือน · หมดเวลา = แถวหายไปเอง (heldT<=0) */
function BuffBar({ hud, className, circle }: { hud: Hud | null; className?: string; circle?: boolean }) {
  if (!hud) return null;
  const slot = (kind: 'blue' | 'red', heldT: number) => {
    if (heldT <= 0) return null;
    const blue = kind === 'blue';
    const soon = heldT <= 10;
    const pct = clamp((heldT / JUNGLE_BUFF_DURATION) * 100, 0, 100);
    /* portrait: small circular icon + seconds only (no long bar) */
    if (circle) {
      return (
        <span key={kind} title={blue ? 'INKWELL WARDEN • ฟื้นฟูมานา' : 'EMBER STAMP BRUTE • +ดาเมจ / เผาไหม้'}
          className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-[#222] ${blue ? 'bg-[#dbeafe] text-[#14639f]' : 'bg-[#ffe1e4] text-[#c81f2e]'} ${soon ? 'px-blink' : ''}`}>
          {blue ? <Droplets size={13} /> : <Flame size={13} />}
          <span className="num absolute -bottom-1.5 -right-1.5 rounded-full border border-[#222] bg-[#22201c] px-0.5 text-[9px] font-extrabold leading-none text-[#ffd60a]">{heldT}</span>
        </span>
      );
    }
    return (
      <div key={kind} className={`min-w-0 flex-1 border-2 border-[#222] px-1.5 py-1 shadow-[2px_2px_0_rgba(70,64,52,0.55)] ${blue ? 'bg-[#dbeafe]' : 'bg-[#ffe1e4]'} ${soon ? 'px-blink' : ''}`}
        style={{ borderRadius: '225px 10px 255px 10px / 10px 255px 10px 225px' }}>
        <div className="flex items-center gap-1 leading-tight">
          {blue ? <Droplets size={13} className="shrink-0 text-[#1d7fd1]" /> : <Flame size={13} className="shrink-0 text-[#e0323f]" />}
          <span className={`min-w-0 flex-1 truncate text-[11px] font-extrabold ${blue ? 'text-[#14639f]' : 'text-[#c81f2e]'}`}>
            {blue ? 'INKWELL WARDEN • ฟื้นฟูมานา' : 'EMBER STAMP BRUTE • +ดาเมจ / เผาไหม้'}
          </span>
          <span className={`num shrink-0 text-[11px] font-extrabold ${soon ? 'bg-[#ffd60a] px-1 text-[#c81f2e]' : blue ? 'text-[#14639f]' : 'text-[#c81f2e]'}`}>{heldT}วิ</span>
        </div>
        <div className="mt-0.5 h-[5px] overflow-hidden rounded border border-[#222]/40 bg-white/70">
          <div className={`h-full transition-[width] duration-150 ${blue ? 'bg-[#1d7fd1]' : 'bg-[#e0323f]'}`} style={{ width: `${pct}%` }} />
        </div>
      </div>
    );
  };
  const blue = slot('blue', hud.buffBlueT);
  const red = slot('red', hud.buffRedT);
  if (!blue && !red) return null;
  return (
    <div className={`pointer-events-none flex gap-1 ${className ?? ''}`} aria-label="บัฟที่ถืออยู่">
      {blue}
      {red}
    </div>
  );
}
/* ===== ชิปสถานะกองครีปป่าบัฟ + บอสใหญ่ สำหรับแถบบน (ข้างเวลาแข่ง) =====
   ชื่อ = ชื่อครีป/มอนสเตอร์จริงในโค้ดเท่านั้น:
   INKWELL WARDEN (บัฟฟ้า) · EMBER STAMP BRUTE (บัฟแดง) ·
   INKLORD (บารอน) · CRAYLORD (มังกร)
   แสดงผลอย่างเดียว อ่านค่าบัฟ/บอสจาก HUD */
function CampChip({ hud, kind, compact, mini }: { hud: Hud | null; kind: 'blue' | 'red'; compact?: boolean; mini?: boolean }) {
  const has = kind === 'blue' ? hud?.buffBlueHas : hud?.buffRedHas;
  if (!has) return null;
  const blue = kind === 'blue';
  const alive = blue ? hud?.buffBlueAlive : hud?.buffRedAlive;
  const inn = blue ? (hud?.buffBlueIn ?? -1) : (hud?.buffRedIn ?? -1);
  const soon = !alive && inn >= 0 && inn <= 10;
  return (
    <span className={`num flex items-center gap-1 border border-[#222] ${compact ? 'px-1 py-0.5 text-[10px]' : 'px-1.5 py-0.5 text-[11px]'} font-extrabold leading-none ${alive ? (blue ? 'bg-[#dbeafe] text-[#14639f]' : 'bg-[#ffe1e4] text-[#c81f2e]') : 'bg-[#fbf7ea] text-[#22201c]'}`}>
      {blue ? <Droplets size={11} className={alive ? 'px-blink' : ''} /> : <Flame size={11} className={alive ? 'px-blink' : ''} />}
      {mini
        ? (alive ? '!' : <span className={soon ? 'px-blink bg-[#ffd60a] px-0.5 text-[#c81f2e]' : ''}>{inn}</span>)
        : <>{blue ? 'INKWELL WARDEN' : 'EMBER STAMP BRUTE'} {alive ? 'พร้อมเก็บ' : <span className={soon ? 'px-blink bg-[#ffd60a] px-0.5 text-[#c81f2e]' : ''}>ฟื้นใน {inn}วิ</span>}</>}
    </span>
  );
}

export default function App() {
  const [screen, setScreen] = useState<'title' | 'menu' | 'lobby' | 'game'>('title');
  /* roomDraftMode: ดราฟต์ของห้อง (จากล็อบบี้กดเริ่มดราฟต์) ต่างจากดราฟต์บอท:
     ปุ่มย้อนกลับกลับไปล็อบบี้ และปุ่มเริ่ม = เริ่มเกมในห้องนั้น */
  const [roomDraftMode, setRoomDraftMode] = useState(false);
  /* navigation stack: ปุ่มย้อนกลับ / ปุ่ม Back มือถือ กลับไปหน้าก่อนหน้า
     1 ขั้นเท่านั้น ห้ามกระโดดกลับเมนูแรกเอง */
  const navStackRef = useRef<string[]>([]);
  const lastScreenRef = useRef<string>('title');
  const suppressNavPushRef = useRef(false);
  /* ปุ่มย้อนกลับแบบตรงตัว (ไม่พึ่งสแตกที่ค้าง):
     หน้าย่อย (lobby) -> หน้าเลือกโหมด (menu) -> เมนูหลัก (title) เสมอ
     ไม่ล้างค่าที่เลือกไว้ ไม่เริ่มเกมใหม่ ไม่แตะห้องที่สร้างไว้ */
  const goBackOneStep = useCallback(() => {
    const cur = lastScreenRef.current;
    if (cur === 'lobby') {
      suppressNavPushRef.current = true;
      lastScreenRef.current = 'menu';
      setScreen('menu');
      return;
    }
    if (cur === 'menu') {
      suppressNavPushRef.current = true;
      lastScreenRef.current = 'title';
      setScreen('title');
      return;
    }
    if (cur === 'game') return; /* ระหว่างเล่นไม่ใช้ปุ่มย้อนกลับนี้ */
    suppressNavPushRef.current = true;
    lastScreenRef.current = 'title';
    setScreen('title');
  }, []);
  const [heroChoice, setHeroChoice] = useState<HeroKind>('sword');
  const [hud, setHud] = useState<Hud | null>(null);
  const [shopOpen, setShopOpen] = useState(false);
  const [shopCat, setShopCat] = useState('แนะนำ');
  const [shopSearch, setShopSearch] = useState('');
  const [boardOpen, setBoardOpen] = useState(false);
  const [bossOpen, setBossOpen] = useState(false); /* portrait: boss/camp timer row expanded? collapsed by default */
  const [muted, setMuted] = useState(false);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const [upgradeFlash, setUpgradeFlash] = useState(-1); /* skill slot just upgraded via HUD + */
  const [castFlash, setCastFlash] = useState(-1); /* Guest: ปุ่มสกิลที่เพิ่งกด */
  const [mpMode, setMpMode] = useState<MpRole>('bot');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [hostCode, setHostCode] = useState('');
  const [mpStatus, setMpStatus] = useState('');
  const [waiting, setWaiting] = useState(false);
  const [mpConn, setMpConn] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [lobbyPlayers, setLobbyPlayers] = useState<LobbyPlayer[]>([]);
  const [myLobby, setMyLobby] = useState<{ team: 'blue' | 'red'; slot: number; ready: boolean }>({ team: 'red', slot: 2, ready: false });
  const [copiedMsg, setCopiedMsg] = useState('');
  const [playerTeam, setPlayerTeam] = useState<Team>('blue');
  /* pre-game setup: bot difficulty, spawn side, custom draft 5v5 */
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  /* โหมด/แมพที่เลือก (5v5/3v3/1v1): เลือกที่เมนูหลักด้านบนสุด ใช้กับทุกทางเข้า
     (บอท / Training / ห้องเพื่อน) ผ่าน setActiveMap เดิม ไม่แตะข้อมูลแมพ */
  const [gameMode, setGameMode] = useState<GameMode>('5v5');
  const selectGameMode = useCallback((m: GameMode) => {
    audioRef.current.unlock();
    setActiveMap(m);
    setGameMode(m);
    const ts = MODE_TEAM_SIZE[m];
    setDraftMine(prev => {
      const next = prev.slice(0, ts);
      while (next.length < ts) next.push(BLUE_SLOTS[next.length]?.kind ?? null);
      return next;
    });
    setDraftFoe(prev => {
      const next = prev.slice(0, ts);
      while (next.length < ts) next.push(RED_SLOTS[next.length]?.kind ?? null);
      return next;
    });
    setDraftLocks(prev => ({
      mine: Array.from({ length: ts }, (_, i) => prev.mine[i] ?? false),
      foe: Array.from({ length: ts }, (_, i) => prev.foe[i] ?? false),
    }));
    setPlayerSlot(prev => clamp(prev, 0, ts - 1));
    setMyLobby(prev => ({ ...prev, slot: clamp(prev.slot, 0, ts - 1) }));
    setDraftSel(prev => (prev && prev.idx >= ts ? null : prev));
  }, []);
  const [playerSide, setPlayerSide] = useState<'blue' | 'red'>('blue');
  const [draftMine, setDraftMine] = useState<(HeroKind | null)[]>(() => BLUE_SLOTS.map(s => s.kind));
  const [draftFoe, setDraftFoe] = useState<(HeroKind | null)[]>(() => RED_SLOTS.map(s => s.kind));
  const [playerSlot, setPlayerSlot] = useState(() => slotForPlayer('sword'));
  const [draftSel, setDraftSel] = useState<{ side: 'mine' | 'foe'; idx: number } | null>(null);
  const [draftMsg, setDraftMsg] = useState('');
  const [loreOpen, setLoreOpen] = useState<null | 'universe' | 'hero'>(null);
  const [loreHero, setLoreHero] = useState<HeroKind>('sword');
  /* draft locks: slots filled by hand are never re-randomised */
  const [draftLocks, setDraftLocks] = useState<{ mine: boolean[]; foe: boolean[] }>({ mine: [false, false, false, false, false], foe: [false, false, false, false, false] });
  /* opening the shop always lands on แนะนำ, items visible at once */
  useEffect(() => { if (shopOpen) { setShopCat(ITEM_CATS[0]); setShopSearch(''); } }, [shopOpen]);
  const [isTouch, setIsTouch] = useState(false);
  /* Mobile = viewport width <= 820px. Layout is portrait-only on mobile:
     the portrait frame (index.css) never rotates, even in landscape. */
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' ? window.innerWidth <= 820 : false);
  /* Playable in BOTH orientations — no landscape lock. isPortrait kept
     for legacy refs but never blocks the game. */
  const [isPortrait, setIsPortrait] = useState(false);
  /* Landscape phone (coarse pointer, width > height, 360–950px wide):
     the touch HUD switches to its compact landscape layout. */
  const [isLandscapePhone, setIsLandscapePhone] = useState(false);
  const [isFs, setIsFs] = useState(false);
  /* Compact landscape menu (default) vs the previous menu layout.
     Toggling this only swaps a class name — no button, mode or option
     is removed, so the old menu stays one tap away. */
  const [menuLegacy, setMenuLegacy] = useState(false);
  useEffect(() => {
    const onFs = () => setIsFs(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);
  /* Mobile landscape mode: a coarse-pointer (phone/tablet) held landscape
     at phone widths gets the touch layout (top bar + joystick + big
     skill buttons) instead of the desktop chrome. */
  const [isCoarse, setIsCoarse] = useState(false);
  /* Portrait-only on mobile: no rotate overlay, no fake landscape, no
     fullscreen/landscape lock — the game never blocks or freezes. */
  const rotateBlockedRef = useRef(false);
  const [joyOrigin, setJoyOrigin] = useState<{ x: number; y: number; active: boolean } | null>(null);
  const [aimArmed, setAimArmed] = useState(-1);
  const aimArmedRef = useRef(-1);
  const setAimArmedBoth = (v: number) => { aimArmedRef.current = v; setAimArmed(v); };
  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) { void document.exitFullscreen().catch(() => {}); return; }
    const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
    if (el.requestFullscreen) void el.requestFullscreen().catch(() => {});
    else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
  }, []);
  /* Best-effort landscape on mobile: request fullscreen, then lock the
     screen orientation to landscape if the browser allows it. Every
     step is wrapped so a browser that refuses (iOS Safari, desktop,
     no fullscreen) simply keeps playing normally — never a crash. */
  const requestLandscapeFullscreen = useCallback(() => {
    try {
      if (!window.matchMedia('(pointer: coarse)').matches) return;
      const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
      const go = () => {
        try {
          const orient = screen.orientation as unknown as { lock?: (o: string) => Promise<void> };
          if (orient?.lock) void orient.lock('landscape').catch(() => {});
        } catch { /* orientation lock unsupported — keep playing */ }
      };
      if (!document.fullscreenElement) {
        if (el.requestFullscreen) { void el.requestFullscreen().then(go).catch(go); }
        else if (el.webkitRequestFullscreen) { el.webkitRequestFullscreen(); go(); }
        else go();
      } else go();
    } catch { /* fullscreen unsupported — keep playing */ }
  }, []);
  /* Fake-landscape coordinate helpers: convert client coords to the
     rotated frame's local coords so taps land where they look. */
  const localPoint = useCallback((el: HTMLElement, clientX: number, clientY: number) => {
    try {
      const ctm = el.getScreenCTM?.();
      if (ctm) {
        const pt = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
        return { x: pt.x, y: pt.y };
      }
    } catch { /* fall through */ }
    const r = el.getBoundingClientRect();
    return { x: clientX - r.left, y: clientY - r.top };
  }, []);
  /* Portrait-only: screen delta == game delta, never rotated. */
  const gameDelta = useCallback((dx: number, dy: number) => ({ x: dx, y: dy }), []);
  /* training mode (never leaks into normal 5v5) */
  const [training, setTraining] = useState(false);
  const [trainPanelOpen, setTrainPanelOpen] = useState(true);
  const [trainCfg, setTrainCfg] = useState<TrainState>(() => defaultTrain());
  const [spawnKind, setSpawnKind] = useState<HeroKind>('shield');
  const [spawnCount, setSpawnCount] = useState(1);
  const [spawnMode, setSpawnMode] = useState<'dummy' | 'wander' | 'attack' | 'skill'>('dummy');
  const [spawnLevel, setSpawnLevel] = useState(1);
  const [spawnGear, setSpawnGear] = useState<'none' | 'mid' | 'full'>('none');
  /* training panel arrow buttons: real <button> scroll controls pinned
     above/below the scroll box (never inside it). trainScroll tracks
     whether the panel can still move up/down so the arrow at an end
     fades out and disables instead of silently doing nothing. */
  const [trainScroll, setTrainScroll] = useState({ top: false, bottom: true });
  const trainHoldRef = useRef<{ id: number | null; timer: number | null; iv: number | null }>({ id: null, timer: null, iv: null });
  const updateTrainScrollState = useCallback(() => {
    const el = trainScrollRef.current; if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    setTrainScroll({ top: el.scrollTop > 4, bottom: max > 4 && el.scrollTop < max - 4 });
  }, []);
  const stopTrainHold = useCallback(() => {
    if (trainHoldRef.current.timer !== null) window.clearTimeout(trainHoldRef.current.timer);
    if (trainHoldRef.current.iv !== null) window.clearInterval(trainHoldRef.current.iv);
    trainHoldRef.current = { id: null, timer: null, iv: null };
  }, []);
  /* press = one row (~120px) now; hold = repeat until release / panel end */
  const startTrainHold = useCallback((dir: 1 | -1, e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* noop */ }
    stopTrainHold();
    trainHoldRef.current = { id: e.pointerId, timer: null, iv: null };
    scrollTrainPanel(dir);
    trainHoldRef.current.timer = window.setTimeout(() => {
      trainHoldRef.current.iv = window.setInterval(() => scrollTrainPanel(dir), 85);
    }, 320);
  }, [stopTrainHold]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const titleCanvasRef = useRef<HTMLCanvasElement>(null);
  const minimapRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<G | null>(null);
  const inputRef = useRef<Input>({ keys: new Set(), joyX: 0, joyY: 0, mouseSX: 0, mouseSY: 0, hasMouse: false });
  const audioRef = useRef(makeAudio());
  const mutedRef = useRef(false);
  const savedRef = useRef(false);
  const dragRef = useRef<{ x: number; y: number; moved: boolean; active: boolean }>({ x: 0, y: 0, moved: false, active: false });
  const joyRef = useRef<{ id: number; cx: number; cy: number } | null>(null);
  const aimDragRef = useRef<{ id: number; slot: number; startX: number; startY: number; pointerType: string; out?: boolean; cancelled?: boolean } | null>(null);
  const rightDragRef = useRef<{ id: number } | null>(null);
  const fpsRef = useRef({ frames: 0, since: 0, fps: 0 });
  const mpRef = useRef<{
    role: 'bot' | 'host' | 'guest'; code: string; roomId: string; inputId: string;
    guestHero?: HeroKind; hostHero?: HeroKind; name?: string;
    team?: 'blue' | 'red'; slot?: number; hero?: HeroKind; ready?: boolean;
    roomValue?: RoomValue;
  }>({ role: 'bot', code: '', roomId: '', inputId: '' });
  const lobbyRef = useRef<{ players: LobbyPlayer[]; setup?: RoomSetup }>({ players: [] });
  /* ===== ห้องเล่นกับเพื่อน (BroadcastChannel) ===== ข้อมูลล่าสุดที่ได้รับ (event เขียน, ลอจิกเดิมอ่าน) */
  const socketRef = useRef<Socket | null>(null);
  const guestRecsRef = useRef<Map<string, GuestRec>>(new Map()); /* Host: identity -> packet */
  const roomStateRef = useRef<RoomValue | null>(null);           /* Guest */
  const snapshotRef = useRef<Snapshot | null>(null);             /* Guest */
  const lobbySyncRef = useRef<(() => void) | null>(null);
  const netTickRef = useRef<((force?: boolean) => void) | null>(null);
  const gapsRef = useRef<number[]>([]);
  const lastRafRef = useRef(0);
  const netStatRef = useRef({ count: 0, maxGap: 0, last: 0, sent: 0 }); /* debug ชั่วคราว */
  const publishRoom = (value: RoomValue) => { socketRef.current?.emit('roomState', { ...value, snapshot: null }); };
  /* input {x,y} ตาม server.js + ข้อมูลเสริมที่ Host ใช้ (ฮีโร่ ช่องทีม สกิล ฯลฯ) */
  const sendInput = (value: Record<string, unknown>, volatile = false) => {
    const socket = socketRef.current; if (!socket) return;
    (volatile ? socket.volatile : socket).emit('input', { x: value.mx ?? 0, y: value.my ?? 0, value });
  };
  const resetRoomCache = () => { guestRecsRef.current.clear(); roomStateRef.current = null; snapshotRef.current = null; };
  const closeSocket = () => {
    const socket = socketRef.current; if (!socket) return;
    if (socket.connected) socket.emit('leaveRoom');
    socket.disconnect();
    socket.sendBuffer = []; /* ไม่ให้ข้อความของห้องเก่าไปโผล่ในห้องใหม่ */
    resetRoomCache();
  };
  /* ===== locked team/slot identity (problem 1) =====
     identityRef = this device's stable identity for the whole app session:
     created once, never regenerated on a poll tick, never derived from a
     list index. Host = 'host'. Guests = one random id per device.
     lockedAssignmentsRef = host-side, per-room map identity -> locked
     team/slot, set exactly once when the player first appears in the room
     (or when an approved swap lands). Sync never rewrites it.
     selfLockedRef = this device's own locked team/slot, set once at
     create/join; heartbeats always write THIS, never a value copied back
     from a sync payload. */
  const identityRef = useRef('');
  const lockedAssignmentsRef = useRef<Map<string, { team: 'blue' | 'red'; slot: number }>>(new Map());
  const selfLockedRef = useRef<{ team: 'blue' | 'red'; slot: number } | null>(null);
  /* team-swap request (lobby only): pendingSwap = slot the player asked
     for; swapAwaitingRef = guest waiting for the host to approve it.
     Nothing swaps until the host approves (guest) or confirms (host). */
  const pendingSwapRef = useRef<{ team: 'blue' | 'red'; slot: number } | null>(null);
  const swapAwaitingRef = useRef(false);
  const [pendingSwap, setPendingSwapState] = useState<{ team: 'blue' | 'red'; slot: number } | null>(null);
  const [swapAwaiting, setSwapAwaiting] = useState(false);
  const setPendingSwap = (v: { team: 'blue' | 'red'; slot: number } | null) => { pendingSwapRef.current = v; setPendingSwapState(v); };
  const setSwapAwaitingBoth = (v: boolean) => { swapAwaitingRef.current = v; setSwapAwaiting(v); };
  interface SwapRequest { key: string; recordId: string; name: string; fromTeam: 'blue' | 'red'; fromSlot: number; toTeam: 'blue' | 'red'; toSlot: number; }
  const [swapRequests, setSwapRequests] = useState<SwapRequest[]>([]);
  const swapRequestsRef = useRef<SwapRequest[]>([]);
  const setSwapRequestsBoth = (v: SwapRequest[]) => { swapRequestsRef.current = v; setSwapRequests(v); };
  /* ===== lightweight sync telemetry (problem 2) =====
     mpNet updates only when the ping bucket (50ms steps) or the syncing
     flag actually changes, so the pill never flickers / re-renders per tick. */
  const [mpNet, setMpNet] = useState<{ ping: number; syncing: boolean }>({ ping: -1, syncing: false });
  const mpNetRef = useRef<{ ping: number; syncing: boolean }>({ ping: -1, syncing: false });
  /* Guest-only net debug overlay (measurement only): real input->ack
     round-trip in ms (last + avg of the last few acked inputs) and the
     live unacked count (g.netPending.length). Updated at most every
     500ms from the guest sync tick, so the pill never flickers per
     frame. -1 = not measured yet (shows Ping: --). */
  const [guestPing, setGuestPing] = useState<{ last: number; avg: number; pending: number }>({ last: -1, avg: -1, pending: 0 });
  const [isGuestView, setIsGuestView] = useState(false);
  const setMpNetBucket = (pingMs: number, syncing: boolean) => {
    const bucket = pingMs < 0 ? -1 : Math.round(pingMs / 50) * 50;
    if (mpNetRef.current.ping === bucket && mpNetRef.current.syncing === syncing) return;
    mpNetRef.current = { ping: bucket, syncing };
    setMpNet({ ping: bucket, syncing });
  };
  const lastMpConnRef = useRef('');
  const setMpConnIfChanged = (text: string) => {
    if (lastMpConnRef.current === text) return;
    lastMpConnRef.current = text;
    setMpConn(text);
  };
  /* in-game delta sync (problem 2): per-unit last-sent JSON, last snapshot
     time applied, last guest input actually sent, last host write. */
  const lastUnitJsonRef = useRef<Map<number, string>>(new Map());
  const lastSnapshotTRef = useRef(-1);
  const lastGuestInputRef = useRef<{ mx: number; my: number; aim: number; actionsLen: number; t: number }>({ mx: 0, my: 0, aim: 0, actionsLen: -1, t: 0 });
  /* guest input sequence + last actually-sent input (throttling state) */
  const inputSeqRef = useRef(0);
  /* debug-overlay measurement only: wall-clock send time per input seq,
     sampled when the host ack in snap covers that seq (real round-trip).
     Never read by movement / prediction / reconciliation. */
  const pingSentRef = useRef<Map<number, number>>(new Map());
  const pingSamplesRef = useRef<number[]>([]);
  const lastPingUiRef = useRef(0);
  const lastGuestSendRef = useRef<{ mx: number; my: number; aim: number; t: number; actionsLen: number }>({ mx: 0, my: 0, aim: 0, t: 0, actionsLen: 0 });
  const lastHostWriteRef = useRef(0);
  const lastLobbyJsonRef = useRef('');
  const myLobbyRef = useRef(myLobby);
  const lastMatchRef = useRef<{ hero: HeroKind; opts: MatchOpts } | null>(null);
  const seqByGuestRef = useRef<Record<string, number>>({});
  const waitTimerRef = useRef<number | null>(null);
  const actionQueueRef = useRef<MpAction[]>([]);
  const actionSeqRef = useRef(0);
  const lastActionSeqRef = useRef(0);
  const lastSyncOkRef = useRef(0);

  useEffect(() => { mutedRef.current = muted; }, [muted]);
  /* เก็บประวัติหน้าสำหรับปุ่มย้อนกลับ: ทุกครั้งที่เปลี่ยนหน้า จำหน้าก่อนหน้าไว้
     (เปลี่ยนแท็บ/พับจอ/หมุนจอ/โหลดช้า ห้ามรีเซ็ตกลับเมนูแรก — effect นี้ไม่ setScreen เอง) */
  useEffect(() => {
    if (suppressNavPushRef.current) { suppressNavPushRef.current = false; lastScreenRef.current = screen; return; }
    if (lastScreenRef.current !== screen) {
      navStackRef.current.push(lastScreenRef.current);
      if (navStackRef.current.length > 12) navStackRef.current.shift();
      lastScreenRef.current = screen;
      try { window.history.pushState({ s: screen }, ''); } catch { /* noop */ }
    }
  }, [screen]);
  /* ปุ่ม Back ของมือถือ/เบราว์เซอร์: กลับไปหน้าก่อนหน้า 1 ขั้นเท่านั้น */
  useEffect(() => {
    const onPop = () => {
      const cur = lastScreenRef.current;
      /* ปุ่ม Back เบราว์เซอร์/มือถือ: หน้าย่อย -> เลือกโหมด -> เมนูหลัก
         ที่ title/game ให้อยู่หน้าเดิมและดัน state กลับ ไม่หลุดจากเกม */
      let target = cur;
      if (cur === 'lobby') target = 'menu';
      else if (cur === 'menu') target = 'title';
      if (target !== cur) {
        suppressNavPushRef.current = true;
        lastScreenRef.current = target;
        setScreen(target as 'title' | 'menu' | 'lobby' | 'game');
      }
      try { window.history.pushState({ s: lastScreenRef.current }, ''); } catch { /* noop */ }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  /* touch controls appear only on coarse-pointer (touch) devices,
     never covering the PC layout */
  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    const update = () => { setIsTouch(mq.matches || 'ontouchstart' in window); setIsCoarse(mq.matches); };
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);
  /* Orientation: layout only — portrait/landscape never shows a
     rotate prompt. */
  useEffect(() => {
    const update = () => {
      const portrait = window.innerHeight >= window.innerWidth;
      const coarse = window.matchMedia('(pointer: coarse)').matches;
      setIsPortrait(portrait);
      setIsMobile(window.innerWidth <= 820);
      setIsLandscapePhone(!portrait && coarse && window.innerWidth <= 950 && window.innerWidth >= 320);
      rotateBlockedRef.current = false;
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => { window.removeEventListener('resize', update); window.removeEventListener('orientationchange', update); };
  }, [screen]);
  useEffect(() => {
    const onFs = () => setIsFs(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);
  /* Lock the page while playing: no pull-to-refresh, pinch zoom or
     double-tap zoom. Scrollable in-game panels opt out via .allow-scroll
     so shop / scoreboard / training lists still scroll with one finger. */
  useEffect(() => {
    if (screen !== 'game') return;
    const onTouchMove = (e: TouchEvent) => {
      if ((e.target as HTMLElement | null)?.closest?.('.allow-scroll')) return;
      if (e.cancelable) e.preventDefault();
    };
    const onDbl = (e: Event) => { if (e.cancelable) e.preventDefault(); };
    const onGesture = (e: Event) => { if (e.cancelable) e.preventDefault(); };
    document.addEventListener('touchmove', onTouchMove, { passive: false });
    document.addEventListener('dblclick', onDbl, { passive: false });
    document.addEventListener('gesturestart', onGesture, { passive: false });
    return () => {
      document.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('dblclick', onDbl);
      document.removeEventListener('gesturestart', onGesture);
    };
  }, [screen]);
  /* Esc also disarms a tap-armed skill on touch */
  useEffect(() => {
    if (aimArmed < 0) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setAimArmedBoth(-1); const g = gameRef.current; if (g) { g.aimActive = false; g.aimSlot = -1; } } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aimArmed]);
  useEffect(() => { document.title = 'Sketch Legends'; }, []);
  /* ระดับความเก่งบอทเป็นค่าในหน่วยความจำของรอบนี้เท่านั้น (in-memory):
     ไม่โหลด/ไม่บันทึกผ่าน backend ตอนเปิดหน้า เมนูหลักจึงแสดงทันที
     โดยไม่มี request ใดๆ และใช้ได้บน static hosting ทุกเจ้า */
  const selectDifficulty = useCallback((d: Difficulty) => {
    setDifficulty(d);
  }, []);
  /* โฮสต์เปลี่ยนระดับบอทในห้อง: อัปเดตค่าที่จำไว้ + setup ของห้อง
     (แขกเห็นค่าของโฮสต์ และเริ่มเกมด้วยค่านั้น) */
  const setRoomDifficulty = useCallback(async (d: Difficulty) => {
    setDifficulty(d);
    const mp = mpRef.current;
    if (mp.role === 'host' && mp.roomValue?.setup) {
      const value: RoomValue = { ...mp.roomValue, setup: { ...mp.roomValue.setup, difficulty: d }, t: Date.now(), heartbeat: Date.now() };
      mpRef.current = { ...mp, roomValue: value };
      publishRoom(value);
    }
  }, []);
  /* โฮสต์เปลี่ยนโหมด/แมพในล็อบบี้ (5v5/3v3/1v1): โฮสต์เป็นต้นฉบับเดียว
     เขียน setup.mode ลงห้อง แขกอ่านแล้วสลับแมพตามใน tick ล็อบบี้
     เพดานผู้เล่น = 2/6/10 ตามโหมด — ลดโหมดจนผู้เล่นล้นช่องไม่ได้ */
  const setRoomMode = useCallback(async (m: GameMode) => {
    const mp = mpRef.current;
    if (mp.role !== 'host' || !mp.roomValue?.setup) return;
    const ts = MODE_TEAM_SIZE[m];
    const players = lobbyRef.current.players;
    if (players.length > ts * 2 || players.some(p => p.slot >= ts)) {
      setMpStatus(`เปลี่ยนเป็น ${m} ไม่ได้ ผู้เล่นในห้องเกินช่องของโหมดนี้ (${players.length}/${ts * 2} คน) ให้เพื่อนออกห้องหรือย้ายช่องก่อน`);
      return;
    }
    selectGameMode(m);
    const resize = (arr: HeroKind[], slots: SlotDef[]) => {
      const next = arr.slice(0, ts);
      while (next.length < ts) next.push(slots[next.length]?.kind ?? 'sword');
      return next;
    };
    const setup: RoomSetup = {
      ...mp.roomValue.setup, mode: m,
      mine: resize(mp.roomValue.setup.mine, BLUE_SLOTS),
      foe: resize(mp.roomValue.setup.foe, RED_SLOTS),
      playerSlot: clamp(mp.roomValue.setup.playerSlot, 0, ts - 1),
    };
    const value: RoomValue = { ...mp.roomValue, setup, t: Date.now(), heartbeat: Date.now() };
    mpRef.current = { ...mp, roomValue: value };
    lobbyRef.current = { players: lobbyRef.current.players, setup };
    setMpStatus(`โฮสต์เปลี่ยนโหมดห้องเป็น ${m} · ${MODE_INFO[m].mapName} (สูงสุด ${ts * 2} คน ช่องว่างบอทเติม)`);
    publishRoom(value);
  }, [selectGameMode]);
  /* โฮสต์หลุด/ปิดห้องกลางเกม (ฝั่งแขก): popup ชัดเจนพากลับเมนูหลัก */
  const [hostGone, setHostGone] = useState(false);
  /* Heartbeat single-channel: last time a valid host snap (pong) arrived.
     Reset on every snap; disconnect only after 8s of silence. */
  const lastHostAliveRef = useRef(0);
  /* ไม่มี effect โหลดค่าตั้งค่าจาก backend ตอนเปิดหน้าอีกต่อไป:
     first paint = เมนูหลักทันที ไม่เชื่อมต่อเซิร์ฟเวอร์ตอน load */
  /* refresh arrow-button enabled state when the training panel opens */
  useEffect(() => {
    if (screen !== 'game' || !training || !trainPanelOpen) return;
    const t = window.setTimeout(updateTrainScrollState, 60);
    return () => window.clearTimeout(t);
  }, [screen, training, trainPanelOpen, updateTrainScrollState]);

  /* Title screen backdrop: a live demo match on the real isometric map,
     camera drifting slowly along the mid lane past the crystal towers */
  useEffect(() => {
    if (screen !== 'title') return;
    let demo = createGame('sword', undefined, false, { mode: gameMode });
    demo.camLocked = false;
    const input: Input = { keys: new Set(), joyX: 0, joyY: 0, mouseSX: 0, mouseSY: 0, hasMouse: false };
    let raf = 0; let last = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = clamp((now - last) / 1000, 0, 0.05); last = now;
      const canvas = titleCanvasRef.current;
      if (!canvas || !canvas.parentElement) return;
      const w = canvas.parentElement.clientWidth, h = canvas.parentElement.clientHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const lw = Math.round(w * dpr), lh = Math.round(h * dpr);
      if (canvas.width !== lw || canvas.height !== lh) {
        canvas.width = lw; canvas.height = lh;
        canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      }
      if (demo.over) { demo = createGame('sword', undefined, false, { mode: gameMode }); demo.camLocked = false; }
      demo.viewW = w; demo.viewH = h;
      demo.zoom = clamp(Math.min(w / 1500, h / 850), 0.3, 0.72);
      const f = 0.5 + 0.5 * Math.sin(now / 11000);
      const [cx, cy] = lanePointAt(0, LANE_LEN[0] * (0.14 + 0.72 * f));
      demo.camX = cx; demo.camY = cy;
      /* The demo backdrop is decoration only: if canvas/demo ever fails
         in some host environment, the DOM menu above it must stay up. */
      try {
        updateGame(demo, dt, input);
        demo.events.splice(0);
        demo.camX = cx; demo.camY = cy;
        const ctx = canvas.getContext('2d')!;
        ctx.setTransform(lw / w, 0, 0, lh / h, 0, 0);
        ctx.imageSmoothingEnabled = true;
        drawGameSketch(ctx, demo, w, h, now / 1000);
      } catch { cancelAnimationFrame(raf); }
    };
    raf = requestAnimationFrame(loop);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') { audioRef.current.unlock(); setScreen('menu'); }
    };
    window.addEventListener('keydown', onKey);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey); };
  }, [screen, gameMode]);

  const startGame = useCallback((hero: HeroKind, guestHero?: HeroKind, guestIsPlayer = false, opts: MatchOpts = {}) => {
    audioRef.current.unlock();
    requestLandscapeFullscreen();
    /* BUGFIX: wipe every trace of the previous match before starting —
       heroes, projectiles, effects, input and camera all reset, so a
       replay or menu return can never carry a second controlled hero */
    gameRef.current = null;
    inputRef.current.keys.clear();
    inputRef.current.joyX = 0; inputRef.current.joyY = 0;
    inputRef.current.hasMouse = false;
    joyRef.current = null;
    dragRef.current = { x: 0, y: 0, moved: false, active: false };
    actionQueueRef.current = [];
    gameRef.current = createGame(hero, guestHero, guestIsPlayer, opts);
    gameRef.current.netPending = []; gameRef.current.guestAck = {};
    lastMatchRef.current = { hero, opts };
    seqByGuestRef.current = {};
    setPlayerTeam(gameRef.current.playerTeam);
    setHeroChoice(gameRef.current.heroKind);
    actionQueueRef.current = [];
    lastActionSeqRef.current = 0;
    lastSyncOkRef.current = Date.now();
    lastHostAliveRef.current = Date.now();
    savedRef.current = false;
    inputRef.current.keys.clear();
    inputRef.current.hasMouse = false;
    setShopOpen(false);
    setBoardOpen(false);
    setHud(null);
    setTraining(false);
    setScreen('game');
  }, []);

  const startTraining = useCallback((hero: HeroKind) => {
    audioRef.current.unlock();
    requestLandscapeFullscreen();
    closeSocket();
    mpRef.current = { role: 'bot', code: '', roomId: '', inputId: '' };
    setMpConn('');
    gameRef.current = null;
    inputRef.current.keys.clear();
    inputRef.current.joyX = 0; inputRef.current.joyY = 0;
    inputRef.current.hasMouse = false;
    joyRef.current = null;
    rightDragRef.current = null;
    dragRef.current = { x: 0, y: 0, moved: false, active: false };
    actionQueueRef.current = [];
    const cfg = defaultTrain();
    setTrainCfg(cfg);
    const g = createTrainingGame(hero);
    g.train = { ...cfg };
    gameRef.current = g;
    setHeroChoice(hero);
    setPlayerTeam('blue');
    savedRef.current = true; /* training never writes a match record */
    setShopOpen(false);
    setBoardOpen(false);
    setHud(null);
    setTrainPanelOpen(!window.matchMedia('(pointer: coarse)').matches);
    setTraining(true);
    setScreen('game');
  }, []);

  /* training panel helpers — all no-ops outside training */
  const updateTrain = useCallback((patch: Partial<TrainState>) => {
    setTrainCfg(prev => {
      const next = { ...prev, ...patch };
      const g = gameRef.current;
      if (g?.training && g.train) Object.assign(g.train, patch);
      return next;
    });
  }, []);
  const trainAction = useCallback((fn: (g: G, p: Unit) => void) => {
    const g = gameRef.current;
    if (!g?.training) return;
    fn(g, playerOf(g));
  }, []);

  /* ===== custom draft helpers =====
     Click a slot to select it, then click a hero card to fill it.
     Clicking a hero with no slot selected sets the player's own hero. */
  const pickHeroForDraft = useCallback((kind: HeroKind) => {
    audioRef.current.unlock();
    if (draftSel) {
      const setter = draftSel.side === 'mine' ? setDraftMine : setDraftFoe;
      setter(prev => prev.map((k, i) => (i === draftSel.idx ? kind : k)));
      setDraftLocks(prev => ({ ...prev, [draftSel.side]: prev[draftSel.side].map((l, i) => (i === draftSel.idx ? true : l)) }));
      if (draftSel.side === 'mine' && draftSel.idx === playerSlot) setHeroChoice(kind);
      setDraftMsg(`${draftSel.side === 'mine' ? 'ทีมเรา' : 'ทีมตรงข้าม'} ช่อง ${draftSel.idx + 1} = ${HERO_INFO[kind].name}`);
      /* advance to the next empty slot so filling 10 slots is fast */
      const mine = draftSel.side === 'mine' ? draftMine : draftFoe;
      const nextEmpty = mine.findIndex((k, i) => k === null && i !== draftSel.idx);
      if (nextEmpty >= 0) setDraftSel({ side: draftSel.side, idx: nextEmpty });
      else if (draftSel.side === 'mine' && draftFoe.some(k => k === null)) {
        setDraftSel({ side: 'foe', idx: draftFoe.findIndex(k => k === null) });
      } else setDraftSel(null);
    } else {
      setHeroChoice(kind);
      setDraftMine(prev => prev.map((k, i) => (i === playerSlot ? kind : k)));
      setDraftLocks(prev => ({ ...prev, mine: prev.mine.map((l, i) => (i === playerSlot ? true : l)) }));
      setDraftMsg(`ตัวของคุณ = ${HERO_INFO[kind].name} (ช่อง ${playerSlot + 1})`);
    }
  }, [draftSel, draftMine, draftFoe, playerSlot]);
  const randomFillDraft = useCallback(() => {
    /* one press = a fresh unique 5v5 (no hero on both teams); slots the
       player locked by hand keep their hero, only free slots re-randomise,
       so pressing again re-randomises the whole game except locked slots */
    const kinds = Object.keys(HERO_INFO) as HeroKind[];
    const lockedHeroes = new Set<HeroKind>();
    draftMine.forEach((k, i) => { if (draftLocks.mine[i] && k) lockedHeroes.add(k); });
    draftFoe.forEach((k, i) => { if (draftLocks.foe[i] && k) lockedHeroes.add(k); });
    const pool = kinds.filter(k => !lockedHeroes.has(k)).sort(() => Math.random() - 0.5);
    const mine = draftMine.map((k, i) => (draftLocks.mine[i] && k ? k : (pool.shift() ?? k ?? kinds[0])));
    const foe = draftFoe.map((k, i) => (draftLocks.foe[i] && k ? k : (pool.shift() ?? k ?? kinds[1])));
    setDraftMine(mine); setDraftFoe(foe);
    setHeroChoice(mine[playerSlot]);
    setDraftSel(null);
    setDraftMsg(lockedHeroes.size > 0
      ? `สุ่มดราฟแล้ว (คงตัวที่ล็อกไว้ ${lockedHeroes.size} ตัว ที่เหลือสุ่มใหม่ ไม่ซ้ำกัน)`
      : `สุ่มดราฟครบทั้ง 2 ทีม ทีมละ ${MODE_TEAM_SIZE[gameMode]} ตัว ไม่ซ้ำกัน`);
  }, [draftMine, draftFoe, draftLocks, playerSlot, gameMode]);
  const clearDraft = useCallback(() => {
    const ts = MODE_TEAM_SIZE[gameMode];
    setDraftMine(Array.from({ length: ts }, () => null));
    setDraftFoe(Array.from({ length: ts }, () => null));
    setDraftLocks({ mine: Array.from({ length: ts }, () => false), foe: Array.from({ length: ts }, () => false) });
    setDraftSel({ side: 'mine', idx: clamp(playerSlot, 0, ts - 1) });
    setDraftMsg('ล้างดราฟต์แล้ว คลิกช่องแล้วเลือกฮีโร่ด้านล่าง หรือกดสุ่มดราฟ');
  }, [playerSlot, gameMode]);
  /* never start with an empty slot: fill gaps randomly and say so */
  const filledDraft = useCallback((): { mine: HeroKind[]; foe: HeroKind[] } => {
    const kinds = Object.keys(HERO_INFO) as HeroKind[];
    const used = new Set<HeroKind>([...draftMine, ...draftFoe].filter((k): k is HeroKind => !!k));
    const pool = kinds.filter(k => !used.has(k)).sort(() => Math.random() - 0.5);
    const rnd = () => pool.shift() ?? kinds[Math.floor(Math.random() * kinds.length)];
    const ts = MODE_TEAM_SIZE[gameMode];
    const mine = draftMine.slice(0, ts).map(k => k ?? rnd());
    const foe = draftFoe.slice(0, ts).map(k => k ?? rnd());
    if (draftMine.slice(0, ts).some(k => !k) || draftFoe.slice(0, ts).some(k => !k)) {
      setDraftMine(mine); setDraftFoe(foe);
      setDraftMsg('มีช่องว่าง เติมฮีโร่สุ่มให้ครบก่อนเริ่มเกมแล้ว');
    }
    setHeroChoice(mine[clamp(playerSlot, 0, ts - 1)]);
    return { mine, foe };
  }, [draftMine, draftFoe, playerSlot, gameMode]);

  const updateMyLobby = useCallback((patch: Partial<{ team: 'blue' | 'red'; slot: number; ready: boolean }>) => {
    setMyLobby(prev => {
      const next = { ...prev, ...patch };
      myLobbyRef.current = next;
      mpRef.current = { ...mpRef.current, team: next.team, slot: next.slot, ready: next.ready };
      return next;
    });
  }, []);
  /* ===== ย้ายทีมโดยตรงในล็อบบี้ (ทุกคนกดได้เอง ไม่ต้องรอโฮสต์อนุมัติ) =====
     1 คลิก = ย้ายทันที: อัปเดตทีม/สล็อตตามรหัสผู้เล่น (key = 'host' หรือ
     identity ของเครื่องนั้น) ใน selfLockedRef + รายชื่อล็อบบี้ทันที แล้ว
     Guest ส่งทีมใหม่ให้ Host ทันที ส่วน Host เผยแพร่ผ่านรอบ tick
     ล็อบบี้ถัดไป — การซิงก์รอบถัดไปจึงอ่านทีมล่าสุดที่ผู้เล่นเลือกไว้
     ไม่มีการดึงกลับไปทีมเดิม ไม่มีคูลดาวน์ ย้ายในล็อบบี้ได้กี่ครั้งก็ได้ */
  const applyLobbyMove = useCallback((team: 'blue' | 'red', slot: number) => {
    const mp = mpRef.current;
    const myKey = mp.role === 'host' ? 'host' : identityRef.current;
    selfLockedRef.current = { team, slot };
    if (mp.role === 'host') lockedAssignmentsRef.current.set('host', { team, slot });
    setPendingSwap(null); setSwapAwaitingBoth(false);
    updateMyLobby({ team, slot });
    mpRef.current = { ...mpRef.current, team, slot };
    const players = lobbyRef.current.players;
    const me = players.find(p => p.key === myKey);
    const nextPlayers = me
      ? players.map(p => (p.key === myKey ? { ...p, team, slot } : p))
      : [...players, { key: myKey, name: mp.name || 'ผู้เล่น', team, slot, hero: mp.hero ?? heroChoice, ready: myLobbyRef.current.ready, isHost: mp.role === 'host', t: Date.now() }];
    lobbyRef.current = { players: nextPlayers, setup: lobbyRef.current.setup };
    lastLobbyJsonRef.current = JSON.stringify(nextPlayers);
    setLobbyPlayers(nextPlayers);
    setMpStatus(`ย้ายไปทีม${sideLabel(team)}แล้ว`);
    if (mp.role === 'guest' && mp.inputId) {
      const value = {
        code: mp.code, name: mp.name, team, slot, hero: mp.hero ?? heroChoice,
        ready: myLobbyRef.current.ready, status: 'lobby',
        mx: 0, my: 0, aim: Math.PI, actions: [], t: Date.now(),
        identity: identityRef.current, created: mp.roomValue?.created ?? Date.now(),
      };
      sendInput(value);
    }
  }, [updateMyLobby, heroChoice]);
  /* ย้ายไปช่องที่ระบุ (คลิกช่องว่าง): ช่องมีคนแล้วไม่ย้าย ทีมปลายทางเต็มไม่ย้าย */
  const switchToSlot = useCallback((team: 'blue' | 'red', slot: number) => {
    const cur = selfLockedRef.current ?? { team: myLobbyRef.current.team, slot: myLobbyRef.current.slot };
    if (cur.team === team && cur.slot === slot) { setMpStatus(`คุณอยู่ฝั่ง${sideLabel(team)} ช่อง ${slot + 1} แล้ว`); return; }
    const teamSize = MODE_TEAM_SIZE[lobbyRef.current.setup?.mode ?? gameMode];
    const players = lobbyRef.current.players;
    const myKey = mpRef.current.role === 'host' ? 'host' : identityRef.current;
    if (players.some(p => p.team === team && p.slot === slot && p.key !== myKey)) { setMpStatus('ช่องนี้มีคนอยู่แล้ว'); return; }
    if (team !== cur.team && players.filter(p => p.team === team && p.key !== myKey).length >= teamSize) { setMpStatus('ทีมนี้เต็มแล้ว'); return; }
    applyLobbyMove(team, slot);
  }, [applyLobbyMove, gameMode]);
  /* ย้ายทีม (ปุ่มย้ายทีมของตัวเอง): หาสล็อตว่างในอีกทีมให้อัตโนมัติ
     อีกทีมเต็ม = แจ้ง "ทีมนี้เต็มแล้ว" ไม่ย้าย ปุ่มยังอยู่ กดใหม่ได้ */
  const switchTeam = useCallback(() => {
    const cur = selfLockedRef.current ?? { team: myLobbyRef.current.team, slot: myLobbyRef.current.slot };
    const toTeam: 'blue' | 'red' = cur.team === 'blue' ? 'red' : 'blue';
    const teamSize = MODE_TEAM_SIZE[lobbyRef.current.setup?.mode ?? gameMode];
    const players = lobbyRef.current.players;
    const myKey = mpRef.current.role === 'host' ? 'host' : identityRef.current;
    const taken = new Set(players.filter(p => p.team === toTeam && p.key !== myKey).map(p => p.slot));
    if (taken.size >= teamSize) { setMpStatus('ทีมนี้เต็มแล้ว'); return; }
    const slot = [2, 0, 1, 3, 4].filter(s => s < teamSize).find(s => !taken.has(s)) ?? 0;
    applyLobbyMove(toTeam, slot);
  }, [applyLobbyMove, gameMode]);
  /* ===== team swap (lobby only, problem 1) =====
     Clicking an empty slot only FILES a request (pendingSwap). A guest's
     team/slot changes only when the host approves that exact request; the
     host's own swap changes only when the host presses confirm. Sync
     payloads never swap anyone on their own. */
  const requestSwapSlot = useCallback((team: 'blue' | 'red', slot: number) => {
    const locked = selfLockedRef.current;
    if (locked && locked.team === team && locked.slot === slot) return;
    setPendingSwap({ team, slot });
    setSwapAwaitingBoth(false);
    setMpStatus(`ขอสลับไปฝั่ง${sideLabel(team)} ช่อง ${slot + 1} — ${mpRef.current.role === 'host' ? 'กดยืนยันเพื่อสลับ (โฮสต์ยืนยันเอง)' : 'รอโฮสต์กดอนุมัติก่อนถึงจะสลับจริง'}`);
  }, []);
  const cancelPendingSwap = useCallback(() => {
    setPendingSwap(null);
    setSwapAwaitingBoth(false);
    setMpStatus('ยกเลิกคำขอสลับทีมแล้ว');
  }, []);
  const confirmPendingSwap = useCallback(async () => {
    const req = pendingSwapRef.current;
    const mp = mpRef.current;
    if (!req) return;
    if (mp.role === 'host') {
      /* host confirms its own swap: two-step confirm, then lock it */
      lockedAssignmentsRef.current.set('host', { team: req.team, slot: req.slot });
      selfLockedRef.current = { team: req.team, slot: req.slot };
      updateMyLobby({ team: req.team, slot: req.slot });
      mpRef.current = { ...mpRef.current, team: req.team, slot: req.slot };
      setPendingSwap(null);
      setMpStatus(`สลับไปฝั่ง${sideLabel(req.team)} ช่อง ${req.slot + 1} แล้ว (โฮสต์ยืนยัน)`);
      return;
    }
    if (mp.role !== 'guest' || !mp.inputId) return;
    /* guest: file the request in its own input record; the host approves
       it in the lobby. The guest's locked assignment does NOT change yet. */
    setSwapAwaitingBoth(true);
    try {
      const locked = selfLockedRef.current ?? { team: mp.team ?? 'red', slot: mp.slot ?? 2 };
      if (!socketRef.current?.connected) throw new Error('offline');
      sendInput({
          code: mp.code, name: mp.name, team: locked.team, slot: locked.slot,
          hero: mp.hero ?? heroChoice, ready: myLobbyRef.current.ready, status: 'lobby',
          mx: 0, my: 0, aim: Math.PI, actions: [], t: Date.now(),
          identity: identityRef.current, swapRequest: { team: req.team, slot: req.slot },
          created: mp.roomValue?.created ?? Date.now(),
      });
      setMpStatus(`ส่งคำขอสลับไปฝั่ง${sideLabel(req.team)} ช่อง ${req.slot + 1} แล้ว รอโฮสต์อนุมัติ...`);
    } catch {
      setSwapAwaitingBoth(false);
      setMpStatus('ส่งคำขอสลับทีมไม่สำเร็จ ลองอีกครั้ง');
    }
  }, [updateMyLobby, heroChoice]);
  const approveSwap = useCallback(async (req: SwapRequest) => {
    const mp = mpRef.current;
    if (mp.role !== 'host' || !mp.roomValue) return;
    /* the requested slot must still be free (or be the requester's own) */
    const taken = new Set(lobbyRef.current.players.map(p => `${p.team}:${p.slot}`));
    taken.delete(`${req.fromTeam}:${req.fromSlot}`);
    if (taken.has(`${req.toTeam}:${req.toSlot}`)) {
      setMpStatus(`ช่องที่ ${req.name} ขอสลับไปมีคนอยู่แล้ว อนุมัติไม่ได้`);
      return;
    }
    lockedAssignmentsRef.current.set(req.key, { team: req.toTeam, slot: req.toSlot });
    setSwapRequestsBoth(swapRequestsRef.current.filter(r => r.key !== req.key));
    const players = lobbyRef.current.players.map(p =>
      p.key === req.key ? { ...p, team: req.toTeam, slot: req.toSlot } : p);
    lobbyRef.current = { players, setup: mp.roomValue.setup };
    setLobbyPlayers(players);
    lastLobbyJsonRef.current = JSON.stringify(players);
    const value: RoomValue = { ...mp.roomValue, status: 'lobby', players, t: Date.now(), heartbeat: Date.now() };
    mpRef.current = { ...mpRef.current, roomValue: value };
    publishRoom(value);
    setMpStatus(`อนุมัติสลับทีมให้ ${req.name} ไปฝั่ง${sideLabel(req.toTeam)} ช่อง ${req.toSlot + 1} แล้ว`);
  }, []);
  const rejectSwap = useCallback(async (req: SwapRequest) => {
    /* host clears the guest's request in that guest's input record */
    setSwapRequestsBoth(swapRequestsRef.current.filter(r => r.key !== req.key));
    const rec = guestRecsRef.current.get(req.key);
    if (rec) delete rec.value.swapRequest;
    setMpStatus(`ปฏิเสธคำขอสลับทีมของ ${req.name} แล้ว`);
  }, [heroChoice]);

  const myDisplayName = useCallback(() =>
    playerName.trim().slice(0, 18) || 'นักวาด', [playerName]);

  const stopWaiting = useCallback(() => {
    if (waitTimerRef.current !== null) { window.clearInterval(waitTimerRef.current); waitTimerRef.current = null; }
    setWaiting(false);
  }, []);

  const createRoom = useCallback(async () => {
    if (waiting) return;
    audioRef.current.unlock();
    const draft = filledDraft();
    const name = myDisplayName();
    const setup: RoomSetup = { difficulty, hostSide: playerSide, mine: draft.mine, foe: draft.foe, playerSlot, mode: gameMode };
    setWaiting(true);
    setMpStatus('กำลังสร้างห้อง...');
    try {
      const socket = socketRef.current;
      if (!socket) throw new Error('no socket');
      closeSocket();
      await connectSocket(socket);
      /* โฮสต์สุ่มรหัสห้องฝั่ง client เอง: createRoom -> roomCreated */
      const created = await request<{ code: string }>(socket,
        () => socket.emit('createRoom', { name, hero: draft.mine[playerSlot], token: SESSION_TOKEN, key: 'host' }),
        'roomCreated');
      const code = created.code;
      /* lock the host's own team/slot exactly once, for this whole room */
      identityRef.current = 'host';
      lockedAssignmentsRef.current.clear();
      lockedAssignmentsRef.current.set('host', { team: playerSide, slot: playerSlot });
      selfLockedRef.current = { team: playerSide, slot: playerSlot };
      setPendingSwap(null); setSwapAwaitingBoth(false); setSwapRequestsBoth([]);
      const hostPlayer: LobbyPlayer = {
        key: 'host', name, team: playerSide, slot: playerSlot,
        hero: draft.mine[playerSlot], ready: false, isHost: true, t: Date.now(),
      };
      const value: RoomValue = {
        code, hostHero: hostPlayer.hero, hostName: name, setup,
        status: 'lobby', players: [hostPlayer], snapshot: null,
        t: Date.now(), created: Date.now(), heartbeat: Date.now(),
      };
      /* ack ยืนยันว่าเซิร์ฟเวอร์เป็น server.js ตัวใหม่ที่ส่งต่อข้อมูลได้ */
      await socket.timeout(8000).emitWithAck('roomState', value).catch(() => { throw new Error('old server'); });
      mpRef.current = {
        role: 'host', code, roomId: code, inputId: '', hostHero: hostPlayer.hero,
        name, team: playerSide, slot: playerSlot, hero: hostPlayer.hero, ready: false, roomValue: value,
      };
      lobbyRef.current = { players: [hostPlayer], setup };
      setLobbyPlayers([hostPlayer]);
      updateMyLobby({ team: playerSide, slot: playerSlot, ready: false });
      setHostCode(code);
      setCopiedMsg('');
      setWaiting(false);
      setMpStatus('');
      setScreen('lobby');
    } catch (e) {
      setWaiting(false);
      /* สร้างห้องไม่สำเร็จ: ค้างอยู่หน้าเดิม ห้ามเด้งกลับเมนูแรกเงียบๆ
         แยกข้อความหมดเวลารอ/เชื่อมต่อไม่ได้ ออกจากรหัสชนซ้ำ */
      closeSocket();
      setMpStatus(e instanceof Error && e.message === 'old server'
        ? 'สร้างห้องไม่สำเร็จ ลองอีกครั้ง'
        : isConnTimeout(e)
          ? 'สร้างห้องไม่สำเร็จ หมดเวลารอ ลองอีกครั้ง หรือเล่นโหมดบอทได้เลย'
          : 'สร้างห้องไม่สำเร็จ เชื่อมต่อระบบห้องไม่ได้ตอนนี้ ลองอีกครั้งหรือเล่นโหมดบอทได้เลย');
    }
  }, [waiting, filledDraft, difficulty, playerSide, playerSlot, myDisplayName, updateMyLobby, gameMode]);

  const joinRoom = useCallback(async () => {
    if (waiting) return;
    /* normalize ก่อนค้นหาเสมอ: ตัดช่องว่าง/ขีดกลาง และคำนำหน้า
       sketch-legends- ที่เพื่อนอาจวางมาทั้งก้อน เหลือตัวเลขล้วน */
    const code = normalizeRoomCode(roomCodeInput);
    if (!isValidRoomCode(code)) { setMpStatus('รหัสห้องไม่ถูกต้อง กรอกรหัสตัวเลข 4-6 หลักที่เพื่อนส่งมา (เช่น 1234)'); return; }
    audioRef.current.unlock();
    setWaiting(true);
    try {
      const socket = socketRef.current;
      if (!socket) throw new Error('no socket');
      closeSocket();
      setMpStatus('กำลังค้นหาโฮสต์ของห้องนี้...');
      await connectSocket(socket);
      if (!identityRef.current || identityRef.current === 'host') identityRef.current = `g-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      const myKey = identityRef.current;
      setMpStatus(`กำลังเข้าห้อง ${code}...`);
      /* joinRoom -> เซิร์ฟเวอร์ตอบ roomState ล่าสุดของห้อง หรือ errorMsg */
      const value = await request<RoomValue>(socket,
        () => socket.emit('joinRoom', { code, name: myDisplayName(), hero: heroChoice, key: myKey, token: SESSION_TOKEN }),
        'roomState');
      const room = { id: code, value: { ...value, heartbeat: Date.now() } };
      roomStateRef.current = room.value;
      if (room.value.status === 'playing') {
        setWaiting(false);
        setMpStatus('ห้องนี้เริ่มเกมไปแล้ว');
        closeSocket();
        return;
      }
      if (room.value.status === 'closed') {
        setWaiting(false);
        setMpStatus('ห้องนี้ปิดไปแล้ว โฮสต์ออกจากห้อง ให้เพื่อนสร้างห้องใหม่');
        closeSocket();
        return;
      }
      const players = room.value.players ?? [];
      const roomTs = MODE_TEAM_SIZE[room.value.setup?.mode ?? '5v5'];
      if (players.length >= roomTs * 2) {
        setWaiting(false);
        setMpStatus('ห้องเต็มแล้ว');
        closeSocket();
        return;
      }
      /* rejoin with the same identity = the same locked team/slot the
         host already holds for this key (room players are authoritative
         for a returning identity); reuse the old input record id too */
      const returning = players.find(p => p.key === myKey);
      /* first empty slot, preferring the side opposite the host — assigned
         ONCE here at join, then locked (selfLockedRef) until leaving */
      const hostSide = room.value.setup?.hostSide ?? 'blue';
      const taken = new Set(players.map(p => `${p.team}:${p.slot}`));
      let team: 'blue' | 'red' = returning ? returning.team : (hostSide === 'blue' ? 'red' : 'blue');
      let slot = returning ? returning.slot : ([2, 0, 1, 3, 4].filter(s2 => s2 < roomTs).find(s2 => !taken.has(`${team}:${s2}`)) ?? -1);
      if (!returning && slot < 0) {
        team = hostSide;
        slot = [2, 0, 1, 3, 4].filter(s2 => s2 < roomTs).find(s2 => !taken.has(`${team}:${s2}`)) ?? 0;
      }
      selfLockedRef.current = { team, slot };
      setPendingSwap(null); setSwapAwaitingBoth(false); setSwapRequestsBoth([]);
      const name = myDisplayName();
      const inputValue = {
        code, name, team, slot, hero: heroChoice, ready: false, status: 'lobby',
        mx: 0, my: 0, aim: Math.PI, actions: [], t: Date.now(), created: Date.now(), identity: myKey,
      };
      sendInput(inputValue);
      mpRef.current = {
        role: 'guest', code, roomId: room.id, inputId: myKey,
        guestHero: heroChoice, hostHero: room.value.hostHero as HeroKind,
        name, team, slot, hero: heroChoice, ready: false, roomValue: room.value,
      };
      /* เพิ่มเพื่อนเข้าห้องในฐานข้อมูลทันที (input ข้างบน) แล้วพาเข้า
         ล็อบบี้เดียวกัน: แสดงตัวเองในรายชื่อทันที ส่วนโฮสต์จะเห็นเพื่อน
         ทันทีที่ได้รับ event โดยไม่ต้องกดรีเฟรช */
      const guestPlayer: LobbyPlayer = {
        key: myKey, name, team, slot, hero: heroChoice, ready: false, t: Date.now(),
      };
      lobbyRef.current = { players: [...players, guestPlayer], setup: room.value.setup };
      setLobbyPlayers([...players, guestPlayer]);
      updateMyLobby({ team, slot, ready: false });
      setHostCode(code);
      setCopiedMsg('');
      setWaiting(false);
      setMpStatus('');
      setScreen('lobby');
    } catch (e) {
      setWaiting(false);
      closeSocket();
      setMpStatus(e instanceof ServerError ? e.message
        : isConnTimeout(e)
          ? 'เข้าร่วมห้องไม่สำเร็จ หมดเวลารอเซิร์ฟเวอร์ ลองอีกครั้ง'
          : 'เข้าร่วมห้องไม่สำเร็จ เชื่อมต่อระบบห้องไม่ได้ตอนนี้ ลองอีกครั้งหรือเล่นโหมดบอทได้เลย');
    }
  }, [waiting, roomCodeInput, heroChoice, myDisplayName, updateMyLobby]);

  /* host starts the match from the lobby roster: humans keep their
     team/slot/hero, every empty slot is filled by a bot from the draft */
  const startRoomGame = useCallback(async () => {
    const mp = mpRef.current;
    if (mp.role !== 'host' || !mp.roomValue?.setup) return;
    const setup = mp.roomValue.setup;
    if (setup.mode) { setActiveMap(setup.mode); setGameMode(setup.mode); }
    const players = lobbyRef.current.players.length ? lobbyRef.current.players : (mp.roomValue.players ?? []);
    const blueDraft = [...(setup.hostSide === 'blue' ? setup.mine : setup.foe)];
    const redDraft = [...(setup.hostSide === 'red' ? setup.mine : setup.foe)];
    for (const p of players) {
      if (p.team === 'blue') blueDraft[p.slot] = p.hero; else redDraft[p.slot] = p.hero;
    }
    const me = players.find(p => p.isHost) ?? players[0];
    const humans: HumanSlot[] = players.map(p => ({
      team: p.team, slot: p.slot, hero: p.hero, name: p.name, key: p.key, isHost: !!p.isHost,
    }));
    startGame(me.hero, undefined, false, {
      mode: setup.mode ?? gameMode, difficulty: setup.difficulty, blueDraft, redDraft, humans,
      localTeam: me.team, localSlot: me.slot, localKey: 'host',
    });
    const value: RoomValue = {
      ...mp.roomValue, status: 'playing', players, blueDraft, redDraft,
      snapshot: gameRef.current ? makeSnapshot(gameRef.current) : null, t: Date.now(),
    };
    mpRef.current = { ...mpRef.current, roomValue: value };
    setMpConn(`อยู่ในห้องกับเพื่อน บอทเติมช่องว่างให้ครบ ${setup.mode ?? gameMode}`);
    socketRef.current?.emit('startGame');
    publishRoom(value);
    if (value.snapshot) socketRef.current?.emit('snapshot', value.snapshot);
  }, [startGame]);

  /* guest builds the identical match when the host starts it */
  const startGuestRoomGame = useCallback((value: RoomValue) => {
    const mp = mpRef.current;
    const players = value.players ?? [];
    const me = players.find(p => p.key === identityRef.current || p.key === mp.inputId);
    if (!me || !value.setup) {
      setMpStatus('โฮสต์เริ่มเกมแล้วแต่ไม่พบช่องของคุณในห้อง (ห้องอาจเต็ม) ลองเข้าร่วมใหม่รอบหน้า');
      return;
    }
    const setup = value.setup;
    if (setup.mode) { setActiveMap(setup.mode); setGameMode(setup.mode); }
    const roomTs = MODE_TEAM_SIZE[setup.mode ?? '5v5'];
    const blueDraft = value.blueDraft && value.blueDraft.length >= roomTs ? value.blueDraft.slice(0, roomTs)
      : [...(setup.hostSide === 'blue' ? setup.mine : setup.foe)];
    const redDraft = value.redDraft && value.redDraft.length >= roomTs ? value.redDraft.slice(0, roomTs)
      : [...(setup.hostSide === 'red' ? setup.mine : setup.foe)];
    const humans: HumanSlot[] = players.map(p => ({
      team: p.team, slot: p.slot, hero: p.hero, name: p.name, key: p.key, isHost: !!p.isHost,
    }));
    startGame(me.hero, undefined, false, {
      mode: setup.mode ?? '5v5', difficulty: setup.difficulty, blueDraft, redDraft, humans,
      localTeam: me.team, localSlot: me.slot, localKey: identityRef.current || mp.inputId,
    });
    selfLockedRef.current = { team: me.team, slot: me.slot };
    mpRef.current = { ...mpRef.current, roomValue: value, team: me.team, slot: me.slot, hero: me.hero };
    setMpConn('เชื่อมต่อกับโฮสต์แล้ว');
    if (gameRef.current && value.snapshot?.units) applySnapshot(gameRef.current, value.snapshot);
  }, [startGame]);

  const leaveRoom = useCallback((toMenu = true) => {
    const mp = mpRef.current;
    stopWaiting();
    /* เซิร์ฟเวอร์แจ้งต่อ: แขกออก = บอทคุมแทน, โฮสต์ออก = ปิดห้อง */
    if (mp.role !== 'bot') closeSocket();
    mpRef.current = { role: 'bot', code: '', roomId: '', inputId: '' };
    setHostGone(false);
    lobbyRef.current = { players: [] };
    /* leaving the room (or the room dissolving) releases the lock;
       identityRef itself stays for this session so a rejoin can reclaim
       the same team/slot via the room's player list. */
    lockedAssignmentsRef.current.clear();
    selfLockedRef.current = null;
    setPendingSwap(null); setSwapAwaitingBoth(false); setSwapRequestsBoth([]);
    lastLobbyJsonRef.current = '';
    setLobbyPlayers([]);
    setMpConn('');
    setRoomDraftMode(false);
    gameRef.current = null;
    setTraining(false);
    /* ออกจากห้องเท่านั้นถึงกลับเมนูแรก (หน้าเลือกโหมด) */
    if (toMenu) setScreen('title');
  }, [stopWaiting]);

  /* lobby sync: host is authoritative for the roster (reads every
     guest's latest input packet, resolves slot conflicts first-come,
     publishes players with 'roomState'); guests send their choice and
     react to 'roomState' as soon as it arrives. Events drive the sync;
     the interval is only a heartbeat. */
  useEffect(() => {
    if (screen !== 'lobby') return;
    let lastWrite = 0;
    /* beat = true: แขกส่งตัวเลือกของตัวเองให้โฮสต์ด้วย */
    const tick = (beat: boolean) => {
      const mp = mpRef.current;
      try {
        if (mp.role === 'host' && mp.roomValue) {
          const tickStart = performance.now();
          const recs = ([...guestRecsRef.current.values()] as {
            id: string;
            value: { code?: string; name?: string; team?: string; slot?: number; hero?: string; ready?: boolean; status?: string; t?: number; created?: number; identity?: string; swapRequest?: { team: 'blue' | 'red'; slot: number } };
          }[]).filter(r => normalizeRoomCode(r.value?.code) === normalizeRoomCode(mp.code) && r.value?.status === 'lobby'
            && r.value?.hero && r.value.hero in HERO_INFO
            && Date.now() - (r.value.t || 0) < 20000)
            .sort((a, b) => (a.value.created || 0) - (b.value.created || 0));
          const hostEntry: LobbyPlayer = {
            key: 'host', name: mp.name || 'โฮสต์', team: mp.team ?? 'blue',
            slot: mp.slot ?? 2, hero: mp.hero ?? heroChoice, ready: !!mp.ready, isHost: true, t: Date.now(),
          };
          const players: LobbyPlayer[] = [hostEntry];
          const taken = new Set([`${hostEntry.team}:${hostEntry.slot}`]);
          const requests: SwapRequest[] = [];
          for (const r of recs) {
            /* เพดานห้องตามโหมดที่โฮสต์เลือก: 1v1=2 · 3v3=6 · 5v5=10 คน */
            if (players.length >= MODE_TEAM_SIZE[mp.roomValue?.setup?.mode ?? '5v5'] * 2) break;
            /* locked assignment by stable identity: first sight locks the
               team/slot from the join payload; later syncs never rewrite it,
               never re-derive it from a list index, and never move the player
               to resolve a conflict — a duplicate slot is assigned a free one
               ONLY at this first sight, then locked. */
            const key = r.value.identity || r.id;
            const incomingTeam: 'blue' | 'red' = r.value.team === 'red' ? 'red' : 'blue';
            const incomingSlot = clamp(Math.round(r.value.slot ?? 2), 0, MODE_TEAM_SIZE[mp.roomValue?.setup?.mode ?? '5v5'] - 1);
            let locked = lockedAssignmentsRef.current.get(key);
            if (!locked) {
              let team = incomingTeam, slot = incomingSlot;
              if (taken.has(`${team}:${slot}`)) {
                const free = [2, 0, 1, 3, 4].filter(s2 => s2 < MODE_TEAM_SIZE[mp.roomValue?.setup?.mode ?? '5v5']).find(s2 => !taken.has(`${team}:${s2}`));
                if (free !== undefined) slot = free;
                else {
                  team = team === 'blue' ? 'red' : 'blue';
                  slot = [2, 0, 1, 3, 4].filter(s2 => s2 < MODE_TEAM_SIZE[mp.roomValue?.setup?.mode ?? '5v5']).find(s2 => !taken.has(`${team}:${s2}`)) ?? -1;
                  if (slot < 0) continue;
                }
              }
              locked = { team, slot };
              lockedAssignmentsRef.current.set(key, locked);
            } else if (incomingTeam !== locked.team || incomingSlot !== locked.slot) {
              /* ทีมล่าสุดที่ผู้เล่นเลือกชนะเสมอ: heartbeat ของ Guest เขียน
                 ทีม/สล็อตที่เลือกไว้ล่าสุดมาเสมอ (ไม่ใช่ค่าตอนเข้าห้อง)
                 Host จึงรับทีมใหม่นี้ ไม่ดึงกลับไปทีมเดิมเด็ดขาด —
                 ถ้าช่องที่ขอมีคนแล้ว ให้สล็อตว่างในทีมปลายทางแทน
                 ถ้าทีมปลายทางเต็ม (ไม่มีสล็อตว่าง) ให้คงทีมเดิมไว้ */
              const teamSize = MODE_TEAM_SIZE[mp.roomValue?.setup?.mode ?? '5v5'];
              const takenAll = new Set<string>([`${hostEntry.team}:${hostEntry.slot}`]);
              for (const [k2, v2] of lockedAssignmentsRef.current) if (k2 !== key) takenAll.add(`${v2.team}:${v2.slot}`);
              for (const p2 of players) if (p2.key !== key) takenAll.add(`${p2.team}:${p2.slot}`);
              takenAll.delete(`${locked.team}:${locked.slot}`);
              const team = incomingTeam;
              let slot = incomingSlot;
              if (takenAll.has(`${team}:${slot}`)) {
                slot = [2, 0, 1, 3, 4].filter(s2 => s2 < teamSize).find(s2 => !takenAll.has(`${team}:${s2}`)) ?? -1;
              }
              if (slot >= 0) {
                locked = { team, slot };
                lockedAssignmentsRef.current.set(key, locked);
              }
            }
            const team = locked.team, slot = locked.slot;
            taken.add(`${team}:${slot}`);
            if (r.value.swapRequest) {
              requests.push({ key, recordId: r.id, name: (r.value.name || 'ผู้เล่น').slice(0, 18), fromTeam: team, fromSlot: slot, toTeam: r.value.swapRequest.team, toSlot: r.value.swapRequest.slot });
            }
            players.push({
              key, name: (r.value.name || 'ผู้เล่น').slice(0, 18), team, slot,
              hero: r.value.hero as HeroKind, ready: !!r.value.ready, t: r.value.t,
            });
          }
          if (JSON.stringify(requests) !== JSON.stringify(swapRequestsRef.current)) setSwapRequestsBoth(requests);
          lobbyRef.current = { players, setup: mp.roomValue.setup };
          /* only re-render the roster when it actually changed */
          const lobbyJson = JSON.stringify(players);
          if (lobbyJson !== lastLobbyJsonRef.current) { lastLobbyJsonRef.current = lobbyJson; setLobbyPlayers(players); }
          const changed = JSON.stringify(players.map(p => [p.key, p.team, p.slot, p.hero, p.ready, p.name]))
            !== JSON.stringify((mp.roomValue.players ?? []).map(p => [p.key, p.team, p.slot, p.hero, p.ready, p.name]));
          /* heartbeat ทุก ~2.5 วิตราบที่ยังอยู่หน้าล็อบบี้รอเพื่อน (รวมตอน
             roster ไม่เปลี่ยน) — ห้องจึงไม่หมดอายุเพราะโฮสต์สลับหน้า/โหลดสั้นๆ */
          if (changed || Date.now() - lastWrite > 2500) {
            lastWrite = Date.now();
            const value: RoomValue = {
              ...mp.roomValue, status: 'lobby', players,
              hostHero: hostEntry.hero, hostName: hostEntry.name, t: Date.now(),
              heartbeat: Date.now(),
            };
            mpRef.current = { ...mpRef.current, roomValue: value };
            publishRoom(value);
          }
          setMpNetBucket(performance.now() - tickStart, false);
        } else if (mp.role === 'guest') {
          const tickStart = performance.now();
          /* heartbeat writes the LOCKED assignment + hero/ready only.
             Never a team/slot copied back from a sync payload. While a
             swap request is awaiting approval it is attached here; once
             the host approves, the guest accepts below and clears it. */
          const locked = selfLockedRef.current ?? { team: myLobbyRef.current.team, slot: myLobbyRef.current.slot };
          const pending = pendingSwapRef.current;
          if (beat) sendInput({
              code: mp.code, name: mp.name, team: locked.team, slot: locked.slot,
              hero: mp.hero ?? heroChoice, ready: myLobbyRef.current.ready, status: 'lobby',
              mx: 0, my: 0, aim: Math.PI, actions: [], t: Date.now(),
              identity: identityRef.current,
              ...(swapAwaitingRef.current && pending ? { swapRequest: { team: pending.team, slot: pending.slot } } : {}),
              created: mp.roomValue?.created ?? Date.now(),
          });
          const value = roomStateRef.current;
          if (!value) return;
          /* โฮสต์ heartbeat ขาดเกิน 60 วิ = ห้องหมดอายุแล้ว (ไม่ค้างหน้าโหลด) */
          if (value.status === 'lobby' && roomIsExpired(value)) {
            setMpStatus('รหัสห้องหมดอายุแล้ว สร้างห้องใหม่');
            leaveRoom(true);
            return;
          }
          /* โฮสต์เปลี่ยนโหมด/แมพในล็อบบี้: แขกสลับแมพตามทันที (setup คือต้นฉบับ) */
          if (value.setup?.mode && value.setup.mode !== lobbyRef.current.setup?.mode) {
            setActiveMap(value.setup.mode);
            setGameMode(value.setup.mode);
            const ts2 = MODE_TEAM_SIZE[value.setup.mode];
            if (myLobbyRef.current.slot >= ts2) updateMyLobby({ slot: ts2 - 1 });
            setMpStatus(`โฮสต์เปลี่ยนโหมดห้องเป็น ${value.setup.mode} · ${MODE_INFO[value.setup.mode].mapName}`);
          }
          mpRef.current = { ...mpRef.current, roomValue: value };
          if (value.status === 'playing') { startGuestRoomGame(value); return; }
          if (value.status === 'closed') {
            setMpStatus('โฮสต์ออกจากห้อง ห้องปิดแล้ว สร้างห้องใหม่หรือเข้าร่วมห้องอื่นได้เลย');
            leaveRoom(true);
            return;
          }
          let players = value.players ?? [];
          /* ห้ามซิงก์ดึงทีมกลับ: ทีม/สล็อตที่ตัวเองเลือกไว้ล่าสุด
             (selfLockedRef) ชนะรายชื่อเก่าในห้อง จนกว่า Host จะเผยแพร่
             ทีมใหม่นั้น — ถ้า Host แสดงว่าอยู่ทีมที่เลือกแล้ว ให้รับ
             สล็อตที่ Host จัดให้ (อาจเป็นสล็อตว่างอื่นในทีมเดียวกัน) */
          const myKey = identityRef.current;
          const myChoice = selfLockedRef.current;
          const meInRoom = myKey ? players.find(p => p.key === myKey) : undefined;
          /* คำขอสลับแบบเก่าที่รอโฮสต์อนุมัติอยู่ ให้การอนุมัติเป็นผู้ตัดสิน
             ไม่ใช่การกันเด้งกลับนี้ */
          if (myChoice && meInRoom && !swapAwaitingRef.current) {
            if (meInRoom.team === myChoice.team) {
              if (meInRoom.slot !== myChoice.slot) {
                selfLockedRef.current = { team: meInRoom.team, slot: meInRoom.slot };
                mpRef.current = { ...mpRef.current, team: meInRoom.team, slot: meInRoom.slot };
                updateMyLobby({ team: meInRoom.team, slot: meInRoom.slot });
              }
            } else {
              players = players.map(p => (p.key === myKey ? { ...p, team: myChoice.team, slot: myChoice.slot } : p));
            }
          }
          lobbyRef.current = { players, setup: value.setup };
          const lobbyJson = JSON.stringify(players);
          if (lobbyJson !== lastLobbyJsonRef.current) { lastLobbyJsonRef.current = lobbyJson; setLobbyPlayers(players); }
          setMpNetBucket(performance.now() - tickStart, false);
          /* Sync NEVER moves this player. The one exception: the room now
             shows exactly the slot this player asked for AND the player is
             still awaiting host approval — that is the approval landing. */
          const me = players.find(p => p.key === identityRef.current || p.key === mp.inputId);
          if (me && pending && swapAwaitingRef.current && me.team === pending.team && me.slot === pending.slot) {
            selfLockedRef.current = { team: me.team, slot: me.slot };
            mpRef.current = { ...mpRef.current, team: me.team, slot: me.slot };
            updateMyLobby({ team: me.team, slot: me.slot });
            setPendingSwap(null);
            setSwapAwaitingBoth(false);
            setMpStatus(`โฮสต์อนุมัติแล้ว! สลับไปฝั่ง${sideLabel(me.team)} ช่อง ${me.slot + 1}`);
          }
        }
      } catch (err) {
        console.error('lobby sync', err);
      }
    };
    lobbySyncRef.current = () => tick(false);
    tick(true);
    const iv = window.setInterval(() => tick(true), 1200);
    return () => { window.clearInterval(iv); lobbySyncRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  const screenToWorld = useCallback((sx: number, sy: number) => {
    const g = gameRef.current; if (!g) return { x: 0, y: 0 };
    /* inverse of the top-down sketch projection */
    return {
      x: g.camX + (sx - g.viewW / 2) / g.zoom,
      y: g.camY + (sy - g.viewH * CAM_CY) / g.zoom,
    };
  }, []);

  const queueAction = useCallback((type: MpAction['type'], slot: number, aim?: number, aimDist?: number, wall?: number) => {
    actionSeqRef.current += 1;
    actionQueueRef.current = [...actionQueueRef.current.slice(-9), { seq: actionSeqRef.current, type, slot, aim, aimDist, wall }];
  }, []);

  /* Manual aim only — NO auto-aim. Priority: explicit drag-aim point,
     then the mouse world point (mouseWorldX/Y from camera + canvas
     scale), then straight ahead along the current facing. Clicking a
     skill button with the mouse never feeds the button's own screen
     coordinates in as the aim: the stored mouse world point is used. */
  const doSkill = useCallback((slot: number, aimOverride?: { x: number; y: number }) => {
    const g = gameRef.current; if (!g) return;
    setAimArmedBoth(-1);
    if (g.aimCancelled) { g.aimCancelled = false; g.aimActive = false; g.aimSlot = -1; return; }
    const p = playerOf(g);
    /* ใช้สกิล = ยกเลิกคำสั่งคลิกขวาโจมตีที่ค้างอยู่ (ห้ามตีเองต่อหลังใช้สกิล) */
    g.rightAtkId = -1; g.rightAtkActed = false;
    let aim: { x: number; y: number };
    /* สกิลที่ไม่ใช่สกิลเล็งระยะไกล: กดทีเดียวออกทันที ไม่ต้องลากเล็ง
       สกิลระยะใกล้เดิมล็อกศัตรูใกล้สุดในระยะสกิลอัตโนมัติ (ไม่มีศัตรู =
       ออกไปทางที่หันหน้า) + วงระยะ flash ส่วนบัฟ/ฮีล/ซัมมอน/รอบตัว
       ออกไปทางที่ฮีโร่หันอยู่ ไม่หันไปล็อกใครเอง */
    if (!aimOverride && !isRangedAimSkill(p.kind as HeroKind, slot)) {
      aim = isMeleeSkill(p.kind as HeroKind, slot)
        ? meleeAimFor(g, p, slot)
        : { x: p.x + Math.cos(p.facing) * 320, y: p.y + Math.sin(p.facing) * 320 };
    }
    else if (aimOverride) aim = aimOverride;
    else if (g.aimActive && g.aimSlot === slot) aim = { x: g.aimX, y: g.aimY };
    else if (g.hasMouseAim) {
      const wpos = screenToWorld(inputRef.current.mouseSX, inputRef.current.mouseSY);
      aim = { x: wpos.x, y: wpos.y }; /* mouseWorldX / mouseWorldY */
    } else {
      aim = { x: p.x + Math.cos(p.facing) * 340, y: p.y + Math.sin(p.facing) * 340 };
    }
    const aimAngle = Math.atan2(aim.y - p.y, aim.x - p.x);
    const aimDist = Math.min(Math.hypot(aim.x - p.x, aim.y - p.y), SKILL_RANGE[slot]);
    /* ruler wall angle: touch drag direction, else perpendicular + wheel offset */
    const wallAngle = p.kind === 'healer' && slot === 1
      ? (aimOverride ? aimAngle : aimAngle + Math.PI / 2 + g.wallOffset)
      : undefined;
    if (g.training && g.train) {
      const deg = Math.round(((aimAngle * 180 / Math.PI) + 360) % 360);
      g.train.lastSkill = `${'QWER'[slot]} · ทิศ ${deg}° · ระยะ ${Math.round(aimDist)}`;
    }
    g.aimActive = false; g.aimSlot = -1;
    if (mpRef.current.role === 'guest') {
      /* guest: same lock rule locally (skillUsable) — warn, send nothing */
      if (!skillUsable(p, slot)) {
        floatText(g, p.x, p.y - 152, `ปลดล็อกที่เลเวล ${SKILL_UNLOCK[slot]}`, '#6f6450', 22);
        return;
      }
      /* guest: same mana rule locally — warn and send nothing if short */
      if (p.mp < skillCost(p, slot)) {
        floatText(g, p.x, p.y - 152, 'มานาไม่พอ', '#2b6fd8', 23);
        g.manaWarnT = 1.4;
        return;
      }
      if (p.dead || g.over || p.stunT > 0 || p.recallT > 0 || p.cds[slot] > 0.2) return;
      /* guest: send the skill + manual aim to the host, swing locally */
      queueAction('skill', slot, aimAngle, aimDist, wallAngle);
      p.atkAnim = 0.42;
      p.facing = aimAngle;
      if (Math.abs(Math.cos(aimAngle)) > 0.15) p.faceDir = Math.cos(aimAngle) >= 0 ? 1 : -1;
      const cost = skillCost(p, slot), cd = skillCdFor(p, slot), at = performance.now();
      p.cds[slot] = Math.max(p.cds[slot], cd);
      p.mp = Math.max(0, p.mp - cost);
      /* คำสั่งนี้ไปกับ input แพ็กเกตถัดไป (seq + 1) */
      (g.predSkills ??= []).push({ slot, seq: inputSeqRef.current + 1, cost, readyAt: at + cd * 1000, expires: at + 2000 });
      poseHold(g);
      playLocalFx(g, p, (sim, actor) => {
        actor.cds[slot] = 0; actor.mp = actor.maxMp = 1e6; actor.stunT = 0; actor.recallT = 0;
        castSkill(sim, slot, actor.x + Math.cos(aimAngle) * aimDist, actor.y + Math.sin(aimAngle) * aimDist, actor, wallAngle);
        /* สกิลพุ่งล้วน (ไม่มีกระสุน/โซน): ใส่ฝุ่นออกตัวให้เห็นว่ากดติด */
        if (!sim.projs.length && !sim.zones.length && !sim.rings.length && !sim.parts.length) {
          burst(sim, actor.x, actor.y - 30, HERO_INFO[actor.kind as HeroKind]?.accent ?? '#ffc93c', 16, 220, 4);
        }
      });
      setCastFlash(slot);
      window.setTimeout(() => setCastFlash(c => (c === slot ? -1 : c)), 180);
      setHud(h => (h ? { ...h, cds: [...p.cds], mp: Math.floor(p.mp) } : h));
      /* ส่งทันที ไม่รอรอบ 50ms */
      lastGuestSendRef.current.actionsLen = -1;
      netTickRef.current?.(true);
      return;
    }
    castSkill(g, slot, aim.x, aim.y, undefined, wallAngle);
  }, [screenToWorld, queueAction]);

  /* ===== Recall button / ปุ่ม B: วาร์ปกลับจุดเกิด ร่าย 3 วิ คูลดาวน์ 60 วิ ===== */
  const doRecall = useCallback(() => {
    const g = gameRef.current; if (!g) return;
    const p = playerOf(g);
    if (p.dead || g.over || p.recallT > 0) return;
    if ((p.recallCd ?? 0) > 0) {
      floatText(g, p.x, p.y - 152, 'Recall ยังไม่พร้อม', '#e0323f', 20);
      g.shopMsg = 'Recall ยังไม่พร้อม';
      g.events.push('deny');
      return;
    }
    if (mpRef.current.role === 'guest') queueAction('recall', -1);
    startRecall(g, p);
  }, [queueAction]);

  /* ===== camera lock vs player input (minimap bug fix) =====
     Declared BEFORE the keyboard effect below that lists them as
     dependencies — referencing them earlier was a TDZ ReferenceError
     that blanked the whole app on first render. Camera pan touches
     ONLY g.camX/camY/camLocked/camFree, never player input. */
  const lockCameraToPlayer = useCallback((exitFree = false) => {
    const g = gameRef.current; if (!g) return;
    if (g.camFree && !exitFree) return;
    g.camFree = false;
    g.camLocked = true;
    const p = playerOf(g);
    g.camX = p.x; g.camY = p.y;
  }, []);
  const toggleCamFree = useCallback(() => {
    const g = gameRef.current; if (!g) return;
    if (g.camFree || !g.camLocked) lockCameraToPlayer(true);
    else { g.camFree = true; g.camLocked = false; }
  }, [lockCameraToPlayer]);

  useEffect(() => {
    if (screen !== 'game') return;
    let raf = 0; let last = performance.now(); let hudT = 0;
    /* เบราว์เซอร์หยุด rAF และบีบ setInterval ในแท็บที่ซ่อน แต่ timer ใน Worker
       ยังเดิน: ถ้า rAF เงียบเกิน 200ms ให้ Host คำนวณเกมและส่ง snapshot จาก Worker */
    const url = URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'], { type: 'text/javascript' }));
    const worker = new Worker(url);
    worker.onmessage = () => {
      const g = gameRef.current;
      if (!g || mpRef.current.role !== 'host' || rotateBlockedRef.current) return;
      const now = performance.now();
      if (now - lastRafRef.current < 200) return;
      let left = Math.min(1, (now - last) / 1000); last = now;
      while (left > 0.001) { const step = Math.min(0.05, left); updateGame(g, step, inputRef.current); left -= step; }
      g.events.splice(0); /* ไม่สะสมเสียงไว้เล่นรวดเดียว */
      netTickRef.current?.();
    };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      lastRafRef.current = performance.now();
      const rawDt = clamp((now - last) / 1000, 0, 0.05); last = now;
      const g = gameRef.current, canvas = canvasRef.current;
      if (!g || !canvas) return;
      /* FPS meter (real frames, unaffected by slow-motion) */
      fpsRef.current.frames += 1;
      if (!fpsRef.current.since) fpsRef.current.since = now;
      if (now - fpsRef.current.since >= 500) {
        fpsRef.current.fps = Math.round(fpsRef.current.frames * 1000 / (now - fpsRef.current.since));
        fpsRef.current.frames = 0; fpsRef.current.since = now;
      }
      const dt = g.training && g.train?.slowmo ? rawDt * 0.5 : rawDt;
      const parent = canvas.parentElement!;
      const w = parent.clientWidth, h = parent.clientHeight;
      /* crisp sketch art: full-resolution canvas (capped DPR), normal
         smoothing, no pixelated upscale. Coords stay in CSS pixels. */
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const lw = Math.round(w * dpr), lh = Math.round(h * dpr);
      if (canvas.width !== lw || canvas.height !== lh) {
        canvas.width = lw; canvas.height = lh;
        canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      }
      g.viewW = w; g.viewH = h;
      /* Landscape phone (360–950px wide): zoom by the short height so
         heroes / text stay readable without shrinking to portrait scale. */
      const landscapePhoneZoom = w > h && w <= 950 && w >= 320
        && window.matchMedia('(pointer: coarse)').matches;
      g.zoom = landscapePhoneZoom
        ? clamp(Math.min(w / 1150, h / 600), 0.45, 0.82)
        : clamp(Math.min(w / 1280, h / 720), 0.36, 0.82);
      /* mouse screen -> mouseWorldX/Y every frame (camera moves under a
         still mouse); a held skill's aim follows the mouse */
      if (inputRef.current.hasMouse) {
        const wp = screenToWorld(inputRef.current.mouseSX, inputRef.current.mouseSY);
        g.mouseWX = wp.x; g.mouseWY = wp.y; g.hasMouseAim = true;
        if (g.aimActive && !aimDragRef.current) { g.aimX = wp.x; g.aimY = wp.y; }
      }
      /* Rotate overlay (portrait phone): the game is frozen — no update,
         no timers, nobody dies — until the device turns landscape.
         Drawing continues so the frozen frame stays on screen, and
         `last` keeps advancing so there is no dt jump on resume. */
      if (!rotateBlockedRef.current) {
        if (mpRef.current.role === 'guest') clientTick(g, dt, inputRef.current);
        else updateGame(g, dt, inputRef.current);
      }
      /* ขณะเล็งสกิลระยะไกล ฮีโร่หันไปทางองศาที่เล็งเป๊ะ (เดินด้วย
         จอยสติ๊กอีกนิ้วพร้อมกันได้ ทิศเดินไม่เปลี่ยน) */
      if (g.aimActive && g.aimSlot >= 0) {
        const ap = playerOf(g);
        if (!ap.dead && isRangedAimSkill(ap.kind as HeroKind, g.aimSlot)) {
          ap.facing = Math.atan2(g.aimY - ap.y, g.aimX - ap.x);
          if (Math.abs(Math.cos(ap.facing)) > 0.15) ap.faceDir = Math.cos(ap.facing) >= 0 ? 1 : -1;
        }
      }
      for (const ev of g.events.splice(0)) if (!mutedRef.current) audioRef.current.play(ev);
      const ctx = canvas.getContext('2d')!;
      ctx.setTransform(lw / w, 0, 0, lh / h, 0, 0);
      ctx.imageSmoothingEnabled = true;
      const realProjs = g.projs, realZones = g.zones;
      if (mpRef.current.role === 'guest') {
        const mine = playerOf(g).id, t = performance.now();
        /* ซ่อนกระสุนของตัวเองจาก Host ช่วงที่นัดจำลองแสดงแทนอยู่ (กันเบิ้ล) */
        g.projs = [...realProjs.filter(pr => !(pr.srcId === mine && (g.ownShots?.[pr.kind] ?? 0) > t)), ...(g.ghostProjs ?? [])];
        g.zones = [...realZones, ...(g.ghostZones ?? [])];
      }
      drawGameSketch(ctx, g, w, h, now / 1000);
      g.projs = realProjs; g.zones = realZones;
      const mm = minimapRef.current;
      if (mm) {
        const mw = mm.clientWidth, mh = mm.clientHeight;
        if (mm.width !== Math.round(mw * 2)) { mm.width = Math.round(mw * 2); mm.height = Math.round(mh * 2); }
        const mctx = mm.getContext('2d')!;
        mctx.setTransform(2, 0, 0, 2, 0, 0);
        mctx.imageSmoothingEnabled = true;
        drawMinimapSketch(mctx, g, mw, mh);
      }
      if (g.over && !savedRef.current) {
        savedRef.current = true;
        const p = playerOf(g);
        const rec: MatchRecord = {
          result: g.over, hero: HERO_INFO[g.heroKind].name, kills: p.kills, deaths: p.deaths,
          assists: p.assists, duration: Math.round(g.time), scoreBlue: g.scoreBlue, scoreRed: g.scoreRed,
          difficulty: g.difficulty,
        };
        try {
          const history = JSON.parse(localStorage.getItem('sketch-legends-matches') || '[]');
          localStorage.setItem('sketch-legends-matches', JSON.stringify([...history, rec].slice(-50)));
        } catch { /* storage ปิดอยู่: ข้ามการบันทึก */ }
      }
      hudT -= dt;
      if (hudT <= 0) {
        hudT = 0.1;
        const p = playerOf(g);
        /* training HUD must never show a stale lock: re-sync to hero level */
        if (g.training) syncTrainingSkills(p);
        const enemyTeam: Team = p.team === 'blue' ? 'red' : 'blue';
        const redBase = g.units.find(u => u.team === enemyTeam && u.kind === 'base');
        /* บัฟฟ้า/บัฟแดงเฉพาะทีมตัวเองเท่านั้น: หากองครีปป่าฝั่งตัวเองก่อน
           (INKWELL WARDEN = บัฟฟ้า, EMBER STAMP BRUTE = บัฟแดง) ไม่เจอค่อยใช้กองกลาง
           alive = ยังมีตัวในแมพ · ไม่ alive = นับถอยหลังจาก campRespawn จริงของกองนั้น */
        const buffOf = (key: string) => {
          let idx = CAMPS.findIndex((c, i) => c.name.includes(key) && c.side === p.team);
          if (idx < 0) idx = CAMPS.findIndex(c => c.name.includes(key) && c.side === 'neutral');
          if (idx < 0) return null;
          const alive = g.units.some(u => u.kind === 'jungle' && u.campId === idx && !u.dead);
          return { alive, inn: alive ? -1 : Math.max(0, Math.ceil(g.campRespawn[idx] ?? 0)), total: 42 };
        };
        const buffBlue = g.training ? null : buffOf('INKWELL WARDEN');
        const buffRed = g.training ? null : buffOf('EMBER STAMP BRUTE');
        setHud({
          mode: g.mode, difficulty: g.difficulty,
          hp: Math.ceil(p.hp), maxHp: p.maxHp, mp: Math.floor(p.mp), maxMp: p.maxMp, level: p.level,
          xpFrac: clamp(p.xp / (85 + p.level * 48), 0, 1), gold: Math.floor(p.gold),
          kills: p.kills, deaths: p.deaths, assists: p.assists,
          scoreBlue: g.scoreBlue, scoreRed: g.scoreRed, time: g.time,
          dragonAlive: g.craylordAlive, baronAlive: g.inklordAlive,
          dragonIn: Number.isFinite(g.craylordNext) ? Math.max(0, Math.ceil(g.craylordNext - g.time)) : -1,
          baronIn: Number.isFinite(g.inklordNext) ? Math.max(0, Math.ceil(g.inklordNext - g.time)) : -1,
          buffShow: !!(buffBlue || buffRed),
          buffBlueHas: !!buffBlue, buffBlueAlive: buffBlue?.alive ?? false, buffBlueIn: buffBlue?.inn ?? -1, buffBlueTotal: buffBlue?.total ?? 42,
          buffRedHas: !!buffRed, buffRedAlive: buffRed?.alive ?? false, buffRedIn: buffRed?.inn ?? -1, buffRedTotal: buffRed?.total ?? 42,
          buffBlueT: Math.ceil(p.blueBuffT || 0), buffRedT: Math.ceil(p.redBuffT || 0),
          cds: [...p.cds], items: [...p.items], dead: p.dead, respawn: Math.ceil(p.respawn),
          recallCd: p.recallCd ?? 0, recallT: p.recallT ?? 0,
          dustOn: !!(p.dustOn && p.kind === 'sharpener'),
          skillLevels: [0, 1, 2, 3].map(s2 => skillLevelOf(p, s2)), skillPoints: p.skillPoints ?? 0,
          announce: g.announceT > 0 ? g.announce : '', over: g.over, shopMsg: g.shopMsg,
          manaWarn: g.manaWarnT > 0,
          redTowers: g.units.filter(u => u.team === enemyTeam && u.kind === 'tower' && !u.dead).length,
          blueTowers: g.units.filter(u => u.team === p.team && u.kind === 'tower' && !u.dead).length,
          redBaseFrac: redBase ? clamp(redBase.hp / redBase.maxHp, 0, 1) : 0,
          redBaseShielded: baseShielded(g, enemyTeam),
          camLocked: g.camLocked,
          rows: g.units.filter(u => u.isHero).map(u => ({
            name: u.name, playerName: u.playerName, role: u.role, team: u.team, level: u.level, kills: u.kills,
            deaths: u.deaths, assists: u.assists, gold: Math.floor(u.gold),
            items: [...u.items], dead: u.dead, isPlayer: u.isPlayer, isFriend: !!(u.isGuest || u.isHost),
          })),
          fps: fpsRef.current.fps,
          heroCount: g.units.filter(u => u.isHero && !u.dead).length,
          playerCount: g.units.filter(u => u.isPlayer).length,
          unitCount: g.units.filter(u => !u.dead).length,
          aimDeg: Math.round(((Math.atan2(g.mouseWY - p.y, g.mouseWX - p.x) * 180 / Math.PI) + 360) % 360),
          lastSkill: g.train?.lastSkill || '—',
          playerName: p.name,
        });
      }
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); worker.terminate(); URL.revokeObjectURL(url); };
  }, [screen, screenToWorld]);

  useEffect(() => {
    if (screen !== 'game') return;
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(k)) e.preventDefault();
      if (k === 'tab') { if (!e.repeat) setBoardOpen(v => !v); return; }
      if (k.startsWith('arrow')) {
        inputRef.current.keys.add(k);
        lockCameraToPlayer(); /* arrow-key movement re-locks the camera */
      }
      if (e.repeat) return;
      const g = gameRef.current; if (!g) return;
      const p = playerOf(g);
      /* hold Q/W/E/R: dashed aim indicator follows the mouse, release
         to cast toward atan2(mouseWorldY-p.y, mouseWorldX-p.x).
         W is ONLY the W skill — it never moves the hero. Movement is
         right-click / arrow keys / touch joystick. */
      const startAim = (slot: number) => {
        g.aimSlot = slot; g.aimActive = true;
        g.wallOffset = 0; g.wallTouch = false; g.aimCancelled = false;
        if (g.hasMouseAim) { g.aimX = g.mouseWX; g.aimY = g.mouseWY; }
        else { g.aimX = p.x + Math.cos(p.facing) * 340; g.aimY = p.y + Math.sin(p.facing) * 340; }
      };
      if (k === 'escape') {
        /* cancel the held skill (ruler wall): no mana, no cooldown */
        if (g.aimActive) { g.aimCancelled = true; g.aimActive = false; g.aimSlot = -1; }
        setBoardOpen(false); setShopOpen(false);
      }
      /* สกิลโจมตีระยะไกล: กดค้าง Q/W/E/R เล็งด้วยเมาส์ องศาชี้จากฮีโร่
         ไปทางเมาส์ต่อเนื่อง 360 องศา ปล่อยปุ่มถึงปล่อยสกิล (วิธีเดิม)
         สกิลใกล้/รอบตัว/บัฟ/ฮีล/ซัมมอน: กดครั้งเดียวออกทันทีแบบเดิม */
      else if (k === 'q' || k === '1') { if (isRangedAimSkill(p.kind as HeroKind, 0)) startAim(0); else doSkill(0); }
      else if (k === 'w' || k === '2') { if (isRangedAimSkill(p.kind as HeroKind, 1)) startAim(1); else doSkill(1); }
      else if (k === 'e' || k === '3') { if (isRangedAimSkill(p.kind as HeroKind, 2)) startAim(2); else doSkill(2); }
      else if (k === 'r' || k === '4') { if (isRangedAimSkill(p.kind as HeroKind, 3)) startAim(3); else doSkill(3); }
      else if (k === 'b') doRecall(); /* B = Recall วาร์ปกลับฐาน */
      else if (k === 'y') toggleCamFree();
      /* M = เปิด/ปิดร้านค้า (toggle เดียวกับคลิกไอคอนร้านค้า) ไม่ชน
         Q/W/E/R สกิล, B Recall, คลิกเดิน/ตี — เสียงย้ายไปปุ่ม N */
      else if (k === 'm') { setBoardOpen(false); setShopOpen(v => !v); }
      else if (k === 'n') setMuted(v => !v);
      else if (k === ' ') {
        lockCameraToPlayer(true); /* Space always re-locks, even from free mode */
        /* Space = ปุ่มโจมตีปกติบน PC: กดค้างล็อกเป้าใกล้สุด เดินเข้าหา
           แล้วตีต่อเนื่อง (ไม่กดก็ตีเองเมื่อศัตรูอยู่ในระยะ) */
        g.attackHeld = true;
      }
      /* only arrow keys enter the movement key set */
      if (k.startsWith('arrow')) inputRef.current.keys.add(k);
    };
    const up = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();

      const slot = k === 'q' || k === '1' ? 0 : k === 'w' || k === '2' ? 1
        : k === 'e' || k === '3' ? 2 : k === 'r' || k === '4' ? 3 : -1;
      if (slot >= 0) {
        const g = gameRef.current;
        if (g && g.aimActive && g.aimSlot === slot) doSkill(slot);
      }
      if (k === ' ') { const g = gameRef.current; if (g) g.attackHeld = false; }
      if (k.startsWith('arrow')) inputRef.current.keys.delete(k);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [screen, doSkill, doRecall, lockCameraToPlayer, toggleCamFree]);

  /* ===== Socket.IO listeners: ผูกครั้งเดียว และถอดทั้งหมดตอน unmount ===== */
  useEffect(() => {
    const socket = createSocket();
    socketRef.current = socket;
    let dropped = false;

    /* Host: แพ็กเกตจากแขก (ประทับเวลาด้วยนาฬิกา Host กันนาฬิกาสองเครื่องไม่ตรง) */
    const onGuestInput = ({ key, value }: { key: string; value: any }) => {
      if (mpRef.current.role !== 'host' || !value) return;
      guestRecsRef.current.set(key, { id: key, value: { ...value, identity: key, t: Date.now() } });
      if (value.status === 'lobby') lobbySyncRef.current?.();
      else if ((value.actions as MpAction[] | undefined)?.some(a => a.seq > (seqByGuestRef.current[key] ?? 0))) netTickRef.current?.(true);
    };
    /* ใครหายจากรายชื่อของเซิร์ฟเวอร์ = ออกห้อง บอทคุมแทนทันที */
    const onLobbyUpdate = ({ players }: { players: { key?: string }[] }) => {
      if (mpRef.current.role !== 'host') return;
      const alive = new Set(players.map(p => p.key));
      for (const [key, rec] of guestRecsRef.current) if (!alive.has(key)) rec.value.status = 'left';
      lobbySyncRef.current?.();
    };
    const onRoomState = (value: RoomValue) => {
      if (mpRef.current.role !== 'guest') return;
      roomStateRef.current = { ...value, heartbeat: Date.now() };
      lobbySyncRef.current?.();
    };
    const onSnapshot = (snap: Snapshot) => {
      if (mpRef.current.role !== 'guest' || !snap?.units) return;
      const st = netStatRef.current, at = performance.now();
      st.count++;
      if (st.last) {
        const gap = at - st.last; st.maxGap = Math.max(st.maxGap, gap);
        const gaps = gapsRef.current; gaps.push(gap); if (gaps.length > 40) gaps.shift();
        const g = gameRef.current;
        if (g && gaps.length >= 10) {
          const p90 = [...gaps].sort((x, y) => x - y)[Math.floor(gaps.length * 0.9)];
          const want = clamp(p90 + 15, INTERP_MIN, INTERP_MAX), cur = g.interpMs ?? INTERP_START;
          g.interpMs = cur + (want - cur) * 0.05; /* เปลี่ยนทีละนิด ภาพไม่กระโดด */
        }
      }
      st.last = at;
      snapshotRef.current = snap;
      lastHostAliveRef.current = Date.now();
      if (gameRef.current) applySnapshot(gameRef.current, snap);
    };
    const roomLost = (msg: string) => {
      if (mpRef.current.role === 'bot') return;
      setMpStatus(msg);
      if (gameRef.current) { closeSocket(); setHostGone(true); setMpConn(msg); }
      else leaveRoom(true);
    };
    const onRoomClosed = () => roomLost('โฮสต์ออกจากห้อง ห้องปิดแล้ว');
    const onError = (msg: string) => setMpStatus(msg);
    const onDisconnect = (reason: string) => {
      if (reason === 'io client disconnect' || mpRef.current.role === 'bot') return;
      dropped = true;
      setMpConn('การเชื่อมต่อสะดุด กำลังลองใหม่...');
      if (reason === 'io server disconnect') socket.connect();
    };
    /* ต่อกลับได้ socket.id จะเปลี่ยน จึงต้องขอกลับเข้าห้องเดิมด้วย token */
    const onConnect = () => {
      const { role, code } = mpRef.current;
      if (!dropped || role === 'bot') return;
      dropped = false;
      socket.emit('resumeRoom', { code, token: SESSION_TOKEN }, (res: { ok: boolean }) => {
        if (res?.ok) setMpConn('เชื่อมต่อกลับเข้าห้องแล้ว');
        else roomLost('ห้องหมดอายุหรือเซิร์ฟเวอร์รีสตาร์ต สร้างห้องใหม่');
      });
    };

    /* DEBUG ชั่วคราว: ดูใน Console ทุก 1 วินาที ลบได้เมื่อหาปัญหาเสร็จ */
    let lastTime = 0;
    const statTimer = window.setInterval(() => {
      const st = netStatRef.current, g = gameRef.current, role = mpRef.current.role;
      if (!g || role === 'bot') return;
      const advanced = (g.time - lastTime).toFixed(1); lastTime = g.time;
      if (role === 'guest') console.log(`[net guest] รับ ${st.count} snapshot/วิ · ช่องว่างสูงสุด ${Math.round(st.maxGap)}ms · บัฟเฟอร์ ${Math.round(g.interpMs ?? INTERP_START)}ms · Ping ${Math.round(g.netRtt ?? 0)}ms · เวลาเกม ${g.time.toFixed(1)} (+${advanced})`);
      else console.log(`[net host] ส่ง ${st.sent} snapshot/วิ · เวลาเกม ${g.time.toFixed(1)} (+${advanced}) · ${performance.now() - lastRafRef.current > 200 ? 'จอหยุดวาด ใช้ Worker' : 'ปกติ'}`);
      st.count = 0; st.sent = 0; st.maxGap = 0;
    }, 1000);

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('guestInput', onGuestInput);
    socket.on('lobbyUpdate', onLobbyUpdate);
    socket.on('roomState', onRoomState);
    socket.on('snapshot', onSnapshot);
    socket.on('roomClosed', onRoomClosed);
    socket.on('errorMsg', onError);
    return () => {
      window.clearInterval(statTimer);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('guestInput', onGuestInput);
      socket.off('lobbyUpdate', onLobbyUpdate);
      socket.off('roomState', onRoomState);
      socket.off('snapshot', onSnapshot);
      socket.off('roomClosed', onRoomClosed);
      socket.off('errorMsg', onError);
      if (socket.connected) socket.emit('leaveRoom');
      socket.disconnect();
      if (socketRef.current === socket) socketRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* in-game room sync: host publishes snapshots + reads guest input;
     guest publishes input + applies snapshots */
  useEffect(() => {
    if (screen !== 'game' || mpRef.current.role === 'bot') return;
    let lastTick = 0;
    const tick = (force?: boolean) => {
      /* setInterval กับ Worker อาจเรียกซ้อนกัน: จำกัดไว้ ~20 ครั้ง/วิ (ยกเว้นมีคำสั่งด่วน) */
      if (!force && performance.now() - lastTick < 35) return;
      lastTick = performance.now();
      const g = gameRef.current; if (!g) return;
      const mp = mpRef.current;
      try {
        if (mp.role === 'host') {
          /* read + apply guest inputs FIRST, then publish the snap below:
             the snap's ack (guestAck[guestKey]) and positions already
             include the newest input instead of lagging one tick behind */
          const recs = ([...guestRecsRef.current.values()] as {
            id: string;
            value: { code?: string; status?: string; mx?: number; my?: number; aim?: number; actions?: MpAction[]; t?: number; identity?: string; seq?: number; pkt?: { t?: string; mx?: number; my?: number } };
          }[]).filter(r => r.value?.code === mp.code);
          if (!g.guestInputs) g.guestInputs = {};
          let anyOffline = false;
          for (const guest of g.units) {
            if (!guest.isGuest || guest.isPlayer || !guest.guestKey) continue;
            /* match by stable identity (guestKey), never by record id:
               the record id is not the player's identity, so the old
               r.id === guestKey lookup never matched and the host ran
               every guest hero as a bot, ignoring the guest's input. */
            const rec = recs.find(r => r.value?.identity === guest.guestKey || r.id === guest.guestKey);
            const v = rec?.value;
            /* guestAck[guestKey] only ever moves forward; an input packet
               whose seq is older than the ack is stale (out-of-order /
               overwritten late) and must not rewind movement or actions */
            const prevAck = g.guestAck?.[guest.guestKey] ?? -1;
            const staleInput = typeof v?.seq === 'number' && v.seq < prevAck;
            if (typeof v?.seq === 'number' && v.seq > prevAck) {
              if (!g.guestAck) g.guestAck = {};
              g.guestAck[guest.guestKey] = v.seq;
            }
            const inputAge = Date.now() - (v?.t || 0);
            /* Heartbeat (single-channel): guest 'in' packet = ping/pong
               equivalent. Only treat as offline after 8s of silence —
               a brief conn glitch must never kick the player / close room. */
            const offline = !v || v.status === 'left' || inputAge > 8000;
            /* input ค้างเกิน 500ms = หยุดเดินทันที (ไม่ไหลต่อตามเวกเตอร์เก่า)
               แต่ยังไม่สลับเป็นบอทจนกว่าจะเงียบเกิน 8 วิ / กดออกห้อง
               เวกเตอร์ทุกตัว clamp [-1,1] และรับเฉพาะ identity ที่รู้จัก */
            const staleMove = inputAge > 500;
            if (!staleInput) {
              g.guestInputs[guest.id] = {
                mx: staleMove ? 0 : clamp(v?.pkt?.mx ?? v?.mx ?? 0, -1, 1),
                my: staleMove ? 0 : clamp(v?.pkt?.my ?? v?.my ?? 0, -1, 1),
                aim: v?.aim ?? Math.PI, offline,
              };
            }
            if (offline) { anyOffline = true; continue; }
            if (staleInput) continue; /* its actions were already deduped/applied */
            for (const a of v.actions || []) {
              if (a.seq <= (seqByGuestRef.current[guest.guestKey] ?? 0)) continue;
              seqByGuestRef.current[guest.guestKey] = a.seq;
              if (a.type === 'skill') {
                const ga = a.aim ?? Math.PI;
                const gd = a.aimDist ?? 360;
                castSkill(g, a.slot, guest.x + Math.cos(ga) * gd, guest.y + Math.sin(ga) * gd, guest, a.wall);
              }
              else if (a.type === 'upgrade') upgradeSkill(g, guest, a.slot);
              else if (a.type === 'buy') buyItem(g, guest, a.slot);
              else if (a.type === 'sell') sellItem(g, a.slot, guest);
              else if (a.type === 'recall') startRecall(g, guest);
            }
          }
          /* publish t:'snap' (~20/s from the 50ms tick) AFTER applying the
             inputs above, so ack + positions are from the same tick */
          const value: RoomValue = {
            ...(mp.roomValue ?? { code: mp.code, status: 'playing' as const, snapshot: null, t: 0, created: Date.now() }),
            status: 'playing', snapshot: makeSnapshot(g), t: Date.now(),
          };
          mpRef.current = { ...mpRef.current, roomValue: value };
          if (value.snapshot) { socketRef.current?.volatile.emit('snapshot', value.snapshot); netStatRef.current.sent++; }
          setMpConn(!socketRef.current?.connected ? 'การเชื่อมต่อสะดุด กำลังลองใหม่...' : anyOffline ? 'เพื่อนบางคนหลุด/ออกห้อง บอทคุมตัวนั้นแทน เกมดำเนินต่อ' : 'เพื่อนในห้องเชื่อมต่อแล้ว');
        } else if (mp.role === 'guest') {
          const p = playerOf(g);
          let mx = inputRef.current.joyX, my = inputRef.current.joyY;
          if (inputRef.current.keys.has('arrowleft')) mx -= 1;
          if (inputRef.current.keys.has('arrowright')) mx += 1;
          if (inputRef.current.keys.has('arrowup')) my -= 1;
          if (inputRef.current.keys.has('arrowdown')) my += 1;
          if (Math.hypot(mx, my) <= 0.12 && (g.hasMove || g.attackTarget >= 0)) {
            const tgt = g.attackTarget >= 0 ? byId(g, g.attackTarget) : null;
            const tx = tgt ? tgt.x : g.moveTx, ty = tgt ? tgt.y : g.moveTy;
            const d = Math.hypot(tx - p.x, ty - p.y);
            if (d > (tgt ? p.range * 0.85 : 26)) {
              /* top-down map: screen direction is world direction */
              mx = (tx - p.x) / d; my = (ty - p.y) / d;
            } else if (!tgt) g.hasMove = false;
          }
          const aim = g.aimActive
            ? Math.atan2(g.aimY - p.y, g.aimX - p.x)
            : g.hasMouseAim
              ? (() => { const wpos = screenToWorld(inputRef.current.mouseSX, inputRef.current.mouseSY); return Math.atan2(wpos.y - p.y, wpos.x - p.x); })()
              : p.facing;
          /* one normalized input vector per player: normalize (never let
             joystick + arrows stack past length 1), dead-zone to an exact
             (0,0) stop on release, round to 2 decimals. Never overwritten
             by the host's own input — this record is this guest's alone,
             keyed by its stable identity below. */
          { const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; } if (m <= 0.12) { mx = 0; my = 0; } mx = Math.round(mx * 100) / 100; my = Math.round(my * 100) / 100; }
          const aimR = Math.round(aim * 100) / 100;
          /* throttle: send at once when the vector / aim / actions change
             (including the (0,0) stop), otherwise every 55ms while moving
             and every 250ms while idle — the snapshot fetch below still
             runs every tick so the game never stalls on a skipped send. */
          const prevSend = lastGuestSendRef.current;
          const nowMs = Date.now();
          const moving = mx !== 0 || my !== 0;
          const wasMoving = prevSend.mx !== 0 || prevSend.my !== 0;
          const changed = Math.abs(mx - prevSend.mx) > 0.04 || Math.abs(my - prevSend.my) > 0.04
            || Math.abs(aimR - prevSend.aim) > 0.15 || actionQueueRef.current.length !== prevSend.actionsLen
            || moving !== wasMoving;
          const due = nowMs - prevSend.t >= (moving ? 40 : 250); /* input ~25Hz ตอนเคลื่อนที่ */
          if (changed || due) {
            inputSeqRef.current += 1;
            const seq = inputSeqRef.current;
            if (!g.netPending) g.netPending = [];
            g.netPending.push({ seq, x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10, at: performance.now() });
            /* cap 30 รายการ: เกิน = ตัดเก่าสุดทิ้ง กันคิวบวมตอนเน็ตกระตุก */
            if (g.netPending.length > NET_PENDING_MAX) g.netPending.splice(0, g.netPending.length - NET_PENDING_MAX);
            /* debug overlay: stamp this seq's send time (measurement only,
               no packet change — t:'in'/seq/netPending stay exactly as before) */
            pingSentRef.current.set(seq, nowMs);
            if (pingSentRef.current.size > 120) {
              const oldest = pingSentRef.current.keys().next().value;
              if (oldest !== undefined) pingSentRef.current.delete(oldest);
            }
            lastGuestSendRef.current = { mx, my, aim: aimR, t: nowMs, actionsLen: actionQueueRef.current.length };
            /* t:'in' movement packet with its seq (same seq stored in
               netPending above for prediction/reconciliation); skill flags
               latched from the action queue so a press between packets is
               never lost, and the latched actions themselves ride along
               seq-deduped until the host has applied them */
            const pkt: RoomMessage = {
              t: 'in', seq, id: identityRef.current, mx, my, dt: FIXED_DT,
              ax: Math.round(Math.cos(aimR) * 100) / 100, ay: Math.round(Math.sin(aimR) * 100) / 100,
              atk: g.attackHeld ? 1 : 0,
              s1: actionQueueRef.current.some(a => a.type === 'skill' && a.slot === 0) ? 1 : 0,
              s2: actionQueueRef.current.some(a => a.type === 'skill' && a.slot === 1) ? 1 : 0,
              s3: actionQueueRef.current.some(a => a.type === 'skill' && a.slot === 2) ? 1 : 0,
              ult: actionQueueRef.current.some(a => a.type === 'skill' && a.slot === 3) ? 1 : 0,
            };
            sendInput({
                code: mp.code, name: mp.name, team: mp.team, slot: mp.slot,
                hero: mp.hero ?? mp.guestHero, ready: true, status: 'playing',
                mx, my, aim: aimR, seq, identity: identityRef.current,
                pkt,
                actions: actionQueueRef.current, t: Date.now(),
                created: mp.roomValue?.created ?? Date.now(),
            }, true);
          }
          /* snapshot ถูก apply ทันทีใน socket.on('snapshot') ตรงนี้อ่านแค่ ack */
          const roomValue = roomStateRef.current;
          if (roomValue) mpRef.current = { ...mpRef.current, roomValue };
          const snap = snapshotRef.current;
          /* Guest-only debug overlay sampling (measurement only): when the
             host ack in this snap covers a sent seq, that seq's round-trip
             is now - sendTime. No new packets, no seq/ack/netPending/
             lastSnapshotTime changes — applySnapshot above already did all
             of that; this only reads the ack + netPending length. UI state
             updates at most every 500ms so the pill stays steady. */
          setIsGuestView(true);
          {
            const ackNow = (snap as unknown as { ack?: Record<string, number> } | null | undefined)?.ack?.[identityRef.current ?? ''];
            const nowDbg = Date.now();
            if (typeof ackNow === 'number' && ackNow >= 0) {
              for (const [s, t0] of pingSentRef.current) {
                if (s <= ackNow) {
                  const rtt = nowDbg - t0;
                  if (rtt >= 0 && rtt < 10000) {
                    pingSamplesRef.current.push(rtt);
                    if (pingSamplesRef.current.length > 6) pingSamplesRef.current.shift();
                  }
                  pingSentRef.current.delete(s);
                }
              }
            }
            if (nowDbg - lastPingUiRef.current >= 500) {
              lastPingUiRef.current = nowDbg;
              const smp = pingSamplesRef.current;
              const last = smp.length ? smp[smp.length - 1] : -1;
              const avg = smp.length ? Math.round(smp.reduce((a, b) => a + b, 0) / smp.length) : -1;
              setGuestPing({ last, avg, pending: g.netPending?.length ?? 0 });
            }
          }
          /* Heartbeat (single-channel): host 'snap' = pong equivalent.
             Record last snap time on every valid snap; only declare
             disconnect after 8s with neither snap nor pong — never on
             a brief glitch (no instant "โฮสต์หลุดการเชื่อมต่อ"). */
          const hostSilentMs = Date.now() - (lastHostAliveRef.current || roomValue?.t || 0);
          const stale = hostSilentMs > 8000;
          /* โฮสต์ปิดห้อง หรือเงียบเกิน 8 วิกลางเกม = popup พากลับเมนูหลัก
             (ไม่ค้างในเกมที่ไม่มีใครจำลองต่อ) */
          if (roomValue?.status === 'closed' || hostSilentMs > 8000) setHostGone(true);
          setMpConn(roomValue?.status === 'closed'
            ? 'โฮสต์ออกจากห้องแล้ว กดออกห้องเพื่อกลับเมนู'
            : stale ? 'โฮสต์หลุดการเชื่อมต่อ กำลังรอ...' : 'เชื่อมต่อกับโฮสต์แล้ว');
        }
        lastSyncOkRef.current = Date.now();
      } catch (err) {
        console.error('game sync', err);
      }
    };
    /* ~20 Hz (every 50ms): ส่งออกอย่างเดียว (Host = snapshot, Guest = input)
       ใช้ volatile: เน็ตช้าจะทิ้งแพ็กเกตเก่าแทนที่จะสะสมคิว */
    const iv = window.setInterval(tick, 50);
    netTickRef.current = tick;
    tick();
    return () => window.clearInterval(iv);
  }, [screen, screenToWorld]);

  /* minimap pan handlers (lockCameraToPlayer/toggleCamFree are declared
     above, before the keyboard effect — see TDZ note there) */
  const minimapPanRef = useRef<{ id: number } | null>(null);
  const shopScrollRef = useRef<HTMLDivElement>(null);
  const shopCatRef = useRef<HTMLDivElement>(null);
  const trainScrollRef = useRef<HTMLDivElement>(null);
  const [shopScroll, setShopScroll] = useState({ topPct: 0, hPct: 100, canUp: false, canDown: true });
  const [quickBuyOpen, setQuickBuyOpen] = useState(true);
  const updateShopScrollState = useCallback(() => {
    const el = shopScrollRef.current; if (!el) return;
    const maxTop = Math.max(0, el.scrollHeight - el.clientHeight);
    setShopScroll({
      topPct: el.scrollHeight > el.clientHeight ? (el.scrollTop / el.scrollHeight) * 100 : 0,
      hPct: el.scrollHeight > 0 ? Math.max(10, (el.clientHeight / el.scrollHeight) * 100) : 100,
      canUp: el.scrollTop > 4,
      canDown: el.scrollTop < maxTop - 4,
    });
  }, []);
  /* (scroll state is refreshed by onScroll, category taps and arrow
     presses — no effect needed, and this stays clear of the shopOpen /
     shopCat declarations below) */
  /* Shop fallback arrows: move exactly one step in their own strip.
     Category arrows scroll the category strip only (never select,
     never touch the item list); item arrows scroll the item list only. */
  const scrollShopCats = (dir: 1 | -1) => {
    const el = shopCatRef.current; if (!el) return;
    const btns = Array.from(el.querySelectorAll<HTMLButtonElement>('button'));
    if (!btns.length) return;
    /* rect-based: offsetLeft is relative to the panel, not the strip,
       so derive each button's true scroll position from its rect */
    const elRect = el.getBoundingClientRect();
    const pos = (b: HTMLElement) => el.scrollLeft + (b.getBoundingClientRect().left - elRect.left);
    if (dir > 0) {
      const target = btns.find(b => pos(b) + b.offsetWidth > el.scrollLeft + el.clientWidth + 4) ?? btns[btns.length - 1];
      el.scrollTo({ left: Math.max(0, pos(target) - 8), behavior: 'smooth' });
    } else {
      const before = btns.filter(b => pos(b) < el.scrollLeft - 4);
      const target = before[before.length - 1] ?? btns[0];
      el.scrollTo({ left: Math.max(0, pos(target) - 8), behavior: 'smooth' });
    }
  };
  const scrollShopItems = (dir: 1 | -1) => {
    const el = shopScrollRef.current; if (!el) return;
    /* one press = one page (~3-4 items), straight on the item-list box */
    const step = Math.max(240, Math.round(el.clientHeight * 0.8));
    el.scrollBy({ top: dir * step, behavior: 'smooth' });
    window.setTimeout(updateShopScrollState, 350);
  };
  /* Training panel arrow buttons: real pressable <button> controls pinned
     above/below the scroll box. One press = one row (~120px); holding
     repeats via startTrainHold. Touches the panel scroll box only —
     never the game map, joystick or skill buttons. */
  const scrollTrainPanel = (dir: 1 | -1) => {
    const el = trainScrollRef.current; if (!el) return;
    const step = Math.max(240, Math.round(el.clientHeight * 0.8));
    el.scrollBy({ top: dir * step, behavior: 'smooth' });
    window.setTimeout(updateTrainScrollState, 80);
  };
  const minimapHandlers = {
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault(); e.stopPropagation();
      const g = gameRef.current; if (!g) return;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      minimapPanRef.current = { id: e.pointerId };
      const lp = localPoint(e.currentTarget as HTMLElement, e.clientX, e.clientY);
      const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const wp = minimapToWorld(lp.x, lp.y, r.width, r.height);
      g.camLocked = false;
      g.camX = wp.x; g.camY = wp.y;
      clampCamera(g);
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (minimapPanRef.current?.id !== e.pointerId) return;
      const g = gameRef.current; if (!g) return;
      const lp = localPoint(e.currentTarget as HTMLElement, e.clientX, e.clientY);
      const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const wp = minimapToWorld(lp.x, lp.y, r.width, r.height);
      g.camX = wp.x; g.camY = wp.y;
      clampCamera(g);
    },
    onPointerUp: (e: React.PointerEvent) => {
      if (minimapPanRef.current?.id !== e.pointerId) return;
      minimapPanRef.current = null;
      lockCameraToPlayer(); /* release = snap back (unless free mode) */
    },
    onPointerCancel: (e: React.PointerEvent) => {
      if (minimapPanRef.current?.id !== e.pointerId) return;
      minimapPanRef.current = null;
      lockCameraToPlayer();
    },
  };

  /* enemy under the cursor, if any (shared by left/touch clicks) */
  const enemyAt = useCallback((sx: number, sy: number): Unit | null => {
    const g = gameRef.current; if (!g) return null;
    const { x: wx, y: wy } = screenToWorld(sx, sy);
    let best: Unit | null = null, bestD = 100;
    const myTeam = playerOf(g).team;
    for (const u of g.units) {
      if (u.dead || u.team === myTeam) continue;
      if (hiddenFromBlue(g, u)) continue;
      const d = Math.hypot(wx - u.x, wy - u.y);
      if (d < bestD + u.radius) { bestD = d; best = u; }
    }
    return best;
  }, [screenToWorld]);
  /* touch tap: move-to-point (marker on the ground), or attack when the
     tap lands on an enemy (มือถือใช้ทางนี้เท่านั้น ไม่เปลี่ยน) */
  const clickWorld = useCallback((sx: number, sy: number) => {
    const g = gameRef.current; if (!g) return;
    const { x: wx, y: wy } = screenToWorld(sx, sy);
    const best = enemyAt(sx, sy);
    if (best) { g.attackTarget = best.id; g.attackRight = false; g.hasMove = false; }
    else { g.moveTx = clamp(wx, WORLD_MARGIN, WORLD_W - WORLD_MARGIN); g.moveTy = clamp(wy, WORLD_MARGIN, WORLD_H - WORLD_MARGIN); g.hasMove = true; g.attackTarget = -1; g.attackRight = false; faceToward(playerOf(g), g.moveTx, g.moveTy); }
  }, [screenToWorld, enemyAt]);
  /* คลิกขวา PC: ศัตรูใต้เคอร์เซอร์ (เฉพาะคลิกขวา ไม่แตะคลิกซ้าย/มือถือ)
     กล่องโดนกว้างครอบตัวสไปรต์ทั้งตัว วงใต้เท้า หลอดเลือด และชื่อ
     เหนือหัว แปลงพิกัดด้วย screenToWorld ตัวเดียวกับคำสั่งเดิน
     (ตรงกับภาพทุกกล้อง/ซูม/ขนาดจอ) หลายตัวซ้อนกัน: วัดระยะจากจุดคลิก
     ถึงแกนกลางตัว (เส้นแนวตั้งกลางตัวจากชื่อถึงใต้เท้า) ตัวใกล้สุดชนะ
     ไม่ใช่ตัวที่วาดทับบนสุด ฮีโร่ได้แต้มพิเศษเมื่อระยะใกล้เคียง */
  const enemyAtRight = useCallback((sx: number, sy: number): Unit | null => {
    const g = gameRef.current; if (!g) return null;
    const { x: wx, y: wy } = screenToWorld(sx, sy);
    const myTeam = playerOf(g).team;
    const zoom = Math.max(0.2, g.zoom);
    let best: Unit | null = null, bestScore = Infinity;
    for (const u of g.units) {
      if (u.dead || u.team === myTeam) continue;
      if (hiddenFromBlue(g, u)) continue;
      const halfW = Math.max(u.radius + 14 / zoom, 42 / zoom);
      const topY = u.y - (u.drawH * 1.3 + 52 / zoom);
      const botY = u.y + u.radius * 0.55 + 10 / zoom;
      if (Math.abs(wx - u.x) > halfW || wy < topY || wy > botY) continue;
      const cy = clamp(wy, topY, botY);
      const d = Math.hypot(wx - u.x, wy - cy);
      const score = d - (u.isHero ? 30 : 0) - (u.kind === 'boss' ? 18 : 0);
      if (score < bestScore) { bestScore = score; best = u; }
    }
    return best;
  }, [screenToWorld]);
  /* คลิกขวา PC: โดนศัตรู = ล็อกโจมตีตัวนั้นเฉพาะตัวทันที (นอกระยะเดินไล่
     เข้าหาเองจนเข้าระยะแล้วตีต่อเนื่อง ผ่าน updatePlayerAttack เดิมเป๊ะ)
     ไม่โดนศัตรู (พื้นเปล่า/เพื่อน/ตัวเอง) = เดินไปจุดนั้นแบบเดิมเป๊ะ */
  const rightClickWorld = useCallback((sx: number, sy: number) => {
    const g = gameRef.current; if (!g) return;
    const best = enemyAtRight(sx, sy);
    if (best) {
      g.attackTarget = best.id;
      g.attackRight = true;
      g.hasMove = false;
      return;
    }
    const { x: wx, y: wy } = screenToWorld(sx, sy);
    g.attackTarget = -1;
    g.attackRight = false;
    g.moveTx = clamp(wx, WORLD_MARGIN, WORLD_W - WORLD_MARGIN);
    g.moveTy = clamp(wy, WORLD_MARGIN, WORLD_H - WORLD_MARGIN);
    g.hasMove = true;
    /* หันทันทีตอนสั่งเดิน (ไม่รอเริ่มเดิน): dx<0 หันซ้าย, dx>0 หันขวา */
    faceToward(playerOf(g), g.moveTx, g.moveTy);
  }, [screenToWorld, enemyAtRight]);
  /* left-click: attack / skill aim only — never a move order */
  const leftClickWorld = useCallback((sx: number, sy: number) => {
    const g = gameRef.current; if (!g) return;
    const best = enemyAt(sx, sy);
    if (best) { g.attackTarget = best.id; g.attackRight = false; g.hasMove = false; }
  }, [enemyAt]);

  const onCanvasPointerDown = (e: React.PointerEvent) => {
    audioRef.current.unlock();
    const lp = localPoint(e.currentTarget as HTMLElement, e.clientX, e.clientY);
    const sx = lp.x, sy = lp.y;
    /* only a real mouse feeds the aim point; touch taps just move/attack */
    if (e.pointerType === 'mouse') {
      inputRef.current.mouseSX = sx; inputRef.current.mouseSY = sy; inputRef.current.hasMouse = true;
    }
    const g = gameRef.current; if (!g) return;
    /* tap-armed skill (touch): tap the field to cast at that point */
    if (e.pointerType !== 'mouse' && aimArmedRef.current >= 0) {
      const wp = screenToWorld(sx, sy);
      const slot = aimArmedRef.current;
      lockCameraToPlayer();
      doSkill(slot, { x: wp.x, y: wp.y });
      return;
    }
    if (e.pointerType === 'mouse' && e.button === 2) {
      e.preventDefault();
      if (g.aimActive) {
        /* right-click cancels the held skill (ruler wall), no move order */
        g.aimCancelled = true; g.aimActive = false; g.aimSlot = -1;
        return;
      }
      /* right-click: MOBA move-to-point; holding it keeps updating the
         destination (see pointermove), context menu is suppressed */
      rightDragRef.current = { id: e.pointerId };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      lockCameraToPlayer(); /* clicking the battlefield re-locks (unless free mode) */
      /* คลิกขวา = เดินไปจุดนั้น (เมนูคลิกขวาของเบราว์เซอร์ถูกกันที่
         onContextMenu แล้ว) */
      rightClickWorld(sx, sy);
      return;
    }
    dragRef.current = { x: sx, y: sy, moved: false, active: true };
    if (!g.camFree) {
      /* left-click / tap on the battlefield: re-lock first, then act —
         this is the minimap-bug fix, control always comes back */
      lockCameraToPlayer();
      if (e.pointerType === 'mouse') leftClickWorld(sx, sy);
      else clickWorld(sx, sy);
    }
  };
  const onCanvasPointerMove = (e: React.PointerEvent) => {
    const lp = localPoint(e.currentTarget as HTMLElement, e.clientX, e.clientY);
    const sx = lp.x, sy = lp.y;
    if (e.pointerType === 'mouse') {
      inputRef.current.mouseSX = sx; inputRef.current.mouseSY = sy; inputRef.current.hasMouse = true;
    }
    const g = gameRef.current;
    if (g && rightDragRef.current?.id === e.pointerId && (e.buttons & 2)) {
      /* held right button: move destination follows the cursor continuously */
      rightClickWorld(sx, sy);
      return;
    }
    if (g && !g.camLocked && dragRef.current.active && e.buttons > 0) {
      const dx = sx - dragRef.current.x, dy = sy - dragRef.current.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) dragRef.current.moved = true;
      if (dragRef.current.moved) {
        g.camX = clamp(g.camX - dx / g.zoom, 0, WORLD_W);
        g.camY = clamp(g.camY - dy / g.zoom, 0, WORLD_H);
        dragRef.current.x = sx; dragRef.current.y = sy;
      }
    }
  };
  const onCanvasPointerUp = (e: React.PointerEvent) => {
    if (rightDragRef.current?.id === e.pointerId) {
      rightDragRef.current = null;
      return;
    }
    const g = gameRef.current;
    if (g && !g.camLocked && dragRef.current.active && !dragRef.current.moved) {
      const lp = localPoint(e.currentTarget as HTMLElement, e.clientX, e.clientY);
      if (e.pointerType === 'mouse') leftClickWorld(lp.x, lp.y);
      else clickWorld(lp.x, lp.y);
    }
    dragRef.current.active = false;
  };

  const moveJoy = (cx: number, cy: number) => {
    if (!joyRef.current) return;
    /* floating origin: radius 52px so a thumb drag anywhere in the
       left zone steers immediately, no need to hit the exact centre.
       In fake-landscape the screen delta is rotated into game space. */
    const gd = gameDelta(cx - joyRef.current.cx, cy - joyRef.current.cy);
    let dx = gd.x / 64, dy = gd.y / 64;
    const m = Math.hypot(dx, dy);
    if (m > 1) { dx /= m; dy /= m; }
    inputRef.current.joyX = dx; inputRef.current.joyY = dy;
    if (m > 0.25) lockCameraToPlayer(); /* moving the joystick re-locks */
    setJoyKnob({ x: dx * 48, y: dy * 48 });
  };
  const endJoy = () => { joyRef.current = null; inputRef.current.joyX = 0; inputRef.current.joyY = 0; setJoyKnob({ x: 0, y: 0 }); setJoyOrigin(null); };
  const joyHandlers = {
    onPointerDown: (e: React.PointerEvent) => {
      /* joystick appears where the thumb lands (floating origin) */
      joyRef.current = { id: e.pointerId, cx: e.clientX, cy: e.clientY };
      setJoyOrigin({ x: e.clientX, y: e.clientY, active: true });
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      moveJoy(e.clientX, e.clientY);
    },
    onPointerMove: (e: React.PointerEvent) => { if (joyRef.current?.id === e.pointerId) moveJoy(e.clientX, e.clientY); },
    onPointerUp: endJoy,
    onPointerCancel: endJoy,
  };

  /* Skill buttons: PC mouse = hold to preview aim at the stored mouse
     world point, release to cast (button coords never become the aim).
     Touch = press, drag to aim (dashed arrow/circle on the ground),
     release to cast along the drag. Pointer capture + per-pointer id
     keeps multi-touch (joystick + aim) working at the same time. */
  const skillHandlers = (slot: number) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      audioRef.current.unlock();
      const g = gameRef.current; if (!g) return;
      const p = playerOf(g);
      /* สกิลใกล้/รอบตัว/บัฟ/ฮีล/ซัมมอน: กดครั้งเดียวออกทันทีแบบเดิม
         ไม่ต้องลากเล็ง/ไม่ต้องรอปล่อยนิ้ว */
      if (!isRangedAimSkill(p.kind as HeroKind, slot)) { doSkill(slot); return; }
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      aimDragRef.current = { id: e.pointerId, slot, startX: e.clientX, startY: e.clientY, pointerType: e.pointerType, out: false, cancelled: false };
      g.aimSlot = slot; g.aimActive = true;
      g.wallOffset = 0; g.aimCancelled = false;
      g.wallTouch = e.pointerType !== 'mouse';
      if (e.pointerType === 'mouse' && g.hasMouseAim) { g.aimX = g.mouseWX; g.aimY = g.mouseWY; }
      else { g.aimX = p.x + Math.cos(p.facing) * 320; g.aimY = p.y + Math.sin(p.facing) * 320; }
    },
    onPointerMove: (e: React.PointerEvent) => {
      const drag = aimDragRef.current;
      if (!drag || drag.id !== e.pointerId) return;
      const g = gameRef.current; if (!g) return;
      const p = playerOf(g);
      if (drag.pointerType === 'mouse') {
        /* PC กดค้างปุ่มสกิล: ขยับเมาส์ปรับองศาเล็งต่อเนื่อง 360 องศา
           (อ่านตำแหน่งเมาส์เทียบ canvas จริง ไม่ใช้พิกัดปุ่มเป็นจุดเล็ง) */
        const canvas = canvasRef.current; if (!canvas) return;
        const lp = localPoint(canvas, e.clientX, e.clientY);
        inputRef.current.mouseSX = lp.x; inputRef.current.mouseSY = lp.y;
        inputRef.current.hasMouse = true;
        const wp = screenToWorld(lp.x, lp.y);
        g.mouseWX = wp.x; g.mouseWY = wp.y; g.hasMouseAim = true;
        g.aimX = wp.x; g.aimY = wp.y;
        return;
      }
      /* มือถือ: ลากนิ้วเล็ง องศาหมุนตามทิศลากต่อเนื่อง 360 องศา
         ไม่ล็อก 4/8 ทิศ ฮีโร่หันตามองศาที่เล็งทันที */
      const gd = gameDelta(e.clientX - drag.startX, e.clientY - drag.startY);
      const dx = gd.x, dy = gd.y;
      const len = Math.hypot(dx, dy);
      if (len > 28) { drag.out = true; drag.cancelled = false; g.aimActive = true; }
      else if (drag.out && len <= 14) {
        /* ลากกลับตรงปุ่ม = ยกเลิก ซ่อนเส้นเล็ง ปล่อยนิ้วจะไม่ปล่อยสกิล */
        drag.cancelled = true; g.aimActive = false;
      } else if (drag.cancelled && len > 20) { drag.cancelled = false; g.aimActive = true; }
      if (len > 8 && !drag.cancelled) {
        const d = clamp(len * 3.2, 90, SKILL_RANGE[slot]);
        g.aimX = p.x + (dx / len) * d;
        g.aimY = p.y + (dy / len) * d;
        p.facing = Math.atan2(dy, dx);
        if (Math.abs(Math.cos(p.facing)) > 0.15) p.faceDir = Math.cos(p.facing) >= 0 ? 1 : -1;
      }
    },
    onPointerUp: (e: React.PointerEvent) => {
      const drag = aimDragRef.current;
      if (!drag || drag.id !== e.pointerId) return;
      aimDragRef.current = null;
      const g = gameRef.current; if (!g) return;
      if (drag.pointerType === 'mouse') doSkill(slot); /* stored mouse world point */
      else {
        const p = playerOf(g);
        const gd = gameDelta(e.clientX - drag.startX, e.clientY - drag.startY);
        const len = Math.hypot(gd.x, gd.y);
        setAimArmedBoth(-1);
        if (drag.out && len <= 14) {
          /* ลากออกไปแล้วลากกลับตรงปุ่มแล้วยกเลิก: ไม่ปล่อยสกิล
             ไม่เสียมานา ไม่ติดคูลดาวน์ */
          g.aimActive = false; g.aimSlot = -1;
        } else if (!drag.out && len <= 14) {
          /* แตะสั้นโดยไม่ลาก: เล็งศัตรูใกล้สุดในระยะสกิลอัตโนมัติ
             ไม่มีศัตรูในระยะ = ยิงไปทางที่ฮีโร่หันอยู่แบบเดิม */
          const foe = nearestEnemy(g, p, skillRangeFor(p, slot), true) || nearestEnemy(g, p, skillRangeFor(p, slot));
          doSkill(slot, foe ? { x: foe.x, y: foe.y } : { x: p.x + Math.cos(p.facing) * 320, y: p.y + Math.sin(p.facing) * 320 });
        } else {
          /* ปล่อยนิ้ว = ปล่อยสกิลไปองศาล่าสุดที่เล็งเป๊ะ (คิดจากทิศลาก
             ตอนปล่อยนิ้ว ไม่ล็อกเป้า/ไม่ปรับองศาเข้าหาศัตรูเอง) */
          const d = clamp(len * 3.2, 90, SKILL_RANGE[slot]);
          doSkill(slot, { x: p.x + (gd.x / len) * d, y: p.y + (gd.y / len) * d });
        }
      }
    },
    onPointerCancel: (e: React.PointerEvent) => {
      if (aimDragRef.current?.id === e.pointerId) {
        aimDragRef.current = null;
        const g = gameRef.current;
        if (g) { g.aimActive = false; g.aimSlot = -1; }
      }
    },
  });

  /* HUD "+" upgrade: spends 1 skill point on that slot immediately.
     Fires on pointerdown (own pointer id, stopPropagation) so it works
     with a second finger while the joystick is held, never starts an
     aim drag, never casts, and never moves the mouse aim point.
     Guest: apply locally for instant feedback + queue for the host,
     whose snapshot then confirms the same absolute levels/points. */
  const onUpgradeSkill = (slot: number) => {
    const g = gameRef.current; if (!g) return;
    const p = playerOf(g);
    if (g.training) syncTrainingSkills(p);
    const res = upgradeSkill(g, p, slot);
    if (!res.ok) {
      if (res.reason) floatText(g, p.x, p.y - 152, res.reason, '#6f6450', 20);
      return;
    }
    if (mpRef.current.role === 'guest') queueAction('upgrade', slot);
    setUpgradeFlash(slot);
    window.setTimeout(() => setUpgradeFlash(cur => (cur === slot ? -1 : cur)), 500);
  };

  const skillIcons = [HERO_ICONS[heroChoice] ?? Sword, Wind, Shield, Sparkles];
  const skillKeys = ['Q', 'W', 'E', 'R'];
  const mySlot = playerSlot;
  const hudMode: GameMode = hud?.mode ?? gameMode;
  /* ในห้อง: ระดับบอทของโฮสต์ (จาก setup ห้อง) มีผลจริงตอนเริ่มเกม */
  const roomDifficulty = (mpRef.current.roomValue?.setup?.difficulty ?? difficulty) as Difficulty;
  const totalTowers = hudMode === '5v5' ? 6 : hudMode === '3v3' ? 2 : 1;
  const towersPerLane = hudMode === '5v5' ? 2 : 1;
  const teamLineup = BLUE_SLOTS.slice(0, MODE_TEAM_SIZE[gameMode]).map((slot, i) => draftMine[i] ?? (i === mySlot ? heroChoice : slot.kind));
  const foeLineup = RED_SLOTS.slice(0, MODE_TEAM_SIZE[gameMode]).map((slot, i) => draftFoe[i] ?? slot.kind);
  /* ร้านค้า: แนะนำ = เซ็ต 6 ชิ้นของฮีโร่ที่เล่นอยู่ตามลำดับ,
     ทั้งหมด = ไอเทมทุกชิ้น, แท็บอื่น = กลุ่มหมวดที่จับคู่ไว้.
     พิมพ์ค้นหาเมื่อไหร่ ค้นหาด้วยชื่อจากไอเทมทั้งหมดทันที */
  const recommendedBuild = recommendedBuildFor(heroChoice);
  const shopItems = (() => {
    const q = shopSearch.trim().toLowerCase();
    if (q) return ITEMS.map((item, idx) => ({ item, idx, reason: '' }))
      .filter(({ item }) => item.name.toLowerCase().includes(q));
    if (shopCat === 'แนะนำ') return recommendedBuild.map(step => ({ item: ITEMS[step.item], idx: step.item, reason: step.reason }));
    if (shopCat === 'ทั้งหมด') return ITEMS.map((item, idx) => ({ item, idx, reason: '' }));
    const cats = SHOP_TAB_CATS[shopCat] ?? [shopCat];
    return ITEMS.map((item, idx) => ({ item, idx, reason: '' })).filter(({ item }) => cats.includes(item.cat));
  })();
  /* ชิ้นถัดไปในเซ็ตแนะนำ = ชิ้นแรกของเซ็ตที่ยังไม่มีในช่องไอเทม */
  const recommendedOwned = new Set(hud?.items ?? []);
  const recommendedNextPos = recommendedBuild.findIndex(step => !recommendedOwned.has(step.item));
  const recommendedNext = recommendedNextPos >= 0 ? recommendedBuild[recommendedNextPos] : null;
  const recommendedNextItem = recommendedNext ? ITEMS[recommendedNext.item] : null;
  const recommendedNextAfford = recommendedNextItem ? (hud?.gold ?? 0) >= recommendedNextItem.price : false;
  const recommendedSlotsFull = (hud?.items.length ?? 0) >= 6 && !!recommendedNext;
  /* ===== Quick Buy ซื้อด่วนขณะเคลื่อนที่ =====
     แตะปุ่มซื้อ = ซื้อทันทีบน pointerdown (นิ้วที่ 2 แตะพร้อมจอยสติ๊ก
     นิ้วที่ 1 ได้ / คลิกเมาส์พร้อมปุ่มลูกศรเดินได้) ไม่หยุดเดิน ไม่เปิดร้าน
     ไม่ pause เกม ปุ่มไม่ disabled — ทองไม่พอ/ช่องเต็ม = สั่นการ์ด +
     ข้อความบนการ์ดเท่านั้น (โซนปุ่มหยุด propagation เองเหมือนปุ่มอัปสกิล) */
  const [qbMsg, setQbMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [qbShake, setQbShake] = useState(0);
  const qbMsgTimer = useRef<number | null>(null);
  const showQbMsg = (text: string, ok: boolean) => {
    setQbMsg({ text, ok });
    if (qbMsgTimer.current !== null) window.clearTimeout(qbMsgTimer.current);
    qbMsgTimer.current = window.setTimeout(() => setQbMsg(null), 1600);
  };
  const quickBuyTap = () => {
    const g = gameRef.current; if (!g) return;
    if (!recommendedNext || !recommendedNextItem) return;
    if (recommendedSlotsFull) { setQbShake(s => s + 1); showQbMsg('ช่องเต็ม', false); return; }
    if (!recommendedNextAfford) { setQbShake(s => s + 1); showQbMsg('ทองไม่พอ', false); return; }
    if (mpRef.current.role === 'guest') {
      queueAction('buy', recommendedNext.item);
      showQbMsg(`ซื้อ ${recommendedNextItem.name} แล้ว!`, true);
      return;
    }
    const ok = buyItem(g, playerOf(g), recommendedNext.item);
    if (ok) showQbMsg(`ซื้อ ${recommendedNextItem.name} แล้ว!`, true);
    else { setQbShake(s => s + 1); showQbMsg(g.shopMsg || 'ซื้อไม่ได้', false); }
  };
  const showPortraitLayout = isMobile;
  /* touch layout = every coarse-pointer device (phone held either way):
     top bar, joystick and skill buttons; desktop chrome only on PC */
  const touchLayout = isMobile || isTouch;
  /* portrait-only HUD rework: vertical coarse-pointer phones only.
     Landscape phones + desktop keep the previous layout untouched. */
  const portraitTouch = touchLayout && isPortrait;

  return (
    <div data-safe-area-inset-root className="h-[100dvh] w-full overflow-clip bg-[var(--bg)] text-[var(--ink)]"
      style={{ boxSizing: 'border-box', paddingTop: 'var(--safe-area-inset-top)' }}>

      <div className="px-mobile-frame mx-auto h-full w-full">
      {screen === 'title' ? (
        <div className="relative h-full w-full overflow-clip bg-[#f4efe1]">
          <canvas ref={titleCanvasRef} className="absolute inset-0" />
          <div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(900px 520px at 50% 38%, transparent 42%, rgba(244,239,225,0.55) 100%), linear-gradient(180deg, rgba(244,239,225,0.5), transparent 30%, transparent 64%, rgba(244,239,225,0.75))' }} />
          <HeroThumb kind="sword" team="blue" className="pointer-events-none absolute bottom-8 left-6 hidden h-48 w-44 md:block lg:left-16 lg:h-60 lg:w-56" />
          <HeroThumb kind="assassin" team="red" dir={-1} className="pointer-events-none absolute bottom-8 right-6 hidden h-48 w-44 md:block lg:right-16 lg:h-60 lg:w-56" />
          <div className="relative flex h-full flex-col items-center justify-center px-4 py-8 text-center">
            <h1 className="leading-[1.05]">
              <span className="title-logo block -rotate-2 text-[clamp(3rem,11vw,6.5rem)] font-bold text-[#22201c]">Sketch</span>
              <span className="title-logo-gold mt-1 block rotate-1 text-[clamp(3rem,11vw,6.5rem)] font-bold text-[#e8a100]">Legends</span>
            </h1>
            <div className="px-panel mt-6 -rotate-1 px-4 py-2 text-sm font-bold sm:text-base">
              <span className="text-[#1d7fd1]">MOBA {gameMode}</span> · {MODE_INFO[gameMode].lanesText} · ป้อมคริสตัล<span className="text-[#1d7fd1]">ฟ้า</span> ปะทะ <span className="text-[#e0323f]">แดง</span>
            </div>
            <div className="px-panel mt-5 w-full max-w-2xl -rotate-1 p-3">
              <div className="text-center text-lg font-extrabold">เลือกโหมด / แมพก่อนเล่น</div>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(['5v5', '3v3', '1v1'] as GameMode[]).map(m => {
                  const sel = gameMode === m;
                  return (
                    <button key={m} onClick={() => selectGameMode(m)} aria-pressed={sel}
                      className={`px-btn flex min-h-[64px] flex-col items-center justify-center gap-0.5 px-2 py-2.5 text-base font-extrabold leading-tight sm:text-lg ${sel ? 'bg-[#22201c] text-[#ffd60a]' : 'bg-[#fffdf4] text-[#22201c]/55'}`}
                      style={sel ? { borderWidth: 4, boxShadow: '5px 5px 0 rgba(70,64,52,0.7), 0 0 0 3px rgba(255,214,10,0.85)' } : undefined}>
                      <span>{sel ? '✓ ' : ''}{m === '5v5' ? '5v5 แมพเดิม' : m === '3v3' ? '3v3 Sketch Valley' : '1v1 Duel Page'}</span>
                      <span className={`text-[11px] font-bold ${sel ? 'text-[#fff3c4]' : 'text-[var(--muted)]'}`}>{MODE_INFO[m].mapName}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-2 text-center text-base font-extrabold text-[#14639f]">โหมดปัจจุบัน: {gameMode} · {MODE_INFO[gameMode].mapName}</div>
            </div>
            <div className="mt-8 flex w-full max-w-2xl flex-col items-stretch gap-3 px-2 sm:flex-row">
              <button onClick={() => { audioRef.current.unlock(); setMpMode('bot'); setRoomDraftMode(false); setMpStatus(''); setScreen('menu'); }}
                className="px-btn font-hand flex flex-1 -rotate-1 items-center justify-center gap-2 bg-[#ffd60a] px-4 py-4 text-2xl font-bold text-[#22201c]">
                <Play size={24} fill="currentColor" /> สู้กับบอท
              </button>
              <button disabled={waiting} onClick={() => { audioRef.current.unlock(); setMpMode('host'); setMpStatus(''); void createRoom(); }}
                className="px-btn font-hand flex flex-1 rotate-1 items-center justify-center gap-2 bg-[#7ce7ff] px-4 py-4 text-2xl font-bold text-[#22201c] disabled:opacity-60">
                <Swords size={24} /> {waiting ? 'กำลังโหลดห้อง...' : 'สร้างห้อง'}
              </button>
              <button onClick={() => { audioRef.current.unlock(); setMpMode('join'); setScreen('menu'); }}
                className="px-btn font-hand flex flex-1 -rotate-1 items-center justify-center gap-2 bg-[#ffb3ab] px-4 py-4 text-2xl font-bold text-[#22201c]">
                <Play size={24} /> เข้าร่วมห้อง
              </button>
            </div>
            <button onClick={() => startTraining(heroChoice)}
              className="px-btn font-hand mt-4 inline-flex rotate-1 items-center gap-2.5 bg-[#7ce7ff] px-8 py-3 text-2xl font-bold text-[#22201c]">
              <Target size={22} /> โหมดฝึก Training
            </button>
            <button onClick={() => setLoreOpen('universe')}
              className="px-btn font-hand mt-3 inline-flex -rotate-1 items-center gap-2.5 bg-[#fbf7ea] px-8 py-3 text-xl font-bold text-[#22201c]">
              📖 ประวัติจักรวาล
            </button>
            {waiting && <div className="px-panel mt-4 px-4 py-2 text-base font-extrabold">กำลังโหลดห้อง...</div>}
            {mpStatus && (
              <div className="px-panel mt-4 flex max-w-md flex-col items-center gap-2 px-4 py-3">
                <div className="text-base font-extrabold text-[#9a6200]">{mpStatus}</div>
                {mpStatus.includes('สร้างห้องไม่สำเร็จ') && (
                  <button disabled={waiting} onClick={() => { setMpMode('host'); setMpStatus(''); void createRoom(); }}
                    className="px-btn min-h-[48px] bg-[#ffd60a] px-6 py-3 text-lg font-extrabold text-[#22201c] disabled:opacity-60">
                    ลองอีกครั้ง
                  </button>
                )}
              </div>
            )}
            <div className="px-title-press px-blink font-pixel mt-6 text-sm text-[#22201c]">PRESS PLAY</div>
            <div className="px-title-desc mt-3 max-w-md rounded-xl bg-[rgba(251,247,234,0.85)] px-3 py-1.5 text-sm font-semibold text-[#3d372c]">
              เลือกฮีโร่ ทีมละ {MODE_TEAM_SIZE[gameMode]} ตำแหน่ง พังป้อมเปิดโล่ฐาน แล้วทำลายคริสตัลศัตรู เล่นกับบอทหรือสร้างห้องเล่นกับเพื่อน
            </div>
          </div>
        </div>
      ) : screen === 'menu' ? (
        <div className="px-ui px-menu h-full overflow-y-auto" style={{ background: 'radial-gradient(900px 520px at 15% -10%, rgba(56,182,255,0.20), transparent 60%), radial-gradient(900px 520px at 88% 108%, rgba(255,71,87,0.18), transparent 60%), #f4efe1' }}>
          <div className="px-grid mx-auto flex min-h-full w-full max-w-7xl flex-col items-center px-3 py-3 sm:px-4 sm:py-4">
            <div className="flex w-full max-w-4xl items-center justify-between gap-2">
              <button onClick={() => { if (roomDraftMode) { setRoomDraftMode(false); setScreen('lobby'); } else goBackOneStep(); }}
                className="px-btn relative z-10 min-h-[48px] min-w-[48px] bg-[#fffdf4] px-4 py-3 text-base font-extrabold text-[#22201c]">
                ← ย้อนกลับ{roomDraftMode ? 'ไปล็อบบี้ห้อง' : 'ไปหน้าเลือกโหมด'}
              </button>
              <span className="text-sm font-bold text-[var(--muted)]">{roomDraftMode ? 'ดราฟต์ของห้องนี้' : mpMode === 'bot' ? 'ดราฟต์สู้กับบอท' : mpMode === 'host' ? 'ดราฟต์ก่อนสร้างห้อง' : 'เลือกฮีโร่ก่อนเข้าห้อง'}</span>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
              <span className="border-2 border-[#222] bg-[#22201c] px-3 py-1.5 text-sm font-extrabold text-[#ffd60a] shadow-[3px_3px_0_rgba(70,64,52,0.55)]">
                โหมดปัจจุบัน: {gameMode} · {MODE_INFO[gameMode].mapName}
              </span>
              <button onClick={() => { if (roomDraftMode) { setRoomDraftMode(false); setScreen('lobby'); } else goBackOneStep(); }}
                className="px-btn bg-[#ffd60a] px-3 py-1.5 text-sm font-extrabold text-[#22201c]">
                เปลี่ยนโหมด (กลับเมนูหลัก)
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 text-[var(--muted)]">
              <Swords size={17} className="text-[var(--gold)]" />
              <span className="font-hand text-2xl font-bold text-[#22201c]">Sketch Legends</span>
              <span className="text-sm font-semibold">{gameMode} · {MODE_INFO[gameMode].lanesText}</span>
            </div>
            <h1 className="px-heading mt-1 text-center text-2xl font-extrabold sm:text-4xl">เลือกฮีโร่ของคุณ</h1>
            <p className="mt-1 max-w-2xl text-center text-xs text-[var(--muted)] sm:text-sm">
              ทีมน้ำเงิน {MODE_TEAM_SIZE[gameMode]} คน ปะทะทีมแดง {MODE_TEAM_SIZE[gameMode]} คน บนแผนที่ {MODE_INFO[gameMode].lanesText} พังป้อมเลนใดเลนหนึ่งให้ครบเพื่อเปิดโล่ แล้วทำลายคริสตัลฐานศัตรู
            </p>

            <div className="px-panel mt-3 flex w-full max-w-2xl flex-col items-center gap-2 p-2.5">
              <div className="px-mode-grid grid w-full grid-cols-3 gap-2">
                {([['bot', 'A. สู้กับบอท (ออฟไลน์)'], ['host', 'B. สร้างห้องเล่นกับเพื่อน'], ['join', 'C. เข้าร่วมห้อง']] as [MpRole, string][]).map(([mode, label]) => (
                  <button key={mode} disabled={waiting}
                    onClick={() => { setMpMode(mode); setMpStatus(''); }}
                    className={`px-2 py-2.5 text-sm font-bold disabled:opacity-50 ${mpMode === mode ? 'bg-[#ffd60a] text-[#22201c]' : 'bg-[#fffdf4] hover:bg-[#fdf3d0]'}`}>
                    {label}
                  </button>
                ))}
              </div>
              {mpMode !== 'bot' && (
                <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
                  <label htmlFor="player-name" className="font-semibold">ชื่อผู้เล่นของคุณ</label>
                  <input id="player-name" value={playerName} disabled={waiting} maxLength={18}
                    onChange={e => setPlayerName(e.target.value.slice(0, 18))}
                    placeholder="เช่น นักวาดตัวจี๊ด"
                    className="w-48 border-2 border-[#222] bg-[#fffdf4] px-3 py-2 text-center text-base font-bold text-[#22201c] shadow-[3px_3px_0_rgba(70,64,52,0.55)] outline-none focus:bg-[#fff3c4]" />
                </div>
              )}
              {mpMode === 'host' && (
                <div className="text-center text-sm text-[var(--muted)]">
                  ตั้งค่าฝั่งของคุณ ความยากบอทเติมช่องว่าง และดราฟต์ด้านล่าง แล้วกดสร้างห้อง จะได้รหัสห้อง sketch-legends-XXXX ไปส่งให้เพื่อน (โฮสต์ต้องเปิดเกมค้างไว้ตลอด)
                  <span className="block font-semibold text-[#14639f]">แชร์ลิงก์เกมด้วยปุ่ม Share ของหน้าแอป แล้วส่งรหัสห้องตาม ให้เพื่อนกดเข้าร่วมห้อง</span>
                </div>
              )}
              {mpMode === 'join' && (
                <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
                  <label htmlFor="room-code" className="font-semibold">รหัสห้อง sketch-legends-XXXX</label>
                  <input id="room-code" value={roomCodeInput} disabled={waiting}
                    onChange={e => setRoomCodeInput(normalizeRoomCode(e.target.value).slice(0, 6))}
                    placeholder="1234" inputMode="numeric" autoComplete="off" aria-label="รหัสห้อง sketch-legends-XXXX"
                    className="font-pixel w-44 border-2 border-[#222] bg-[#fffdf4] px-3 py-2 text-center text-xl tracking-[0.3em] text-[#22201c] shadow-[3px_3px_0_rgba(70,64,52,0.55)] outline-none focus:bg-[#fff3c4]" />
                  <span className="text-[var(--muted)]">เข้าล็อบบี้แล้วเลือกฮีโร่ ฝั่ง และกดพร้อมได้</span>
                </div>
              )}
              {mpMode === 'join' && (
                <div className="text-center text-xs leading-snug text-[var(--muted)] [overflow-wrap:anywhere]">โฮสต์ต้องเปิดเกมค้างไว้ในแท็บของเบราว์เซอร์เดียวกัน (เช่น เปิดอีกแท็บ) เพื่อนถึงจะเจอห้อง — หาไม่เจอให้โฮสต์เช็กว่าเกมยังเปิดอยู่แล้วลองใหม่</div>
              )}
              {mpStatus && <div className="text-center text-sm font-bold text-[#9a6200]">{mpStatus}</div>}
              {mpMode === 'join' && !waiting && (mpStatus.startsWith('ไม่พบห้องรหัส') || mpStatus.startsWith('เข้าร่วมห้องไม่สำเร็จ') || ['ห้องนี้เริ่มเกมไปแล้ว', 'ห้องเต็มแล้ว'].includes(mpStatus) || mpStatus.startsWith('รหัสห้องหมดอายุ')) && (
                <button onClick={() => { setMpStatus(''); void joinRoom(); }}
                  className="px-btn min-h-[48px] bg-[#ffd60a] px-6 py-2.5 text-base font-extrabold text-[#22201c]">
                  ลองใหม่อีกครั้ง
                </button>
              )}
              {waiting && (
                <button onClick={() => { stopWaiting(); mpRef.current = { role: 'bot', code: '', roomId: '', inputId: '' }; setMpStatus('ยกเลิกการรอแล้ว เล่นโหมดบอทได้เลย'); }}
                  className="bg-[#fffdf4] px-4 py-1.5 text-sm font-bold hover:bg-[#fdf3d0]">
                  ยกเลิกการรอ
                </button>
              )}
            </div>

            {/* pre-game setup: bot difficulty, spawn side, custom draft 5v5.
                Click a draft slot, then click a hero card below to fill it. */}
            <div className="px-panel mt-3 w-full max-w-4xl p-2.5 sm:p-3">
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
                <div className="flex flex-col items-center gap-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold">ระดับความเก่งบอท</span>
                    {(['easy', 'normal', 'hard'] as Difficulty[]).map(d => (
                      <button key={d} disabled={waiting} aria-pressed={difficulty === d}
                        onClick={() => selectDifficulty(d)}
                        title={DIFFICULTY_DESC[d]}
                        className={`px-3 py-1.5 text-sm font-bold disabled:opacity-50 ${difficulty === d ? 'bg-[#ffd60a] text-[#22201c] outline outline-2 outline-[#222]' : 'bg-[#fffdf4] hover:bg-[#fdf3d0]'}`}>
                        {difficulty === d ? '✓ ' : ''}{DIFFICULTY_LABEL[d]}
                      </button>
                    ))}
                  </div>
                  <div className="max-w-md text-center text-xs font-semibold leading-snug text-[#14639f] [overflow-wrap:anywhere]">
                    เลือกไว้: {DIFFICULTY_LABEL[difficulty]} — {DIFFICULTY_DESC[difficulty]}
                  </div>
                  <div className="text-center text-[11px] text-[var(--muted)]">ใช้ระดับนี้กับบอททั้งสองทีมในแมตช์ถัดไป</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold">ฝั่งเกิดของคุณ</span>
                  <button disabled={waiting} onClick={() => setPlayerSide('blue')}
                    className={`px-2.5 py-1.5 text-sm font-bold disabled:opacity-50 ${playerSide === 'blue' ? 'bg-[#a8cdf0] text-[#123a5e]' : 'bg-[#fffdf4] hover:bg-[#fdf3d0]'}`}>
                    น้ำเงิน ล่างซ้าย
                  </button>
                  <button disabled={waiting} onClick={() => setPlayerSide('red')}
                    className={`px-2.5 py-1.5 text-sm font-bold disabled:opacity-50 ${playerSide === 'red' ? 'bg-[#ffb3ab] text-[#7a1020]' : 'bg-[#fffdf4] hover:bg-[#fdf3d0]'}`}>
                    แดง บนขวา
                  </button>
                </div>

              </div>
              {(['mine', 'foe'] as const).map(side => (
                <div key={side} className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
                  <span className={`w-20 shrink-0 text-right text-sm font-extrabold ${side === 'mine' ? 'text-[#14639f]' : 'text-[#c81f2e]'}`}>
                    {side === 'mine' ? 'ทีมเรา' : 'ทีมตรงข้าม'}
                  </span>
                  {(side === 'mine' ? draftMine : draftFoe).map((kind, i) => {
                    const sel = draftSel?.side === side && draftSel.idx === i;
                    const slots = side === 'mine' ? BLUE_SLOTS : RED_SLOTS;
                    return (
                      <button key={i} disabled={waiting}
                        onClick={() => setDraftSel(sel ? null : { side, idx: i })}
                        title={`${slots[i].role} — คลิกแล้วเลือกฮีโร่ด้านล่าง`}
                        className={`flex w-[104px] flex-col items-center px-1 py-1 disabled:opacity-50 sm:w-[118px] ${sel ? 'bg-[#ffd60a]' : 'bg-[#fffdf4] hover:bg-[#fdf3d0]'}`}
                        style={sel ? { outline: '3px solid #222', outlineOffset: -3 } : undefined}>
                        {kind
                          ? <HeroThumb kind={kind} team={side === 'mine' ? playerSide : (playerSide === 'blue' ? 'red' : 'blue')} dir={side === 'mine' ? 1 : -1} className="h-10 w-full" />
                          : <span className="flex h-10 items-center text-lg font-extrabold text-[var(--muted)]">ว่าง</span>}
                        <span className="w-full truncate text-center text-[11px] font-bold leading-tight">
                          {side === 'mine' && i === playerSlot ? 'คุณ · ' : ''}{kind ? HERO_INFO[kind].name : slots[i].role}
                        </span>
                        <span className="text-[10px] leading-tight text-[var(--muted)]">{slots[i].role}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
              <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5 text-sm">
                <span className="font-bold">ช่องของคุณ</span>
                {BLUE_SLOTS.slice(0, MODE_TEAM_SIZE[gameMode]).map((slot, i) => (
                  <button key={i} disabled={waiting}
                    onClick={() => {
                      setPlayerSlot(i);
                      const k = draftMine[i];
                      if (k) { setHeroChoice(k); setDraftLocks(prev => ({ ...prev, mine: prev.mine.map((l, j) => (j === i ? true : l)) })); }
                    }}
                    className={`px-2 py-1 text-xs font-bold disabled:opacity-50 ${playerSlot === i ? 'bg-[#ffd60a] text-[#22201c]' : 'bg-[#fffdf4] hover:bg-[#fdf3d0]'}`}>
                    {i + 1} {slot.role}
                  </button>
                ))}
              </div>
              <div className="mt-1.5 text-center text-xs font-semibold text-[#9a6200]">
                {draftMsg || 'คลิกช่องดราฟต์แล้วคลิกการ์ดฮีโร่ด้านล่างเพื่อจัดทีมทั้งสองฝั่ง หรือกดสุ่มดราฟ (รองรับครบ 12 ตัว)'}
              </div>
            </div>

            <div className="mt-3 flex w-full max-w-4xl gap-2.5">
              <button disabled={waiting} onClick={randomFillDraft}
                className="px-btn font-hand flex flex-[2] items-center justify-center gap-2 bg-[#ffd60a] px-4 py-4 text-2xl font-extrabold text-[#22201c] disabled:opacity-50">
                <Sparkles size={26} /> สุ่มดราฟ
              </button>
              <button disabled={waiting} onClick={clearDraft}
                className="px-btn font-hand flex flex-1 items-center justify-center gap-2 bg-[#fffdf4] px-4 py-4 text-xl font-extrabold text-[#22201c] disabled:opacity-50">
                <RotateCcw size={22} /> ล้างดราฟต์
              </button>
            </div>
            <div className="mt-3 flex w-full max-w-4xl justify-center">
              <button onClick={() => { setLoreHero(heroChoice); setLoreOpen('hero'); }}
                className="px-btn font-hand inline-flex -rotate-1 items-center gap-2 bg-[#fbf7ea] px-6 py-2.5 text-lg font-bold text-[#22201c]">
                📖 ประวัติตัวละคร · {HERO_INFO[heroChoice].en}
              </button>
            </div>
            <div className="px-menu-hero-grid mt-3 grid w-full grid-cols-2 gap-2.5 min-[560px]:grid-cols-3 min-[980px]:grid-cols-6 sm:gap-3">
              {(Object.keys(HERO_INFO) as HeroKind[]).map(kind => {
                const h = HERO_INFO[kind];
                const selected = heroChoice === kind;
                return (
                  <button key={kind} onClick={() => pickHeroForDraft(kind)}
                    className={`overflow-hidden text-left ${selected ? 'bg-[#fff6d8]' : 'bg-[#fbf7ea] hover:bg-[#fffdf4]'}`}
                    style={selected
                      ? { border: `3px solid ${h.accent}`, boxShadow: `4px 4px 0 rgba(70,64,52,0.55), 0 0 0 2px ${h.accent}55` }
                      : { border: '2px solid #222', boxShadow: '4px 4px 0 rgba(70,64,52,0.5)' }}>
                    <div className="relative flex h-24 items-end justify-center overflow-hidden min-[700px]:h-[104px] xl:h-28"
                      style={{ background: `radial-gradient(300px 180px at 50% 88%, ${h.accent}40, transparent 70%), repeating-linear-gradient(180deg, transparent 0 29px, rgba(110,150,190,0.25) 29px 30px), #f8f2df` }}>
                      <HeroThumb kind={kind} team="blue" className="h-full w-full max-w-[190px]" />
                      <span className="absolute bottom-8 right-2.5 border-2 border-[#222] px-2 py-0.5 text-xs font-extrabold text-[#22201c] shadow-[2px_2px_0_rgba(70,64,52,0.55)]" style={{ background: atkRangeColor(h.range) }}>{atkRangeLabel(h.range)} · {h.range}</span>
                      {(kind === 'scissor' || kind === 'stamp') && <span className="absolute left-2.5 top-2.5 -rotate-6 border-2 border-[#222] bg-[#e0323f] px-2 py-0.5 text-xs font-extrabold tracking-wide text-white shadow-[2px_2px_0_rgba(70,64,52,0.55)]">NEW</span>}
                      {selected && <span className="absolute right-2.5 top-2.5 -rotate-2 border-2 border-[#222] px-2.5 py-0.5 text-xs font-bold text-[#22201c] shadow-[2px_2px_0_rgba(70,64,52,0.55)]" style={{ background: h.accent }}>เลือกอยู่</span>}
                    </div>
                    <div className="p-2.5 sm:p-3">
                      <div className="text-base font-bold leading-tight sm:text-lg">{h.name}</div>
                      <div className="text-xs font-semibold tracking-wide" style={{ color: h.accent }}>{h.en}</div>
                      <div className="mt-1 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                        <span className="border border-[#222] px-1.5 py-0.5 text-[#22201c]" style={{ background: h.accent }}>{h.role}</span>
                        <span className="border border-[#222]/40 bg-white/60 px-1.5 py-0.5">{h.lane}</span>
                        <span className="border border-[#222]/40 bg-white/60 px-1.5 py-0.5">{h.dtype === 'magic' ? 'ดาเมจเวท' : 'ดาเมจกายภาพ'}</span>
                        <span className="border-2 border-[#222] px-1.5 py-0.5 font-extrabold text-[#22201c]" style={{ background: atkRangeColor(h.range) }}>{atkRangeLabel(h.range)} {h.range}</span>
                      </div>
                      <div className="mt-1 hidden text-xs leading-snug text-[var(--muted)] min-[900px]:block">{h.desc}</div>
                      <div className="mt-1.5 space-y-0.5 text-[11px]">
                        {([['เลือด', h.hp, 1400, '#3ddc84'], ['ดาเมจ', h.dmg, 80, '#ff9e00'], ['ระยะ', h.range, 360, '#4cc9f0'], ['เร็ว', h.speed, 350, '#c77dff']] as const).map(([label, val, max, col]) => (
                          <div key={label} className="flex items-center gap-1.5">
                            <span className="w-9 shrink-0 text-[var(--muted)]">{label}</span>
                            <div className="flex flex-1 gap-[2px]" aria-hidden>
                              {Array.from({ length: 10 }).map((_, bi) => (
                                <span key={bi} className="h-2.5 min-w-0 flex-1 border border-[#222]/60"
                                  style={bi < Math.round((val / max) * 10)
                                    ? { background: col }
                                    : { background: 'rgba(34,32,28,0.08)' }} />
                              ))}
                            </div>
                            <span className="font-pixel w-10 text-right text-sm">{val}</span>
                          </div>
                        ))}
                      </div>
                      <span role="button" tabIndex={0} aria-label={`ประวัติตัวละคร ${h.en}`}
                        onClick={e => { e.stopPropagation(); setLoreHero(kind); setLoreOpen('hero'); }}
                        onKeyDown={e => { if (e.key === 'Enter') { e.stopPropagation(); setLoreHero(kind); setLoreOpen('hero'); } }}
                        className="mt-1.5 inline-block border-2 border-[#222] bg-[#fff3c4] px-2 py-1 text-[11px] font-extrabold text-[#22201c] shadow-[2px_2px_0_rgba(70,64,52,0.5)] active:scale-95">
                        📖 ประวัติตัวละคร
                      </span>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {h.skills.map((s, i) => (
                          <span key={s} className="border border-[#222]/35 bg-white/60 px-1.5 py-0.5 text-[10px] font-medium">
                            <b className="font-pixel text-xs text-[#9a6200]">{skillKeys[i]}</b> {s}
                            <span className="text-[#2b6fd8]"> {HERO_MANA[kind].costs[i]} มานา · CD {HERO_MANA[kind].cds[i]}วิ</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="px-panel mt-3 flex w-full max-w-3xl flex-col items-center gap-1 p-2.5">
              <div className="text-sm font-bold">พรีวิวทีม {gameMode} · ทีมละ {MODE_TEAM_SIZE[gameMode]} ตัว · ทีมเราเกิดฝั่ง{sideLabel(playerSide)} · ศัตรูเกิดฝั่ง{sideLabel(playerSide === 'blue' ? 'red' : 'blue')}</div>
              <div className="flex flex-wrap items-start justify-center gap-2 sm:gap-3">
                {teamLineup.map((kind, i) => (
                  <div key={i} className="flex w-[62px] flex-col items-center text-center sm:w-[76px]">
                    <HeroThumb kind={kind} team={playerSide} className="h-12 w-full sm:h-14" />
                    <div className="mt-0.5 text-[11px] font-semibold leading-tight">{i === mySlot ? 'คุณ' : HERO_INFO[kind].name}</div>
                    <div className="text-[10px] text-[var(--muted)]">{BLUE_SLOTS[i].role}</div>
                  </div>
                ))}
                <div className="font-hand flex h-16 items-center px-1 text-3xl font-bold text-[#e0323f] sm:h-20">VS</div>
                {foeLineup.map((kind, i) => (
                  <div key={i} className="flex w-[62px] flex-col items-center text-center sm:w-[76px]">
                    <HeroThumb kind={kind} team={playerSide === 'blue' ? 'red' : 'blue'} dir={-1} className="h-12 w-full sm:h-14" />
                    <div className="mt-0.5 text-[11px] font-semibold leading-tight">{HERO_INFO[kind].name}</div>
                    <div className="text-[10px] text-[var(--muted)]">{RED_SLOTS[i].role}</div>
                  </div>
                ))}
              </div>
            </div>

            <button disabled={waiting}
              onClick={() => {
                if (roomDraftMode) {
                  if (mpRef.current.role === 'host') { setRoomDraftMode(false); void startRoomGame(); }
                  else setDraftMsg('รอโฮสต์เริ่มเกมในห้องนี้...');
                  return;
                }
                if (mpMode === 'host') void createRoom();
                else if (mpMode === 'join') void joinRoom();
                else {
                  /* ดราฟต์ไม่ครบ = ค้างอยู่หน้าดราฟต์ ห้ามเด้ง/ห้ามเริ่ม */
                  if (!draftMine.every(Boolean) || !draftFoe.every(Boolean)) {
                    setDraftMsg(`ดราฟต์ยังไม่ครบ ทีมละ ${MODE_TEAM_SIZE[gameMode]} ตัวก่อนถึงจะเริ่มเกมได้ คลิกช่องแล้วเลือกฮีโร่ หรือกดสุ่มดราฟ`);
                    return;
                  }
                  mpRef.current = { role: 'bot', code: '', roomId: '', inputId: '' };
                  setMpConn('');
                  const draft = { mine: draftMine as HeroKind[], foe: draftFoe as HeroKind[] };
                  startGame(draft.mine[playerSlot], undefined, false, {
                    mode: gameMode, difficulty, playerSide, mine: draft.mine, foe: draft.foe, playerSlot,
                  });
                }
              }}
              className="px-btn mt-3 flex -rotate-1 items-center gap-2.5 bg-[#ffd60a] px-10 py-3 text-xl font-extrabold text-[#22201c] disabled:opacity-50">
              <Play size={24} fill="currentColor" />
              {waiting ? 'กำลังโหลดห้อง...' : roomDraftMode ? (mpRef.current.role === 'host' ? 'เริ่มเกมในห้องนี้' : 'รอโฮสต์เริ่มเกม...') : mpMode === 'host' ? 'สร้างห้อง' : mpMode === 'join' ? 'เข้าร่วมห้อง' : `เริ่มสู้กับบอท ${gameMode}`}
            </button>
            <div className="mt-2 text-center text-sm text-[var(--muted)]">
              {mpMode === 'join'
                ? <>เข้าล็อบบี้แล้วเลือกฝั่ง/ช่อง/ฮีโร่เองได้ · ร้านค้าเปิด/ปิดด้วย M</>
                : <>คุณเกิดฝั่ง<b className={playerSide === 'red' ? 'text-[#e0323f]' : 'text-[#1d7fd1]'}>{sideLabel(playerSide)}</b> ตำแหน่ง <b>{BLUE_SLOTS[mySlot].role}</b> · บอท{DIFFICULTY_LABEL[difficulty]} · ร้านค้าเปิด/ปิดด้วย M</>}
            </div>
            <button disabled={waiting} onClick={() => startTraining(heroChoice)}
              className="px-btn mt-3 flex rotate-1 items-center gap-2.5 bg-[#7ce7ff] px-8 py-2.5 text-lg font-extrabold text-[#22201c] disabled:opacity-50">
              <Target size={21} /> เข้าห้องฝึก Training ด้วย {HERO_INFO[heroChoice].name}
            </button>
            <div className="mt-1.5 text-center text-xs text-[var(--muted)]">ฝึกสกิล เสกบอท/หุ่นฝึก วัดระยะ ไม่มีแพ้ชนะ แยกจากแมตช์ปกติ</div>

            <div className="px-panel px-keys mt-6 grid w-full max-w-3xl grid-cols-2 gap-x-6 gap-y-2 p-4 text-[13px] text-[var(--muted)] sm:grid-cols-3">
              <span><b>คลิกขวา</b> เดินไปจุดนั้น (กดค้างเปลี่ยนจุดต่อเนื่อง)</span>
              <span><b>ปุ่มลูกศร ↑↓←→</b> เดิน</span>
              <span><b>คลิกซ้ายศัตรู / Space</b> โจมตี</span>
              <span><b>Q W E R</b> สกิลระยะใกล้ (กรรไกร/ยางลบ/ไม้บรรทัด/ดินสอ/ปากกา/กาว) กดทีเดียวออกทันที ล็อกศัตรูใกล้สุดอัตโนมัติ · สกิลระยะไกลกดค้างเล็งเมาส์ ปล่อยยิง</span>
              <span><b>M</b> เปิด/ปิดร้านไอเทมแก้ทาง · <b>B</b> Recall กลับฐาน · <b>Tab</b> สกอร์บอร์ด</span>
              <span><b>Y</b> ล็อกกล้อง · <b>มือถือ</b> จอยซ้าย + ลากเล็งสกิล</span>
            </div>


          </div>
        </div>
      ) : screen === 'lobby' ? (
        <div className="px-ui px-menu h-full overflow-y-auto" style={{ background: 'radial-gradient(900px 520px at 15% -10%, rgba(56,182,255,0.20), transparent 60%), radial-gradient(900px 520px at 88% 108%, rgba(255,71,87,0.18), transparent 60%), #f4efe1' }}>
          <div className="px-grid mx-auto flex min-h-full w-full max-w-5xl flex-col items-center px-3 py-4 sm:px-4">
            <div className="flex w-full max-w-2xl items-center justify-between gap-2">
              <button onClick={() => goBackOneStep()}
                className="px-btn relative z-10 min-h-[48px] min-w-[48px] bg-[#ffb3ab] px-4 py-3 text-base font-extrabold text-[#7a1020]">
                ← ออกจากห้องไปหน้าเลือกโหมด
              </button>
              <span className="text-sm font-bold text-[var(--muted)]">ผู้เล่นในห้อง {lobbyPlayers.length}/{MODE_TEAM_SIZE[gameMode] * 2} คน</span>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
              <span className="border-2 border-[#222] bg-[#22201c] px-3 py-1.5 text-sm font-extrabold text-[#ffd60a] shadow-[3px_3px_0_rgba(70,64,52,0.55)]">
                โหมดปัจจุบัน: {gameMode} · {MODE_INFO[gameMode].mapName}
              </span>
              {(['5v5', '3v3', '1v1'] as GameMode[]).map(m => (
                <button key={m} disabled={mpRef.current.role !== 'host'} aria-pressed={gameMode === m}
                  onClick={() => void setRoomMode(m)}
                  title={mpRef.current.role === 'host' ? `เปลี่ยนโหมดห้องเป็น ${m} · ${MODE_INFO[m].mapName}` : 'โฮสต์เป็นคนเลือกโหมด'}
                  className={`px-btn px-3 py-1.5 text-sm font-extrabold disabled:opacity-60 ${gameMode === m ? 'bg-[#22201c] text-[#ffd60a]' : 'bg-[#fffdf4] text-[#22201c]'}`}>
                  {gameMode === m ? '✓ ' : ''}{m}
                </button>
              ))}
              <span className="text-xs font-semibold text-[var(--muted)]">{mpRef.current.role === 'host' ? 'โฮสต์เปลี่ยนโหมดในห้องได้เลย เพื่อนเห็นตามทันที' : 'โฮสต์เป็นคนเลือกโหมด'}</span>
            </div>
            <h1 className="px-heading text-center text-3xl font-extrabold sm:text-4xl">ล็อบบี้ห้องเล่นกับเพื่อน</h1>
            {(waiting || lobbyPlayers.length === 0) && <div className="px-panel mt-3 px-4 py-2 text-base font-extrabold">กำลังโหลดห้อง...</div>}
            <div className="mt-1 text-center text-base font-extrabold">ชื่อห้อง: ห้องของ {mpRef.current.roomValue?.hostName || mpRef.current.name || 'โฮสต์'} · รหัสห้อง sketch-legends-{hostCode || mpRef.current.code}</div>
            <div className="px-panel mt-3 flex w-full max-w-2xl flex-col items-center gap-2 p-3 text-center">
              <div className="text-sm font-bold text-[var(--muted)]">รหัสห้อง (ส่งให้เพื่อนกดเข้าร่วมห้อง)</div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <input id="lobby-code" readOnly value={hostCode ? `sketch-legends-${hostCode}` : ''} aria-label="รหัสห้อง sketch-legends-XXXX"
                  className="font-pixel w-full max-w-[430px] border-2 border-[#222] bg-[#fff3c4] px-3 py-2 text-center text-xl font-bold tracking-[0.06em] text-[#22201c] shadow-[4px_4px_0_rgba(70,64,52,0.55)] outline-none min-[560px]:text-3xl" />
                <button className="bg-[#ffd60a] px-4 py-2.5 font-extrabold text-[#22201c]"
                  onClick={() => {
                    const el = document.getElementById('lobby-code') as HTMLInputElement | null;
                    if (el) { el.focus(); el.select(); document.execCommand('copy'); setCopiedMsg('คัดลอกรหัสห้องแล้ว ส่งให้เพื่อนได้เลย'); }
                  }}>คัดลอกรหัส</button>
              </div>
              {copiedMsg && <div className="text-sm font-bold text-[#1e8a4c]">{copiedMsg}</div>}
              <div className="px-blink text-base font-extrabold text-[#14639f]">กำลังรอเพื่อน... {lobbyPlayers.length}/{MODE_TEAM_SIZE[gameMode] * 2} คน</div>
              <div className="text-sm font-semibold text-[#14639f]">ขั้นตอน: แชร์ลิงก์เกมด้วยปุ่ม Share ของหน้าแอป แล้วส่งรหัสห้องนี้ตาม ให้เพื่อนเปิดเกมแล้วกด “เข้าร่วมห้อง”</div>
              <div className="text-sm text-[var(--muted)]">
                {mpRef.current.role === 'host'
                  ? <>คุณคือโฮสต์ เกิดฝั่ง{sideLabel(myLobby.team)} · บอท{DIFFICULTY_LABEL[roomDifficulty]}เติมช่องว่าง · กดเริ่มเกมเมื่อพร้อม (เริ่มเลยก็ได้ ไม่ต้องรอครบ)</>
                  : <>คุณอยู่ฝั่ง{sideLabel(myLobby.team)} ช่อง {myLobby.slot + 1} · รอโฮสต์กดเริ่มเกม</>}
              </div>
              <button type="button" onClick={() => switchTeam()}
                className="px-btn min-h-[48px] bg-[#ffd60a] px-6 py-3 text-base font-extrabold text-[#22201c]">
                {myLobby.team === 'blue' ? 'ย้ายไปทีมแดง' : 'ย้ายไปทีมน้ำเงิน'}
              </button>
              <div className="text-xs font-semibold text-[var(--muted)]">กด 1 ครั้งย้ายทีมทันที ย้ายได้ตลอดก่อนเริ่มเกม ถ้าอีกทีมเต็มจะบอกว่า “ทีมนี้เต็มแล้ว”</div>
              {mpStatus && <div className="text-sm font-bold text-[#9a6200]">{mpStatus}</div>}
              <div className="mt-1 w-full border-t-2 border-dashed border-[#222]/30 pt-2">
                <div className="text-sm font-extrabold">ตั้งค่าห้อง · ระดับความเก่งบอท {mpRef.current.role === 'host' ? '(โฮสต์เปลี่ยนได้)' : '(โฮสต์เป็นคนเลือก)'}</div>
                <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5">
                  {(['easy', 'normal', 'hard'] as Difficulty[]).map(d => (
                    <button key={d} disabled={mpRef.current.role !== 'host'}
                      aria-pressed={roomDifficulty === d} onClick={() => void setRoomDifficulty(d)}
                      title={DIFFICULTY_DESC[d]}
                      className={`px-3 py-1.5 text-sm font-bold disabled:opacity-60 ${roomDifficulty === d ? 'bg-[#ffd60a] text-[#22201c] outline outline-2 outline-[#222]' : 'bg-[#fffdf4] hover:bg-[#fdf3d0]'}`}>
                      {roomDifficulty === d ? '✓ ' : ''}{DIFFICULTY_LABEL[d]}
                    </button>
                  ))}
                </div>
                <div className="mt-1 text-xs font-semibold leading-snug text-[#14639f] [overflow-wrap:anywhere]">
                  ห้องนี้: {DIFFICULTY_LABEL[roomDifficulty]} — {DIFFICULTY_DESC[roomDifficulty]}
                </div>
              </div>
            </div>

            <div className="mt-3 grid w-full gap-3 sm:grid-cols-2">
              {(['blue', 'red'] as const).map(team => (
                <div key={team} className="px-panel p-3">
                  <div className={`text-center text-lg font-extrabold ${team === 'blue' ? 'text-[#14639f]' : 'text-[#c81f2e]'}`}>
                    ทีม{sideLabel(team)} {lobbyPlayers.filter(p => p.team === team).length}/{MODE_TEAM_SIZE[gameMode]}{myLobby.team === team ? ' (ฝั่งคุณ)' : ''}
                  </div>
                  <div className="mt-2 space-y-1.5">
                    {Array.from({ length: MODE_TEAM_SIZE[gameMode] }, (_, slot) => slot).map(slot => {
                      const occupant = lobbyPlayers.find(p => p.team === team && p.slot === slot);
                      /* ตัวเอง = key ตรงกับรหัสผู้เล่นของเครื่องนี้ (Host = 'host',
                         คน Join = identity ของเครื่อง) ไม่ใช่ inputId
                         (รหัส record) — เดิมเช็คผิดจนแถวของคน Join ถูกปิด */
                      const isMe = occupant
                        ? (mpRef.current.role === 'host' ? !!occupant.isHost : occupant.key === identityRef.current)
                        : myLobby.team === team && myLobby.slot === slot;
                      const role = (team === 'blue' ? BLUE_SLOTS : RED_SLOTS)[slot].role;
                      return (
                        <button key={slot} disabled={!!occupant && !isMe}
                          onClick={() => { if (!occupant) switchToSlot(team, slot); }}
                          className={`flex w-full items-center gap-2 px-2.5 py-2 text-left text-sm ${isMe ? 'bg-[#fff3c4]' : occupant ? 'bg-white/70' : 'bg-white/40 hover:bg-[#fdf3d0]'} disabled:opacity-90`}
                          style={isMe ? { outline: '3px solid #222', outlineOffset: -3 } : undefined}>
                          {occupant
                            ? <HeroThumb kind={occupant.hero} team={team} dir={team === 'red' ? -1 : 1} className="h-10 w-12 shrink-0" />
                            : <span className="flex h-10 w-12 shrink-0 items-center justify-center text-xs font-bold text-[var(--muted)]">บอท</span>}
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-bold [overflow-wrap:anywhere]">
                              {occupant ? `${isMe ? 'คุณ · ' : ''}${occupant.name}${occupant.isHost ? ' (โฮสต์)' : ''}` : isMe ? 'คุณ (รอโฮสต์ยืนยันช่อง)' : 'ช่องว่าง — บอทเติมอัตโนมัติ'}
                            </span>
                            <span className="block truncate text-xs text-[var(--muted)]">
                              {occupant ? `${HERO_INFO[occupant.hero].name} · ${role}` : `${role} · คลิกเพื่อย้ายมาฝั่งนี้ช่องนี้`}
                            </span>
                          </span>
                          {occupant && (
                            <span className={`shrink-0 border-2 border-[#222] px-2 py-0.5 text-xs font-extrabold ${occupant.ready ? 'bg-[#3ddc84] text-[#10331f]' : 'bg-white/70 text-[var(--muted)]'}`}>
                              {occupant.ready ? 'พร้อม ✓' : 'ยังไม่พร้อม'}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="px-panel mt-3 w-full p-3">
              <div className="text-center text-sm font-bold">เลือกฮีโร่ของคุณ: {HERO_INFO[heroChoice].name}</div>
              <div className="mt-2 grid grid-cols-4 gap-1.5 sm:grid-cols-6">
                {(Object.keys(HERO_INFO) as HeroKind[]).map(kind => (
                  <button key={kind} title={HERO_INFO[kind].name}
                    onClick={() => { setHeroChoice(kind); mpRef.current = { ...mpRef.current, hero: kind, guestHero: kind }; }}
                    className={`flex flex-col items-center px-1 py-1.5 ${heroChoice === kind ? 'bg-[#ffd60a]' : 'bg-white/70 hover:bg-[#fdf3d0]'}`}
                    style={heroChoice === kind ? { outline: '3px solid #222', outlineOffset: -3 } : undefined}>
                    <HeroThumb kind={kind} team={myLobby.team} className="h-11 w-full" />
                    <span className="w-full truncate text-center text-[10px] font-bold leading-tight">{HERO_INFO[kind].en}</span>
                    <span className="w-full truncate text-center text-[10px] font-extrabold leading-tight" style={{ color: atkRangeColor(HERO_INFO[kind].range) }}>{atkRangeLabel(HERO_INFO[kind].range)} {HERO_INFO[kind].range}</span>
                  </button>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <button onClick={() => updateMyLobby({ ready: !myLobby.ready })}
                  className={`px-6 py-3 text-lg font-extrabold ${myLobby.ready ? 'bg-[#3ddc84] text-[#10331f]' : 'bg-white/80 text-[#22201c]'}`}>
                  {myLobby.ready ? 'พร้อมแล้ว ✓ (กดยกเลิก)' : 'กดพร้อม (Ready)'}
                </button>
                {mpRef.current.role === 'host' && (
                  <button onClick={() => void startRoomGame()}
                    className="bg-[#ffd60a] px-8 py-3 text-lg font-extrabold text-[#22201c]">
                    เริ่มเกม ({lobbyPlayers.filter(p => p.ready).length}/{Math.max(1, lobbyPlayers.length)} พร้อม)
                  </button>
                )}
                <button onClick={() => leaveRoom(true)}
                  className="bg-[#ffb3ab] px-6 py-3 text-lg font-extrabold text-[#7a1020]">ออกห้อง</button>
              </div>
              <div className="mt-2 text-center text-xs text-[var(--muted)]">
                ผู้เล่นในห้อง {lobbyPlayers.length}/{MODE_TEAM_SIZE[gameMode] * 2} คน · ช่องว่างเป็นบอท{DIFFICULTY_LABEL[roomDifficulty]}เติมให้ครบ {gameMode} · คลิกช่องว่างเพื่อเปลี่ยนฝั่ง/ช่อง
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="px-ui px-game relative h-full w-full select-none overflow-clip overscroll-none bg-[#1c1a16]"
          style={shopOpen ? { touchAction: 'auto' } : { touchAction: 'none' }}
          onContextMenu={e => e.preventDefault()}
          onWheel={e => {
            const g = gameRef.current;
            if (g && g.aimActive && g.aimSlot === 1 && playerOf(g).kind === 'healer' && e.deltaY !== 0) {
              g.wallOffset += (e.deltaY > 0 ? 1 : -1) * (Math.PI / 12);
            }
          }}>
          <div className="absolute inset-0 bg-[#f4efe1]">
          <h1 className="sr-only">{training ? 'ห้องฝึก Training Sketch Legends' : `สนามรบ Sketch Legends ${hudMode} ${MODE_INFO[hudMode].lanesText}`}</h1>
          <canvas ref={canvasRef} className="absolute left-0 top-0 touch-none"
            style={{ inset: 0, width: '100%', height: '100%' }}
            onPointerDown={onCanvasPointerDown} onPointerMove={onCanvasPointerMove}
            onPointerUp={onCanvasPointerUp} onContextMenu={e => e.preventDefault()} />
          {/* Guest-only net debug overlay: tiny corner pill, right edge
              below the top bar / desktop buttons — clear of QWER, shop,
              joystick and the HP bar in both portrait and landscape.
              pointer-events-none so it can never block input. */}
          {isGuestView && (
            <div className={`pointer-events-none absolute right-1 z-30 border-2 border-[#222] bg-[rgba(251,247,234,0.88)] px-1.5 py-0.5 text-[10px] font-bold leading-tight text-[#22201c] ${touchLayout ? 'top-[92px]' : 'top-[64px]'}`}
              style={{ borderRadius: '10px 3px 9px 3px / 3px 9px 3px 10px' }}>
              <span className="num">Ping: {guestPing.last >= 0 ? `${guestPing.last}ms` : '--'}{guestPing.avg >= 0 ? ` (avg ${guestPing.avg})` : ''} · netPending: {guestPing.pending}</span>
            </div>
          )}
          {/* Mobile top bar (portrait + landscape phones): compact
              HP/mana/level/gold/shop/minimap/score — one slim strip at
              the top edge, never covering the middle. */}
          {touchLayout && (
            <div className={`px-touch-top absolute left-0 right-0 top-0 border-b-2 border-[#222] bg-[rgba(251,247,234,0.96)] px-1.5 pb-1 pt-1 ${(boardOpen || shopOpen) ? 'z-[80]' : 'z-20'} ${portraitTouch ? 'px-portrait-top' : ''}`}>
              <div className="flex items-center gap-1.5">
                <button aria-label="กลับเมนู" onClick={() => {
                  if (mpRef.current.role !== 'bot') leaveRoom(true);
                  else { gameRef.current = null; setMpConn(''); setTraining(false); setScreen(training ? 'title' : 'menu'); }
                }} className="flex h-10 w-10 shrink-0 items-center justify-center bg-[var(--panel)]"><Home size={18} /></button>
                <span className="font-pixel flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[#222] bg-[#fbf7ea] text-base">{hud?.level ?? 1}</span>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="relative h-4 overflow-hidden border-2 border-[#222] bg-[#fbf7ea]">
                    <div className="h-full bg-gradient-to-r from-[#1fae5f] to-[#3ddc84]" style={{ width: `${hud ? (hud.hp / hud.maxHp) * 100 : 100}%` }} />
                    <span className="num absolute inset-0 flex items-center justify-center text-[10px] font-bold text-[#173d26]">{hud?.hp ?? 0}/{hud?.maxHp ?? 0}</span>
                  </div>
                  <div className="relative h-3 overflow-hidden border-2 border-[#222] bg-[#fbf7ea]">
                    <div className="h-full bg-gradient-to-r from-[#2b6fd8] to-[#4cc9f0]" style={{ width: `${hud ? (hud.mp / hud.maxMp) * 100 : 100}%` }} />
                    <span className="num absolute inset-0 flex items-center justify-center text-[9px] font-bold text-[#123a5e]">{hud?.mp ?? 0}/{hud?.maxMp ?? 0}</span>
                  </div>
                </div>
                {portraitTouch && <BuffBar hud={hud} circle />}
                <span className="num flex shrink-0 items-center gap-0.5 text-xs font-bold text-[#9a6200]"><Coins size={13} />{hud?.gold ?? 0}</span>
                <button aria-label="ร้านค้า" onClick={() => { setBoardOpen(false); setShopOpen(v => !v); }} className="flex h-10 w-10 shrink-0 items-center justify-center bg-[var(--panel)]"><ShoppingBag size={19} /></button>
                <button aria-label="เมนูสกอร์บอร์ด" onClick={() => { setShopOpen(false); setBoardOpen(v => !v); }} className="flex h-10 w-10 shrink-0 items-center justify-center bg-[var(--panel)]"><ListOrdered size={19} /></button>
              </div>
              <div className="px-top-second mt-1.5 flex items-center gap-1.5">
                {!training && !portraitTouch && (
                <div className="shrink-0 overflow-hidden border-2 border-[#222] bg-[#f4efe1] shadow-[2px_2px_0_rgba(70,64,52,0.55)]" style={{ borderRadius: '18px 4px 16px 4px / 4px 16px 4px 18px' }}>
                  <canvas ref={minimapRef} className={`cursor-pointer ${isLandscapePhone ? 'px-minimap-touch h-[32px] w-[56px]' : 'h-[44px] w-[76px]'}`}
                    onClick={e => {
                      const g = gameRef.current; if (!g) return;
                      const lp = localPoint(e.currentTarget as HTMLElement, e.clientX, e.clientY);
                      /* โหมดจำลอง: ใช้ขนาดโลคัล ห้ามใช้ bounding rect (หมุนแล้วสลับแกน) */
                      const wp = minimapToWorld(lp.x, lp.y, (e.currentTarget as HTMLElement).offsetWidth, (e.currentTarget as HTMLElement).offsetHeight);
                      g.camLocked = false; g.camX = wp.x; g.camY = wp.y; clampCamera(g);
                    }} />
                </div>
                )}
                <div className={`font-pixel flex flex-1 items-center justify-center gap-x-2 gap-y-0.5 border-2 border-[#222] bg-[var(--panel)] px-2 py-1 text-sm ${portraitTouch ? 'px-portrait-bossrow flex-nowrap overflow-x-auto overflow-y-hidden' : 'flex-wrap'}`}>
                  <span className="text-[#14639f]">{hud?.scoreBlue ?? 0}</span>
                  <span>{fmtTime(hud?.time ?? 0)}</span>
                  <span className="text-[#c81f2e]">{hud?.scoreRed ?? 0}</span>
                  <CampChip hud={hud} kind="blue" compact mini={portraitTouch && !bossOpen} />
                  <CampChip hud={hud} kind="red" compact mini={portraitTouch && !bossOpen} />
                  {(hud?.dragonIn ?? -1) >= 0 && (
                    <span className={`num flex items-center gap-1 border border-[#222] px-1 py-0.5 text-[10px] font-extrabold leading-none ${hud?.dragonAlive ? 'bg-[#ffe1e4] text-[#c81f2e]' : 'bg-[#fbf7ea] text-[#22201c]'}`}>
                      <Flame size={11} className={hud?.dragonAlive ? 'px-blink' : ''} />{portraitTouch && !bossOpen ? (hud?.dragonAlive ? '!' : hud?.dragonIn) : (hud?.dragonAlive ? 'CRAYLORD พร้อมสู้' : `CRAYLORD เกิดใน ${hud?.dragonIn}วิ`)}
                    </span>
                  )}
                  {(hud?.baronIn ?? -1) >= 0 && (
                    <span className={`num flex items-center gap-1 border border-[#222] px-1 py-0.5 text-[10px] font-extrabold leading-none ${hud?.baronAlive ? 'bg-[#ede9fe] text-[#6d28d9]' : 'bg-[#fbf7ea] text-[#22201c]'}`}>
                      <Ghost size={11} className={hud?.baronAlive ? 'px-blink' : ''} />{portraitTouch && !bossOpen ? (hud?.baronAlive ? '!' : hud?.baronIn) : (hud?.baronAlive ? 'INKLORD พร้อมสู้' : `INKLORD เกิดใน ${hud?.baronIn}วิ`)}
                    </span>
                  )}
                </div>
              </div>
              {training && <div className="mt-1 flex items-center justify-center gap-1 text-xs font-extrabold text-[#22201c]"><Target size={13} /> TRAINING · {fmtTime(hud?.time ?? 0)}</div>}
            </div>
          )}
          {/* Portrait minimap, restored: top-left, directly below the
              score/time bar, 90x90 (22vw) with a thin ink frame. It sits
              below the HP bar and clear of the item column / joystick /
              skill fan. Same map content as before (heroes, towers,
              creeps) — only visibility + position + size restored. */}
          {touchLayout && portraitTouch && !training && (
            <div className="pointer-events-auto absolute left-2 top-[82px] z-20 overflow-hidden border-2 border-[#222] bg-[#f4efe1] shadow-[3px_3px_0_rgba(70,64,52,0.55)]" style={{ borderRadius: '10px 3px 9px 3px / 3px 9px 3px 10px', width: 'min(90px, 22vw)', height: 'min(90px, 22vw)' }}>
              <canvas ref={minimapRef} {...minimapHandlers} className="h-full w-full cursor-pointer" aria-label="มินิแมพ แตะเพื่อย้ายกล้อง" />
            </div>
          )}
          {aimArmed >= 0 && (
            <div className="pointer-events-none absolute left-1/2 top-[22%] z-30 -translate-x-1/2 whitespace-nowrap border-2 border-[#222] bg-[#ffd60a] px-4 py-1.5 text-sm font-extrabold shadow-[3px_3px_0_rgba(70,64,52,0.55)]">
              สกิล {skillKeys[aimArmed]} พร้อมเล็ง — แตะจุดบนสนามเพื่อใช้ · แตะปุ่มสกิลอีกครั้งเพื่อยกเลิก
            </div>
          )}

          {training ? (
            <div className={`pointer-events-none absolute left-1/2 top-2 ${touchLayout ? 'hidden' : 'flex'} -translate-x-1/2 flex-col items-center gap-1 sm:top-3`}>
              <div className="flex items-center gap-2 border-2 border-[#222] bg-[#7ce7ff] px-4 py-1.5 text-base font-extrabold text-[#22201c] shadow-[4px_4px_0_rgba(70,64,52,0.55)]" style={{ borderRadius: '255px 14px 225px 14px / 14px 225px 14px 255px' }}>
                <Target size={17} /> TRAINING <span className="num text-sm font-bold">{fmtTime(hud?.time ?? 0)}</span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <CampChip hud={hud} kind="blue" />
                <CampChip hud={hud} kind="red" />
                {(hud?.dragonIn ?? -1) >= 0 && (
                  <span className={`num flex items-center gap-1.5 border-2 border-[#222] px-2 py-1 text-xs font-extrabold shadow-[3px_3px_0_rgba(70,64,52,0.55)] ${hud?.dragonAlive ? 'bg-[#ffe1e4] text-[#c81f2e]' : 'bg-[var(--panel)] text-[#22201c]'}`}>
                    <Flame size={13} className={hud?.dragonAlive ? 'px-blink' : ''} />{hud?.dragonAlive ? 'CRAYLORD พร้อมสู้' : `CRAYLORD เกิดใน ${hud?.dragonIn}วิ`}
                  </span>
                )}
                {(hud?.baronIn ?? -1) >= 0 && (
                  <span className={`num flex items-center gap-1.5 border-2 border-[#222] px-2 py-1 text-xs font-extrabold shadow-[3px_3px_0_rgba(70,64,52,0.55)] ${hud?.baronAlive ? 'bg-[#ede9fe] text-[#6d28d9]' : 'bg-[var(--panel)] text-[#22201c]'}`}>
                    <Ghost size={13} className={hud?.baronAlive ? 'px-blink' : ''} />{hud?.baronAlive ? 'INKLORD พร้อมสู้' : `INKLORD เกิดใน ${hud?.baronIn}วิ`}
                  </span>
                )}
              </div>
            </div>
          ) : (
          <div className={`pointer-events-none absolute left-1/2 top-2 ${touchLayout ? 'hidden' : 'flex'} -translate-x-1/2 flex-col items-center gap-1 sm:top-3`}>
            <div className="flex items-stretch overflow-hidden border-2 border-[#222] bg-[var(--panel)] shadow-[4px_4px_0_rgba(70,64,52,0.55)]" style={{ borderRadius: '255px 14px 225px 14px / 14px 225px 14px 255px' }}>
              <div className="font-pixel flex items-center bg-[rgba(56,182,255,0.35)] px-3 py-1.5 text-xl text-[#14639f] sm:px-5">{hud?.scoreBlue ?? 0}</div>
              <div className="font-pixel flex items-center px-3 py-1.5 text-lg">{fmtTime(hud?.time ?? 0)}</div>
              <div className="font-pixel flex items-center bg-[rgba(255,71,87,0.32)] px-3 py-1.5 text-xl text-[#c81f2e] sm:px-5">{hud?.scoreRed ?? 0}</div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <CampChip hud={hud} kind="blue" />
              <CampChip hud={hud} kind="red" />
              {(hud?.dragonIn ?? -1) >= 0 && (
                <span className={`num flex items-center gap-1.5 border-2 border-[#222] px-2 py-1 text-xs font-extrabold shadow-[3px_3px_0_rgba(70,64,52,0.55)] ${hud?.dragonAlive ? 'bg-[#ffe1e4] text-[#c81f2e]' : 'bg-[var(--panel)] text-[#22201c]'}`}>
                  <Flame size={13} className={hud?.dragonAlive ? 'px-blink' : ''} />{hud?.dragonAlive ? 'CRAYLORD พร้อมสู้' : `CRAYLORD เกิดใน ${hud?.dragonIn}วิ`}
                </span>
              )}
              {(hud?.baronIn ?? -1) >= 0 && (
                <span className={`num flex items-center gap-1.5 border-2 border-[#222] px-2 py-1 text-xs font-extrabold shadow-[3px_3px_0_rgba(70,64,52,0.55)] ${hud?.baronAlive ? 'bg-[#ede9fe] text-[#6d28d9]' : 'bg-[var(--panel)] text-[#22201c]'}`}>
                  <Ghost size={13} className={hud?.baronAlive ? 'px-blink' : ''} />{hud?.baronAlive ? 'INKLORD พร้อมสู้' : `INKLORD เกิดใน ${hud?.baronIn}วิ`}
                </span>
              )}
            </div>
          </div>
          )}

          {mpConn && (
            <div className={`pointer-events-none absolute left-1/2 ${touchLayout ? 'top-[116px]' : 'top-14 sm:top-16'} max-w-[92vw] -translate-x-1/2 truncate border-2 border-[#222] bg-[var(--panel)] px-3 py-1 text-xs font-bold text-[#14639f] shadow-[3px_3px_0_rgba(70,64,52,0.55)]`}>
              {mpConn}{mpRef.current.code ? ` · ห้อง ${mpRef.current.code}` : ''}
            </div>
          )}
          {/* Landscape is the recommended phone layout; portrait keeps
              playing with the dismissible rotate hint above. */}

          {!training && !touchLayout && (
          <button aria-label="กลับเมนู" onClick={() => {
            if (mpRef.current.role !== 'bot') leaveRoom(true);
            else { gameRef.current = null; setMpConn(''); setTraining(false); setScreen(training ? 'title' : 'menu'); }
          }} className="absolute left-2 top-2 z-[85] flex h-10 items-center gap-1.5 bg-[var(--panel)] px-2.5 text-sm font-extrabold sm:left-3 sm:top-3"><Home size={18} /> เมนู</button>
          )}
          {!training && !touchLayout && (
          <div className="px-panel pointer-events-none absolute left-2 top-14 hidden w-48 bg-[var(--panel)] p-2.5 text-xs min-[700px]:block sm:left-3 sm:top-16">
            <div className="flex items-center gap-1.5 font-bold"><Target size={14} className="text-[#e0323f]" /> {hud?.redBaseShielded ? `พังป้อมเลนใดเลนหนึ่งให้ครบ ${towersPerLane} ตัว` : 'โล่ฐานศัตรูเปิดแล้ว บุกคริสตัลเลย!'}</div>
            <div className="mt-1.5 space-y-1">
              <div className="font-bold">คุณอยู่ฝั่ง{sideLabel(playerTeam === 'red' ? 'red' : 'blue')}</div>
              <div className="flex items-center gap-1.5"><span className="w-16 shrink-0 text-[var(--muted)]">ป้อมศัตรูเหลือ</span>
                <span className={`num font-bold ${playerTeam === 'red' ? 'text-[#14639f]' : 'text-[#c81f2e]'}`}>{hud?.redTowers ?? totalTowers} / {totalTowers}</span>
                <span className="text-[var(--muted)]">ป้อมเรา</span>
                <span className={`num font-bold ${playerTeam === 'red' ? 'text-[#c81f2e]' : 'text-[#14639f]'}`}>{hud?.blueTowers ?? totalTowers} / {totalTowers}</span></div>
              <div className="flex items-center gap-1.5"><span className="w-16 shrink-0 text-[var(--muted)]">คริสตัลศัตรู</span>
                <div className="h-2 flex-1 overflow-hidden rounded border border-[#222]/40 bg-black/10"><div className={`h-full ${playerTeam === 'red' ? 'bg-[#1d7fd1]' : 'bg-[#e0323f]'}`} style={{ width: `${(hud?.redBaseFrac ?? 1) * 100}%` }} /></div></div>
            </div>
          </div>
          )}

          {!touchLayout && (<div className={`absolute top-2 flex items-center gap-1.5 sm:top-3 sm:gap-2 ${(boardOpen || shopOpen) ? 'z-[80]' : ''}`} style={{ right: 'max(0.5rem, env(safe-area-inset-right))' }}>
            <div className="num hidden items-center gap-1.5 border-2 border-[#222] bg-[var(--panel)] px-2.5 py-1.5 text-base font-bold shadow-[3px_3px_0_rgba(70,64,52,0.55)] min-[560px]:flex" style={{ borderRadius: '225px 12px 255px 12px / 12px 255px 12px 225px' }}>
              <Skull size={15} className="text-[var(--muted)]" /> {hud?.kills ?? 0}/{hud?.deaths ?? 0}/{hud?.assists ?? 0}
            </div>
            <div className="num flex items-center gap-1.5 border-2 border-[#222] bg-[#fff3c4] px-2.5 py-1.5 text-base font-bold text-[#9a6200] shadow-[3px_3px_0_rgba(70,64,52,0.55)]" style={{ borderRadius: '225px 12px 255px 12px / 12px 255px 12px 225px' }}>
              <Coins size={15} /> {hud?.gold ?? 0}
            </div>
            <button aria-label="ร้านค้า (กด M เปิด/ปิด)" title="ร้านค้า — กด M เปิด/ปิด" onClick={() => { setBoardOpen(false); setShopOpen(v => !v); }} className="relative bg-[var(--panel)] p-2 transition hover:bg-[#fff3c4]">
              <ShoppingBag size={18} />
              {/* ตัวอักษร M บนปุ่มร้านค้า (แถบนี้แสดงเฉพาะ PC ไม่ใช่จอสัมผัส) */}
              <span className="font-pixel absolute -right-1.5 -top-1.5 z-10 border border-[#222] bg-[#22201c] px-1 py-0.5 text-[10px] leading-none text-[#ffd60a]">M</span>
            </button>
            <button aria-label="สกอร์บอร์ด" onClick={() => { setShopOpen(false); setBoardOpen(v => !v); }} className="bg-[var(--panel)] p-2 transition hover:bg-[#fff3c4]">
              <ListOrdered size={18} />
            </button>
            <button aria-label="ล็อกกล้อง" onClick={() => { const g = gameRef.current; if (g) { g.camLocked = !g.camLocked; if (g.camLocked) { const p = playerOf(g); g.camX = p.x; g.camY = p.y; } } }}
              className="bg-[var(--panel)] p-2 transition hover:bg-[#fff3c4]">
              {hud?.camLocked === false ? <LockOpen size={18} className="text-[var(--gold)]" /> : <Lock size={18} />}
            </button>
            <button aria-label="เสียง" onClick={() => setMuted(v => !v)} className="bg-[var(--panel)] p-2 transition hover:bg-[#fff3c4]">
              {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            {mpRef.current.role !== 'bot' && (
              <button onClick={() => leaveRoom(true)}
                className="bg-[#ffb3ab] px-2.5 py-1.5 text-sm font-extrabold text-[#7a1020] transition hover:bg-[#ff9d94]">
                ออกห้อง
              </button>
            )}
            <button aria-label="กลับเมนู" onClick={() => {
              if (mpRef.current.role !== 'bot') leaveRoom(true);
              else { gameRef.current = null; setMpConn(''); setTraining(false); setScreen(training ? 'title' : 'menu'); }
            }}
              className="bg-[var(--panel)] p-2 transition hover:bg-[#fff3c4]">
              <Home size={18} />
            </button>
          </div>)}

          {hud?.announce && !hud.over && !hud.dead && (
            <div key={hud.announce} className={`px-banner-fade pointer-events-none absolute left-1/2 ${portraitTouch ? 'top-[186px]' : touchLayout ? 'top-[104px]' : 'top-[188px]'} z-30 max-w-[92vw] -translate-x-1/2 border-2 border-[#222] bg-[#fff3c4] text-center font-extrabold text-[#22201c] shadow-[4px_4px_0_rgba(70,64,52,0.55)]`} style={{ borderRadius: '255px 14px 225px 14px / 14px 225px 14px 255px', fontSize: 12, padding: '6px 10px', lineHeight: 1.35, whiteSpace: 'normal', overflowWrap: 'anywhere' }}>
              {hud.announce}
            </div>
          )}

          {!training && !touchLayout && (
          <div className={`absolute overflow-hidden border-2 border-[#222] bg-[#f4efe1] shadow-[4px_4px_0_rgba(70,64,52,0.55)] ${showPortraitLayout ? 'right-2 top-[7.5rem]' : 'left-2 top-16 sm:left-3'}`} style={{ borderRadius: '18px 4px 16px 4px / 4px 16px 4px 18px' }}>
            <canvas ref={minimapRef} className={showPortraitLayout ? 'h-[58px] w-[96px] cursor-pointer' : 'h-[76px] w-[124px] cursor-pointer sm:h-[112px] sm:w-[190px]'}
              onClick={e => {
                const g = gameRef.current; if (!g) return;
                const lp = localPoint(e.currentTarget as HTMLElement, e.clientX, e.clientY);
                /* localPoint ให้พิกัดในกรอบที่หมุนแล้ว: ใช้ขนาดโลคัล (offset)
                   ห้ามใช้ bounding rect — ตอนหมุน 90° กว้าง/สูงจะสลับกัน */
                const wp = minimapToWorld(lp.x, lp.y, (e.currentTarget as HTMLElement).offsetWidth, (e.currentTarget as HTMLElement).offsetHeight);
                g.camLocked = false;
                g.camX = wp.x; g.camY = wp.y;
                clampCamera(g);
              }} />
          </div>
          )}

          {training && (
            <div className={`px-train-wrap absolute left-2 z-20 w-[min(276px,90vw)] sm:left-3 ${isLandscapePhone ? 'top-[62px] w-[min(232px,46vw)]' : touchLayout ? 'top-[108px]' : 'top-14 sm:top-16'}`}>
              <div className="mb-1 flex flex-wrap items-center gap-1">
                <span className="border-2 border-[#222] bg-[#22201c] px-2 py-1 text-xs font-extrabold text-[#ffd60a] shadow-[2px_2px_0_rgba(70,64,52,0.55)]">
                  โหมดปัจจุบัน: {gameMode} · {MODE_INFO[gameMode].mapName}
                </span>
                <button onClick={() => { gameRef.current = null; setMpConn(''); setTraining(false); setScreen('title'); }}
                  className="px-btn bg-[#ffd60a] px-2 py-1 text-xs font-extrabold text-[#22201c]">
                  เปลี่ยนโหมด
                </button>
              </div>
              <div className="flex items-stretch gap-1">
                <button aria-expanded={trainPanelOpen} aria-label={trainPanelOpen ? 'พับแผงเครื่องมือฝึก' : 'เปิดแผงเครื่องมือฝึก'} onClick={() => setTrainPanelOpen(v => !v)}
                  className="flex min-h-[44px] flex-1 items-center gap-2 bg-[#7ce7ff] px-2.5 py-2 text-[13px] font-extrabold text-[#22201c]">
                  <Target size={16} /> เครื่องมือฝึก {trainPanelOpen ? '▾ พับเก็บ' : '▸ เปิดแผง'}
                </button>
                {trainPanelOpen && (
                  <button aria-label="ปิดแผงเครื่องมือฝึก" onClick={() => setTrainPanelOpen(false)}
                    className="flex h-12 w-12 shrink-0 items-center justify-center bg-[#e0323f] text-white">
                    <X size={22} />
                  </button>
                )}
              </div>
              {trainPanelOpen && (
                <div className="mt-2 flex w-full items-stretch gap-1">

                <div ref={trainScrollRef}
                  onScroll={updateTrainScrollState}
                  className="px-panel px-train-panel px-train-scroll max-h-[78dvh] min-h-0 min-w-0 flex-1 overflow-hidden p-2 text-[12px] [@media(min-width:821px)]:max-h-[80dvh]"
                  style={{ touchAction: 'none', overscrollBehavior: 'contain', paddingBottom: 24 }}
                  onPointerDown={e => e.stopPropagation()}
                  onTouchStart={e => e.stopPropagation()}
                  onWheel={e => e.stopPropagation()}>
                  <div className="font-bold">เปลี่ยนฮีโร่ผู้เล่น</div>
                  <div className="mt-1 grid grid-cols-4 gap-1">
                    {(Object.keys(HERO_INFO) as HeroKind[]).map(kind => (
                      <button key={kind} title={HERO_INFO[kind].name}
                        onClick={() => trainAction((g, p) => {
                          if (p.kind === kind) return;
                          const nu = makeUnit('blue', kind, p.x, p.y, HERO_INFO[kind].name, sprFor(kind, 'blue'), 1, 'ห้องฝึก', true);
                          nu.gold = p.gold; nu.items = [...p.items];
                          for (const idx of nu.items) applyItemStats(nu, ITEMS[idx], 1);
                          nu.facing = p.facing; nu.faceDir = p.faceDir;
                          applyTrainLevel(nu, p.level);
                          /* hero swap keeps the level, unlocked/upgraded
                             skills and unspent points — never re-locks */
                          nu.skillLevels = [...(p.skillLevels ?? [1, 0, 0, 0])];
                          nu.skillPoints = p.skillPoints ?? 0;
                          syncTrainingSkills(nu);
                          g.units[g.units.indexOf(p)] = nu;
                          g.heroKind = kind; g.attackTarget = -1;
                          setHeroChoice(kind);
                          burst(g, nu.x, nu.y - 60, HERO_INFO[kind].accent, 30, 240, 4);
                        })}
                        className={`px-1 py-1.5 text-[11px] font-bold leading-tight ${heroChoice === kind ? 'bg-[#ffd60a]' : 'bg-white/70'}`}>
                        {HERO_INFO[kind].en.split(' ')[0]}
                      </button>
                    ))}
                  </div>

                  <div className="mt-3 font-bold">เสกบอทศัตรู</div>
                  <div className="mt-1 grid grid-cols-4 gap-1">
                    {(Object.keys(HERO_INFO) as HeroKind[]).map(kind => (
                      <button key={kind} title={HERO_INFO[kind].name} onClick={() => setSpawnKind(kind)}
                        className={`px-1 py-1.5 text-[11px] font-bold leading-tight ${spawnKind === kind ? 'bg-[#ffb3ab]' : 'bg-white/70'}`}>
                        {HERO_INFO[kind].en.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                  <div className="mt-1.5 grid grid-cols-2 gap-1">
                    {([['dummy', 'ยืนนิ่งหุ่นฝึก'], ['wander', 'เดินวน'], ['attack', 'โจมตีผู้เล่น'], ['skill', 'ใช้สกิลใส่ผู้เล่น']] as const).map(([m, label]) => (
                      <button key={m} onClick={() => setSpawnMode(m)}
                        className={`px-1 py-1.5 text-[12px] font-bold ${spawnMode === m ? 'bg-[#ffd60a]' : 'bg-white/70'}`}>{label}</button>
                    ))}
                  </div>
                  <div className="mt-1.5 flex items-center gap-1">
                    <span className="w-12 shrink-0 font-semibold">จำนวน</span>
                    {[1, 3, 5].map(n => (
                      <button key={n} onClick={() => setSpawnCount(n)}
                        className={`flex-1 py-1.5 font-bold ${spawnCount === n ? 'bg-[#ffd60a]' : 'bg-white/70'}`}>{n} ตัว</button>
                    ))}
                  </div>
                  <div className="mt-1.5 flex items-center gap-1">
                    <span className="w-12 shrink-0 font-semibold">เลเวล</span>
                    {[1, 5, 10, 15].map(n => (
                      <button key={n} onClick={() => setSpawnLevel(n)}
                        className={`flex-1 py-1.5 font-bold ${spawnLevel === n ? 'bg-[#ffd60a]' : 'bg-white/70'}`}>Lv{n}</button>
                    ))}
                  </div>
                  <div className="mt-1.5 flex items-center gap-1">
                    <span className="w-12 shrink-0 font-semibold">ไอเทมบอท</span>
                    {([['none', 'ไม่มีของ'], ['mid', 'ของกลางเกม'], ['full', 'ของเต็มเซ็ต']] as const).map(([gear, label]) => (
                      <button key={gear} onClick={() => setSpawnGear(gear)}
                        className={`flex-1 px-1 py-1.5 text-[12px] font-bold ${spawnGear === gear ? 'bg-[#ffd60a]' : 'bg-white/70'}`}>{label}</button>
                    ))}
                  </div>
                  <button onClick={() => trainAction(g => spawnTrainHero(g, spawnKind, 'red', spawnMode, spawnLevel, spawnCount, spawnGear))}
                    className="mt-2 w-full bg-[#e0323f] py-2 font-extrabold text-white">
                    เสกบอทศัตรู {spawnCount} ตัว
                  </button>
                  <button onClick={() => trainAction(g => trainBotsBuyNow(g))}
                    className="mt-1.5 w-full bg-[#fff3c4] py-2 font-extrabold text-[#9a6200]">
                    ให้บอทในสนามซื้อของทันที (เทสต์ build)
                  </button>
                  <div className="mt-1.5 grid grid-cols-2 gap-1">
                    <button onClick={() => trainAction(g => spawnTrainHero(g, spawnKind, 'blue', 'ally', spawnLevel, 1, spawnGear))}
                      className="bg-[#a8cdf0] px-1 py-2 font-bold">เสกเพื่อนร่วมทีม</button>
                    <button onClick={() => trainAction(g => spawnTrainTower(g))}
                      className="bg-[#f2a7a7] px-1 py-2 font-bold">เสกป้อมฝึก</button>
                    <button onClick={() => trainAction(g => spawnTrainMinions(g, 'blue'))}
                      className="bg-white/70 px-1 py-2 font-bold">มินเนี่ยนเพื่อน ×4</button>
                    <button onClick={() => trainAction(g => spawnTrainMinions(g, 'red'))}
                      className="bg-white/70 px-1 py-2 font-bold">มินเนี่ยนศัตรู ×4</button>
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-1">
                    <button onClick={() => trainAction((g, p) => {
                      g.units = [p]; g.projs = []; g.zones = []; g.attackTarget = -1; g.hasMove = false;
                      announce(g, 'ล้างสนามแล้ว');
                    })} className="bg-[#22201c] px-1 py-2 font-bold text-white">ล้างสนาม</button>
                    <button onClick={() => trainAction((g, p) => {
                      p.x = TRAIN_CENTER.x; p.y = TRAIN_CENTER.y; p.prevX = p.x; p.prevY = p.y;
                      g.camX = p.x; g.camY = p.y; g.hasMove = false;
                    })} className="bg-white/70 px-1 py-2 font-bold">กลางแมพ</button>
                    <button onClick={() => trainAction((g, p) => {
                      p.x = TRAIN_HOME.x; p.y = TRAIN_HOME.y; p.prevX = p.x; p.prevY = p.y;
                      g.camX = p.x; g.camY = p.y; g.hasMove = false;
                    })} className="bg-white/70 px-1 py-2 font-bold">วาร์ปจุดเกิด</button>
                  </div>
                  <div className="mt-1.5 grid grid-cols-2 gap-1">
                    <button onClick={() => trainAction((g, p) => {
                      p.x = BLUE_HOME.x + 170; p.y = BLUE_HOME.y; p.prevX = p.x; p.prevY = p.y;
                      p.faceDir = 1; g.camX = p.x; g.camY = p.y; g.camLocked = true; g.hasMove = false;
                      announce(g, 'วาร์ปฐานน้ำเงิน ล่างซ้าย (จุดเกิด/บ่อฮีลฝั่งน้ำเงิน)');
                    })} className="bg-[#a8cdf0] px-1 py-2 font-bold">วาร์ปฐานน้ำเงิน ล่างซ้าย</button>
                    <button onClick={() => trainAction((g, p) => {
                      p.x = RED_HOME.x - 170; p.y = RED_HOME.y; p.prevX = p.x; p.prevY = p.y;
                      p.faceDir = -1; g.camX = p.x; g.camY = p.y; g.camLocked = true; g.hasMove = false;
                      announce(g, 'วาร์ปฐานแดง บนขวา (จุดเกิด/บ่อฮีลฝั่งแดง)');
                    })} className="bg-[#ffb3ab] px-1 py-2 font-bold">วาร์ปฐานแดง บนขวา</button>
                  </div>

                  <div className="mt-3 font-bold">สวิตช์ทดสอบ</div>
                  <div className="mt-1 grid grid-cols-2 gap-1">
                    {([
                      ['noCd', 'คูลดาวน์ 0'], ['infMana', 'มานาไม่จำกัด'],
                      ['god', 'ผู้เล่นอมตะ'], ['botImmortal', 'บอทเหลือ 1 HP'],
                      ['showDmg', 'เลขดาเมจลอย'], ['showHitbox', 'Hitbox/วงระยะ'],
                      ['slowmo', 'สโลว์โมชั่น 0.5x'], ['towerFire', 'ป้อมฝึกยิง'],
                    ] as [keyof TrainState, string][]).map(([key, label]) => (
                      <button key={key} onClick={() => updateTrain({ [key]: !trainCfg[key] } as Partial<TrainState>)}
                        className={`px-1 py-1.5 text-[12px] font-bold ${trainCfg[key] ? 'bg-[#3ddc84] text-[#10331f]' : 'bg-white/70 text-[var(--muted)]'}`}>
                        {trainCfg[key] ? '● ' : '○ '}{label}
                      </button>
                    ))}
                  </div>
                  <div className="mt-1.5 flex items-center gap-1">
                    <span className="w-16 shrink-0 font-semibold">วงระยะ</span>
                    {([[-1, 'โจมตี'], [0, 'Q'], [1, 'W'], [2, 'E'], [3, 'R']] as [number, string][]).map(([slot, label]) => (
                      <button key={label} onClick={() => updateTrain({ ringSlot: slot })}
                        className={`flex-1 py-1.5 font-bold ${trainCfg.ringSlot === slot ? 'bg-[#7ce7ff]' : 'bg-white/70'}`}>{label}</button>
                    ))}
                  </div>

                  <div className="mt-3 font-bold">ผู้เล่น</div>
                  <div className="mt-1 grid grid-cols-3 gap-1">
                    <button onClick={() => trainAction((g, p) => {
                      if (p.level < 15) {
                        applyTrainLevel(p, p.level + 1);
                        floatText(g, p.x, p.y - 130, 'LEVEL UP!', '#c07f00', 22);
                        if (p.level < 15) floatText(g, p.x, p.y - 162, `+1 แต้มสกิล (มี ${p.skillPoints}) กด + เหนือสกิลเพื่ออัป`, '#c07f00', 18);
                        else announce(g, 'เลเวล 15 ตันแล้ว สกิล Q/W/E/R เต็มทุกสกิล ใช้ได้ทันที');
                      } else { syncTrainingSkills(p); announce(g, 'เลเวลตันแล้ว สกิลเต็มทุกสกิล'); }
                    })}
                      className="bg-white/70 px-1 py-2 font-bold">เลเวล +1</button>
                    <button onClick={() => trainAction((g, p) => {
                      applyTrainLevel(p, 15);
                      floatText(g, p.x, p.y - 130, 'LEVEL 15 MAX!', '#c07f00', 22);
                      announce(g, 'เลเวล 15 ตันแล้ว สกิล Q/W/E Lv.5 · R Lv.3 ใช้ได้ทันทีทุกสกิล');
                    })}
                      className="bg-white/70 px-1 py-2 font-bold">เลเวลตัน</button>
                    <button onClick={() => trainAction((g, p) => { p.cds = [0, 0, 0, 0]; })}
                      className="bg-white/70 px-1 py-2 font-bold">รีเซ็ตคูลดาวน์</button>
                    <button onClick={() => trainAction((g, p) => { p.hp = p.maxHp; p.mp = p.maxMp; p.dead = false; })}
                      className="bg-[#b7f0cd] px-1 py-2 font-bold">ฮีลเต็ม</button>
                    <button onClick={() => trainAction((g, p) => { p.gold += 5000; floatText(g, p.x, p.y - 120, '+5000 ทอง', '#c07f00', 20); })}
                      className="bg-[#fff3c4] px-1 py-2 font-bold">ทอง +5000</button>
                    <button onClick={() => setShopOpen(true)}
                      className="bg-[#fff3c4] px-1 py-2 font-bold">เปิดร้านไอเทม</button>
                  </div>

                  <div className="mt-3 font-bold">ยิงสกิลทดสอบ (เล็งตามเมาส์ปัจจุบัน)</div>
                  <div className="px-train-qwer mt-1 grid grid-cols-4 gap-1.5">
                    {[0, 1, 2, 3].map(slot => (
                      <button key={slot} aria-label={`ยิงสกิลทดสอบ ${'QWER'[slot]}`} onClick={() => doSkill(slot)}
                        className="min-h-[52px] bg-[#ffd60a] py-2 text-base font-extrabold">{'QWER'[slot]}</button>
                    ))}
                  </div>

                  <div className="num mt-3 space-y-0.5 border-2 border-dashed border-[#222]/50 bg-white/60 p-2 text-[12px] leading-snug">
                    <div className="font-sans font-bold">แผงดีบัก</div>
                    <div>FPS {hud?.fps ?? 0} · ฮีโร่ในสนาม {hud?.heroCount ?? 1} · ยูนิต {hud?.unitCount ?? 1}</div>
                    <div>isPlayer = {hud?.playerCount ?? 1} ตัว {(hud?.playerCount ?? 1) === 1 ? '✓' : '⚠ ต้องเป็น 1!'}</div>
                    <div className="[overflow-wrap:anywhere]">ผู้เล่น: {hud?.playerName || HERO_INFO[heroChoice].name}</div>
                    <div>ทิศเล็งเมาส์ {hud?.aimDeg ?? 0}°</div>
                    <div className="[overflow-wrap:anywhere]">สกิลล่าสุด: {hud?.lastSkill || '—'}</div>
                    <div>เลเวลฮีโร่ {hud?.level ?? 1} · สกิล Q/W/E/R Lv.{(hud?.skillLevels ?? [1, 0, 0, 0]).join('/')} · แต้มสกิล {hud?.skillPoints ?? 0}</div>
                  </div>

                  <button onClick={() => { gameRef.current = null; setTraining(false); setScreen('title'); }}
                    className="mt-3 w-full bg-[#22201c] py-2.5 font-extrabold text-white">
                    ออกห้องฝึก กลับหน้าแรก
                  </button>
                  <div className="mt-2 text-[11px] leading-snug text-[var(--muted)]">
                    เดิน: คลิกขวา / ลูกศร / จอยซ้าย · สกิล Q W E R เล็งเมาส์ · คลิกซ้ายโจมตี
                  </div>
                </div>
                {/* ▲▼ arrows: OUTSIDE the panel list on its right edge (never
                    over a hero/spawn button), 44px+ targets, hold to repeat,
                    disabled/dimmed at both ends */}
                <div className="z-10 flex w-14 shrink-0 flex-col items-center gap-1 bg-[var(--surface)] py-0.5 sm:w-16" style={{ flexShrink: 0, height: '100%', position: 'sticky', top: 0 }}
                  onPointerDown={e => e.stopPropagation()} onTouchStart={e => e.stopPropagation()}>
                  <button type="button" aria-label="เลื่อนแผงฝึกขึ้น" disabled={!trainScroll.top}
                    onPointerDown={e => startTrainHold(-1, e)}
                    onPointerUp={() => stopTrainHold()} onPointerCancel={() => stopTrainHold()} onPointerLeave={() => stopTrainHold()}
                    style={{ touchAction: 'manipulation' }}
                    className="flex h-[52px] w-[52px] shrink-0 items-center justify-center border-2 border-[#222] bg-[#7ce7ff] text-lg font-extrabold leading-none text-[#22201c] shadow-[2px_2px_0_rgba(70,64,52,0.55)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 sm:h-14 sm:w-14">▲</button>
                  <div className="min-h-0 flex-1" />
                  <button type="button" aria-label="เลื่อนแผงฝึกลง" disabled={!trainScroll.bottom}
                    onPointerDown={e => startTrainHold(1, e)}
                    onPointerUp={() => stopTrainHold()} onPointerCancel={() => stopTrainHold()} onPointerLeave={() => stopTrainHold()}
                    style={{ touchAction: 'manipulation' }}
                    className="flex h-[52px] w-[52px] shrink-0 items-center justify-center border-2 border-[#222] bg-[#7ce7ff] text-lg font-extrabold leading-none text-[#22201c] shadow-[2px_2px_0_rgba(70,64,52,0.55)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 sm:h-14 sm:w-14">▼</button>
                </div>
                </div>
              )}
            </div>
          )}

          {isTouch && !touchLayout && !shopOpen && !boardOpen && (
          <div {...joyHandlers} className="keep-round absolute flex h-[116px] w-[116px] touch-none select-none items-center justify-center rounded-full border-2 border-[#222] bg-[rgba(251,247,234,0.45)] shadow-[3px_3px_0_rgba(70,64,52,0.55)]"
            style={{ left: 'max(0.75rem, env(safe-area-inset-left))', bottom: 'calc(max(1rem, env(safe-area-inset-bottom)) + 1rem)' }}>
            <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#222]/60 bg-[rgba(251,247,234,0.8)]"
              style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}>
              <div className="h-5 w-5 rounded-full bg-[#22201c]/70" />
            </div>
          </div>
          )}
          {isTouch && !touchLayout && !shopOpen && !boardOpen && (
          <button aria-label="โจมตี"
            onPointerDown={e => {
              e.preventDefault();
              const g = gameRef.current; if (!g) return;
              /* กดค้างปุ่มโจมตี = ล็อกเป้าใกล้สุด เดินเข้าหา ตีต่อเนื่อง */
              g.attackHeld = true;
            }}
            onPointerUp={() => { const g = gameRef.current; if (g) g.attackHeld = false; }}
            onPointerLeave={() => { const g = gameRef.current; if (g) g.attackHeld = false; }}
            onPointerCancel={() => { const g = gameRef.current; if (g) g.attackHeld = false; }}
            className="keep-round absolute flex h-[82px] w-[82px] touch-none select-none items-center justify-center rounded-full border-2 border-[#222] bg-[#ffd60a] text-[#22201c] shadow-[3px_3px_0_rgba(70,64,52,0.6)] active:scale-90"
            style={{ right: 'max(1rem, env(safe-area-inset-right))', bottom: 'calc(max(1rem, env(safe-area-inset-bottom)) + 11.25rem)' }}>
            {heroChoice === 'archer' ? <Crosshair size={34} /> : <Sword size={34} />}
          </button>
          )}

          {/* bottom HUD: lifted clear of the screen edge on every size —
              safe-area inset + 0.75rem margin + pb-2 inside, so the R
              button, its shadow and the name/cost/cooldown text inside
              the buttons are never clipped by the bottom edge */}
          {!touchLayout && !shopOpen && !boardOpen && (<div className={showPortraitLayout
            ? 'absolute bottom-2 right-2 w-[168px] pb-1'
            : isTouch
            ? 'absolute right-2 w-[min(430px,64vw)] pb-2'
            : 'absolute left-1/2 w-[min(470px,97vw)] -translate-x-1/2 pb-2'}
            style={{
              bottom: showPortraitLayout ? '0.5rem' : 'calc(max(1rem, env(safe-area-inset-bottom)) + 0.75rem)',
              ...(isTouch || showPortraitLayout ? { right: 'max(0.5rem, env(safe-area-inset-right))' } : {}),
            }}>
            <div className={showPortraitLayout ? 'hidden' : 'mx-auto mb-1.5 flex w-[min(380px,88vw)] items-center gap-2'}>
              <div className="font-pixel flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[#222] bg-[#fbf7ea] text-lg shadow-[3px_3px_0_rgba(70,64,52,0.55)]" style={{ borderRadius: '225px 12px 255px 12px / 12px 255px 12px 225px' }}>
                {hud?.level ?? 1}
              </div>
              {(hud?.skillPoints ?? 0) > 0 && (
                <div className="pop-in shrink-0 -rotate-2 border-2 border-[#222] bg-[#ffd60a] px-2 py-1 text-center text-[11px] font-extrabold leading-tight text-[#22201c] shadow-[3px_3px_0_rgba(70,64,52,0.55)]">
                  แต้มสกิล ×{hud?.skillPoints}<span className="block text-[10px] font-bold">กด + เหนือสกิล</span>
                </div>
              )}
              <div className="flex-1 space-y-1">
                <div className="relative h-[18px] overflow-hidden border-2 border-[#222] bg-[#fbf7ea] shadow-[2px_2px_0_rgba(70,64,52,0.55)]" style={{ borderRadius: '225px 10px 255px 10px / 10px 255px 10px 225px' }}>
                  <div className="h-full bg-gradient-to-r from-[#1fae5f] to-[#3ddc84] transition-[width] duration-150" style={{ width: `${hud ? (hud.hp / hud.maxHp) * 100 : 100}%` }} />
                  <span className="num absolute inset-0 flex items-center justify-center text-[13px] font-bold text-[#173d26]"><Heart size={11} className="mr-1" />{hud?.hp ?? 0} / {hud?.maxHp ?? 0}</span>
                </div>
                <div className="relative h-[13px] overflow-hidden border-2 border-[#222] bg-[#fbf7ea] shadow-[2px_2px_0_rgba(70,64,52,0.55)]" style={{ borderRadius: '225px 10px 255px 10px / 10px 255px 10px 225px' }}>
                  <div className="h-full bg-gradient-to-r from-[#2b6fd8] to-[#4cc9f0] transition-[width] duration-150" style={{ width: `${hud ? (hud.mp / hud.maxMp) * 100 : 100}%` }} />
                  <span className="num absolute inset-0 flex items-center justify-center text-[12px] font-bold text-[#123a5e]"><Zap size={10} className="mr-1" />{hud?.mp ?? 0} / {hud?.maxMp ?? 0}</span>
                </div>
                <div className="h-[5px] overflow-hidden rounded border border-[#222]/40 bg-[#fbf7ea]">
                  <div className="h-full bg-[#c77dff]" style={{ width: `${(hud?.xpFrac ?? 0) * 100}%` }} />
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <BuffBar hud={hud} className="w-[212px] max-w-[62vw]" />
                <div className="flex gap-1">
                {Array.from({ length: 6 }).map((_, i) => {
                  const idx = hud?.items[i];
                  const Icon = idx !== undefined ? ITEMS[idx].icon : null;
                  return (
                    <button key={i} aria-label={idx !== undefined ? (ITEMS[idx].active ? `กดใช้ ${ITEMS[idx].name}` : `ขาย ${ITEMS[idx].name} คืนครึ่งราคา`) : 'ช่องไอเทมว่าง'}
                      title={idx !== undefined ? (ITEMS[idx].active ? `${ITEMS[idx].name} — คลิกเพื่อกดใช้สกิลไอเทม (ขายคืนในร้านไม่ได้ ช่องนี้กดใช้)` : `${ITEMS[idx].name} — คลิกขายคืน ${Math.floor(ITEMS[idx].price / 2)} ทอง`) : 'ช่องว่าง (เปิดร้านค้า)'}
                      onClick={() => { if (idx !== undefined) { const g = gameRef.current; if (ITEMS[idx].active) { if (g) useActiveItem(g, playerOf(g), idx); } else if (mpRef.current.role === 'guest') queueAction('sell', i); else if (g) sellItem(g, i); } else setShopOpen(true); }}
                      className={`flex h-8 w-8 items-center justify-center ${Icon ? 'bg-[#fff3c4] text-[#9a6200]' : 'bg-[rgba(251,247,234,0.85)] text-[#22201c]/40'}`}>
                      {Icon ? <Icon size={16} /> : <ShoppingBag size={13} />}
                    </button>
                  );
                })}
                </div>
              </div>
            </div>
            {hud?.manaWarn && (
              <div className="pop-in pointer-events-none mx-auto mb-1.5 w-fit -rotate-1 border-2 border-[#222] bg-[#dbeafe] px-4 py-1 text-base font-extrabold text-[#1d4ed8] shadow-[3px_3px_0_rgba(70,64,52,0.55)]">
                มานาไม่พอ
              </div>
            )}
            {/* pt-8 reserves the band above the frames for the "+" upgrade
                buttons, so they never overlap the skill buttons or HP bar */}
            <div className={showPortraitLayout ? 'flex flex-wrap items-end justify-end gap-2 pt-8' : 'flex items-end justify-center gap-2 pt-8 sm:gap-2.5 [@media(max-height:500px)]:pt-7'}>
              {/* Recall (PC): ปุ่มข้างสกิล กด B ก็ได้ — ร่าย 3 วิ คูลดาวน์ 60 วิ แสดงตัวเลขบนปุ่ม */}
              <div className="relative shrink-0">
                <button aria-label={`Recall วาร์ปกลับฐาน ${(hud?.recallCd ?? 0) > 0 && (hud?.recallT ?? 0) <= 0 ? `คูลดาวน์ ${Math.ceil(hud?.recallCd ?? 0)} วินาที` : 'พร้อมใช้'}`}
                  title="Recall — วาร์ปกลับจุดเกิด (ร่าย 3 วิ ห้ามขยับ/โจมตี/ใช้สกิล โดนดาเมจยกเลิก) ปุ่ม B"
                  onClick={() => doRecall()}
                  className={`skill-btn relative block h-14 w-14 touch-none overflow-hidden border-2 border-[#222] transition active:translate-x-[2px] active:translate-y-[2px] sm:h-16 sm:w-16 ${(hud?.recallCd ?? 0) > 0 ? 'bg-[#d8d2c4] shadow-[4px_4px_0_rgba(70,64,52,0.45)]' : 'bg-[#dbeafe] shadow-[4px_4px_0_rgba(70,64,52,0.6)]'}`}>
                  <span className="font-pixel absolute left-1 top-1 z-10 border border-[#222] bg-[#22201c] px-1 py-0.5 text-xs leading-none text-[#7ce7ff]">B</span>
                  <span className="flex h-full w-full flex-col items-center justify-center gap-0.5">
                    <Home size={24} className="text-[#14639f]" />
                    <span className="text-[9px] font-extrabold leading-none text-[#14639f]">Recall</span>
                  </span>
                  {(hud?.recallT ?? 0) > 0 && (
                    <span className="absolute inset-x-0 bottom-0 z-10 bg-[rgba(29,127,209,0.45)]" style={{ height: `${clamp(((hud?.recallT ?? 0) / 3) * 100, 0, 100)}%` }} />
                  )}
                  {(hud?.recallCd ?? 0) > 0 && (hud?.recallT ?? 0) <= 0 && (
                    <span className="absolute inset-0 z-10 flex items-center justify-center bg-[rgba(70,64,52,0.45)]">
                      <span className="num text-xl font-bold text-white">{Math.ceil(hud.recallCd)}</span>
                    </span>
                  )}
                </button>
              </div>
              {skillIcons.map((Icon, i) => {
                const cd = hud?.cds[i] ?? 0;
                const lvl = hud?.skillLevels[i] ?? (i === 0 ? 1 : 0);
                const heroLvl = hud?.level ?? 1;
                const points = hud?.skillPoints ?? 0;
                /* same rule as skillUsable()/canUpgradeSkill(), on HUD data */
                const usable = lvl > 0 && heroLvl >= SKILL_UNLOCK[i];
                const canUp = points > 0 && lvl < SKILL_MAX[i] && heroLvl >= SKILL_UNLOCK[i]
                  && (i < 3 || heroLvl >= SKILL_R_LEVEL_REQ[lvl]);
                const cost = HERO_MANA[heroChoice].costs[i] + Math.max(0, lvl - 1) * (i === 3 ? 6 : 4);
                /* เพชฌฆาตกบเหลา W เปิดอยู่: กดอีกครั้งคือปิด (ฟรี) ห้ามจางเพราะมานา */
                const dustOn = i === 1 && heroChoice === 'sharpener' && !!(hud as any)?.dustOn;
                const noMp = !dustOn && (hud?.mp ?? 0) < cost && !(training && trainCfg.infMana);
                const ult = i === 3;
                const flash = upgradeFlash === i || castFlash === i;
                return (
                  <div key={i} className="relative shrink-0"
                    style={isTouch ? { transform: `translateY(${[0, -20, -20, -4][i]}px)` } : undefined}>
                    {canUp && (
                      <button type="button"
                        aria-label={`อัปสกิล ${skillKeys[i]} เป็นเลเวล ${lvl + 1} ใช้แต้มสกิล 1 แต้ม`}
                        title={`อัป ${skillKeys[i]} เป็น Lv.${lvl + 1} (แต้มสกิลคงเหลือ ${points})`}
                        onPointerDown={e => { e.preventDefault(); e.stopPropagation(); onUpgradeSkill(i); }}
                        onClick={e => { e.preventDefault(); e.stopPropagation(); if (e.detail === 0) onUpgradeSkill(i); }}
                        className="pop-in absolute -top-8 left-1/2 z-20 flex h-7 w-7 -translate-x-1/2 touch-none select-none items-center justify-center bg-[#ffd60a] text-xl font-extrabold leading-none text-[#22201c] transition hover:bg-[#ffe45e] active:scale-90 [@media(max-height:500px)]:-top-7">
                        +
                      </button>
                    )}
                    <button aria-label={`สกิล ${skillKeys[i]} เลเวล ${lvl}${usable ? '' : ` ล็อก ปลดล็อกที่เลเวล ${SKILL_UNLOCK[i]}`} ${HERO_INFO[heroChoice].skills[i]}`}
                      {...skillHandlers(i)}
                      className={`skill-btn relative block touch-none overflow-hidden border-2 border-[#222] transition active:translate-x-[2px] active:translate-y-[2px] ${ult ? 'h-16 w-16 sm:h-[76px] sm:w-[76px] [@media(max-height:500px)]:!h-14 [@media(max-height:500px)]:!w-14' : 'h-14 w-14 sm:h-16 sm:w-16 [@media(max-height:500px)]:!h-12 [@media(max-height:500px)]:!w-12'} ${flash ? 'shadow-[4px_4px_0_rgba(70,64,52,0.6),0_0_24px_rgba(255,214,10,0.95)]' : cd <= 0 && !noMp && usable ? (ult ? 'shadow-[4px_4px_0_rgba(70,64,52,0.6),0_0_18px_rgba(255,214,10,0.8)]' : 'shadow-[4px_4px_0_rgba(70,64,52,0.6)]') : 'shadow-[4px_4px_0_rgba(70,64,52,0.45)]'} ${flash ? 'bg-[#ffd60a]' : noMp || !usable ? 'bg-[#d8d2c4]' : ult ? 'bg-[#fff3c4]' : 'bg-[rgba(251,247,234,0.94)]'}`}>
                      <span className="font-pixel absolute left-1 top-1 z-10 border border-[#222] bg-[#22201c] px-1 py-0.5 text-xs leading-none text-[#ffd60a]">{skillKeys[i]}</span>
                      <span className={`num absolute right-1 top-1 z-10 border px-1 py-0.5 text-[11px] font-extrabold leading-none ${lvl >= SKILL_MAX[i] ? 'border-[#c07f00] bg-[#ffd60a] text-[#22201c]' : 'border-[#222]/50 bg-[#fbf7ea] text-[#22201c]'}`}>
                        {lvl >= SKILL_MAX[i] ? 'MAX' : `Lv.${lvl}`}
                      </span>
                      <span className={`num absolute bottom-1 right-1 z-10 border px-1 py-0.5 text-[11px] font-extrabold leading-none ${noMp ? 'border-[#e0323f] bg-[#ffe1e4] text-[#e0323f]' : 'border-[#2b6fd8]/50 bg-[#dbeafe] text-[#1d4ed8]'}`}>{cost}</span>
                      <span className={`flex h-full w-full flex-col items-center justify-center gap-0.5 ${(noMp && cd <= 0) || !usable ? 'opacity-40 grayscale' : ''}`}>
                        <Icon size={ult ? 30 : 25} className={ult ? 'text-[#c07f00]' : 'text-[#14639f]'} />
                        <span className="hidden px-0.5 text-center text-[9px] leading-tight text-[var(--muted)] min-[560px]:block [@media(max-height:500px)]:!hidden">{HERO_INFO[heroChoice].skills[i]}</span>
                      </span>
                      {cd > 0 && (
                        <span className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-center bg-[rgba(70,64,52,0.55)]" style={{ height: `${clamp((cd / HERO_MANA[heroChoice].cds[i]) * 100, 0, 100)}%` }}>
                          <span className="num text-xl font-bold text-white">{Math.ceil(cd)}</span>
                        </span>
                      )}
                      {!usable && (
                        <span className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-0.5 bg-[rgba(70,64,52,0.38)] text-white">
                          <Lock size={18} />
                          <span className="px-0.5 text-center text-[10px] font-extrabold leading-tight [text-shadow:1px_1px_0_rgba(0,0,0,0.7)]">
                            {heroLvl >= SKILL_UNLOCK[i] ? (points > 0 ? 'กด + อัป' : 'รอแต้มสกิล') : `ปลดล็อก Lv.${SKILL_UNLOCK[i]}`}
                          </span>
                        </span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>)}

          {/* Mobile portrait controls: fixed bottom zone, transparent so the
              field stays visible. Left thumb = big joystick, right thumb =
              thumb-arc skills in 2 rows (Q/W/E over Attack/R). Buttons stay
              pressable while on cooldown and show a countdown ring. */}
          {touchLayout && !shopOpen && !boardOpen && (
          <div className="px-touch-controls pointer-events-none absolute inset-x-0 bottom-0 z-30 pb-[calc(max(1rem,env(safe-area-inset-bottom))+0.75rem)] pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] pt-1">
            {hud?.manaWarn && (
              <div className="pop-in pointer-events-none mx-auto mb-1.5 w-fit -rotate-1 border-2 border-[#222] bg-[#dbeafe] px-4 py-1 text-base font-extrabold text-[#1d4ed8] shadow-[3px_3px_0_rgba(70,64,52,0.55)]">
                มานาไม่พอ
              </div>
            )}
            {(hud?.skillPoints ?? 0) > 0 && (
              <div className="pointer-events-auto mb-1 flex justify-end">
                <span className="pop-in shrink-0 -rotate-2 border-2 border-[#222] bg-[#ffd60a] px-2 py-0.5 text-[11px] font-extrabold leading-tight text-[#22201c] shadow-[3px_3px_0_rgba(70,64,52,0.55)]">
                  แต้มสกิล ×{hud?.skillPoints}
                </span>
              </div>
            )}
            {/* ===== PORTRAIT bottom zone: items vertical left above the
                joystick, joystick flush bottom-left, Q/W/E/R fan arcing
                around the yellow Attack button bottom-right. Middle of
                the screen stays clear. Landscape/desktop untouched. ===== */}
            {portraitTouch && (
            <div className="pointer-events-auto relative mb-1 h-[212px] w-full">
              <div className="absolute bottom-[112px] left-0 z-[25] flex flex-col gap-[3px] opacity-85">
                {Array.from({ length: 6 }).map((_, i2) => {
                  const idx = hud?.items[i2];
                  const Icon = idx !== undefined ? ITEMS[idx].icon : null;
                  return (
                    <button key={i2} aria-label={idx !== undefined ? (ITEMS[idx].active ? `กดใช้ ${ITEMS[idx].name}` : `ขาย ${ITEMS[idx].name} คืนครึ่งราคา`) : 'ช่องไอเทมว่าง'}
                      onClick={() => { if (idx !== undefined) { const g = gameRef.current; if (ITEMS[idx].active) { if (g) useActiveItem(g, playerOf(g), idx); } else if (mpRef.current.role === 'guest') queueAction('sell', i2); else if (g) sellItem(g, i2); } else setShopOpen(true); }}
                      className={`flex h-[38px] w-[38px] shrink-0 items-center justify-center border-2 border-[#222] ${Icon ? 'bg-[#fff3c4] text-[#9a6200]' : 'bg-[rgba(251,247,234,0.9)] text-[#22201c]/40'}`}>
                      {Icon ? <Icon size={12} /> : <ShoppingBag size={10} />}
                    </button>
                  );
                })}
              </div>
              <div {...joyHandlers} className="px-joy pointer-events-auto absolute bottom-0 left-0 flex h-[104px] w-[104px] touch-none select-none items-center justify-center rounded-full border-2 border-[#222] bg-[rgba(251,247,234,0.45)] shadow-[3px_3px_0_rgba(70,64,52,0.55)]">
                <div className="px-joy-knob flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#222]/60 bg-[rgba(251,247,234,0.85)]"
                  style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}>
                  <div className="h-5 w-5 rounded-full bg-[#22201c]/70" />
                </div>
              </div>
              <div className="absolute bottom-2 right-2 h-[196px] w-[188px]">
                <button aria-label={`Recall วาร์ปกลับฐาน ${(hud?.recallCd ?? 0) > 0 && (hud?.recallT ?? 0) <= 0 ? `คูลดาวน์ ${Math.ceil(hud?.recallCd ?? 0)} วินาที` : 'พร้อมใช้'}`}
                  title="Recall — วาร์ปกลับจุดเกิด (ร่าย 3 วิ)"
                  onPointerDown={e => { e.preventDefault(); doRecall(); }}
                  className="keep-round absolute bottom-0 right-[68px] flex h-[44px] w-[44px] touch-none select-none items-center justify-center rounded-full border-2 border-[#222] bg-[#dbeafe] text-[#14639f] shadow-[3px_3px_0_rgba(70,64,52,0.6)] transition active:scale-90">
                  <Home size={20} />
                  {(hud?.recallT ?? 0) > 0 && (
                    <span className="absolute inset-0 rounded-full" style={{ background: `conic-gradient(rgba(29,127,209,0.55) ${clamp(((hud?.recallT ?? 0) / 3) * 100, 0, 100)}%, transparent ${clamp(((hud?.recallT ?? 0) / 3) * 100, 0, 100)}%)` }} />
                  )}
                  {(hud?.recallCd ?? 0) > 0 && (hud?.recallT ?? 0) <= 0 && (
                    <span className="absolute inset-0 flex items-center justify-center rounded-full bg-[rgba(70,64,52,0.5)]">
                      <span className="num text-sm font-bold text-white">{Math.ceil(hud.recallCd)}</span>
                    </span>
                  )}
                </button>
                <button aria-label="โจมตี"
                  onPointerDown={e => { e.preventDefault(); const g = gameRef.current; if (!g) return; g.attackHeld = true; }}
                  onPointerUp={() => { const g = gameRef.current; if (g) g.attackHeld = false; }}
                  onPointerLeave={() => { const g = gameRef.current; if (g) g.attackHeld = false; }}
                  onPointerCancel={() => { const g = gameRef.current; if (g) g.attackHeld = false; }}
                  className="px-attack-btn keep-round absolute bottom-0 right-0 flex h-[60px] w-[60px] touch-none select-none items-center justify-center rounded-full border-2 border-[#222] bg-[#ffd60a] text-[#22201c] shadow-[3px_3px_0_rgba(70,64,52,0.6)] transition active:scale-90 active:bg-[#ffe45e]">
                  {heroChoice === 'archer' ? <Crosshair size={26} /> : <Sword size={26} />}
                </button>
                {[0, 1, 2, 3].map(i => {
                  const cd = hud?.cds[i] ?? 0;
                  const lvl = hud?.skillLevels[i] ?? (i === 0 ? 1 : 0);
                  const heroLvl = hud?.level ?? 1;
                  const points = hud?.skillPoints ?? 0;
                  const usable = lvl > 0 && heroLvl >= SKILL_UNLOCK[i];
                  const canUp = points > 0 && lvl < SKILL_MAX[i] && heroLvl >= SKILL_UNLOCK[i]
                    && (i < 3 || heroLvl >= SKILL_R_LEVEL_REQ[lvl]);
                  const cost = HERO_MANA[heroChoice].costs[i] + Math.max(0, lvl - 1) * (i === 3 ? 6 : 4);
                  const dustOn = i === 1 && heroChoice === 'sharpener' && !!(hud as any)?.dustOn;
                  const noMp = !dustOn && (hud?.mp ?? 0) < cost && !(training && trainCfg.infMana);
                  const flash = upgradeFlash === i || castFlash === i;
                  const Icon = skillIcons[i];
                  const ult = i === 3;
                  const pct = cd > 0 ? clamp((cd / HERO_MANA[heroChoice].cds[i]) * 100, 0, 100) : 0;
                  /* arc around the Attack button centre (166,182), r=70 */
                  const [fx, fy] = [[4, 0], [26, 44], [62, 80], [104, 104]][i] as [number, number];
                  return (
                    <div key={i} className="absolute" style={{ left: fx, bottom: fy }}>
                      {canUp && (
                        <button type="button" aria-label={`อัปสกิล ${skillKeys[i]} เป็นเลเวล ${lvl + 1} ใช้แต้มสกิล 1 แต้ม`}
                          onPointerDown={e => { e.preventDefault(); e.stopPropagation(); onUpgradeSkill(i); }}
                          onClick={e => { e.preventDefault(); e.stopPropagation(); if (e.detail === 0) onUpgradeSkill(i); }}
                          className="pop-in absolute z-20 flex h-6 w-6 touch-none select-none items-center justify-center rounded-full border-2 border-[#222] bg-[#ffd60a] text-base font-extrabold leading-none text-[#22201c] shadow-[2px_2px_0_rgba(70,64,52,0.6)] active:scale-90"
                          style={{ bottom: 'calc(100% + 3px)', left: '50%', transform: 'translateX(-50%)' }}>
                          +
                        </button>
                      )}
                      <button aria-label={`สกิล ${skillKeys[i]} เลเวล ${lvl}${usable ? '' : ` ล็อก ปลดล็อกที่เลเวล ${SKILL_UNLOCK[i]}`} ${HERO_INFO[heroChoice].skills[i]}`}
                        {...skillHandlers(i)}
                        className={`px-skill-btn skill-btn relative block h-[46px] w-[46px] touch-none overflow-hidden rounded-full border-2 border-[#222] transition active:scale-90 ${flash ? 'bg-[#ffd60a] shadow-[4px_4px_0_rgba(70,64,52,0.6),0_0_24px_rgba(255,214,10,0.95)]' : noMp || !usable ? 'bg-[#d8d2c4]' : ult ? 'bg-[#fff3c4] shadow-[4px_4px_0_rgba(70,64,52,0.6),0_0_18px_rgba(255,214,10,0.8)]' : 'bg-[rgba(251,247,234,0.94)] shadow-[4px_4px_0_rgba(70,64,52,0.6)]'}`}>
                        <span className="font-pixel absolute left-0.5 top-0.5 z-10 border border-[#222] bg-[#22201c] px-1 py-0.5 text-[10px] leading-none text-[#ffd60a]">{skillKeys[i]}</span>
                        <span className={`flex h-full w-full flex-col items-center justify-center ${(noMp && cd <= 0) || !usable ? 'opacity-40 grayscale' : ''}`}>
                          <Icon size={20} className={ult ? 'text-[#c07f00]' : 'text-[#14639f]'} />
                        </span>
                        {cd > 0 && (
                          <>
                            <span className="absolute inset-0 z-10" style={{ background: `conic-gradient(rgba(70,64,52,0.62) ${pct}%, transparent ${pct}%)` }} />
                            <span className="absolute inset-0 z-10 flex items-center justify-center"><span className="num rounded-full bg-[rgba(34,32,28,0.75)] px-1 py-0.5 text-sm font-bold text-white">{Math.ceil(cd)}</span></span>
                          </>
                        )}
                        {!usable && (
                          <span className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-0.5 bg-[rgba(70,64,52,0.38)] text-white">
                            <Lock size={13} />
                            <span className="px-0.5 text-center text-[8px] font-extrabold leading-tight [text-shadow:1px_1px_0_rgba(0,0,0,0.7)]">Lv.{SKILL_UNLOCK[i]}</span>
                          </span>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
            )}
            {!portraitTouch && <BuffBar hud={hud} className="pointer-events-auto mx-auto mb-1.5 w-[min(222px,94vw)]" />}
            <div className={`pointer-events-auto mb-1.5 flex items-center justify-center gap-1.5 ${portraitTouch ? 'hidden' : ''}`}>
              {Array.from({ length: 6 }).map((_, i2) => {
                const idx = hud?.items[i2];
                const Icon = idx !== undefined ? ITEMS[idx].icon : null;
                return (
                  <button key={i2} aria-label={idx !== undefined ? `ขาย ${ITEMS[idx].name} คืนครึ่งราคา` : 'ช่องไอเทมว่าง'}
                    onClick={() => { if (idx !== undefined) { if (mpRef.current.role === 'guest') queueAction('sell', i2); else { const g = gameRef.current; if (g) sellItem(g, i2); } } else setShopOpen(true); }}
                    className={`flex h-[32px] w-[32px] shrink-0 items-center justify-center border-2 border-[#222] ${Icon ? 'bg-[#fff3c4] text-[#9a6200]' : 'bg-[rgba(251,247,234,0.9)] text-[#22201c]/40'}`}>
                    {Icon ? <Icon size={15} /> : <ShoppingBag size={12} />}
                  </button>
                );
              })}
            </div>
            <div className={`flex items-end justify-between gap-2 ${portraitTouch ? 'hidden' : ''}`}>
              <div {...joyHandlers} className={`px-joy pointer-events-auto relative flex shrink-0 touch-none select-none items-center justify-center rounded-full border-2 border-[#222] bg-[rgba(251,247,234,0.45)] shadow-[3px_3px_0_rgba(70,64,52,0.55)] ${isLandscapePhone ? 'h-[88px] w-[88px]' : 'h-[112px] w-[112px]'}`}>
                <div className="px-joy-knob flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#222]/60 bg-[rgba(251,247,234,0.85)]"
                  style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}>
                  <div className="h-6 w-6 rounded-full bg-[#22201c]/70" />
                </div>
              </div>
              <div className={isLandscapePhone ? 'pointer-events-auto flex min-w-0 flex-1 items-end gap-2' : 'pointer-events-auto min-w-0 flex-1'}>
                <div className={isLandscapePhone ? 'px-skill-row grid flex-1 grid-cols-4 gap-1.5' : 'px-skill-row grid grid-cols-4 gap-1.5'}>
                  {[0, 1, 2, 3].map(i => {
                    const cd = hud?.cds[i] ?? 0;
                    const lvl = hud?.skillLevels[i] ?? (i === 0 ? 1 : 0);
                    const heroLvl = hud?.level ?? 1;
                    const points = hud?.skillPoints ?? 0;
                    const usable = lvl > 0 && heroLvl >= SKILL_UNLOCK[i];
                    const canUp = points > 0 && lvl < SKILL_MAX[i] && heroLvl >= SKILL_UNLOCK[i]
                      && (i < 3 || heroLvl >= SKILL_R_LEVEL_REQ[lvl]);
                    const cost = HERO_MANA[heroChoice].costs[i] + Math.max(0, lvl - 1) * (i === 3 ? 6 : 4);
                    const dustOn = i === 1 && heroChoice === 'sharpener' && !!(hud as any)?.dustOn;
                    const noMp = !dustOn && (hud?.mp ?? 0) < cost && !(training && trainCfg.infMana);
                    const flash = upgradeFlash === i || castFlash === i;
                    const Icon = skillIcons[i];
                    const ult = i === 3;
                    const pct = cd > 0 ? clamp((cd / HERO_MANA[heroChoice].cds[i]) * 100, 0, 100) : 0;
                    return (
                      <div key={i} className="relative shrink-0">
                        {canUp && (
                          <button type="button" aria-label={`อัปสกิล ${skillKeys[i]} เป็นเลเวล ${lvl + 1} ใช้แต้มสกิล 1 แต้ม`}
                            onPointerDown={e => { e.preventDefault(); e.stopPropagation(); onUpgradeSkill(i); }}
                            onClick={e => { e.preventDefault(); e.stopPropagation(); if (e.detail === 0) onUpgradeSkill(i); }}
                            className="pop-in absolute bottom-[calc(100%+3px)] left-1/2 z-20 flex h-6 w-6 -translate-x-1/2 touch-none select-none items-center justify-center rounded-full border-2 border-[#222] bg-[#ffd60a] text-base font-extrabold leading-none text-[#22201c] shadow-[2px_2px_0_rgba(70,64,52,0.6)] active:scale-90">
                            +
                          </button>
                        )}
                        <button aria-label={`สกิล ${skillKeys[i]} เลเวล ${lvl}${usable ? '' : ` ล็อก ปลดล็อกที่เลเวล ${SKILL_UNLOCK[i]}`} ${HERO_INFO[heroChoice].skills[i]}`}
                          {...skillHandlers(i)}
                          className={`px-skill-btn skill-btn relative block h-[46px] w-full touch-none overflow-hidden border-2 border-[#222] transition active:scale-90 ${flash ? 'bg-[#ffd60a] shadow-[4px_4px_0_rgba(70,64,52,0.6),0_0_24px_rgba(255,214,10,0.95)]' : noMp || !usable ? 'bg-[#d8d2c4]' : ult ? 'bg-[#fff3c4] shadow-[4px_4px_0_rgba(70,64,52,0.6),0_0_18px_rgba(255,214,10,0.8)]' : 'bg-[rgba(251,247,234,0.94)] shadow-[4px_4px_0_rgba(70,64,52,0.6)]'}`}>
                          <span className="font-pixel absolute left-1 top-1 z-10 border border-[#222] bg-[#22201c] px-1 py-0.5 text-xs leading-none text-[#ffd60a]">{skillKeys[i]}</span>
                          <span className={`flex h-full w-full flex-col items-center justify-center ${(noMp && cd <= 0) || !usable ? 'opacity-40 grayscale' : ''}`}>
                            <Icon size={20} className={ult ? 'text-[#c07f00]' : 'text-[#14639f]'} />
                          </span>
                          {cd > 0 && (
                            <>
                              <span className="absolute inset-0 z-10" style={{ background: `conic-gradient(rgba(70,64,52,0.62) ${pct}%, transparent ${pct}%)` }} />
                              <span className="absolute inset-0 z-10 flex items-center justify-center"><span className="num rounded-full bg-[rgba(34,32,28,0.75)] px-1.5 py-0.5 text-base font-bold text-white">{Math.ceil(cd)}</span></span>
                            </>
                          )}
                          {!usable && (
                            <span className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-0.5 bg-[rgba(70,64,52,0.38)] text-white">
                              <Lock size={14} />
                              <span className="px-0.5 text-center text-[9px] font-extrabold leading-tight [text-shadow:1px_1px_0_rgba(0,0,0,0.7)]">Lv.{SKILL_UNLOCK[i]}</span>
                            </span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
                <div className={isLandscapePhone ? 'flex shrink-0 items-end gap-2' : 'mt-2.5 flex items-end justify-end gap-2.5'}>
                  {/* Recall (มือถือ): ปุ่ม 48px ใกล้ปุ่มสกิล/โจมตี แสดงคูลดาวน์ + แถบร่าย */}
                  <button aria-label={`Recall วาร์ปกลับฐาน ${(hud?.recallCd ?? 0) > 0 && (hud?.recallT ?? 0) <= 0 ? `คูลดาวน์ ${Math.ceil(hud?.recallCd ?? 0)} วินาที` : 'พร้อมใช้'}`}
                    title="Recall — วาร์ปกลับจุดเกิด (ร่าย 3 วิ)"
                    onPointerDown={e => { e.preventDefault(); doRecall(); }}
                    className="keep-round relative flex h-[48px] w-[48px] shrink-0 touch-none select-none items-center justify-center rounded-full border-2 border-[#222] bg-[#dbeafe] text-[#14639f] shadow-[3px_3px_0_rgba(70,64,52,0.6)] transition active:scale-90">
                    <Home size={22} />
                    {(hud?.recallT ?? 0) > 0 && (
                      <span className="absolute inset-0 rounded-full" style={{ background: `conic-gradient(rgba(29,127,209,0.55) ${clamp(((hud?.recallT ?? 0) / 3) * 100, 0, 100)}%, transparent ${clamp(((hud?.recallT ?? 0) / 3) * 100, 0, 100)}%)` }} />
                    )}
                    {(hud?.recallCd ?? 0) > 0 && (hud?.recallT ?? 0) <= 0 && (
                      <span className="absolute inset-0 flex items-center justify-center rounded-full bg-[rgba(70,64,52,0.5)]">
                        <span className="num text-base font-bold text-white">{Math.ceil(hud.recallCd)}</span>
                      </span>
                    )}
                  </button>
                  <button aria-label="โจมตี"
                    onPointerDown={e => {
                      e.preventDefault();
                      const g = gameRef.current; if (!g) return;
                      /* กดค้างปุ่มโจมตี = ล็อกเป้าใกล้สุด เดินเข้าหา ตีต่อเนื่อง */
                      g.attackHeld = true;
                    }}
                    onPointerUp={() => { const g = gameRef.current; if (g) g.attackHeld = false; }}
                    onPointerLeave={() => { const g = gameRef.current; if (g) g.attackHeld = false; }}
                    onPointerCancel={() => { const g = gameRef.current; if (g) g.attackHeld = false; }}
                    className="px-attack-btn keep-round flex h-[52px] w-[52px] shrink-0 touch-none select-none items-center justify-center rounded-full border-2 border-[#222] bg-[#ffd60a] text-[#22201c] shadow-[3px_3px_0_rgba(70,64,52,0.6)] transition active:scale-90 active:bg-[#ffe45e]">
                    {heroChoice === 'archer' ? <Crosshair size={24} /> : <Sword size={24} />}
                  </button>

                </div>
              </div>
            </div>
          </div>
          )}

          {/* ===== Quick Buy ซื้อด่วน: แผงเล็กติดขอบขวาบน ไม่เปิดร้านค้า
              แสดงชิ้นถัดไปในเซ็ตแนะนำ 1 ชิ้น + ชื่อ/ราคา/ทอง/ปุ่มซื้อเลย
              ซื้อแล้วเข้าตัวทันทีและเลื่อนชิ้นถัดไปอัตโนมัติ (recommendedNext
              คำนวณจากช่องไอเทมจริง) · ทองไม่พอ = ปุ่มจาง + บอกขาดอีกกี่ทอง
              · ครบ 6 ชิ้น = ออกของครบแล้ว · มีปุ่มเปิดร้านค้าเต็ม */}
          {/* Quick Buy mini-bar: docked TOP-RIGHT, top edge aligned
              exactly with the minimap's top edge (portrait phone minimap
              top-[82px] top-left / desktop minimap top-16 top-left), just
              below the top HUD / score bar, never the centre.
              showPortraitLayout exception: the minimap sits top-RIGHT
              there (top-[7.5rem]), so the bar stays above it instead of
              overlapping it. Collapsed = icon + price pill only.
              Session-only state. */}
          {hud && !shopOpen && !boardOpen && !hud.over && (
            <div className={`pointer-events-none absolute right-2 z-30 ${touchLayout ? (portraitTouch ? 'top-[82px]' : 'top-[92px]') : (training ? 'top-16' : showPortraitLayout ? 'top-14 sm:top-16' : 'top-16')}`}
              onPointerDown={e => e.stopPropagation()}
              onTouchStart={e => e.stopPropagation()}>
              {/* Quick Buy 2x: เอา scale-50 ออก ฟอนต์/ไอคอน/ปุ่มใหญ่ขึ้น
                  ทั้งแผง (แถวไอเทม >=76px ปุ่ม >=72px) ขยายเข้าหากลางจอ
                  จากมุมขวาเดิม pointer-events-none เฉพาะพื้นที่ว่างรอบแผง
                  ไม่บังจอยสติ๊ก/สนาม */}
              <div className="pointer-events-auto relative flex h-11 max-w-[min(340px,92vw)] items-center gap-1 border-2 border-[#222] px-1 shadow-[2px_2px_0_rgba(70,64,52,0.45)]" style={{ background: 'rgba(251,247,234,0.82)', borderRadius: '225px 12px 255px 12px / 12px 255px 12px 225px', touchAction: 'pan-y' }}>
                {quickBuyOpen ? (
                  <>
                    <button type="button" aria-label="พับซื้อด่วน" aria-expanded={quickBuyOpen} onClick={() => setQuickBuyOpen(false)}
                      className="flex h-11 w-8 shrink-0 items-center justify-center border-2 border-[#222] bg-[#ffd60a] text-sm font-extrabold leading-none text-[#22201c] active:scale-90">▴</button>
                    {recommendedNext && recommendedNextItem ? (
                      <span key={`qb-${qbShake}`} className={`flex min-w-0 flex-1 items-center gap-1.5 ${qbShake > 0 ? 'px-qb-shake' : ''}`}>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[#222] bg-[#fff3c4] text-[#9a6200]">
                          {(() => { const Icon = recommendedNextItem.icon; return <Icon size={18} />; })()}
                        </span>
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className="block truncate text-[11px] font-extrabold leading-tight [overflow-wrap:anywhere]">{recommendedNextPos + 1}/6 · {recommendedNextItem.name}</span>
                          <span className="num block text-[11px] font-bold leading-tight text-[#9a6200]">{recommendedNextItem.price} ทอง</span>
                        </span>
                      </span>
                    ) : (
                      <span className="flex min-w-0 flex-1 items-center justify-center text-[11px] font-extrabold leading-tight text-[#1e8a4c]">ครบแล้ว ✓</span>
                    )}
                    {recommendedNext && recommendedNextItem && (
                      <button type="button"
                        aria-label={recommendedSlotsFull ? 'ช่องไอเทมเต็ม' : recommendedNextAfford ? `ซื้อ ${recommendedNextItem.name} เลย` : `ทองไม่พอ ขาดอีก ${recommendedNextItem.price - hud.gold} ทอง`}
                        onPointerDown={e => { e.preventDefault(); e.stopPropagation(); quickBuyTap(); }}
                        onClick={e => { e.preventDefault(); e.stopPropagation(); if (e.detail === 0) quickBuyTap(); }}
                        className={`h-11 shrink-0 touch-none select-none whitespace-nowrap border-2 border-[#222] px-2 text-[11px] font-extrabold leading-tight transition active:scale-95 ${recommendedNextAfford && !recommendedSlotsFull ? 'bg-[#ffd60a] text-[#22201c]' : 'bg-[#d8d2c4] text-[#6f6450]'}`}>
                        {recommendedSlotsFull ? 'ช่องเต็ม' : recommendedNextAfford ? 'ซื้อเลย' : `ขาดอีก ${recommendedNextItem.price - hud.gold} ทอง`}
                      </button>
                    )}
                    <button type="button" aria-label="เปิดร้านค้า" title="เปิดร้านค้า" onClick={() => setShopOpen(true)}
                      className="flex h-11 w-11 shrink-0 items-center justify-center border-2 border-[#222] bg-[#fffdf4] text-[#22201c] transition hover:bg-[#fff3c4] active:scale-95">
                      <ShoppingBag size={16} />
                    </button>
                  </>
                ) : (
                  <button type="button" aria-label="ขยายซื้อด่วน" aria-expanded={quickBuyOpen} onClick={() => setQuickBuyOpen(true)}
                    className="flex h-11 items-center gap-1.5 whitespace-nowrap px-1.5 text-[11px] font-extrabold leading-none text-[#22201c] active:scale-95">
                    {recommendedNextItem ? (
                      <>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[#222] bg-[#fff3c4] text-[#9a6200]">
                          {(() => { const Icon = recommendedNextItem.icon; return <Icon size={18} />; })()}
                        </span>
                        <span className="num text-[#9a6200]">{recommendedNextItem.price} ทอง</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag size={16} className="text-[var(--gold)]" />
                        <span className="text-[#1e8a4c]">ครบแล้ว ✓</span>
                      </>
                    )}
                    <span aria-hidden>▾</span>
                  </button>
                )}
                {qbMsg && quickBuyOpen && (
                  <span className={`pointer-events-none absolute right-1 top-full mt-1 whitespace-nowrap border-2 border-[#222] px-1.5 py-0.5 text-[11px] font-extrabold leading-tight shadow-[2px_2px_0_rgba(70,64,52,0.45)] ${qbMsg.ok ? 'bg-[#e6f7ee] text-[#1e8a4c]' : 'bg-[#fdecec] text-[#c81f2e]'}`}>{qbMsg.text}</span>
                )}
              </div>
            </div>
          )}

          {boardOpen && hud && (<>
            <button type="button" aria-label="แตะเพื่อปิดสกอร์บอร์ด" onClick={() => setBoardOpen(false)} className="absolute inset-0 z-[60] bg-[rgba(34,32,28,0.35)]" />
            <div className={touchLayout ? 'px-panel pop-in pointer-events-auto absolute inset-x-0 bottom-0 z-[70] max-h-[82dvh] w-full overflow-y-auto p-3' : 'px-panel pop-in pointer-events-auto absolute left-1/2 top-16 z-[70] w-[min(620px,96vw)] -translate-x-1/2 p-3 sm:top-20 sm:p-4'} style={touchLayout ? { borderRadius: '28px 28px 0 0' } : undefined}
              onPointerDown={e => e.stopPropagation()}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2 font-bold"><ListOrdered size={18} className="shrink-0 text-[var(--gold)]" /> <span className="truncate">สกอร์บอร์ด</span> <span className="num shrink-0 text-sm text-[var(--muted)]">{fmtTime(hud.time)} · {hud.scoreBlue}-{hud.scoreRed}</span></div>
                <button type="button" aria-label="ปิดสกอร์บอร์ด" onClick={() => setBoardOpen(false)} className="flex h-12 w-12 shrink-0 flex-col items-center justify-center gap-0 border-2 border-[#222] bg-[#ffd60a] leading-none shadow-[3px_3px_0_rgba(70,64,52,0.55)] active:scale-90"><X size={20} /><span className="text-[9px] font-extrabold">ปิด</span></button>
              </div>
              {(['blue', 'red'] as const).map(team => (
                <div key={team} className="mb-2 last:mb-0">
                  <div className={`mb-1 text-xs font-bold ${team === 'blue' ? 'text-[#14639f]' : 'text-[#c81f2e]'}`}>ทีม{sideLabel(team)}{playerTeam === team ? ' (ฝั่งคุณ)' : ''}</div>
                  <div className="space-y-1">
                    {hud.rows.filter(r => r.team === team).map((r, i) => (
                      <div key={i} className={`flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-[13px] ${r.isPlayer ? 'border border-[#c07f00] bg-[#fff3c4]' : 'bg-black/[0.04]'} ${r.dead ? 'opacity-45' : ''}`}>
                        <span className="num flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold" style={{ borderColor: TEAM_COLOR[team] }}>{r.level}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{r.isPlayer ? `คุณ${r.playerName ? ' ' + r.playerName : ''} · ` : r.isFriend ? `${r.playerName || 'เพื่อน'} · ` : 'บอท · '}{r.name}{r.dead ? ' (ตาย)' : ''}</span>
                          <span className="block text-[10px] text-[var(--muted)]">{r.role}</span>
                        </span>
                        <span className="num shrink-0 font-bold">{r.kills}/{r.deaths}/{r.assists}</span>
                        <span className="num hidden shrink-0 items-center gap-1 text-[var(--gold)] min-[480px]:flex"><Coins size={12} />{r.gold}</span>
                        <span className="flex shrink-0 gap-0.5">
                          {Array.from({ length: 6 }).map((_, s2) => {
                            const idx = r.items[s2];
                            const Icon = idx !== undefined ? ITEMS[idx].icon : null;
                            return (
                              <span key={s2} title={idx !== undefined ? ITEMS[idx].name : ''}
                                className={`flex h-6 w-6 items-center justify-center rounded-md border ${Icon ? 'border-[#c07f00] bg-[#fff3c4] text-[#9a6200]' : 'border-[#222]/25 bg-white/50'}`}>
                                {Icon && <Icon size={13} />}
                              </span>
                            );
                          })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              <div className="mt-1 text-center text-[11px] text-[var(--muted)]">แตะพื้นที่ว่างหรือปุ่มปิดเพื่อปิด · ดูไอเทมศัตรูแล้วซื้อของแก้ทางในร้าน</div>
            </div></>
          )}

          {shopOpen && (<>
            <button type="button" aria-label="แตะเพื่อปิดร้านค้า" onClick={() => setShopOpen(false)} className="absolute inset-0 z-[60] bg-[rgba(34,32,28,0.35)]" />
            {/* Shop panel starts BELOW the top HUD (level/HP/mana/gold/minimap/time
                strip, ~122px tall on touch) so its header + category bar can
                never hide under the HUD again. Desktop: below the top-right bar. */}
            <div className={touchLayout ? 'px-panel px-shop-panel pop-in pointer-events-auto absolute inset-x-0 top-[124px] z-[70] flex max-h-[75dvh] w-full flex-col p-2' : 'px-panel px-shop-panel pop-in pointer-events-auto absolute right-2 top-[76px] z-[70] flex max-h-[75dvh] w-[min(360px,92vw)] flex-col p-2.5 sm:right-3'} style={touchLayout ? { borderRadius: '0 0 28px 28px', touchAction: 'auto', display: 'flex', flexDirection: 'column', maxHeight: '75dvh', marginBottom: 8 } : { touchAction: 'auto', display: 'flex', flexDirection: 'column', maxHeight: '75dvh', marginBottom: 8 }}
              onPointerDown={e => e.stopPropagation()}
              onPointerMove={e => e.stopPropagation()}
              onWheel={e => e.stopPropagation()}
              onTouchStart={e => e.stopPropagation()}>
              {/* Row 1 — pinned shop header (never scrolls, never under the HUD):
                  title + gold + 48px close button */}
              <div className="flex shrink-0 items-center gap-1.5" style={{ flexShrink: 0 }}>
                <div className="flex min-w-0 flex-1 items-center gap-1 text-[13px] font-extrabold"><ShoppingBag size={16} className="shrink-0 text-[var(--gold)]" /> <span className="whitespace-nowrap">ร้านค้า • ไอเทมทั้งหมด {ITEMS.length} ชิ้น</span></div>
                <span className="num flex shrink-0 items-center gap-1 text-sm font-extrabold text-[var(--gold)]"><Coins size={14} /> {hud?.gold ?? 0}</span>
                <button type="button" aria-label="ปิดร้านค้า" onClick={() => setShopOpen(false)} className="flex h-11 w-11 shrink-0 items-center justify-center border-2 border-[#222] bg-[#ffd60a] leading-none text-[#22201c] shadow-[3px_3px_0_rgba(70,64,52,0.55)] active:scale-90"><X size={20} /></button>
              </div>
              <div className="shrink-0 text-right text-[10px] font-semibold text-[var(--muted)]" style={{ flexShrink: 0 }}>ช่อง {hud?.items.length ?? 0}/6 · ขายคืนครึ่งราคา</div>
              {/* Row 2 — pinned item-group bar: horizontal ONLY.
                  No ▲▼ here. The strip is its own scroll box (flex, nowrap,
                  overflow-x auto, overflow-y hidden, pan-x) and every one
                  of the 8 group buttons is shrink-0 / min-width max-content,
                  so swiping left reaches แทงค์ … แก้แทงค์.
                  < > sit OUTSIDE the strip as a fallback. */}
              <div className="mt-1.5 flex shrink-0 items-center gap-1 border-2 border-[#222] bg-[#fbf7ea] p-1 shadow-[2px_2px_0_rgba(70,64,52,0.45)]" style={{ flexShrink: 0 }}>
                <button type="button" aria-label="เลื่อนแถบไปทางซ้าย"
                  onClick={() => scrollShopCats(-1)}
                  className="px-shop-arrow flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[#222] bg-[#fffdf4] text-sm font-extrabold leading-none text-[#22201c] active:scale-95">&lt;</button>
                <div ref={shopCatRef} className="px-shop-cats flex min-w-0 flex-1 flex-nowrap gap-1.5 overflow-x-auto overflow-y-hidden scroll-px-2 py-0.5"
                  style={{ display: 'flex', flexWrap: 'nowrap', overflowX: 'auto', overflowY: 'hidden', touchAction: 'pan-x', overscrollBehaviorX: 'contain', WebkitOverflowScrolling: 'touch' }}>
                  {ITEM_CATS.map(cat => (
                    <button key={cat} type="button"
                      onClick={e => {
                        setShopCat(cat);
                        const list = shopScrollRef.current;
                        if (list) list.scrollTop = 0;
                        /* keep the tapped category visible in its own strip only —
                           never scrollIntoView (that would drag the item list) */
                        const strip = shopCatRef.current;
                        if (strip) {
                          const elRect = strip.getBoundingClientRect();
                          const left = strip.scrollLeft + (e.currentTarget.getBoundingClientRect().left - elRect.left) - 8;
                          strip.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
                        }
                        window.setTimeout(updateShopScrollState, 60);
                      }}
                      style={{ flexShrink: 0, minWidth: 'max-content' }}
                      className={`min-h-[32px] shrink-0 whitespace-nowrap rounded-lg px-2 py-1 text-[11px] transition active:scale-95 ${shopCat === cat ? 'bg-[#22201c] font-extrabold text-[#ffd60a] outline outline-2 outline-[#c07f00]' : 'border border-[#222]/40 bg-white font-bold text-[#22201c] hover:bg-[#fdf3d0]'}`}>
                      {cat} ({shopTabCount(cat)})
                    </button>
                  ))}
                </div>
                <button type="button" aria-label="เลื่อนแถบไปทางขวา"
                  onClick={() => scrollShopCats(1)}
                  className="px-shop-arrow flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[#222] bg-[#ffd60a] text-sm font-extrabold leading-none text-[#22201c] active:scale-95">&gt;</button>
              </div>
              {/* ช่องค้นหาไอเทมด้วยชื่อ (ค้นจากไอเทมทั้งหมด) + ปุ่มล้าง */}
              <div className="mt-1.5 flex shrink-0 items-center gap-1.5" style={{ flexShrink: 0 }}>
                <label htmlFor="shop-search" className="sr-only">ค้นหาไอเทมด้วยชื่อ</label>
                <input id="shop-search" type="text" value={shopSearch}
                  onChange={e => setShopSearch(e.target.value)}
                  placeholder="ค้นหาไอเทมด้วยชื่อ…"
                  style={{ touchAction: 'manipulation' }}
                  className="min-w-0 flex-1 border-2 border-[#222] bg-white px-2 py-1.5 text-[13px] font-semibold text-[#22201c] placeholder:text-[var(--muted)]" />
                {shopSearch && (
                  <button type="button" aria-label="ล้างการค้นหา" onClick={() => setShopSearch('')}
                    className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[#222] bg-[#fffdf4] text-sm font-extrabold active:scale-95"><X size={16} /></button>
                )}
              </div>
              {/* แถบซื้อชิ้นถัดไปในเซ็ตแนะนำ: ไฮไลต์เมื่อเงินพอ, บอกขาดอีกกี่ทองเมื่อไม่พอ */}
              {shopCat === 'แนะนำ' && !shopSearch.trim() && (
                <div className={`mt-1.5 flex shrink-0 items-center gap-1.5 border-2 px-2 py-1.5 ${recommendedNext && recommendedNextAfford && !recommendedSlotsFull ? 'border-[#c07f00] bg-[#fff3c4] shadow-[3px_3px_0_rgba(192,127,0,0.55)]' : 'border-[#222]/40 bg-white/70'}`} style={{ flexShrink: 0 }}>
                  <div className="min-w-0 flex-1">
                    <div className="text-[12px] font-extrabold leading-tight [overflow-wrap:anywhere]">
                      {recommendedNext && recommendedNextItem
                        ? <>ชิ้นถัดไป {recommendedNextPos + 1}/6 · {recommendedNextItem.name} <span className="num text-[#9a6200]">{recommendedNextItem.price} ทอง</span></>
                        : 'ครบเซ็ตแนะนำ 6 ชิ้นแล้ว'}
                    </div>
                    <div className="text-[10px] leading-snug text-[var(--muted)] [overflow-wrap:anywhere]">
                      {recommendedNext && recommendedNextItem
                        ? (recommendedSlotsFull ? 'ช่องไอเทมเต็ม (6/6) ขายของเก่าออกก่อน' : recommendedNextAfford ? `${recommendedNext.reason} · เงินพอแล้ว กดซื้อได้เลย` : `${recommendedNext.reason} · ขาดอีก ${recommendedNextItem.price - (hud?.gold ?? 0)} ทอง`)
                        : `เซ็ตแนะนำของ ${HERO_INFO[heroChoice].name} ครบแล้ว`}
                    </div>
                  </div>
                  {recommendedNext && recommendedNextItem && (
                    <button type="button"
                      disabled={!recommendedNextAfford || recommendedSlotsFull}
                      onClick={() => { if (mpRef.current.role === 'guest') queueAction('buy', recommendedNext.item); else { const g = gameRef.current; if (g) buyItem(g, playerOf(g), recommendedNext.item); } }}
                      className={`h-9 w-[84px] shrink-0 border-2 border-[#222] px-1 text-[11px] font-extrabold leading-tight transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 ${recommendedNextAfford && !recommendedSlotsFull ? 'bg-[#ffd60a] text-[#22201c]' : 'bg-[#d8d2c4] text-[#6f6450]'}`}>
                      {recommendedSlotsFull ? 'ช่องเต็ม' : recommendedNextAfford ? 'ซื้อชิ้นถัดไป' : `ขาดอีก ${recommendedNextItem.price - (hud?.gold ?? 0)} ทอง`}
                    </button>
                  )}
                </div>
              )}
              {shopSearch.trim() && shopItems.length === 0 && (
                <div className="mt-2 shrink-0 text-center text-sm font-bold text-[var(--muted)]">ไม่เจอไอเทมชื่อ “{shopSearch.trim()}”</div>
              )}
              {/* slim list-position indicator, pinned under the category bar */}
              <div className="relative mt-1 h-1 shrink-0 overflow-hidden rounded-full bg-black/10" aria-hidden style={{ flexShrink: 0 }}>
                <div className="absolute left-0 h-full rounded-full bg-[#c07f00]" style={{ top: 0, height: '100%', width: `${shopScroll.hPct}%`, transform: `translateX(${shopScroll.topPct}%)` }} />
              </div>
              {/* Row 3 — the item list: vertical ONLY, its own scroll box,
                  separate from the category strip. ▲▼ sit OUTSIDE the
                  scroll box, in a column on its right, and move one item
                  at a time — never over a buy button. */}
              <div className="relative mt-1.5 flex min-h-0 flex-1 items-stretch gap-1.5" style={{ flex: '1 1 auto', minHeight: 0 }}>
                <div ref={shopScrollRef} id="shop-item-list"
                  onScroll={updateShopScrollState}
                  className="px-shop-scroll min-h-0 w-full min-w-0 flex-1 space-y-1.5 overflow-hidden pr-0.5"
                  style={{ flex: '1 1 auto', minHeight: 0, overflow: 'hidden', touchAction: 'none', overscrollBehavior: 'contain', paddingBottom: 24 }}>
                {shopItems.map(({ item, idx, reason }, pos) => {
                  const owned = hud?.items.includes(idx);
                  const afford = (hud?.gold ?? 0) >= item.price;
                  const isNext = shopCat === 'แนะนำ' && !shopSearch.trim() && recommendedNext?.item === idx;
                  const Icon = item.icon;
                  return (
                    <div key={idx}
                      className={`flex min-h-[48px] w-full items-center gap-1.5 rounded-2xl border px-1.5 py-1.5 ${isNext ? 'border-[#c07f00] bg-[#fff3c4] shadow-[2px_2px_0_rgba(192,127,0,0.55)]' : owned ? 'border-[#2fae5f] bg-[rgba(61,220,132,0.16)]' : afford ? 'border-[#222]/30 bg-white/55' : 'border-[#222]/15 bg-white/35 opacity-60'}`}>
                      <span className="num flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-xl border border-[#222]/30 bg-[#fff3c4] text-[#9a6200]"><Icon size={18} /><span className="text-[8px] font-extrabold leading-none">{shopCat === 'แนะนำ' && !shopSearch.trim() ? `${pos + 1}/6` : item.cat}</span></span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[12px] font-bold leading-tight [overflow-wrap:anywhere]">{shopCat === 'แนะนำ' && !shopSearch.trim() ? `${pos + 1}/6 ` : ''}{item.name} <span className="text-[9px] font-semibold text-[#14639f]">{item.cat}</span>{isNext && <span className="ml-1 rounded bg-[#ffd60a] px-1 py-0.5 text-[9px] font-extrabold text-[#22201c]">ชิ้นถัดไป</span>}</span>
                        <span className="block text-[10px] leading-snug text-[var(--muted)] [overflow-wrap:anywhere]">{item.desc}</span>
                        {reason && <span className="block text-[10px] font-semibold leading-snug text-[#14639f] [overflow-wrap:anywhere]">แนะนำ: {reason}</span>}
                        <span className="block text-[9px] leading-snug text-[#9a5a00] [overflow-wrap:anywhere]">{item.counter}</span>
                      </span>
                      <span className="num shrink-0 text-sm font-bold text-[#9a6200]">{item.price} ทอง</span>
                      <button type="button"
                        disabled={owned ? !item.active : !afford}
                        onClick={() => { if (owned && item.active) { const g = gameRef.current; if (g) useActiveItem(g, playerOf(g), idx); } else if (mpRef.current.role === 'guest') queueAction('buy', idx); else { const g = gameRef.current; if (g) buyItem(g, playerOf(g), idx); } }}
                        className={`relative z-10 h-11 w-[80px] shrink-0 border-2 border-[#222] px-1 text-xs font-extrabold leading-tight transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 ${owned && item.active ? 'bg-[#7ce7ff] text-[#123a5e]' : owned ? 'bg-[rgba(61,220,132,0.35)] text-[#1e8a4c]' : afford ? 'bg-[#ffd60a] text-[#22201c]' : 'bg-[#d8d2c4] text-[#6f6450]'}`}>
                        {owned && item.active ? 'กดใช้' : owned ? 'มีแล้ว ✓' : afford ? 'ซื้อ' : 'ทองไม่พอ'}
                      </button>
                    </div>
                  );
                })}
                  {hud?.shopMsg && <div className="pt-1 text-center text-sm font-bold text-[#9a6200]">{hud.shopMsg}</div>}
                  <div className="text-center text-[11px] text-[var(--muted)]">ทองจากลาสครีป คิล แอสซิสต์ ป้อม มอนสเตอร์ป่า และทองไหลตามเวลา · เปิด/ปิดด้วยปุ่มร้านค้า</div>
                  <div style={{ height: 24 }} />
                </div>
                {/* ▲▼ arrows: OUTSIDE the list on its right edge (never over a
                    buy button), 44px+ targets, disabled/dimmed at both ends */}
                <div className="z-10 flex w-14 shrink-0 flex-col items-center gap-1 bg-[var(--surface)] py-0.5 sm:w-16" style={{ flexShrink: 0, height: '100%', position: 'sticky', top: 0 }}
                  onPointerDown={e => e.stopPropagation()} onTouchStart={e => e.stopPropagation()}>
                  <button type="button" aria-label="เลื่อนรายการไอเทมขึ้น" disabled={!shopScroll.canUp}
                    onClick={() => scrollShopItems(-1)}
                    className="px-shop-arrow flex h-[52px] w-[52px] shrink-0 items-center justify-center border-2 border-[#222] bg-[#ffd60a] text-lg font-extrabold leading-none text-[#22201c] shadow-[2px_2px_0_rgba(70,64,52,0.55)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 sm:h-14 sm:w-14">▲</button>
                  <div className="min-h-0 flex-1" />
                  <button type="button" aria-label="เลื่อนรายการไอเทมลง" disabled={!shopScroll.canDown}
                    onClick={() => scrollShopItems(1)}
                    className="px-shop-arrow flex h-[52px] w-[52px] shrink-0 items-center justify-center border-2 border-[#222] bg-[#ffd60a] text-lg font-extrabold leading-none text-[#22201c] shadow-[2px_2px_0_rgba(70,64,52,0.55)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 sm:h-14 sm:w-14">▼</button>
                </div>
              </div>
            </div></>
          )}

          {hud?.dead && !hud.over && (
            <div className="pointer-events-none absolute inset-x-0 top-[49%] z-[90] flex -translate-y-1/2 flex-col items-center justify-center px-3">
              <div className="px-panel pop-in w-[min(66vw,400px)] -rotate-1 px-3 py-2 text-center">
                <Skull size={20} className="mx-auto text-[#e0323f]" />
                <div className="mt-0.5 text-[18px] font-extrabold leading-tight">คุณล้มลง!</div>
                <div className="num mt-0.5 text-sm text-[var(--muted)]">เกิดใหม่ใน <b className="text-xl text-[#22201c]">{hud.respawn}</b> วินาที</div>
                <div className="mt-1 whitespace-normal text-[11px] leading-snug text-[var(--muted)] [overflow-wrap:anywhere]">ระหว่างรอ เปิดร้านซื้อไอเทมแก้ทาง หรือกดปุ่มตารางคะแนนเพื่อดูไอเทมศัตรู</div>
              </div>
            </div>
          )}

          {hud?.over && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-[rgba(70,64,52,0.4)] p-4">
              <div className="pop-in w-full max-w-sm -rotate-1 border-2 border-[#222] bg-[#fbf7ea] p-6 text-center"
                style={{ borderRadius: '255px 18px 225px 18px / 18px 225px 18px 255px', boxShadow: `0 0 0 3px ${hud.over === 'win' ? 'rgba(255,214,10,0.8)' : 'rgba(224,50,63,0.6)'}, 6px 6px 0 rgba(70,64,52,0.6)` }}>
                {hud.over === 'win'
                  ? <Trophy size={56} className="float-y mx-auto text-[#e8a100]" />
                  : <Skull size={56} className="mx-auto text-[#e0323f]" />}
                <div className={`font-hand mt-2 text-6xl font-bold ${hud.over === 'win' ? 'text-[#c07f00]' : 'text-[#c81f2e]'}`}>
                  {hud.over === 'win' ? 'ชัยชนะ!' : 'พ่ายแพ้'}
                </div>
                <div className="mt-1 text-sm text-[var(--muted)]">
                  {hud.over === 'win'
                    ? `คริสตัลฐาน${playerTeam === 'red' ? 'น้ำเงินล่างซ้าย' : 'แดงบนขวา'}แตก ทีม${sideLabel(playerTeam === 'red' ? 'red' : 'blue')}ของคุณชนะ ${hudMode}!`
                    : `คริสตัลฐาน${sideLabel(playerTeam === 'red' ? 'red' : 'blue')}ของเราแตก ลองใหม่อีกครั้ง!`}
                </div>
                <div className="mt-2 border-2 border-[#222] bg-[#fff3c4] px-3 py-1.5 text-sm font-extrabold leading-snug text-[#22201c]">
                  ระดับบอท: {DIFFICULTY_LABEL[hud.difficulty ?? difficulty]} · {DIFFICULTY_DESC[hud.difficulty ?? difficulty]}
                </div>
                <div className="num mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-2xl border border-[#222]/30 bg-white/55 py-2.5"><div className="text-xl font-bold">{hud.scoreBlue}-{hud.scoreRed}</div><div className="text-[11px] text-[var(--muted)]">คะแนนคิล</div></div>
                  <div className="rounded-2xl border border-[#222]/30 bg-white/55 py-2.5"><div className="text-xl font-bold">{hud.kills}/{hud.deaths}/{hud.assists}</div><div className="text-[11px] text-[var(--muted)]">K / D / A</div></div>
                  <div className="rounded-2xl border border-[#222]/30 bg-white/55 py-2.5"><div className="text-xl font-bold">{fmtTime(hud.time)}</div><div className="text-[11px] text-[var(--muted)]">เวลา</div></div>
                </div>
                <div className="mt-5 flex gap-2.5">
                  <button onClick={() => leaveRoom(true)}
                    className="flex flex-1 items-center justify-center gap-2 bg-[#fffdf4] py-3.5 text-lg font-bold transition hover:bg-[#fdf3d0] active:scale-95">
                    <Home size={20} /> ออกจากห้อง
                  </button>
                  <button onClick={() => {
                    if (lastMatchRef.current) startGame(lastMatchRef.current.hero, undefined, false, lastMatchRef.current.opts);
                    else startGame(heroChoice);
                  }}
                    className="flex flex-1 items-center justify-center gap-2 bg-[#ffd60a] py-3.5 text-lg font-extrabold text-[#22201c] transition hover:scale-[1.03] active:scale-95">
                    <RotateCcw size={20} /> เล่นอีกครั้ง
                  </button>
                </div>
              </div>
            </div>
          )}
          </div>

          {/* Portrait-only on mobile: no rotate overlay — held either way,
              the centred portrait frame plays as-is, never blocked. */}
        </div>
      )}
      {hostGone && (
        <div className="fixed inset-0 z-[110] overflow-y-auto bg-[rgba(34,32,28,0.55)] pt-[max(1rem,var(--safe-area-inset-top))]" role="alertdialog" aria-modal="true" aria-label="โฮสต์หลุดการเชื่อมต่อ">
          <div className="flex min-h-full items-center justify-center p-3 pb-6">
            <div className="px-panel pop-in w-full max-w-sm -rotate-1 p-5 text-center" style={{ background: '#fbf7ea' }}>
              <Skull size={44} className="mx-auto text-[#e0323f]" />
              <div className="mt-2 text-2xl font-extrabold leading-tight">โฮสต์หลุดการเชื่อมต่อ</div>
              <p className="mt-1 text-sm leading-snug text-[var(--muted)]">ห้องนี้ปิดแล้วเพราะโฮสต์ออกจากห้องหรือหลุดการเชื่อมต่อ กลับเมนูหลักเพื่อสร้างห้องใหม่หรือเข้าร่วมห้องอื่นได้เลย</p>
              <button type="button" onClick={() => leaveRoom(true)}
                className="px-btn mt-4 flex w-full items-center justify-center gap-2 bg-[#ffd60a] py-3.5 text-lg font-extrabold text-[#22201c]">
                <Home size={20} /> กลับเมนูหลัก
              </button>
            </div>
          </div>
        </div>
      )}
      {loreOpen && (
        <div className="fixed inset-0 z-[100] overflow-y-auto bg-[rgba(34,32,28,0.55)] pt-[max(1rem,var(--safe-area-inset-top))]" role="dialog" aria-modal="true" aria-label={loreOpen === 'universe' ? 'ประวัติจักรวาล' : `ประวัติตัวละคร ${HERO_INFO[loreHero].en}`}>
          <div className="flex min-h-full items-center justify-center p-3 pb-6">
            <div className="px-panel pop-in w-full max-w-lg p-4 sm:p-5" style={{ background: '#fbf7ea' }}>
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-xl font-extrabold leading-tight sm:text-2xl">
                  {loreOpen === 'universe' ? '📖 ประวัติจักรวาล SKETCH LEGENDS' : `📖 ประวัติตัวละคร · ${HERO_INFO[loreHero].en}`}
                </h2>
                <button type="button" aria-label="ปิดประวัติ" onClick={() => setLoreOpen(null)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center border-2 border-[#222] bg-[#ffd60a] text-[#22201c] shadow-[3px_3px_0_rgba(70,64,52,0.55)] active:scale-90"><X size={22} /></button>
              </div>
              {loreOpen === 'hero' && (
                <div className="mt-2 flex items-center gap-2">
                  <HeroThumb kind={loreHero} team="blue" className="h-16 w-20 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-bold leading-tight">{HERO_INFO[loreHero].name}</div>
                    <div className="text-xs font-semibold" style={{ color: HERO_INFO[loreHero].accent }}>{HERO_INFO[loreHero].role} · {HERO_INFO[loreHero].lane}</div>
                  </div>
                </div>
              )}
              <div className="mt-3 max-h-[62dvh] space-y-3 overflow-y-auto pr-1 text-[15px] leading-relaxed sm:text-base" style={{ touchAction: 'pan-y' }}>
                {(loreOpen === 'universe' ? UNIVERSE_LORE : HERO_LORE[loreHero]).map((para, i) => (
                  <p key={i} className="[overflow-wrap:anywhere]">{para}</p>
                ))}
              </div>
              <div className="mt-4 flex gap-2">
                <button type="button" onClick={() => setLoreOpen(null)}
                  className="px-btn flex flex-1 items-center justify-center gap-2 bg-[#ffd60a] py-3 text-base font-extrabold text-[#22201c]">
                  <X size={18} /> ปิด
                </button>
                <button type="button" onClick={() => setLoreOpen(null)}
                  className="px-btn flex flex-1 items-center justify-center gap-2 bg-[#fbf7ea] py-3 text-base font-extrabold text-[#22201c]">
                  ← ย้อนกลับ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
