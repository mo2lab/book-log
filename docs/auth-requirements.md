# 認証機能 要件定義・ファイル構成

読書記録アプリ（book-log）に GitHub ログインを追加するための要件定義です。
Claude Code で実装するときは、このファイルを最初に読ませてから作業してください。

---

## 0. 実装前にやること（人が行う作業）

1. このフォルダで `git pull` を実行する（GitHub 上で README にスクリーンショットが追加されているため）。
2. 実装用のブランチを切る（例: `feature/github-auth`）。
3. 「6. 外部サービスの設定」の GitHub / Supabase / Vercel の設定を済ませる。
4. 「9. 決定済みの補足事項」を確認してから実装を始める。

---

## 1. 前提と制約

| 項目 | 内容 |
|---|---|
| 目的 | フロントエンドエンジニアの転職用ポートフォリオ |
| 技術 | Next.js 16.3.4（App Router）/ React 19.2.8 / TypeScript / Tailwind CSS 4 / shadcn/ui（Base UI）/ lucide-react / Supabase / Vercel |
| データ取得 | Server Components で行う |
| データ更新 | Server Actions で行う |
| クライアントコンポーネント | 本当に必要な場合だけ使う（今回の認証機能では使わない想定） |
| Supabase | 無料プランのみ。有料プランへの移行が必要な手段は使わない |
| 追加ライブラリ | `@supabase/ssr` のみ追加可 |
| 参照 | 実装方法は必ず公式ドキュメント（Supabase / Next.js）を確認する |
| 進め方 | 不明点は勝手に判断せず、実装者（人）に質問する |

---

## 2. 決定事項

### 認証方式
- Supabase Auth の **GitHub ログインのみ**。
- メール + パスワードは使わない（独自ドメインがなく、カスタム SMTP を用意できないため）。Supabase の Email Provider は OFF にする。
- Google ログイン・ゲストログイン（匿名ログイン）は今回の範囲外。GitHub ログイン完成後、時間があればゲストログインを追加する。
- ログインしない人向けには、README にスクリーンショットを載せて対応する。

### 環境
- 対応するのは **本番（Vercel Production）とローカル** の2つ。
- ローカルと本番は **同じ Supabase プロジェクト** を使う（ローカルで登録したデータは本番の DB に入る）。
- Vercel のプレビュー環境は対象外。ボタンを無効化などはせず、コードに注意書きのコメントだけ残す。

### 画面の流れ
- 未ログインで `/` を含むどのページを開いても `/login` にリダイレクトする。
- `/login` には「GitHubでログイン」ボタンだけを置く。
- ログイン後は **常に `/`（一覧）** に遷移する（元のページへは戻さない）。
- ログイン失敗時は `/login?error=...` にリダイレクトし、固定のエラーメッセージを表示する。
- ログイン済みで `/login` を開いた場合は `/` にリダイレクトする。
- ログアウト後は `/login` に遷移する。

### データ
- 本の記録は **登録した本人にだけ** 表示・編集・削除できる。
- 既存の `books` のテストデータは削除してよい。
- 他人の本の URL を直接開いた場合は **404（`notFound()`）**。
- 退会機能は今回入れない。将来追加できるよう、`user_id` は `on delete cascade` にする。
- タイトルとメモの文字数上限は、今回は設けない。

### ヘッダー
- ルートグループ `app/(main)/layout.tsx` に置く。一覧・詳細・新規登録・編集は `(main)` の中、`/login` は外に置く（一覧・詳細・新規登録・編集すべてに出て、ログイン画面には出ない）。
  - ルートの `app/layout.tsx` に置かない理由: レイアウトは画面遷移で再描画されないため、セッション切れで `/login` に飛ばされたときに古いヘッダーが残る可能性がある（Next.js 公式「Layouts and auth checks」）。`/login` を別グループにすれば、ヘッダーを含むレイアウトごと外れる。
  - ルートグループの `(main)` は URL に含まれないため、URL は今のまま変わらない。
- 左側: アバター、小さく「ログイン中」、その下に **GitHub のログインID**。
- 右側: ログアウトボタン（アイコン付き）。
- 画面上部に固定（sticky）。
- アバターは Next.js の `<Image>` ではなく **普通の `<img>`** を使う。ESLint で `@next/next/no-img-element` の警告が出たら、その行だけ無効化するコメントを1行入れる。
- アバター画像が取れないときは、ログインIDの頭文字を丸の中に表示する。

---

## 3. 画面要件

デザイン案: https://claude.ai/artifact/WKfYhG4CyHVQuamLZMfPL5
（PC と 375px のそれぞれで、ログイン / ログイン失敗 / 一覧・ログイン後）
ログイン画面の文言・PC のカード幅・色は実装時に調整したため、デザイン案と違う点は 3-1 を優先する。

既存画面のトークン（`buttonVariants()`、`Card`、`max-w-2xl p-6`、`text-gray-500` など）に合わせ、新しい色や部品は増やさない。

### 3-1. ログイン画面（`/login`）
- 背景は薄いグレー。白いカードを画面の上下左右中央に置く（カード最大幅 `max-w-sm`。画面幅 `lg` 以上では `max-w-xl`・余白 `p-8`。PC でカードが小さく見えるため）。
- カードの中身（上から順に）
  1. 本のアイコン（lucide `BookOpen`）+「読書記録」（小さめ・太字）
  2. 見出し `h1`「ログイン」
  3. 説明文「読みたい本や読んだ本を登録して、感想を残しておけるアプリです。」（グレー）
     - 「読みたい本」を入れたのは、未読の本も登録できることを示すため。また、元の文では最後の「す。」だけが2行目に落ちたため、文字数を調整した。
  4. （エラー時のみ）エラーボックス
  5. 「GitHubでログイン」ボタン（幅いっぱい・`Button` の default variant（`bg-primary`、黒に近い色）・`size="lg"`・文字は `font-semibold`・GitHub マーク付き）
  6. 案内ボックス（薄いグレー背景）
     - 見出し「はじめての方へ」
     - 本文「GitHubアカウントでログインするだけで、そのまま使い始められます。新規登録の手続きはありません。記録はあなたにだけ表示されます。」（グレー `text-gray-600`）
       - 説明文の `text-gray-500` より1段濃くしているのは、薄いグレー背景の上では `text-gray-500` だとコントラスト比が 4.5:1（WCAG AA）に届かないため。
- GitHub マークは lucide-react にないため、インラインの SVG（`aria-hidden="true"`）で描く。
- ボタンは `<form action={Server Action}>` の中の submit ボタンにする（クライアントコンポーネントにしない）。

### 3-2. ログイン失敗表示
- `searchParams.error` が **存在するときだけ** 表示する（判定は `error !== undefined`。`?error=` のような空文字や配列でも表示する）。
- 表示する文言は固定:「ログインできませんでした。もう一度お試しください。」
- `error` の値そのものは画面に出さない（URL に任意の文字を入れて表示させられるのを防ぐため）。
- `role="alert"`、赤系の薄い枠と背景（`border-destructive/30 bg-destructive/10` 程度）。
- 位置はログインボタンの上。

### 3-3. ヘッダー（ログイン後・全ページ共通）
- `sticky top-0`、高さ 56px（`h-14`）、下線（`border-b`）、背景は `bg-background`（白。スクロールした内容が透けない。`bg-white` ではなく既存のトークンを使う）。
- 中身は本文と同じ幅（`mx-auto max-w-2xl px-6`）で左右に振り分け（`justify-between`）。
- 左: アバター（28px の丸）+ 縦並びで「ログイン中」（12px・グレー）とログインID（14px・中太）。
  - ログインIDは長い場合 `…` で省略する。最大幅は 375px 幅で 160px、PC で 240px（例: `max-w-40 sm:max-w-60 truncate`）。
- 右: ログアウトボタン（`variant="outline"`、lucide `LogOut` アイコン +「ログアウト」）。`<form action={signOut}>` の submit ボタン。

### 3-4. 一覧画面（`/`）
- 見出しは今のまま「読書記録」。「新しく登録する」ボタンの位置も今のまま。
- 表示するのはログイン中のユーザーの本だけ（RLS により自動で絞られる）。
- 0件のときの表示は今のまま。

### 3-5. 新規登録・編集画面
- 入力欄・見た目は今のまま（文字数上限は付けない）。

---

## 4. 認証フロー

### ログイン
1. `/login` の「GitHubでログイン」ボタンを押す。
2. Server Action が `@supabase/ssr` のサーバー用クライアントで `supabase.auth.signInWithOAuth({ provider: "github", options: { redirectTo: `${NEXT_PUBLIC_SITE_URL}/auth/callback` } })` を呼ぶ。
3. 返ってきた `data.url`（GitHub の認可画面）へ `redirect()` する。エラー時は `/login?error=oauth` へ。
   - PKCE の code verifier は Cookie に保存される（`@supabase/ssr` が行う）。
4. GitHub で許可すると、Supabase 経由で `/auth/callback?code=...` に戻る。
5. Route Handler が `exchangeCodeForSession(code)` を呼んでセッションを Cookie に保存し、`/` へリダイレクトする。
   - `code` が無い、または交換に失敗した場合は `/login?error=auth` へ。
   - 遷移先は常に `/` 固定。`next` などのクエリは受け取らない（外部サイトへ飛ばされる危険をなくすため）。

### プレビュー環境についてのコメント（コードに残す）
`redirectTo` に使う URL が Supabase の Redirect URLs に登録されていない場合、Supabase は Site URL（本番）に戻す。そのため Vercel のプレビュー環境でログインすると本番に戻ってしまう。プレビュー環境は対象外のため、コメントで注意書きだけ残す。

### ログアウト
- Server Action で `supabase.auth.signOut()` を呼び、`/login` へリダイレクトする。

### セッションの更新と保護
- `proxy.ts`（Next.js 16 で `middleware.ts` から名前が変わったもの）で、リクエストごとに `supabase.auth.getClaims()` を呼び、トークンを更新して Cookie に書き戻す。
- 未ログインで `/login` と `/auth/*` 以外を開いた場合は `/login` へリダイレクトする。
- `matcher` では `_next/static`、`_next/image`、`favicon.ico`、画像ファイルなどを除外する（公式ドキュメントの例に合わせる）。
- **サーバー側でユーザーを確認するときは `getClaims()` を使う。`getSession()` の値はサーバーでは信用しない。**
- `proxy.ts` だけに頼らず、各ページと各 Server Action の中でもログインを確認する（Server Action は外から直接呼べるため）。最後の防壁は RLS。

---

## 5. データベースの変更（Supabase の SQL Editor で実行）

> **注意:** `demo_all` を消した瞬間から、いまデプロイされている本番アプリ（ログインなし）は本を読み書きできなくなる。本番は §10 の手順4（SQL の実行）から手順7（`main` へのマージ）まで止まる。正式リリース前のポートフォリオで、各段階をローカルで確かめながら進める開発のしやすさを優先するため、この停止は受け入れる。
> 実行した SQL は `supabase/migrations/` に保存し、git で管理する。最初のテーブル作成の SQL は `supabase/migrations/20260909_create_books.sql` に保存済み。
> 実行前に確認済み: `books` のポリシーは `demo_all`（ALL / public）の1つだけ（2026-11-12 にダッシュボードで確認）。
> 全体を1つのトランザクションで実行する。途中で失敗しても何も変わらない状態に戻すため（下の SQL の 1 と 2 の間に本番から本が登録されると、2 の `not null` で失敗するおそれがある）。

```sql
begin;

-- 1. 既存のテストデータを削除
delete from public.books;

-- 2. 持ち主のカラムを追加（未指定なら、ログイン中のユーザーIDが自動で入る）
alter table public.books
  add column user_id uuid not null default auth.uid()
  references auth.users (id) on delete cascade;

-- 3. 持ち主での絞り込みを速くするためのインデックス
create index books_user_id_idx on public.books (user_id);

-- 4. RLS が有効になっていることを確認（すでに有効なら何も変わらない）
alter table public.books enable row level security;

-- 5. 誰でも読み書きできるポリシーを削除
--    （許可ポリシーは OR で合算されるため、残すと他人の本も見えてしまう）
drop policy "demo_all" on public.books;

-- 6. 本人だけが操作できるポリシー
create policy "books_select_own" on public.books
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "books_insert_own" on public.books
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "books_update_own" on public.books
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "books_delete_own" on public.books
  for delete to authenticated
  using ((select auth.uid()) = user_id);

commit;
```

- アプリ側の insert では `user_id` を送らない（DB の既定値 `auth.uid()` に任せる）。
- 実行後、ダッシュボードの Authentication → Policies で `demo_all` が無く、4つのポリシーがあることを確認する。

---

## 6. 外部サービスの設定（人が行う作業）

### GitHub（OAuth App）
- GitHub → Settings → Developer settings → OAuth Apps で新規作成する。
- Homepage URL: `https://book-log-blush.vercel.app`
- Redirect URIs（旧称 Authorization callback URL）: `https://<プロジェクトID>.supabase.co/auth/v1/callback`（Supabase の GitHub Provider 画面に表示される値）を1つだけ登録する。
  - GitHub から戻る先は Supabase だけのため、`localhost` や本番の URL は追加しない（アプリへの戻り先は Supabase の Redirect URLs で管理する）。
- Allow wildcard matching: OFF（戻り先は1つに決まっているため、許可する範囲を広げない）。
- Enable Device Flow: OFF（ブラウザを使えない機器向けのログイン方法で、今回は使わない）。
- Expire user access tokens: ON のまま（既定値）。ログイン後に GitHub のトークンは使わないため影響しない想定。ログインに失敗する場合は、ここを最初に確認する。
- ローカルと本番で同じ Supabase プロジェクトを使うため、OAuth App は1つでよい。
- Client Secret は Supabase のダッシュボードにだけ入力する。リポジトリや `.env.local` には書かない。

### Supabase
- Authentication → Providers
  - GitHub: ON にし、Client ID / Client Secret を入力する。
  - GitHub の「Allow users without an email」: **OFF**（既定値）にする。
    - このアプリはメールアドレスを使わないが、Supabase は GitHub の公開・非公開を問わず確認済みのメールを取得できるため、ほとんどのアカウントは OFF でもログインできる。許可する範囲を必要最小限にするため既定値のままにする。
    - 確認済みのメールが無い GitHub アカウントはログインに失敗し、`/login?error=auth` になる（それで構わない）。
  - Email: OFF にする。
- Authentication → Sign In / Providers の「Allow new users to sign up」は **ON のまま** にする（OFF だと初回の GitHub ログインができない）。
  - GitHub Provider の設定パネルの中ではなく、Sign In / Providers 画面の上部（User Signups の欄）にある。
- Authentication → URL Configuration
  - Site URL: `https://book-log-blush.vercel.app`
  - Redirect URLs（ワイルドカードは使わず、コールバックの URL だけを許可する）:
    - `https://book-log-blush.vercel.app/auth/callback`
    - `http://localhost:3000/auth/callback`
  - ワイルドカードを使わない理由: 戻り先として使う URL は `/auth/callback` だけのため。許可する範囲を必要最小限にする。
- Project Settings → JWT Keys（JWT Signing Keys）で、署名鍵が非対称鍵（ECC / RSA）になっていることを確認する。
  - 共有シークレット（HS256）のままだと、`getClaims()` が毎回 Auth サーバーに問い合わせるため、proxy・レイアウト・ページで1回の表示につき何度も通信が発生する（Supabase 公式）。

### 環境変数

| 変数名 | `.env.local` | Vercel（Production） |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | 既存 | 既存 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | 既存 | 既存 |
| `NEXT_PUBLIC_SITE_URL`（新規） | `http://localhost:3000` | `https://book-log-blush.vercel.app` |

- Vercel への `NEXT_PUBLIC_SITE_URL` の登録は、§10 の手順1（本番デプロイより前）で済ませる。`NEXT_PUBLIC_` で始まる変数はビルド時に埋め込まれるため、先に登録しておけば手順7のマージ時のビルドに値が入り、再デプロイは要らない。

---

## 7. ファイル構成

`★` 新規作成、`●` 変更、`✕` 削除。

```
20260909_book-log/
├── proxy.ts                         ★ セッション更新・未ログイン時の /login リダイレクト
├── lib/
│   ├── supabase.ts                  ✕ 共有クライアントは廃止（リクエストごとに作る方式へ）
│   ├── supabase/
│   │   ├── server.ts                ★ Server Components / Actions / Route Handler 用のクライアント作成
│   │   └── proxy.ts                 ★ proxy.ts から呼ぶ updateSession()
│   └── utils.ts                       変更なし
├── app/
│   ├── layout.tsx                     変更なし（ヘッダーは置かない）
│   ├── (main)/                      ★ ルートグループ（URL には含まれない）。ログイン後の画面をまとめる
│   │   ├── layout.tsx               ★ ヘッダーを表示するレイアウト
│   │   ├── page.tsx                 ● app/page.tsx から移動・クライアントの読み込み先を変更・ログイン確認
│   │   └── books/                   ● app/books/ から移動
│   │       ├── actions.ts           ● ログイン確認・0件更新の検出
│   │       ├── new/page.tsx         ● ログイン確認
│   │       └── [id]/
│   │           ├── page.tsx         ● 他人の本は 404
│   │           └── edit/page.tsx    ● 他人の本は 404
│   ├── login/
│   │   ├── page.tsx                 ★ ログイン画面（エラー表示を含む）
│   │   └── actions.ts               ★ signInWithGitHub()
│   └── auth/
│       ├── callback/
│       │   └── route.ts             ★ code をセッションに交換し / へ
│       └── actions.ts               ★ signOut()
├── components/
│   ├── site-header.tsx              ★ ログイン中だけ表示するヘッダー（Server Component）
│   ├── github-icon.tsx              ★ GitHub マークの SVG
│   └── ui/                            変更なし（既存の Button / Card / Input などを使う）
├── supabase/
│   └── migrations/
│       ├── 20260909_create_books.sql   最初に SQL Editor で実行したテーブル作成の SQL（保存済み）
│       └── 【日付】_add_auth_to_books.sql   ★ 5章の SQL を保存（ファイル名は実行日の YYYYMMDD）
├── next.config.ts                     変更なし（<img> を使うため画像の許可設定は不要）
├── package.json                     ● @supabase/ssr を追加
├── README.md                        ● 「誰でも読み書きできる」の記述を更新・ログイン方法・スクリーンショット
└── docs/
    └── auth-requirements.md           このファイル
```

> `lib/supabase/client.ts`（ブラウザ用クライアント）は作らない。理由は次の「7-1」のとおり。

### 7-1. GitHub 認証で使うクライアント（公式ドキュメントで確認済み）

| 処理 | 実行場所 | 使うクライアント |
|---|---|---|
| `signInWithOAuth`（ログイン開始） | Server Action（`app/login/actions.ts`） | `lib/supabase/server.ts` |
| `exchangeCodeForSession`（コールバック） | Route Handler（`app/auth/callback/route.ts`） | `lib/supabase/server.ts` |
| `signOut`（ログアウト） | Server Action（`app/auth/actions.ts`） | `lib/supabase/server.ts` |
| `getClaims`（セッション更新・未ログイン判定） | Proxy（`proxy.ts`） | `lib/supabase/proxy.ts` の中で `createServerClient` を直接作る（`cookies()` ではなく `request` / `response` の Cookie を使うため） |
| 本の取得・登録・更新・削除、ヘッダー表示 | Server Components / Server Actions | `lib/supabase/server.ts` |

- 公式ドキュメントでは、ブラウザ用クライアントは「Client Components（ブラウザで動くコード）から Supabase を呼ぶとき」に使うもので、サーバー用クライアントは Server Components・Server Actions・Route Handlers で使うものとされている。
- GitHub ログインの公式ガイドでも、サーバー側でログインする場合は `@supabase/ssr` のサーバー用クライアントを使い、コールバックの Route Handler では `@/utils/supabase/server`（このアプリでは `@/lib/supabase/server`）の `createClient()` で `exchangeCodeForSession` を呼ぶ例になっている。
- PKCE の code verifier は `signInWithOAuth` の時点で Cookie に保存される。Next.js ではサーバー用クライアントの `setAll` で `cookies()` に書き込めば、`redirect(data.url)` に追加のヘッダーは要らない（公式ガイドの記述）。Server Action からは Cookie を書き込めるので、この方式で動く。
- ブラウザ用クライアントが必要になるのは、ボタンの `onClick` で `signInWithOAuth` を呼ぶ（Client Component でログインする）場合や、Realtime の購読を使う場合。今回はどちらも行わないため不要。

参照:
- https://supabase.com/docs/guides/auth/social-login/auth-github
- https://supabase.com/docs/guides/auth/server-side/creating-a-client
- https://supabase.com/docs/guides/auth/server-side/nextjs

---

## 8. ファイルごとの要件

### `lib/supabase/server.ts`
- `@supabase/ssr` の `createServerClient` を使い、`createClient()`（async）を export する。
- `cookies()`（Next.js 16 では await が必要）の `getAll` / `setAll` を渡す。
- Server Component から呼ばれたときは Cookie を書き込めないため、`setAll` は try/catch で包む（公式の例どおり。更新は proxy が行う）。
- Server Component では `headers` を付けられないため、`setAll` の try/catch でそのまま無視する（レスポンスへの付与は proxy が行う）。
- 環境変数は `NEXT_PUBLIC_SUPABASE_URL` と `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`。

### `lib/supabase/proxy.ts` と `proxy.ts`
- Supabase 公式ドキュメント（Creating a client / Next.js ガイド）の例に合わせて `updateSession(request)` を作る。Next.js 公式の with-supabase サンプルは下記の `headers` に対応していないため、そのまま写さない。
- `createServerClient` と `getClaims()` の間に別の処理を挟まない（公式の注意事項）。
- 未ログインかつ `/login`・`/auth` で始まらないパスなら `/login` へリダイレクト。
- `setAll(cookiesToSet, headers)` で受け取った `headers`（`Cache-Control`・`Expires`・`Pragma`）を、`supabaseResponse.headers.set()` でレスポンスに付ける。セッション Cookie を含むレスポンスを CDN がキャッシュし、他の人に見せてしまうのを防ぐため（Supabase 公式）。
- 返すレスポンスは、Supabase が Cookie を書き込んだ `supabaseResponse` をそのまま使う。
- `/login` へリダイレクトするときは別のレスポンスを作ることになるため、`supabaseResponse` の Cookie と `cache-control`・`expires`・`pragma` ヘッダーをリダイレクトのレスポンスにコピーしてから返す（Supabase 公式: 更新したトークンが失われないようにするため）。

### `app/login/page.tsx`
- Server Component。`getClaims()` でログイン済みなら `/` へ `redirect()`。
- `searchParams`（Promise）の `error` の有無（`error !== undefined`）でエラーボックスを出し分ける。
- レイアウトは 3-1 / 3-2 のとおり。

### `app/login/actions.ts`
- `"use server"`。`signInWithGitHub()` を export。
- 4章のとおり `signInWithOAuth` → `redirect(data.url)`。失敗時は `/login?error=oauth`。
- プレビュー環境についてのコメントを書く。

### `app/auth/callback/route.ts`
- `GET` ハンドラ。`code` を `exchangeCodeForSession` に渡す。
- 成功時は `NEXT_PUBLIC_SITE_URL` を基準に `/` へ、失敗時は `/login?error=auth` へリダイレクト。

### `app/auth/actions.ts`
- `"use server"`。`signOut()` → `redirect("/login")`。

### `components/site-header.tsx`
- async の Server Component。`getClaims()` で未ログインなら `null` を返す。
- 表示に使う値（GitHub 連携時に `user_metadata` に入る）
  - ログインID: `user_metadata.user_name`
  - アバター: `user_metadata.avatar_url`
  - ログインIDが取れなかったときの表示は今回は考えない。
- アバターは `<img>`（`alt=""`、28px、`rounded-full`）。ESLint 警告が出る場合は直前に `{/* eslint-disable-next-line @next/next/no-img-element */}` を1行だけ入れる。
- `avatar_url` が無いときはログインIDの頭文字を丸に表示する。
- 画像の読み込み失敗（`onError`）での切り替えは行わない（クライアントコンポーネントが必要になるため）。

### `app/(main)/layout.tsx`
- `<SiteHeader />` を置き、その下に `children` を表示する。
- ログイン確認はここでは行わない（レイアウトは画面遷移で再描画されないため、確認は各ページと各 Server Action で行う。Next.js 公式）。

### `app/layout.tsx`
- 変更しない。ヘッダーは置かない。
- ログイン画面を縦方向に中央寄せできるよう、`body` の `flex flex-col` と `min-h-full` はそのまま使う。

### `app/(main)/page.tsx` / `app/(main)/books/**/page.tsx`
- `app/page.tsx` と `app/books/` を `app/(main)/` の下に移動する（URL は変わらない）。`git mv` で移動し、履歴を残す。
- `import { supabase } from "@/lib/supabase"` を、`const supabase = await createClient()` に置き換える。
- ログイン確認は `getClaims()`。未ログインなら `/login` へ（proxy の二重チェック）。
- 詳細・編集は `.single()` を `.maybeSingle()` にして、0件（他人の本・存在しない本）なら `notFound()`。
- 取得エラーの扱いは今のコードと同じにする: `error` は見ず、`!book` なら `notFound()`（`/books/abc` のように uuid として不正な ID も 404 になる）。DB 障害と 404 の区別は「14. 今後の改善点」で扱う。
- `force-dynamic` はそのまま残す（ユーザーごとのデータを他のユーザーにキャッシュで見せないため）。

### `app/(main)/books/actions.ts`
- 各 Action の最初で `getClaims()` を確認し、未ログインなら `/login` へ。
- `createBook`: `user_id` は送らない（DB の既定値）。
- `updateBook` / `deleteBook`: `.select("id")` を付けて結果の件数を確認し、0件なら `notFound()`（RLS で弾かれた更新・削除はエラーにならず、0件で成功扱いになるため）。

### `README.md`
- 「学習用のため、データベースは誰でも読み書きできる設定」の記述を、GitHub ログインと本人だけが見られる仕組みの説明に置き換える。
- ログイン画面・一覧画面のスクリーンショットを載せる（ログインしない人向け）。
- RLS と認証の設計のポイントを短く書く（ポートフォリオのアピール用）。
- `supabase/migrations/` の SQL は、Supabase の SQL Editor で手動実行したものの記録であることを書く（Supabase CLI は使っていないため）。

---

## 9. 決定済みの補足事項

| # | 内容 | 決定 |
|---|---|---|
| 1 | タイトル・メモの文字数上限 | 今回は設けない（`maxLength`・サーバー側チェック・DB の check 制約すべて入れない） |
| 2 | ログインIDが取れなかったときのヘッダー表示 | 今回は考えない |
| 3 | アバター画像の読み込みに失敗したときの切り替え | 行わない（`avatar_url` が無いときだけ頭文字の丸にする） |

---

## 10. 実装の順番

各手順で、その時点でブラウザで確かめられることを確認してから次へ進む。コミットは手順ごとに区切る（問題が起きたときに戻しやすくするため）。

1. **外部サービスの設定（人が行う）**
   - 「6. 外部サービスの設定」の GitHub OAuth App・Supabase（Provider、Redirect URLs、JWT Keys）を設定する。
   - `.env.local` と Vercel（Production）に `NEXT_PUBLIC_SITE_URL` を登録する。
2. **ログイン**
   - `npm install @supabase/ssr`
   - 作るファイル: `lib/supabase/server.ts`、`lib/supabase/proxy.ts`、`proxy.ts`、`app/login/page.tsx`、`app/login/actions.ts`、`components/github-icon.tsx`、`app/auth/callback/route.ts`
   - 本のデータ処理は、まだ今の `lib/supabase.ts`（`demo_all` で読み書きできる）のまま。
   - 確かめること: 未ログインで `/` を開くと `/login` に移動する。GitHub でログインすると `/` に戻り、一覧が出る。ログイン済みで `/login` を開くと `/` に移動する。`/login?error=xxx` で固定のエラーメッセージが出る。
   - ヘッダーがまだ無いため、ログインできたかは次で判断する: 開発者ツール → Application → Cookies に `sb-<プロジェクトID>-auth-token` がある。Supabase の Authentication → Users に自分のアカウントがある。もう一度試すときは、この Cookie を削除する。
3. **ヘッダーとログアウト**
   - `app/page.tsx` と `app/books/` を `app/(main)/` に `git mv` で移動する。
   - 作るファイル: `components/site-header.tsx`、`app/(main)/layout.tsx`、`app/auth/actions.ts`
   - 確かめること: ヘッダーの表示（アバター・「ログイン中」・ログインID）、スクロールしても上部に固定される、375px 幅で長いログインIDが省略される、ログアウトすると `/login` に移動し、その後 `/` を開いても `/login` に戻される、`/login` にヘッダーが出ない。
4. **SQL の実行（人が行う）**
   - 5章の SQL を SQL Editor で実行し、`supabase/migrations/【日付】_add_auth_to_books.sql`（実行日の YYYYMMDD）に保存する。
   - **ここから手順7のマージまで、本番アプリは本を読み書きできない**（5章の注意を参照）。今の `lib/supabase.ts`（未ログイン扱い）も RLS で弾かれるため、ローカルでも本の一覧・登録は手順5が終わるまで動かない。
5. **本のデータ処理を認証に対応させる**
   - 既存ページと `actions.ts` を `lib/supabase/server.ts` のクライアントに置き換え、`lib/supabase.ts` を削除する。
   - 各ページ・各 Server Action でのログイン確認、詳細・編集の 404、更新・削除の0件検出を入れる。
   - 確かめること: 本の登録・詳細・編集・削除ができる。別の GitHub アカウントでは最初のアカウントの本が一覧に出ない。その本の URL を開くと 404 になる。
6. **仕上げの確認**
   - `npm run lint` と `npm run build` が通ることを確認する。
   - ローカルで「11. 確認項目」をすべて確認する。
7. **README の更新と本番デプロイ**
   - README を更新する（8章の `README.md` を参照）。
   - PR を作り、`main` にマージして本番にデプロイする。
   - 本番で「11. 確認項目」を確認する。

---

## 11. 確認項目

- [ ] 未ログインで `/`・`/books/new`・`/books/<id>` を開くと `/login` に移動する
- [ ] `/login` に説明文・「はじめての方へ」・GitHub ボタンが表示される
- [ ] GitHub でログインすると `/` に移動し、ヘッダーにアバター・「ログイン中」・ログインIDが出る
- [ ] ログイン済みで `/login` を開くと `/` に移動する
- [ ] `/login?error=xxx` で固定のエラーメッセージが出る（`xxx` は表示されない）
- [ ] 本の登録・詳細・編集・削除ができる
- [ ] 別の GitHub アカウントでログインすると、最初のアカウントの本は一覧に出ない
- [ ] 別アカウントで最初のアカウントの本の URL を開くと 404 になる
- [ ] ログアウトすると `/login` に移動し、`/` を開いても `/login` に戻される
- [ ] ヘッダーがスクロールしても上部に固定されている
- [ ] 375px 幅で、長いログインIDが `…` で省略され、ヘッダーが崩れない
- [ ] `npm run lint` と `npm run build` が通る
- [ ] 本番（Vercel）でも同じ流れでログインできる

---

## 12. 運用上の注意

- **無料プランは1週間アクセスがないとプロジェクトが一時停止する。** 採用担当に見てもらう前に、ダッシュボードで動いているか確認する。
- **ローカルと本番で同じ DB を使っている。** ローカルでの登録・削除は本番データに反映される。
- **ローカルは必ず `http://localhost:3000` で開く。** `127.0.0.1:3000` で開くと、PKCE の Cookie が保存されるホストとコールバック先（`localhost`）が一致せず、ログインに失敗する。Redirect URLs にも `localhost` しか登録していない。
- 無料プランでは自動バックアップを使えない前提で考える（公式で要確認）。
- 匿名ログインを後で追加する場合は、CAPTCHA（Cloudflare Turnstile など）の導入と、不要になった匿名ユーザーの掃除方法を合わせて検討する。

## 13. 範囲外（今回はやらない）

- Google ログイン、ゲストログイン、退会機能
- Vercel プレビュー環境でのログイン対応
- `app/globals.css` の `--font-sans: var(--font-sans);`（自分自身を参照していて Geist フォントが効いていない可能性。未確認のため別作業で確認する）

## 14. 今後の改善点（既存機能）

認証機能とは直接関係しないため、今回は対応しない。

- **DB 障害と 404 の区別**: 詳細・編集ページは取得エラーを見ていないため、DB 障害でも 404 になる。uuid として不正な ID（エラーコード `22P02`）と 0 件だけを `notFound()` にし、それ以外のエラーは throw する方法が考えられる。
- **更新・削除で不正な ID を送られたときの 500**: `updateBook` / `deleteBook` に uuid として不正な ID が送られると、エラーを throw するため 500 になる（今の動きと同じ）。上と同じく `22P02` を 404 にそろえる方法が考えられる。
- **容量を使い切られるリスク**: GitHub アカウントがあれば誰でも登録でき、タイトル・メモの文字数上限もない（9章 #1）。無料プランの DB 容量（500MB）を使い切られるおそれがある。文字数上限（`maxLength`・サーバー側のチェック・DB の check 制約）の追加を検討する。
