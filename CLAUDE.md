# book-log

## 概要
読んだ本を登録して感想を残す読書記録アプリ。Vercel にデプロイ済み（https://book-log-blush.vercel.app/）。

## スタック
- Next.js 16 (App Router) / React 19 / TypeScript / Tailwind CSS 4
- shadcn/ui(Base UI 版)/ lucide-react / Supabase / Vercel

## コマンド
- `npm run dev` — 開発サーバー
- `npm run build` — 本番ビルド（型チェックも兼ねる）
- `npm run lint` — ESLint（eslint-config-next）
- 変更後は、`npm run lint` / `npm run build` の両方が通ることを確認する

## ルール
- データ取得は Server Components、更新は Server Actions
- Client Component は本当に必要なときだけ
- 追加ライブラリは @supabase/ssr のみ
- Supabase は無料プランの範囲内
- 実装前に関連ファイルを読み、公式ドキュメントを確認する
- 不明点は勝手に判断せず質問する
- コメントは「なぜそうしたか」を日本語で書く（既存コードに合わせる）。

## 詳細ドキュメント
- 認証機能の要件: `docs/auth-requirements.md`
- DB の変更履歴: `supabase/migrations/`