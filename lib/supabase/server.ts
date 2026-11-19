import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Server Components / Server Actions / Route Handler 用のクライアント。
// ログイン中のユーザーはリクエストごとの Cookie で決まるため、
// lib/supabase.ts のように1つを使い回さず、呼び出すたびに作る。
export async function createClient() {
  // Next.js 16 では cookies() が Promise を返すため await が必要。
  const cookieStore = await cookies();

  // ! で非nullを断言しているのは、.env.local と Vercel の両方に
  // 必ず値を登録する運用にしているため。未設定チェックはこのアプリの規模では行わない。
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        // 公式の例にある第2引数（Cache-Control などのヘッダー）は受け取らない。
        // ここではレスポンスにヘッダーを付けられず、付与は proxy が行うため。
        // 受け取るだけで使わないと ESLint の未使用引数の警告が出ることも理由。
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Server Component から呼ばれたときは Cookie を書き込めず、例外になる。
            // トークンの更新と Cookie への書き戻しは proxy が毎リクエスト行うため、無視してよい。
          }
        },
      },
    },
  );
}
