# Unified GitHub Pages Monorepo (`kbu3986.github.io`) — Project Instructions (SSOT)

`kbu3986/kbu3986.github.io` 공개(PUBLIC) 모노레포의 프로젝트 지시서입니다. 범용 소통·도구·병렬 규칙은 전역 `AGENTS.md`를 따릅니다.

---

## 1. 모노레포 및 브랜치 아키텍처

- **`source` 브랜치 (개발·커밋 전용)**: 4개 수익화 웹앱의 모든 소스 코드, 통합 빌드·배포 스크립트, 지시서를 보관합니다. **모든 코드 수정과 커밋은 반드시 `source` 브랜치에서만 수행합니다.**
- **`main` 브랜치 (정적 배포 전용 — 수동 수정 금지)**: GitHub Pages가 실제로 서빙하는 통합 정적 빌드 산출물 전용 브랜치입니다. `main` 브랜치를 직접 편집·커밋하지 말고 반드시 `scripts/deploy-unified.ps1`로 빌드·병합 배포합니다.
- **루트 소유권 파일 보존**: `main` 루트의 `.nojekyll`, `ads.txt`, `8f4a7c2e9b1d4063a5e8f2c7b9d1046e.txt`, `robots.txt`, `sitemap.xml`, `sitemap-index.xml`이 배포 중 유실되지 않도록 유지합니다.

---

## 2. 4개 사이트 구성, 스택 및 명령어

| 디렉토리 | 서비스명 | 스택 | `basePath` | 프로덕션 URL | 주요 규모·도메인 규칙 |
|---|---|---|---|---|---|
| `site0-hub/` | Root Utility Hub | 순수 Node.js ESM(의존성 0) | `""` (루트) | `https://kbu3986.github.io/` | EN/KO 허브, 루트 `ads.txt`, 통합 `sitemap-index.xml`, `about.html`, `privacy.html`, IndexNow 키 생성 |
| `site1-wattcheck/` | WattCheck (와트체크) | Next.js 15 App Router SSG · React 19 · TS Strict · Tailwind v3 | `/wattcheck-global` | `https://kbu3986.github.io/wattcheck-global/` | 201 SSG / 194 사이트맵 URL · 30개 항공사·40종 디바이스·20종 mAh·국토부 2026 규정·결정론적 Wh 공식 |
| `site2-worthmove/` | WorthMove (이직손익판독기) | Next.js 16(`16.4.6`) SSG · React 19.3 · TS · Tailwind v4 (`@tailwindcss/turbopack`) | `/worthmove-global` | `https://kbu3986.github.io/worthmove-global/` | 336 SSG / 330 사이트맵 URL · 2026 미국/한국 세법·4대보험 실수령·통근 시급·영수증 캔버스(투자·세무 자문 표현 금지) |
| `site3-puregram/` | PureGram (순수그램) | Next.js 16(`16.4.6`) SSG · React 19.3 · TS · Tailwind v4 (`@tailwindcss/turbopack`) | `/puregram-global` | `https://kbu3986.github.io/puregram-global/` | 352 SSG / 346 사이트맵 URL · 48제품·114쌍 1:1 비교·6카테고리 · **아이허브(iHerb) 링크 미사용 정책 엄수** · 영양성분표 팩트·YMYL 안전선 |

### 수익화·검증 표준 설정
- **AdSense**: `ca-pub-8587506565277191` (루트 및 하위 앱 `ads.txt`·메타·스크립트 자동 주입)
- **Amazon Associates (`/en`)**: `kbu3986-20`
- **Coupang Partners (`/ko`)**: `AF2200875`
- **PureGram 제휴 정책**: `site3-puregram`에서는 **iHerb 링크·코드를 사용하지 않습니다**(Amazon `/en` · Coupang `/ko` · AdSense 유지).
- **Next.js 16 참고**: `site2-worthmove`, `site3-puregram`은 Next.js 16 기반이므로 API 변경사항 작업 전 해당 앱 내부 `node_modules/next/dist/docs/` 문서를 확인합니다.

### 필수 빌드·린트·배포 명령어
```powershell
# 개별 사이트 빌드 (루트에서 실행)
npm run build:hub            # site0-hub: node scripts/build.mjs -> site0-hub/out/
npm run build:wattcheck      # site1-wattcheck: prebuild + next build
npm run build:worthmove      # site2-worthmove: prebuild + next build
npm run build:puregram       # site3-puregram: prebuild + next build

# 개별 사이트 개발·린트·데이터 갱신
npm --prefix site1-wattcheck run dev          # 포트 3101
npm --prefix site1-wattcheck run lint
npm --prefix site2-worthmove run dev
npm --prefix site2-worthmove run lint
npm --prefix site3-puregram run update-prices # 무료 환율·가격 스냅샷 갱신
npm --prefix site3-puregram run lint
npm --prefix site3-puregram run start -- -p 3103

# 통합 정적 빌드 검증 (DryRun, 원격 푸시 없음)
npm run build:all

# 통합 GitHub Pages 배포 (source에서 빌드 -> dist/ 조립 -> main 푸시 + HTTP 200 검증)
powershell -ExecutionPolicy Bypass -File scripts/deploy-unified.ps1
powershell -ExecutionPolicy Bypass -File scripts/deploy-unified.ps1 -Site wattcheck
```

---

## 3. PUBLIC 저장소 보안·검증 규칙

- **공개/운영 분리 및 PUBLIC 0바이트 비밀정보**: 방문자용 정적 페이지에 관리·업로드·디버그 UI를 노출하지 않으며, PUBLIC 저장소에는 실명·소속·거주지·로컬 절대경로·API 키·토큰·자격증명·비밀 환경파일을 단 1바이트도 커밋하지 않습니다.
- **배포 검증 및 기술적 SEO**: 프로덕션 변경 시 `scripts/deploy-unified.ps1`로 빌드·배포 후 라이브 HTTP 200과 `ads.txt`·`sitemap.xml` 정합성을 확인합니다. 공식 규정·세법·영양성분표 등 검증된 원본 데이터만 사용하며, 커뮤니티 홍보 대신 기술적 SEO에 집중합니다.
