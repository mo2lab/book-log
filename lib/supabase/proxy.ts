import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// 未ログインでも開けるパス。/login（ログイン画面）と /auth（GitHubから戻ってくる auth/callback）まで
// /login へ飛ばすと、ログインそのものができなくなるため。
const PUBLIC_PATHS = ["/login", "/auth"];

// proxy.ts から毎リクエスト呼ばれ、次の2つを行う。
// 1. 期限切れのトークンを更新し、Cookie に書き戻す（Server Component は Cookie を書けないため、ここが担当）。
// 2. 未ログインなら /login へリダイレクトする。
export async function updateSession(request: NextRequest) {
  // 何も起きなければ、このレスポンスで「そのまま次へ進む」。
  // setAll でトークンが更新されたときは、Cookie を載せたものに作り直す。
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          // リクエスト側にも反映するのは、この後に動く Server Component が
          // 古いトークンではなく更新後のトークンを読めるようにするため。
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          // 更新後のリクエストを引き継ぐため、レスポンスを作り直す。
          supabaseResponse = NextResponse.next({ request });
          // ブラウザに新しいトークンを保存させるため、レスポンス側にも Cookie を載せる。
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
          // Cache-Control / Expires / Pragma を付ける。トークン入りのレスポンスが
          // CDN にキャッシュされ、別の人に自分のセッションが配られるのを防ぐため。
          Object.entries(headers).forEach(([key, value]) =>
            supabaseResponse.headers.set(key, value),
          );
        },
      },
    },
  );

  // getSession() ではなく getClaims() を使う理由：getSession() は Cookie の中身を
  // 検証せずに信じてしまい、偽造された Cookie でも通ってしまうため。
  // getClaims() はトークンの署名を検証し、期限切れならここで更新（setAll の呼び出し）も行う。
  const { data } = await supabase.auth.getClaims();

  const { pathname } = request.nextUrl;
  // 単純な前方一致だと /authors や /login-help まで未ログインで開けてしまうため、
  // 「そのパスちょうど」か「その下の階層（/ の区切りまで一致）」だけを通す。
  const isPublicPath = PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );

  if (!data?.claims && !isPublicPath) {
    const redirectResponse = NextResponse.redirect(
      new URL("/login", request.url),
    );
    // リダイレクト用に新しいレスポンスを作ると、setAll で載せた Cookie とヘッダーが失われ、
    // 古い Cookie の削除などがブラウザに届かなくなるため、supabaseResponse からコピーする。
    supabaseResponse.cookies
      .getAll()
      .forEach((cookie) => redirectResponse.cookies.set(cookie));
    ["cache-control", "expires", "pragma"].forEach((key) => {
      const value = supabaseResponse.headers.get(key);
      if (value) redirectResponse.headers.set(key, value);
    });
    return redirectResponse;
  }

  return supabaseResponse;
}
