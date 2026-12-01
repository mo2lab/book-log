"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function signInWithGitHub() {
  const supabase = await createClient();

  // signInWithOAuthは、PKCEの code verifier を作り、lib/supabase/server.tsのsetAll経由でCookieに保存する
  // （/auth/callbackでcodeをセッションに交換するときに使う）。
  //
  // Vercelのプレビュー環境では、ログイン後に本番へ戻ってしまう。
  // Redirect URLsに登録していないURLをredirectToに渡すと、SupabaseはSite URL（本番）に戻すため。
  // プレビュー環境は今回の対象外なので、対応しない。
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "github",
    options: {
      redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`,
    },
  });

  // 失敗の詳細はURLにも画面にも出さず、ログイン画面の固定メッセージで知らせる。
  // 内部のエラー内容を利用者に見せる必要はないため。
  if (error) redirect("/login?error=oauth");

  // data.urlはGitHubではなくSupabaseの認可URL。ここからSupabase経由でGitHubの認可画面へ進む。
  redirect(data.url);
}
