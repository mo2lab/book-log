import { redirect } from "next/navigation";
import { BookOpen } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { GitHubIcon } from "@/components/github-icon";
import { signInWithGitHub } from "./actions";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  // ログイン済みの人にログイン画面を見せる意味は無いため、一覧へ移す。
  // proxy ではなくここで判定するのは、proxy でリダイレクトを増やすと
  // Cookie とヘッダーを写す処理も増えるため。
  // getSession() ではなく getClaims() を使う理由は proxy と同じ（Cookie の署名を検証するため）。
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  // redirect() は例外を投げて処理を抜けるため、return は不要。
  if (data?.claims) redirect("/");

  // ?error=oauth（ログイン開始の失敗）と ?error=auth（コールバックの失敗）のどちらでも、
  // また ?error= のような空文字や配列でも表示するため、値ではなく「あるかどうか」で判定する。
  const { error } = await searchParams;

  return (
    <main className="flex flex-1 items-center justify-center bg-gray-50 p-6">
      <Card className="w-full max-w-sm gap-6 p-6 lg:p-8 lg:max-w-xl">
        <div className="flex flex-col gap-2">
          <p className="flex items-center gap-2 font-semibold">
            <BookOpen className="size-4" aria-hidden="true" />
            読書記録
          </p>
          <h1 className="text-2xl font-bold">ログイン</h1>
          <p className="text-gray-500">
            読みたい本や読んだ本を登録して、感想を残しておけるアプリです。
          </p>
        </div>

        {/* errorの値そのものは出さない。URLに任意の文字を入れて画面に表示させられるのを防ぐため。 */}
        {error !== undefined && (
          <p
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/10 p-3"
          >
            ログインできませんでした。もう一度お試しください。
          </p>
        )}

        {/* ボタンを押すと、Server Actionが動き、GitHubの認可画面へ移る。
            onClickではなく、form の action にしているのは、クライアントコンポーネントにせずに済むため。 */}
        <form action={signInWithGitHub}>
          <Button type="submit" size="lg" className="w-full font-semibold lg:h-10">
            <GitHubIcon />
            GitHubでログイン
          </Button>
        </form>

        <div className="rounded-lg bg-muted p-3">
          <p className="font-semibold">はじめての方へ</p>
          <p className="mt-1 text-gray-600">
            GitHubアカウントでログインするだけで、そのまま使い始められます。新規登録の手続きはありません。記録はあなたにだけ表示されます。
          </p>
        </div>
      </Card>
    </main>
  );
}
