/** 루트 레이아웃: Provider 중첩 순서, 테마 깜빡임을 막는 인라인 스크립트, 기본 메타데이터와 뷰포트, 앱 쉘 배치. */
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import QueryProvider from "@/components/layout/query-provider";
import { LeftNav } from "@/components/layout/LeftNav";
import AppHeader from "@/components/layout/AppHeader";
import BottomBar from "@/components/layout/BottomBar";
import SiteFooter from "@/components/layout/SiteFooter";
import { ThemeProvider } from "@/components/theme-provider";
import { FavoritesProvider } from "@/contexts/FavoritesContext";
import { SidebarProvider } from "@/contexts/SidebarContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { STORAGE_KEYS } from "@/lib/constants";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "주식 검색",
  description: "차트와 토론방을 한 곳에서",
};

// 화면 끝까지 그리고(viewport-fit=cover) 노치·홈 인디케이터만큼은 env(safe-area-inset-*)로 직접 띄운다.
// 이 설정이 없으면 env() 값이 0이라 홈 화면에 추가한 앱에서 하단 바가 화면 끝에 붙는다
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // 브라우저가 상태 표시줄·주소창을 물들일 때 쓰는 색. 모바일 머리(bg-card)와 같게 둔다
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#15171c" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // 하이드레이션 전 테마 깜빡임(FOUC) 방지 — <head>에서 동기 실행되어
  // localStorage 값을 읽고 <html>에 'light'/'dark' 클래스를 선반영합니다.
  // THEME 키는 사용자 데이터 호환성 때문에 상수를 통해 주입합니다.
  const scriptStr = `(function(){try{var d=document.documentElement,c=d.classList;c.remove('light','dark');var e=localStorage.getItem(${JSON.stringify(STORAGE_KEYS.THEME)});if(e==='system'||!e){var t='(prefers-color-scheme: dark)',m=window.matchMedia(t);if(m.media!==t||m.matches){d.classList.add('dark');}else{d.classList.add('light');}}else if(e){c.add(e||'')}if(e==='light'||e==='dark')d.classList.add(e);}catch(e){}})()`;

  return (
    <html
      lang="ko"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: scriptStr }} />
        {/* 한글 본문 글꼴. 쓰는 글자만 내려받는 dynamic subset */}
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      {/*
       * 전체 레이아웃 구조:
       *
       * [데스크톱 sm+]
       *  ┌─────────────────────────────────────┐  ← AppHeader (h-14, sticky)
       *  │ 브랜드 │ [검색창]     지수 띠  계정  │
       *  ├────────┬────────────────────────────┤
       *  │LeftNav │  {children}                │
       *  │ (w-60) │  ───────────────────────── │
       *  │        │  SiteFooter                │
       *  └────────┴────────────────────────────┘
       *
       * [모바일]
       *  ┌─────────────────────────────────────┐  ← AppHeader (두 줄, 스크롤과 함께 올라감)
       *  │ 브랜드                     장 상태  │
       *  │ 지수 띠(가로로 민다)                 │
       *  ├─────────────────────────────────────┤
       *  │   {children}                         │
       *  ├─────────────────────────────────────┤  ← BottomBar (fixed)
       *  │         [검색창]        [☰]          │
       *  └─────────────────────────────────────┘
       *
       * - 모바일: BottomBar 메뉴 버튼 → LeftNav 드로어(계정 포함)
       * - 데스크탑: LeftNav 항상 노출, 계정은 AppHeader, BottomBar 숨김
       * - QueryProvider는 지수 띠(AppHeader)와 페이지가 같은 쿼리를 나눠 쓰도록 전체를 감싼다
       */}
      <body className="flex min-h-full flex-col bg-background pb-[var(--bottom-bar-height)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] sm:pb-0">
        <ThemeProvider defaultTheme="system" storageKey={STORAGE_KEYS.THEME}>
          <AuthProvider>
          <FavoritesProvider>
            <SidebarProvider>
              <QueryProvider>
                <AppHeader />
                <div className="flex flex-1">
                  <LeftNav />
                  <div className="flex min-w-0 flex-1 flex-col">
                    {children}
                    <SiteFooter />
                  </div>
                </div>
                <BottomBar />
              </QueryProvider>
            </SidebarProvider>
          </FavoritesProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
