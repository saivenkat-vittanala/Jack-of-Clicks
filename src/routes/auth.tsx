import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { useState } from "react";

import logo from "@/assets/jackofclicks-logo-whitebg.png.asset.json";
import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  ssr: false,
  staticData: { sitemap: false },
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: "/seo-advisor" });
  },
  head: () => ({
    meta: [
      { title: "Owner sign-in | Jackofclicks" },
      { name: "description", content: "Sign in to the Jackofclicks owner tools." },
      { name: "robots", content: "noindex" },
    ],
    links: [
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Google+Sans:wght@500&family=Syne:wght@600;700&display=swap" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState<"google" | "lovable" | null>(null);
  const [error, setError] = useState("");

  async function signIn(provider: "google" | "lovable") {
    setBusy(provider);
    setError("");
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/auth` });
    if (result.error) {
      setBusy(null);
      setError("Sign-in did not complete. Please try again.");
      return;
    }
    if (!result.redirected) await navigate({ to: "/seo-advisor" });
  }

  return (
    <div className="app-shell flex min-h-screen items-center justify-center bg-brand-soft px-4 py-10 text-foreground">
      <main className="w-full max-w-sm rounded-2xl border bg-background p-8 shadow-sm">
        <a href="/" aria-label="Jackofclicks home">
          <img src={logo.url} alt="Jackofclicks" width={1920} height={428} className="h-auto w-40" />
        </a>
        <h1 className="mt-8 font-display text-2xl font-bold tracking-tight">Owner sign-in</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The SEO advisor is private. Sign in with the account of a site owner.
        </p>
        <div className="mt-6 grid gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={busy !== null}
            onClick={() => void signIn("google")}
            className="h-11 w-full gap-[10px] border-[#747775] bg-white px-3 text-sm font-medium text-[#1F1F1F] shadow-none hover:bg-[#F2F2F2] hover:text-[#1F1F1F] [&_svg]:size-[18px]"
            style={{ fontFamily: '"Google Sans", ui-sans-serif, system-ui, sans-serif', lineHeight: "20px" }}
          >
            <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
              <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
            </svg>
            Continue with Google
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={busy !== null}
            onClick={() => void signIn("lovable")}
            className="h-11 w-full gap-[10px] px-3 shadow-none [&_svg]:size-[18px]"
          >
            <LovableMark />
            Continue with Lovable
          </Button>
        </div>
        <p role="alert" className="mt-4 min-h-5 text-sm text-destructive">
          {error}
        </p>
      </main>
    </div>
  );
}
