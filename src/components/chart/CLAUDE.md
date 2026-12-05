# `src/components/chart/` 캔들 차트

위: [components 안내](../CLAUDE.md) → [src 입구](../../CLAUDE.md) → [저장소 규칙](../../../CLAUDE.md). 디자인 규약과 여러 폴더에 걸친 규칙은 components 안내에 있다. 여기서 되풀이하지 않는다.

## 이 폴더

`lightweight-charts` 래퍼 `CandleChart` 하나와 그 조각이다. 종목 차트(`stock/StockChartSection.tsx`)와 지수 차트(`market/IndexChart.tsx`)가 같이 쓴다. 2026-12-05에 806줄짜리 한 파일을 아래처럼 나눴다. `CandleChart.tsx`에는 effect 둘의 뼈대만 남아 있고, 단계마다 조각을 부른다.

| 단계(Effect 1의 순서) | 조각 |
| --- | --- |
| 패널 높이 읽기·계산 | `pane-heights.ts` `loadPaneH` → `lib/chart-layout.ts` `calcPaneLayout` |
| 차트 만들기 | `CandleChart.tsx`의 `createChart` 옵션(색은 `chart-constants.ts` `CHART_COLORS`) |
| 캔들·서브 패널 시리즈 | `chart-series.ts` `addChartSeries` |
| 패널 legend | `pane-legends.ts` `createPaneLegends` |
| 크로스헤어 → legend·툴팁·인포바, 클릭 → 날짜 | `crosshair.ts` `subscribeCrosshair`(HTML은 `lib/chart-format.ts`) |
| 모바일 제스처, 높이 저장 | `pane-drag.ts` `attachPaneDrag`, `pane-heights.ts` `createSaveSubHeights` |
| MA·BB 오버레이(Effect 2) | `overlays.ts` `replaceOverlays` |
| 콜백용 ref와 그 동기화 effect 넷 | `hooks/useCandleChartRefs.ts` |

## 어디를 볼까

| 하려는 일 | 볼 곳 | 관련 |
| --- | --- | --- |
| 지표 옵션(prop), effect 뼈대, 차트 옵션 | `CandleChart.tsx` `IndicatorOptions`, `maKey`, `overlayRef`, `chartRef` | effect 둘의 의존 배열은 '지킬 것' |
| 색(이평선, 테마), 서브 패널 종류와 저장 키 | `chart-constants.ts` `MA_COLORS`, `MA_SOLID`, `CHART_COLORS`, `PANE_KEYS`, `SUB_PANES`, `DEFAULT_SUB_H` | `MA_SOLID`는 `stock/ChartToolbar.tsx`의 토글 색으로도 쓴다. 공매도·신용 색은 `lib/chart-format.ts` `SHORT_COLOR`, `CREDIT_COLOR` |
| 서브 패널을 더한다(거래량·RSI·OBV·공매도·신용 옆에) | `chart-constants.ts` `PANE_KEYS` → `chart-series.ts` `addChartSeries` → `pane-legends.ts` `createPaneLegends` → `crosshair.ts` `subscribeCrosshair` | `IndicatorOptions`에 플래그, `CandleChart.tsx`의 `enabled`와 두 effect의 의존 배열, `stock/StockChartSection.tsx`의 `DEFAULT_INDICATORS` |
| 패널 높이(읽기, 저장, 비율 계산) | `pane-heights.ts` `loadPaneH`, `savePaneH`, `createSaveSubHeights`, `saveSubHeights`, `chart-layout.ts` `calcPaneLayout`, `legendTops`, `MIN_PRICE_H`, `TIMESCALE_H` | 저장은 드래그를 끝낼 때만('지킬 것') |
| 패널 legend(문구, 위치) | `pane-legends.ts` `mkLegend`, `repositionLegends`, `chart-format.ts` `shortLegend`, `creditLegend`, `rsiLegend` | |
| 툴팁·상단 인포바의 내용 | `crosshair.ts` `subscribeCrosshair`, `lineVal`, `chart-format.ts` `buildTooltipHtml`, `buildInfoBarHtml`, `buildDefaultInfoHtml`, `fmt`, `fmtObv`, `fmtPct` | 툴팁 on·off 전환은 `hooks/useCandleChartRefs.ts` |
| 캔들 클릭 → 메모 | `crosshair.ts` `subscribeCrosshair`, `useCandleChartRefs.ts` `useCandleChartRefs`, `hoveredDateRef`, `onDateClickRef`, `memosRef` | 받는 쪽은 `stock/StockChartSection.tsx`의 `handleDateClick` |
| 모바일 제스처(핀치 차단, 패널 롱프레스 드래그) | `pane-drag.ts` `attachPaneDrag`, `blockPinch`, `getSepYs`, `onSepStart`, `onSepMove`, `onSepEnd` | 데스크톱은 lightweight-charts의 패널 리사이즈 + `mouseup` 저장 |
| 이평선·볼린저밴드 | `overlays.ts` `replaceOverlays` | 계산은 `lib/indicators.ts` |
| 가격 축 눈금 표기 | `chart-format.ts` `formatAxisPrice` | |

## 지킬 것

- **차트 패널 높이는 드래그를 끝낼 때만 저장한다**(`saveSubHeights`: 모바일 `onSepEnd`, 데스크톱 `mouseup`). 2026-11-23까지는 effect cleanup에서도 저장했는데, 공매도·신용 패널을 켜면 데이터 도착으로 차트가 곧바로 다시 만들어지면서 레이아웃 전 높이(30px 안팎)가 저장돼 패널이 납작해졌다. `loadPaneH`는 50 미만 값을 버린다.
- **effect는 둘이고 역할이 다르다.** Effect 1은 `candles`·`isDark`·거래량·RSI·OBV·공매도·신용(토글과 점 배열)이 바뀌면 차트를 지우고 다시 만든다(범위는 최근 60봉으로 돌아간다). Effect 2는 MA·BB 오버레이만 바꾼다(Effect 1의 의존을 모두 포함해, 차트가 다시 만들어지면 오버레이도 다시 붙는다). 의존 배열을 바꾸면 차트가 필요 없이 다시 만들어지거나 오버레이가 사라진다.
- 그래서 차트를 다시 만들지 않아야 하는 값(`onDateClick`, `memos`, 툴팁 on·off)은 ref로 읽는다(`useCandleChartRefs`의 `onDateClickRef`·`memosRef`·`showTooltipRef`). 핸들러에서 새 prop을 쓰려면 같은 식으로 ref를 거친다.
- 부르는 쪽은 props를 렌더마다 새로 만들지 않는다(`market/IndexChart.tsx`의 `INDICATORS`는 모듈 상수). 장중 `useTodayCandle`이 30초마다 새 객체를 줘서 그때마다 다시 만들어질 것으로 읽힌다(실행 확인 못 함).
- Effect 1의 정리 순서를 지킨다: 리스너 해제와 롱프레스 타이머 정리(`attachPaneDrag`가 돌려준 함수) → legend 제거 → `ResizeObserver` 해제 → `chart.remove()` → ref 비우기. 크로스헤어·클릭 구독은 따로 풀지 않고 `chart.remove()`에 맡긴다.
- `CandleChart`는 `dynamic(..., { ssr: false })`로 부른다. 마운트 뒤 `clientHeight`·`window`·localStorage를 읽는 effect에서 `createChart`를 하기 때문이다. 자리표시자 높이를 `CandleChart` 래퍼(`h-[450px] md:h-[590px]`)와 맞춘다.
- 지수에는 메모·공매도·신용잔고가 없다. 그 props(`memos`, `onDateClick`, `topInfoRef`, `shortSales`, `credit`) 없이도 깨지지 않게 둔다.
- `PANE_KEYS`의 값(`pane-h-*`)은 사용자의 브라우저에 저장돼 있다. 리터럴을 바꾸지 않는다.
- 조각 사이의 방향: `lib/chart-format.ts`·`lib/chart-layout.ts`는 순수 함수라 `components`를 import하지 않는다(테스트 `test/lib/chart-format.test.ts`, `chart-layout.test.ts`). DOM이나 차트 객체를 만지는 것은 이 폴더에 둔다.
- `createChart` 옵션의 `as any` 하나가 린트 기준선에 있다(`CandleChart.tsx`). 다른 파일로 옮기면 기준선과 어긋난다.
- 메모 미리보기는 이스케이프 없이 `innerHTML`에 들어간다(본인 메모만 보인다). 남의 글을 툴팁에 넣게 되면 먼저 이스케이프한다.

## 파일

파일을 더하거나 지우면 이 표를 고치고 저장소 루트에서 `python3 docs/check-index.py`로 확인한다.

| 파일 | 내용 |
| --- | --- |
| `CandleChart.tsx` | 캔들 차트 컴포넌트: props(`IndicatorOptions`), 차트를 만드는 effect와 오버레이 effect의 뼈대, 래퍼 JSX. 단계는 아래 조각을 부른다 |
| `chart-constants.ts` | 색·패널 상수와 공용 타입: `MA_COLORS`, `MA_SOLID`, `CHART_COLORS`, `PANE_KEYS`(localStorage 키), `SUB_PANES`, `OverlaySeries` |
| `chart-series.ts` | 캔들 시리즈와 켜진 서브 패널(거래량·RSI·OBV·공매도 비중·신용잔고율) 시리즈를 붙인다(`addChartSeries`) |
| `crosshair.ts` | 크로스헤어 처리(종가 고정, 패널 legend 갱신, 툴팁·인포바)와 캔들 클릭 → 날짜 콜백(`subscribeCrosshair`, `lineVal`) |
| `overlays.ts` | MA·BB 오버레이 시리즈를 지우고 다시 붙인다(`replaceOverlays`) |
| `pane-drag.ts` | 모바일 핀치 차단과 구분선 롱프레스 드래그, 데스크톱 `mouseup` 높이 저장. 정리 함수를 돌려준다(`attachPaneDrag`) |
| `pane-heights.ts` | 서브 패널 높이를 localStorage에서 읽고 쓴다(`loadPaneH`, `savePaneH`, `createSaveSubHeights`) |
| `pane-legends.ts` | 서브 패널 좌상단 legend div를 만들고 위치를 다시 잡는다(`createPaneLegends`) |
