import { describe, expect, it } from 'vitest';
import {
  fmt,
  fmtObv,
  fmtPct,
  formatAxisPrice,
  shortLegend,
  creditLegend,
  rsiLegend,
  buildDefaultInfoHtml,
  buildInfoBarHtml,
  buildTooltipHtml,
  SHORT_COLOR,
  CREDIT_COLOR,
  type BbValues,
  type MaValue,
} from '@/lib/chart-format';
import type { Candle } from '@/types/stock';

const NO_BB: BbValues = { upper: null, mid: null, lower: null };

function c(open: number, close: number, date = '2026-12-04'): Candle {
  return { date, open, high: Math.max(open, close) + 10, low: Math.min(open, close) - 10, close, volume: 1_234_567 };
}

describe('fmt·fmtPct', () => {
  it('천단위 쉼표, 0과 음수', () => {
    expect(fmt(1234567)).toBe('1,234,567');
    expect(fmt(0)).toBe('0');
    expect(fmt(-1500)).toBe('-1,500');
  });
  it('퍼센트는 소수 둘째 자리', () => {
    expect(fmtPct(3.14159)).toBe('3.14%');
    expect(fmtPct(0)).toBe('0.00%');
    expect(fmtPct(-1.005)).toMatch(/^-1\.0\d%$/);
  });
});

describe('fmtObv', () => {
  it('B·M·K 단위와 부호', () => {
    expect(fmtObv(2_500_000_000)).toBe('2.50B');
    expect(fmtObv(-3_000_000)).toBe('-3.00M');
    expect(fmtObv(12_345)).toBe('12K');
    expect(fmtObv(999)).toBe('999');
    expect(fmtObv(0)).toBe('0');
    expect(fmtObv(-5)).toBe('-5');
  });
  it('경계값 1e3·1e6·1e9', () => {
    expect(fmtObv(1000)).toBe('1K');
    expect(fmtObv(1_000_000)).toBe('1.00M');
    expect(fmtObv(1_000_000_000)).toBe('1.00B');
  });
});

describe('formatAxisPrice', () => {
  it('데스크톱은 반올림 천단위', () => {
    expect(formatAxisPrice(71234.6, false)).toBe('71,235');
    expect(formatAxisPrice(1500000, false)).toBe('1,500,000');
  });
  it('모바일은 1만 이상을 K·M으로 줄이고 .0은 뗀다', () => {
    expect(formatAxisPrice(71200, true)).toBe('71.2K');
    expect(formatAxisPrice(70000, true)).toBe('70K');
    expect(formatAxisPrice(1_500_000, true)).toBe('1.5M');
    expect(formatAxisPrice(2_000_000, true)).toBe('2M');
    expect(formatAxisPrice(-20000, true)).toBe('-20K');
  });
  it('모바일도 1만 미만은 줄이지 않는다', () => {
    expect(formatAxisPrice(9999, true)).toBe('9,999');
  });
  it('100 미만 소수는 소수 둘째 자리(% 패널), 정수는 그대로', () => {
    expect(formatAxisPrice(12.345, false)).toBe('12.35');
    expect(formatAxisPrice(0.5, true)).toBe('0.50');
    expect(formatAxisPrice(50, false)).toBe('50');
    expect(formatAxisPrice(0, false)).toBe('0');
  });
});

describe('shortLegend·creditLegend', () => {
  it('점이 없으면 -', () => {
    expect(shortLegend(undefined)).toBe('공매도&nbsp;<span style="opacity:0.6">-</span>');
    expect(creditLegend(undefined)).toBe('신용잔고율&nbsp;<span style="opacity:0.6">-</span>');
  });
  it('공매도: 수량과 비중, 수량이 없으면 -', () => {
    const s = shortLegend({ time: '2026-12-04', volume: 12000, ratio: 3.5 });
    expect(s).toContain('12,000');
    expect(s).toContain(`color:${SHORT_COLOR}`);
    expect(s).toContain('3.50%');
    expect(shortLegend({ time: '2026-12-04', volume: null, ratio: 0 })).toContain('공매도&nbsp;-&nbsp;');
  });
  it('신용잔고: 비율과 잔고 주식 수, 주식 수가 없으면 잔고를 뺀다', () => {
    const s = creditLegend({ time: '2026-12-04', rate: 0.12, shares: 5000 });
    expect(s).toContain(`color:${CREDIT_COLOR}`);
    expect(s).toContain('0.12%');
    expect(s).toContain('잔고&nbsp;5,000');
    expect(creditLegend({ time: '2026-12-04', rate: 0.12, shares: null })).not.toContain('잔고&nbsp;');
  });
});

describe('rsiLegend', () => {
  it('70 이상 빨강, 30 이하 파랑, 그 사이 보라', () => {
    expect(rsiLegend(70)).toContain('#ef4444');
    expect(rsiLegend(30)).toContain('#3b82f6');
    expect(rsiLegend(50)).toContain('#a78bfa');
    expect(rsiLegend(55.556)).toContain('55.56');
  });
});

describe('buildDefaultInfoHtml', () => {
  it('캔들 선택 안내를 담는다', () => {
    expect(buildDefaultInfoHtml()).toContain('✎ 캔들을 선택하세요');
  });
});

describe('buildInfoBarHtml', () => {
  const ma: MaValue[] = [
    { period: 5, color: '#d97706', value: 70123.4 },
    { period: 20, color: '#2563eb', value: null },
  ];

  it('상승봉은 + 부호와 빨강, 값이 null인 MA는 뺀다', () => {
    const h = buildInfoBarHtml(c(100, 110), ma, NO_BB, undefined);
    expect(h).toContain('+10&nbsp;(+10.00%)');
    expect(h).toContain('MA5&nbsp;</span>70,123');
    expect(h).not.toContain('MA20');
    expect(h).not.toContain('BB');
    expect(h).toContain('>추가</button>');
  });

  it('하락봉은 부호 없이 음수, BB는 값이 있는 선만', () => {
    const h = buildInfoBarHtml(c(100, 90), [], { upper: 120.4, mid: null, lower: 80.6 }, undefined);
    expect(h).toContain('-10&nbsp;(-10.00%)');
    expect(h).toContain('BB상&nbsp;</span>120');
    expect(h).not.toContain('BB중');
    expect(h).toContain('BB하&nbsp;</span>81');
  });

  it('메모는 50자에서 자르고 수정 버튼', () => {
    const memo = 'a'.repeat(51);
    const h = buildInfoBarHtml(c(100, 100), [], NO_BB, memo);
    expect(h).toContain('a'.repeat(50) + '…');
    expect(h).toContain('>수정</button>');
  });
});

describe('buildTooltipHtml', () => {
  it('메모가 없으면 memoHint일 때만 안내를 붙인다', () => {
    expect(buildTooltipHtml(c(100, 110), [], NO_BB, undefined, true)).toContain('클릭하면 메모 추가');
    expect(buildTooltipHtml(c(100, 110), [], NO_BB, undefined, false)).not.toContain('클릭하면 메모 추가');
  });

  it('메모는 60자에서 자른다', () => {
    const h = buildTooltipHtml(c(100, 110), [], NO_BB, 'b'.repeat(61), true);
    expect(h).toContain('b'.repeat(60) + '…');
    expect(h).not.toContain('클릭하면 메모 추가');
  });

  it('MA·BB가 없으면 지표 줄이 없고, 거래량은 OBV 단위로', () => {
    const h = buildTooltipHtml(c(100, 110), [], NO_BB, undefined, false);
    expect(h).not.toContain('border-top:1px solid rgba(128,128,128,0.15)');
    expect(h).toContain('1.23M');
  });

  it('MA·BB가 있으면 지표 줄에 넣는다', () => {
    const h = buildTooltipHtml(c(100, 110), [{ period: 60, color: '#dc2626', value: 99.5 }], { upper: null, mid: 100, lower: null }, undefined, false);
    expect(h).toContain('MA60&nbsp;</span>100');
    expect(h).toContain('BB중&nbsp;</span>100');
  });
});
