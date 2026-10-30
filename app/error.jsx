"use client";

import { useEffect, useRef } from "react";
import { focusAndScrollToError } from "@/lib/errorNavigation.mjs";

export default function ErrorPage({ error, retry }) {
  const errorRef = useRef(null);

  useEffect(() => {
    focusAndScrollToError(errorRef.current, {
      reducedMotion: true,
      block: "center",
    });
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#050608] px-5 py-12 text-white">
      <section
        ref={errorRef}
        tabIndex={-1}
        role="alert"
        aria-labelledby="runtime-error-title"
        className="w-full max-w-lg rounded-2xl border border-red-400/15 bg-[#0a0b0e] p-6 outline-none focus-visible:ring-2 focus-visible:ring-red-400/40 sm:p-8"
      >
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-red-300/70">
          Runtime error
        </p>
        <h1 id="runtime-error-title" className="mt-3 text-xl font-semibold">
          This page couldn’t finish loading.
        </h1>
        <p className="mt-2 text-sm leading-6 text-white/55">
          Try again. If the problem continues, share the reference below with
          the project maintainer.
        </p>
        {error?.digest && (
          <p className="mt-4 break-all font-mono text-xs text-white/40">
            Diagnostic reference: {error.digest}
          </p>
        )}
        <button
          type="button"
          onClick={() => retry()}
          className="mt-6 rounded-lg border border-violet-400/20 bg-violet-500/15 px-4 py-2.5 text-sm font-medium text-violet-100 transition hover:bg-violet-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/50"
        >
          Try again
        </button>
      </section>
    </main>
  );
}
