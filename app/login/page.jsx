"use client";

import Image from "next/image";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(event) {
    event.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");

    const normalizedEmail = email.trim().toLowerCase();

    try {
      const result = await signIn("credentials", {
        email: normalizedEmail,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError("Invalid email or password.");
        setLoading(false);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      console.error("Login error:", err);

      setError("Unable to sign in. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="relative min-h-screen overflow-x-clip bg-[#000000] text-white">
      {}

      <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md">
          {}

          <div className="mb-7 flex justify-center">
            <Link
              href="/"
              aria-label="GreyHatZ"
              className="
                group
                flex
                items-center
                gap-3
                rounded-2xl
                border
                border-white/[0.06]
                bg-[#05070B]/70
                px-4
                py-3
                shadow-[0_0_40px_rgba(139,92,246,0.04)]
                backdrop-blur-xl
                outline-none
                transition-all
                duration-300
                hover:border-violet-400/20
                hover:bg-[#07090D]/80
                hover:shadow-[0_0_45px_rgba(139,92,246,0.08)]
                focus-visible:border-violet-400/30
                focus-visible:ring-2
                focus-visible:ring-violet-500/40
              "
            >
              {}

              <div
                className="
                  relative
                  flex
                  h-10
                  w-10
                  items-center
                  justify-center
                  overflow-hidden
                  rounded-xl
                  border
                  border-violet-400/20
                  bg-violet-500/[0.055]
                  shadow-[0_0_25px_rgba(139,92,246,0.06)]
                  transition-all
                  duration-300
                  group-hover:border-violet-400/40
                  group-hover:bg-violet-500/[0.09]
                  group-hover:shadow-[0_0_30px_rgba(139,92,246,0.12)]
                "
              >
                <Image
                  src="/favicon.ico"
                  alt="GreyHatZ"
                  width={24}
                  height={24}
                  priority
                  draggable="false"
                  className="
                    h-6
                    w-6
                    object-contain
                    transition-transform
                    duration-300
                    group-hover:scale-110
                  "
                />

                <span
                  aria-hidden="true"
                  className="
                    pointer-events-none
                    absolute
                    inset-0
                    rounded-xl
                    ring-1
                    ring-inset
                    ring-white/[0.035]
                  "
                />
              </div>

              {}

              <div>
                <p
                  className="
                    text-[11px]
                    font-bold
                    tracking-[0.28em]
                    text-white
                  "
                >
                  GREYHATZ
                </p>

                <p
                  className="
                    mt-0.5
                    text-[8px]
                    font-medium
                    tracking-[0.22em]
                    text-[#555D6B]
                  "
                >
                  SECURITY INTELLIGENCE
                </p>
              </div>
            </Link>
          </div>

          {}

          <section
            aria-labelledby="login-title"
            className="
              relative
              overflow-hidden
              rounded-2xl
              border
              border-white/[0.07]
              bg-[#05070B]/90
              p-6
              shadow-[0_25px_100px_rgba(0,0,0,0.55)]
              backdrop-blur-2xl
              sm:p-8
            "
          >
            {}

            <div
              aria-hidden="true"
              className="
                pointer-events-none
                absolute
                right-[-100px]
                top-[-120px]
                h-64
                w-64
                rounded-full
                bg-violet-500/[0.06]
                blur-[90px]
              "
            />

            {}

            <div
              aria-hidden="true"
              className="
                pointer-events-none
                absolute
                bottom-[-140px]
                left-[-100px]
                h-64
                w-64
                rounded-full
                bg-cyan-500/[0.025]
                blur-[100px]
              "
            />

            {}

            <div
              aria-hidden="true"
              className="
                pointer-events-none
                absolute
                left-1/2
                top-0
                h-px
                w-32
                -translate-x-1/2
                bg-gradient-to-r
                from-transparent
                via-violet-400/60
                to-transparent
              "
            />

            <div className="relative">
              {}

              <div className="mb-8">
                <div className="mb-3 flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="
                      h-1.5
                      w-1.5
                      rounded-full
                      bg-emerald-400
                      shadow-[0_0_8px_rgba(52,211,153,0.65)]
                    "
                  />

                  <span
                    className="
                      font-mono
                      text-[8px]
                      uppercase
                      tracking-[0.2em]
                      text-[#555D6B]
                    "
                  >
                    SECURE ACCESS
                  </span>
                </div>

                <h1
                  id="login-title"
                  className="
                    text-2xl
                    font-semibold
                    tracking-tight
                    text-white
                    sm:text-3xl
                  "
                >
                  Welcome back
                </h1>

                <p
                  className="
                    mt-2
                    max-w-sm
                    text-sm
                    leading-6
                    text-[#68707D]
                  "
                >
                  Sign in to access Grey Hat Scout and your security workspace.
                </p>
              </div>

              {}

              {error && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="
                    mb-5
                    flex
                    items-start
                    gap-3
                    rounded-xl
                    border
                    border-red-500/15
                    bg-red-500/[0.045]
                    p-3.5
                    text-sm
                    text-red-300
                  "
                >
                  <span
                    aria-hidden="true"
                    className="
                      mt-0.5
                      flex
                      h-5
                      w-5
                      shrink-0
                      items-center
                      justify-center
                      rounded-full
                      border
                      border-red-400/20
                      bg-red-500/[0.08]
                      text-[10px]
                    "
                  >
                    !
                  </span>

                  <span>{error}</span>
                </div>
              )}

              {}

              <form
                onSubmit={handleLogin}
                noValidate={false}
                className="space-y-5"
              >
                {}

                <div>
                  <label
                    htmlFor="email"
                    className="
                      mb-2
                      block
                      text-[10px]
                      font-medium
                      uppercase
                      tracking-[0.14em]
                      text-[#68707D]
                    "
                  >
                    Email
                  </label>

                  <input
                    id="email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setError("");
                    }}
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    inputMode="email"
                    required
                    disabled={loading}
                    placeholder="you@example.com"
                    className="
                      w-full
                      rounded-xl
                      border
                      border-white/[0.07]
                      bg-black/60
                      px-4
                      py-3.5
                      text-sm
                      text-white
                      outline-none
                      transition-all
                      duration-200
                      placeholder:text-[#30353D]
                      hover:border-white/[0.1]
                      focus:border-violet-400/40
                      focus:bg-black/80
                      focus:ring-2
                      focus:ring-violet-500/10
                      disabled:cursor-not-allowed
                      disabled:opacity-50
                    "
                  />
                </div>

                {}

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label
                      htmlFor="password"
                      className="
                        text-[10px]
                        font-medium
                        uppercase
                        tracking-[0.14em]
                        text-[#68707D]
                      "
                    >
                      Password
                    </label>

                    <span
                      className="
                        font-mono
                        text-[7px]
                        uppercase
                        tracking-[0.14em]
                        text-[#30353D]
                      "
                    >
                      AUTHENTICATED
                    </span>
                  </div>

                  <input
                    id="password"
                    name="password"
                    type="password"
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setError("");
                    }}
                    autoComplete="current-password"
                    required
                    disabled={loading}
                    placeholder="Your password"
                    className="
                      w-full
                      rounded-xl
                      border
                      border-white/[0.07]
                      bg-black/60
                      px-4
                      py-3.5
                      text-sm
                      text-white
                      outline-none
                      transition-all
                      duration-200
                      placeholder:text-[#30353D]
                      hover:border-white/[0.1]
                      focus:border-violet-400/40
                      focus:bg-black/80
                      focus:ring-2
                      focus:ring-violet-500/10
                      disabled:cursor-not-allowed
                      disabled:opacity-50
                    "
                  />
                </div>

                {}

                <button
                  type="submit"
                  disabled={loading}
                  className="
                    group
                    relative
                    mt-2
                    flex
                    w-full
                    items-center
                    justify-center
                    overflow-hidden
                    rounded-xl
                    border
                    border-violet-400/20
                    bg-violet-500/[0.12]
                    px-4
                    py-3.5
                    text-sm
                    font-semibold
                    text-white
                    shadow-[0_0_30px_rgba(139,92,246,0.06)]
                    outline-none
                    transition-all
                    duration-300
                    hover:border-violet-400/35
                    hover:bg-violet-500/[0.18]
                    hover:shadow-[0_0_35px_rgba(139,92,246,0.12)]
                    focus-visible:ring-2
                    focus-visible:ring-violet-400/50
                    active:scale-[0.99]
                    disabled:cursor-not-allowed
                    disabled:opacity-50
                    disabled:active:scale-100
                  "
                >
                  <span
                    aria-hidden="true"
                    className="
                      pointer-events-none
                      absolute
                      inset-0
                      bg-gradient-to-r
                      from-transparent
                      via-violet-400/[0.08]
                      to-transparent
                      opacity-0
                      transition-opacity
                      duration-300
                      group-hover:opacity-100
                    "
                  />

                  <span className="relative flex items-center gap-2">
                    {loading ? (
                      <>
                        <span
                          aria-hidden="true"
                          className="
                            h-3.5
                            w-3.5
                            animate-spin
                            rounded-full
                            border-2
                            border-white/20
                            border-t-violet-300
                          "
                        />

                        <span>Authenticating...</span>
                      </>
                    ) : (
                      <>
                        <span>Sign In</span>

                        <span
                          aria-hidden="true"
                          className="
                            text-violet-300
                            transition-transform
                            duration-200
                            group-hover:translate-x-0.5
                          "
                        >
                          →
                        </span>
                      </>
                    )}
                  </span>
                </button>
              </form>

              {}

              <div
                className="
                  mt-7
                  text-center
                  text-sm
                  text-[#555D6B]
                "
              >
                Don&apos;t have an account?{" "}
                <Link
                  href="/register"
                  className="
                    rounded-sm
                    font-medium
                    text-violet-400
                    outline-none
                    transition-colors
                    hover:text-violet-300
                    focus-visible:ring-2
                    focus-visible:ring-violet-400/50
                  "
                >
                  Create one
                </Link>
              </div>

              {}

              <div
                className="
                  mt-7
                  border-t
                  border-white/[0.05]
                  pt-5
                "
              >
                <div className="flex items-center justify-center gap-2">
                  <span
                    aria-hidden="true"
                    className="
                      h-1
                      w-1
                      rounded-full
                      bg-cyan-400/70
                      shadow-[0_0_6px_rgba(0,220,255,0.5)]
                    "
                  />

                  <span
                    className="
                      font-mono
                      text-[7px]
                      uppercase
                      tracking-[0.16em]
                      text-[#3F454F]
                    "
                  >
                    Grey Hat Scout Authentication
                  </span>
                </div>

                <p
                  className="
                    mt-2
                    text-center
                    text-[10px]
                    leading-5
                    text-[#30353D]
                  "
                >
                  Your credentials are securely processed through GreyHatZ
                  authentication.
                </p>
              </div>
            </div>
          </section>

          {}

          <div className="mt-5 flex items-center justify-center gap-3">
            <span aria-hidden="true" className="h-px w-8 bg-white/[0.05]" />

            <span
              className="
                font-mono
                text-[7px]
                tracking-[0.2em]
                text-[#252930]
              "
            >
              GREYHATZ // CORE
            </span>

            <span aria-hidden="true" className="h-px w-8 bg-white/[0.05]" />
          </div>
        </div>
      </div>
    </main>
  );
}
