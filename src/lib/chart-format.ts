// 캔들 차트(components/chart/CandleChart)의 숫자 표기, 보조지표 패널 legend 문구, 상단 인포바·툴팁 HTML을 만드는 순수 함수.
// 차트 객체·DOM 없이 입력만으로 문자열이 정해진다.

import type { Candle } from '@/types/stock';
import type { ShortSalePoint, CreditPoint } from '@/lib/short-credit';

export const SHORT_COLOR  = '#f59e0b';
export const CREDIT_COLOR = '#f472b6';

export const fmt = (n: number) => n.toLocaleString('ko-KR');
export const fmtObv = (p: number) => {
  const a = Math.abs(p), s = p < 0 ? '-' : '';
  if (a >= 1e9) return `${s}${(a / 1e9).toFixed(2)}B`;
  if (a >= 1e6) return `${s}${(a / 1e6).toFixed(2)}M`;
  if (a >= 1e3) return `${s}${(a / 1e3).toFixed(0)}K`;
  return `${s}${a}`;
};
export const fmtPct = (p: number) => `${p.toFixed(2)}%`;

/** 가격 축 눈금 표기(createChart의 localization.priceFormatter) */
export function formatAxisPrice(price: number, isMobile: boolean): string {
  const a = Math.abs(price);
  // 모바일은 축 폭을 아끼려고 줄여 쓴다. 1만 미만(지수, 저가주)은 줄이면 눈금이 같은 글자가 되니 그대로 둔다
  if (isMobile && a >= 10000) {
    if (a >= 1000000) return (price / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    return (price / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
  }
  // 공매도 비중·신용잔고율 같은 % 패널은 소수점이 필요하다(반올림하면 축이 0으로 보인다)
  if (a < 100 && !Number.isInteger(price)) return price.toFixed(2);
  return Math.round(price).toLocaleString('en-US');
}

// 공매도·신용잔고 legend 문구 (점이 없으면 '-')
export const shortLegend = (p: ShortSalePoint | undefined) =>
  p
    ? `공매도&nbsp;${p.volume !== null ? fmt(p.volume) : '-'}&nbsp;<span style="color:${SHORT_COLOR};font-weight:600">${fmtPct(p.ratio)}</span>`
    : `공매도&nbsp;<span style="opacity:0.6">-</span>`;
export const creditLegend = (p: CreditPoint | undefined) =>
  p
    ? `신용잔고율&nbsp;<span style="color:${CREDIT_COLOR};font-weight:600">${fmtPct(p.rate)}</span>${p.shares !== null ? `&nbsp;잔고&nbsp;${fmt(p.shares)}` : ''}`
    : `신용잔고율&nbsp;<span style="opacity:0.6">-</span>`;

/** RSI 패널 legend 문구 */
export function rsiLegend(v: number): string {
  const rc = v >= 70 ? '#ef4444' : v <= 30 ? '#3b82f6' : '#a78bfa';
  return `RSI&nbsp;<span style="color:${rc};font-weight:600">${v.toFixed(2)}</span>`;
}

/** 툴팁 off일 때 캔들을 고르기 전 상단 인포바 */
export function buildDefaultInfoHtml(): string {
  return (
    `<div style="display:flex;gap:8px;align-items:baseline;flex-wrap:wrap">` +
    `<span style="font-size:11px"><span style="opacity:0.45;font-size:10px">시&nbsp;</span>0</span>` +
    `<span style="font-size:11px"><span style="opacity:0.45;font-size:10px">고&nbsp;</span>0</span>` +
    `<span style="font-size:11px"><span style="opacity:0.45;font-size:10px">저&nbsp;</span>0</span>` +
    `<span style="font-size:11px"><span style="opacity:0.45;font-size:10px">종&nbsp;</span>0</span>` +
    `<span style="font-size:11px;opacity:0.45">0 (0.00%)</span>` +
    `</div>` +
    `<div style="display:flex;gap:6px;align-items:center;font-size:10px;opacity:0.35">` +
    `<span>✎ 캔들을 선택하세요</span>` +
    `</div>`
  );
}

/** 크로스헤어가 가리키는 봉의 이평선 값(기간 오름차순). value가 null이면 그 선은 빼고 그린다 */
export interface MaValue { period: number; color: string; value: number | null }
/** 볼린저밴드 세 선의 값. 선이 없거나 값이 없으면 null */
export interface BbValues { upper: number | null; mid: number | null; lower: number | null }

function candleChange(candle: Candle) {
  const isUp = candle.close >= candle.open;
  const up = '#ef4444', dn = '#3b82f6', cl = isUp ? up : dn;
  const chg = candle.close - candle.open;
  const pct = ((chg / candle.open) * 100).toFixed(2);
  return { isUp, up, dn, cl, chg, pct };
}

/** 툴팁이 꺼져 있을 때 상단 인포바 HTML (날짜·OHLCV·등락, MA, BB, 메모 + 추가/수정 버튼) */
export function buildInfoBarHtml(candle: Candle, ma: MaValue[], bb: BbValues, memo: string | undefined): string {
  const { isUp, up, dn, cl, chg, pct } = candleChange(candle);
  // 1줄: 날짜 + OHLCV + 등락
  let infoHtml =
    `<div style="display:flex;gap:8px;align-items:baseline;flex-wrap:wrap">` +
    `<span style="opacity:0.45;font-size:10px">${candle.date}</span>` +
    `<span style="font-size:11px"><span style="opacity:0.45;font-size:10px">시&nbsp;</span>${fmt(candle.open)}</span>` +
    `<span style="font-size:11px"><span style="opacity:0.45;font-size:10px">고&nbsp;</span><span style="color:${up}">${fmt(candle.high)}</span></span>` +
    `<span style="font-size:11px"><span style="opacity:0.45;font-size:10px">저&nbsp;</span><span style="color:${dn}">${fmt(candle.low)}</span></span>` +
    `<span style="font-size:11px"><span style="opacity:0.45;font-size:10px">종&nbsp;</span><span style="color:${cl};font-weight:600">${fmt(candle.close)}</span></span>` +
    `<span style="font-size:11px;color:${cl}">${isUp ? '+' : ''}${fmt(chg)}&nbsp;(${isUp ? '+' : ''}${pct}%)</span>` +
    `</div>`;

  // 2줄: MA
  const maItems: string[] = [];
  for (const { period, color, value: v } of ma) {
    if (v !== null) maItems.push(`<span><span style="color:${color};font-size:10px">MA${period}&nbsp;</span>${fmt(Math.round(v))}</span>`);
  }
  if (maItems.length > 0) {
    infoHtml += `<div style="display:flex;gap:8px;flex-wrap:wrap;font-size:11px">${maItems.join('')}</div>`;
  }

  // 3줄: BB
  const bbItems: string[] = [];
  if (bb.upper !== null) bbItems.push(`<span><span style="color:#818cf8;font-size:10px">BB상&nbsp;</span>${fmt(Math.round(bb.upper))}</span>`);
  if (bb.mid !== null)   bbItems.push(`<span><span style="color:#6366f1;font-size:10px">BB중&nbsp;</span>${fmt(Math.round(bb.mid))}</span>`);
  if (bb.lower !== null) bbItems.push(`<span><span style="color:#818cf8;font-size:10px">BB하&nbsp;</span>${fmt(Math.round(bb.lower))}</span>`);
  if (bbItems.length > 0) {
    infoHtml += `<div style="display:flex;gap:8px;flex-wrap:wrap;font-size:11px">${bbItems.join('')}</div>`;
  }

  // 4줄: 메모 + 추가/수정 버튼
  if (memo) {
    const preview = memo.length > 50 ? memo.slice(0, 50) + '…' : memo;
    infoHtml +=
      `<div style="display:flex;gap:6px;align-items:center;font-size:10px">` +
      `<span style="color:#a78bfa">✎&nbsp;${preview}</span>` +
      `<button data-memo-btn="1" style="font-size:10px;color:#a78bfa;border:1px solid rgba(167,139,250,0.4);border-radius:4px;padding:0 5px;background:transparent;cursor:pointer;pointer-events:auto;line-height:1.6">수정</button>` +
      `</div>`;
  } else {
    infoHtml +=
      `<div style="display:flex;gap:6px;align-items:center;font-size:10px">` +
      `<span style="opacity:0.35">✎ 메모</span>` +
      `<button data-memo-btn="1" style="font-size:10px;opacity:0.5;border:1px solid rgba(128,128,128,0.35);border-radius:4px;padding:0 5px;background:transparent;cursor:pointer;pointer-events:auto;line-height:1.6">추가</button>` +
      `</div>`;
  }
  return infoHtml;
}

/**
 * 플로팅 툴팁 HTML (OHLCV, MA·BB, 메모).
 * memoHint: 메모가 없을 때 '클릭하면 메모 추가' 안내를 붙일지(메모를 받는 차트에서만)
 */
export function buildTooltipHtml(candle: Candle, ma: MaValue[], bb: BbValues, memo: string | undefined, memoHint: boolean): string {
  const { isUp, up, dn, cl, chg, pct } = candleChange(candle);
  // ── OHLCV (툴팁) ─────────────────────────────────────────────────────────
  let html = `
        <div style="font-size:10px;opacity:0.45;margin-bottom:4px;letter-spacing:0.02em">${candle.date}</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:2px 12px;font-size:11px;line-height:1.6">
          <div><span style="opacity:0.45;font-size:10px">시&nbsp;</span>${fmt(candle.open)}</div>
          <div><span style="opacity:0.45;font-size:10px">고&nbsp;</span><span style="color:${up}">${fmt(candle.high)}</span></div>
          <div><span style="opacity:0.45;font-size:10px">저&nbsp;</span><span style="color:${dn}">${fmt(candle.low)}</span></div>
          <div><span style="opacity:0.45;font-size:10px">종&nbsp;</span><span style="color:${cl};font-weight:600">${fmt(candle.close)}</span></div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:3px;font-size:11px;line-height:1.4">
          <span style="color:${cl}">${isUp ? '+' : ''}${fmt(chg)}&nbsp;(${isUp ? '+' : ''}${pct}%)</span>
          <span style="opacity:0.35;font-size:10px">${fmtObv(candle.volume)}</span>
        </div>`;

  // ── MA·BB만 툴팁에 표시 (RSI·OBV·거래량은 각 패널 legend로 이동) ──────────
  const indItems: string[] = [];
  for (const { period, color, value: v } of ma) {
    if (v !== null) indItems.push(`<div><span style="color:${color};font-size:10px">MA${period}&nbsp;</span>${fmt(Math.round(v))}</div>`);
  }
  if (bb.upper !== null) indItems.push(`<div><span style="color:#818cf8;font-size:10px">BB상&nbsp;</span>${fmt(Math.round(bb.upper))}</div>`);
  if (bb.mid !== null)   indItems.push(`<div><span style="color:#6366f1;font-size:10px">BB중&nbsp;</span>${fmt(Math.round(bb.mid))}</div>`);
  if (bb.lower !== null) indItems.push(`<div><span style="color:#818cf8;font-size:10px">BB하&nbsp;</span>${fmt(Math.round(bb.lower))}</div>`);
  if (indItems.length > 0) {
    html += `<div style="margin-top:5px;padding-top:5px;border-top:1px solid rgba(128,128,128,0.15);display:grid;grid-template-columns:1fr 1fr;gap:2px 12px;font-size:11px;line-height:1.6">${indItems.join('')}</div>`;
  }

  // ── 메모 (내용 직접 표시) ──────────────────────────────────────────────────
  if (memo) {
    // 긴 메모는 말줄임 처리
    const preview = memo.length > 60 ? memo.slice(0, 60) + '…' : memo;
    html += `<div style="margin-top:5px;padding-top:5px;border-top:1px solid rgba(167,139,250,0.3);font-size:10px;color:#a78bfa;line-height:1.5;word-break:break-all">✎&nbsp;${preview}</div>`;
  } else if (memoHint) {
    // 메모를 받지 않는 차트(지수)에는 안내를 띄우지 않는다
    html += `<div style="margin-top:5px;padding-top:5px;border-top:1px solid rgba(128,128,128,0.12);font-size:10px;opacity:0.3">✎ 클릭하면 메모 추가</div>`;
  }
  return html;
}
