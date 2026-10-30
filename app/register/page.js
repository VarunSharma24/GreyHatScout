"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister(event) {
    event.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");

    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: normalizedName,
          email: normalizedEmail,
          password,
        }),
      });

      let data = null;

      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (!response.ok || !data?.success) {
        throw new Error(data?.error || "Registration failed.");
      }

      router.push("/login");
      router.refresh();
    } catch (err) {
      console.error("Registration error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Registration failed. Please try again.",
      );

      setLoading(false);
    }
  }

  return (
    <main className="relative min-h-screen overflow-x-clip bg-[#000000] text-white">
      {}

      <header
        className="
          relative
          z-10
          flex
          h-16
          items-center
          justify-between
          border-b
          border-white/[0.045]
          bg-black/35
          px-4
          backdrop-blur-xl
          sm:px-8
          lg:px-10
        "
      >
        {}

        <Link
          href="/"
          aria-label="GreyHatZ"
          className="
            group
            flex
            items-center
            gap-3
            rounded-xl
            outline-none
            focus-visible:ring-2
            focus-visible:ring-violet-500/50
            focus-visible:ring-offset-2
            focus-visible:ring-offset-black
          "
        >
          <div
            className="
              relative
              flex
              h-9
              w-9
              shrink-0
              items-center
              justify-center
              overflow-hidden
              rounded-lg
              border
              border-violet-400/20
              bg-violet-500/[0.055]
              transition-all
              duration-300
              group-hover:border-violet-400/35
              group-hover:bg-violet-500/[0.09]
            "
          >
            <Image
              src="/favicon.ico"
              alt="GreyHatZ"
              width={26}
              height={26}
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
          </div>

          <div>
            <p
              className="
                text-[11px]
                font-black
                tracking-[0.22em]
                text-white
              "
            >
              GREY
              <span className="text-violet-400">HAT</span>Z
            </p>

            <p
              className="
                mt-0.5
                text-[8px]
                font-medium
                tracking-[0.22em]
                text-[#4F5662]
              "
            >
              SECURITY INTELLIGENCE
            </p>
          </div>
        </Link>

        {}

        <div
          className="
            hidden
            items-center
            gap-2
            rounded-full
            border
            border-white/[0.06]
            bg-black/45
            px-3
            py-1.5
            font-mono
            text-[8px]
            tracking-[0.16em]
            text-[#59616D]
            backdrop-blur-xl
            sm:flex
          "
        >
          <span
            aria-hidden="true"
            className="
              h-1.5
              w-1.5
              animate-pulse
              rounded-full
              bg-emerald-400
              shadow-[0_0_8px_rgba(52,211,153,0.65)]
            "
          />
          SYSTEM OPERATIONAL
        </div>
      </header>

      {}

      <div
        className="
          relative
          z-10
          flex
          min-h-[calc(100vh-4rem)]
          items-center
          justify-center
          px-4
          py-10
          sm:px-6
          sm:py-12
        "
      >
        <div className="w-full max-w-[430px]">
          {}

          <div
            aria-hidden="true"
            className="
              mb-5
              flex
              items-center
              justify-center
              gap-3
              font-mono
              text-[8px]
              tracking-[0.22em]
              text-[#424852]
            "
          >
            <span className="h-px w-8 bg-white/[0.06]" />
            NEW SECURITY IDENTITY
            <span className="h-px w-8 bg-white/[0.06]" />
          </div>

          {}

          <section
            aria-labelledby="register-title"
            className="
              relative
              overflow-hidden
              rounded-2xl
              border
              border-white/[0.07]
              bg-[#05070B]/90
              shadow-[0_25px_100px_rgba(0,0,0,0.6)]
              backdrop-blur-2xl
            "
          >
            {}

            <div
              aria-hidden="true"
              className="
                absolute
                left-1/2
                top-0
                h-px
                w-40
                -translate-x-1/2
                bg-gradient-to-r
                from-transparent
                via-violet-400/70
                to-transparent
              "
            />

            {}

            <div
              aria-hidden="true"
              className="
                pointer-events-none
                absolute
                right-[-130px]
                top-[-140px]
                h-72
                w-72
                rounded-full
                bg-violet-500/[0.055]
                blur-[100px]
              "
            />

            {}

            <div
              aria-hidden="true"
              className="
                pointer-events-none
                absolute
                bottom-[-150px]
                left-[-120px]
                h-72
                w-72
                rounded-full
                bg-cyan-400/[0.025]
                blur-[110px]
              "
            />

            <div className="relative p-6 sm:p-8">
              {}

              <div className="mb-8">
                <div className="mb-4 flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="
                      h-1.5
                      w-1.5
                      rounded-full
                      bg-violet-400
                      shadow-[0_0_9px_rgba(139,92,246,0.8)]
                    "
                  />

                  <span
                    className="
                      font-mono
                      text-[8px]
                      font-semibold
                      tracking-[0.22em]
                      text-violet-400
                    "
                  >
                    ACCESS CONTROL
                  </span>
                </div>

                <h1
                  id="register-title"
                  className="
                    text-2xl
                    font-semibold
                    tracking-tight
                    text-white
                    sm:text-3xl
                  "
                >
                  Create your account
                </h1>

                <p
                  className="
                    mt-2
                    text-sm
                    leading-6
                    text-[#68707D]
                  "
                >
                  Establish your identity and enter the Grey Hat Scout security
                  workspace.
                </p>
              </div>

              {}

              {error && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="
                    mb-6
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
                      font-bold
                    "
                  >
                    !
                  </span>

                  <span className="leading-5">{error}</span>
                </div>
              )}

              {}

              <form onSubmit={handleRegister} className="space-y-5">
                {}

                <div>
                  <label
                    htmlFor="name"
                    className="
                      mb-2
                      block
                      text-[9px]
                      font-medium
                      uppercase
                      tracking-[0.16em]
                      text-[#68707D]
                    "
                  >
                    Operator name
                  </label>

                  <input
                    id="name"
                    name="name"
                    type="text"
                    value={name}
                    onChange={(event) => {
                      setName(event.target.value);
                      setError("");
                    }}
                    autoComplete="name"
                    autoCapitalize="words"
                    maxLength={100}
                    required
                    disabled={loading}
                    placeholder="Your name"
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
                  <label
                    htmlFor="email"
                    className="
                      mb-2
                      block
                      text-[9px]
                      font-medium
                      uppercase
                      tracking-[0.16em]
                      text-[#68707D]
                    "
                  >
                    Email address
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
                    maxLength={254}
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
                        text-[9px]
                        font-medium
                        uppercase
                        tracking-[0.16em]
                        text-[#68707D]
                      "
                    >
                      Password
                    </label>

                    <span
                      className="
                        font-mono
                        text-[7px]
                        tracking-[0.14em]
                        text-[#3C424B]
                      "
                    >
                      MIN. 8 CHARACTERS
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
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    required
                    disabled={loading}
                    placeholder="Create a secure password"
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

                <div
                  className="
                    flex
                    items-center
                    justify-between
                    rounded-xl
                    border
                    border-white/[0.05]
                    bg-black/35
                    px-4
                    py-3
                  "
                >
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="
                        flex
                        h-7
                        w-7
                        items-center
                        justify-center
                        rounded-lg
                        border
                        border-emerald-400/10
                        bg-emerald-400/[0.06]
                        text-xs
                        text-emerald-400
                      "
                    >
                      ✓
                    </span>

                    <div>
                      <p className="text-xs text-[#68707D]">
                        Password hashing enabled
                      </p>

                      <p
                        className="
                          mt-0.5
                          font-mono
                          text-[7px]
                          uppercase
                          tracking-[0.12em]
                          text-[#363C45]
                        "
                      >
                        Secure credential storage
                      </p>
                    </div>
                  </div>

                  <span
                    className="
                      hidden
                      font-mono
                      text-[7px]
                      tracking-[0.12em]
                      text-emerald-400/50
                      sm:block
                    "
                  >
                    READY
                  </span>
                </div>

                {}

                <button
                  type="submit"
                  disabled={loading}
                  className="
                    group
                    relative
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
                    hover:shadow-[0_0_35px_rgba(139,92,246,0.14)]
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

                        <span>Initializing account...</span>
                      </>
                    ) : (
                      <>
                        <span>Create security identity</span>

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
                  border-t
                  border-white/[0.05]
                  pt-6
                  text-center
                "
              >
                <p className="text-sm text-[#555D6B]">
                  Already have an account?{" "}
                  <Link
                    href="/login"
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
                    Sign in
                  </Link>
                </p>
              </div>
            </div>

            {}

            <div
              className="
                flex
                items-center
                justify-between
                border-t
                border-white/[0.05]
                bg-black/25
                px-6
                py-3
                font-mono
                text-[7px]
                uppercase
                tracking-[0.16em]
                text-[#343A43]
                sm:px-8
              "
            >
              <span>Grey Hat Scout Auth</span>

              <span>Protected Workspace</span>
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

          <p
            className="
              mt-3
              text-center
              text-[9px]
              leading-5
              text-[#30353D]
            "
          >
            Credentials are securely hashed before being stored in the GreyHatZ
            workspace.
          </p>
        </div>
      </div>
    </main>
  );
}
