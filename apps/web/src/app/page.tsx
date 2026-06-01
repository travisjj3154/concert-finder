import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { EventFeed } from "@/components/EventFeed";

export default async function Home() {
  const session = await auth();
  if (!session || session.error === "RefreshTokenError") redirect("/signin");

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 md:px-6 md:py-10">
      <section className="relative overflow-hidden rounded-[36px] border border-slate-800 bg-slate-950/85 p-6 shadow-[0_24px_80px_rgba(2,6,23,0.28)] md:p-8">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(45,212,191,0.14),transparent_34%),radial-gradient(circle_at_bottom_right,rgba(59,130,246,0.2),transparent_42%)]" />

        <div className="relative flex flex-col gap-8 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.34em] text-sky-300">
              Concert finder
            </p>
            <div className="space-y-3">
              <h1 className="text-4xl font-semibold tracking-tight text-white md:text-5xl">
                Find the shows that feel most like your night.
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-slate-400 md:text-base">
                Ranked Seattle picks with a Taste Map that speaks in plain language, so it is easier
                to see which artists are driving each recommendation cluster.
              </p>
            </div>
          </div>

          <div className="rounded-[28px] border border-slate-800 bg-slate-900/75 px-5 py-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              Signed in as
            </p>
            <p className="mt-2 text-lg font-semibold text-white">
              {session.user?.name ?? session.user?.email}
            </p>
          </div>
        </div>
      </section>

      <div className="mt-8">
        <EventFeed accessToken={session.accessToken} spotifyId={session.spotifyId} />
      </div>
    </main>
  );
}
