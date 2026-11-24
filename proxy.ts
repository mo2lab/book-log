import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

// 処理の中身は lib/supabase/proxy.ts にまとめ、ここは呼び出すだけにしている。
export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  // 静的ファイルと画像は除外する。CSS・JS・画像のたびに Supabase へ問い合わせると遅くなり、
  // 未ログイン時にそれらまで /login へ飛ばされて画面が崩れるため。
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
