import { auth } from "../auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import GreyHatZLogo from "../component/brand/GreyHatZLogo";

export default async function HomePage() {
  const session = await auth();

  if (session?.user) {
    redirect("/dashboard");
  }

  return (
    <main className="min-h-screen overflow-x-clip bg-[#030408] text-white selection:bg-violet-500/30">
      {}

      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        {}
        <div className="absolute left-1/2 top-[-320px] h-[760px] w-[760px] -translate-x-1/2 rounded-full bg-violet-500/[0.075] blur-[180px]" />

        {}
        <div className="absolute right-[-240px] top-[25%] h-[560px] w-[560px] rounded-full bg-cyan-500/[0.035] blur-[170px]" />

        {}
        <div className="absolute bottom-[-300px] left-[-220px] h-[600px] w-[600px] rounded-full bg-violet-500/[0.045] blur-[170px]" />

        {}
        <div
          className="absolute inset-0 opacity-[0.028]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)",
            backgroundSize: "56px 56px",
          }}
        />

        {}
        <div className="absolute left-1/2 top-[430px] h-[560px] w-[560px] -translate-x-1/2 rounded-full border border-violet-400/[0.05] animate-[spin_45s_linear_infinite]" />

        <div className="absolute left-1/2 top-[430px] h-[410px] w-[410px] -translate-x-1/2 rounded-full border border-white/[0.035] animate-[spin_30s_linear_infinite_reverse]" />

        <div className="absolute left-1/2 top-[430px] h-[250px] w-[250px] -translate-x-1/2 rounded-full border border-cyan-400/[0.04] animate-pulse" />

        {}
        <div className="absolute left-[12%] top-[24%] h-1 w-1 rounded-full bg-violet-400 animate-pulse" />

        <div className="absolute right-[18%] top-[31%] h-1.5 w-1.5 rounded-full bg-cyan-400/70 animate-ping" />

        <div className="absolute left-[21%] top-[59%] h-1 w-1 rounded-full bg-white/25 animate-pulse" />

        <div className="absolute right-[11%] top-[66%] h-1 w-1 rounded-full bg-violet-400/70 animate-pulse" />

        <div className="absolute left-[50%] top-[19%] h-1 w-1 rounded-full bg-violet-400/60 animate-ping" />

        {}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_15%,#030408_92%)]" />
      </div>

      {}

      <div className="relative z-10">
        {}

        <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-[#030408]/75 backdrop-blur-2xl">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-4 min-[380px]:px-5 sm:px-6">
            {}
            <Link
              href="/"
              className="group flex min-w-0 shrink items-center gap-2 min-[380px]:gap-3"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-500/[0.07] shadow-[0_0_30px_rgba(139,92,246,0.08)] transition duration-300 group-hover:border-violet-400/40 group-hover:bg-violet-500/[0.12] min-[380px]:h-10 min-[380px]:w-10">
                <GreyHatZLogo
                  size="xs"
                  className="shrink-0 transition duration-300 group-hover:scale-105"
                />
              </div>

              <div className="min-w-0">
                <div className="whitespace-nowrap text-[10px] font-bold tracking-[0.14em] text-zinc-100 min-[380px]:text-sm min-[380px]:tracking-[0.24em]">
                  GREY HAT SCOUT
                </div>

                <div className="text-[8px] tracking-[0.2em] text-zinc-600 min-[380px]:text-[9px] min-[380px]:tracking-[0.3em]">
                  BY GREYHATZ
                </div>
              </div>
            </Link>

            {}
            <nav className="hidden items-center gap-8 md:flex">
              <Link
                href="#platform"
                className="text-sm text-zinc-500 transition hover:text-zinc-100"
              >
                Platform
              </Link>

              <Link
                href="#workflow"
                className="text-sm text-zinc-500 transition hover:text-zinc-100"
              >
                Workflow
              </Link>

              <Link
                href="#about"
                className="text-sm text-zinc-500 transition hover:text-zinc-100"
              >
                About
              </Link>
            </nav>

            {}
            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                href="/login"
                className="hidden rounded-lg px-3 py-2 text-sm text-zinc-500 transition hover:text-white sm:block"
              >
                Sign In
              </Link>

              <Link
                href="/register"
                className="shrink-0 whitespace-nowrap rounded-xl border border-violet-400/20 bg-violet-500 px-3 py-2 text-xs font-semibold text-white shadow-[0_0_25px_rgba(139,92,246,0.12)] transition duration-300 hover:-translate-y-0.5 hover:bg-violet-400 hover:shadow-[0_8px_35px_rgba(139,92,246,0.2)] min-[380px]:px-4 min-[380px]:text-sm"
              >
                Get Started
              </Link>
            </div>
          </div>
        </header>

        {}

        <section className="relative min-h-[calc(100svh-4.5rem)] scroll-mt-20">
          <div className="mx-auto max-w-7xl px-5 pb-8 pt-6 sm:px-6 sm:pt-8 md:pb-10 md:pt-10">
            <div className="mx-auto min-w-0 max-w-5xl text-center">
              {}
              <div className="mb-5 inline-flex items-center gap-3 rounded-full border border-violet-400/15 bg-violet-500/[0.035] px-4 py-2 backdrop-blur-md">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-violet-400 opacity-50" />
                  <span className="relative h-2 w-2 rounded-full bg-violet-400" />
                </span>

                <span className="font-mono text-[10px] tracking-[0.25em] text-violet-300">
                  GREYHATZ // SCOUT ONLINE
                </span>
              </div>

              {}
              <p className="mb-4 font-mono text-[10px] tracking-[0.42em] text-violet-400 sm:text-xs">
                AI-POWERED SECURITY INTELLIGENCE
              </p>

              {}
              <h1 className="break-words text-4xl font-bold leading-none tracking-[-0.055em] [overflow-wrap:anywhere] min-[380px]:text-5xl sm:text-6xl md:text-7xl lg:text-[88px]">
                Understand security.
                <br />
                <span className="text-zinc-600">Find what matters.</span>
                <br />
                <span className="bg-gradient-to-r from-violet-300 via-violet-400 to-cyan-300 bg-clip-text text-transparent">
                  Fix with context.
                </span>
              </h1>

              {}
              <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-zinc-500 sm:mt-5 md:text-lg">
                Grey Hat Scout is an AI security intelligence layer for
                researchers and developers — helping you understand findings,
                analyze application context, prioritize risk, and turn technical
                observations into actionable security work.
              </p>

              {}
              <div className="mt-5 flex flex-wrap justify-center gap-3 sm:mt-6">
                <Link
                  href="/register"
                  className="group inline-flex items-center rounded-xl bg-violet-500 px-7 py-3 font-semibold text-white shadow-[0_10px_40px_rgba(139,92,246,0.12)] transition duration-300 hover:-translate-y-0.5 hover:bg-violet-400 hover:shadow-[0_14px_50px_rgba(139,92,246,0.22)]"
                >
                  Start Using Grey Hat Scout
                  <span className="ml-2 transition-transform duration-300 group-hover:translate-x-1">
                    →
                  </span>
                </Link>

                <Link
                  href="#platform"
                  className="rounded-xl border border-white/[0.09] bg-white/[0.025] px-7 py-3 font-semibold text-zinc-300 backdrop-blur-md transition duration-300 hover:-translate-y-0.5 hover:border-violet-400/30 hover:bg-violet-500/[0.035] hover:text-white"
                >
                  Explore Platform
                </Link>
              </div>

              {}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[10px] font-mono uppercase tracking-[0.18em] text-zinc-700 sm:mt-5">
                <span>AI-Assisted</span>
                <span className="text-zinc-800">•</span>
                <span>Context-Aware</span>
                <span className="text-zinc-800">•</span>
                <span>Research-Focused</span>
              </div>
            </div>

            {}

            <div className="mx-auto mt-20 max-w-5xl">
              <div className="relative">
                {}
                <div className="absolute -inset-12 rounded-[50px] bg-violet-500/[0.035] blur-3xl" />

                <div className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-[#080a0f]/95 shadow-2xl shadow-black/50 backdrop-blur-xl">
                  {}
                  <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-red-500/50" />
                      <span className="h-2.5 w-2.5 rounded-full bg-yellow-500/50" />
                      <span className="h-2.5 w-2.5 rounded-full bg-green-500/50" />
                    </div>

                    <div className="hidden items-center gap-2 sm:flex">
                      <span className="font-mono text-[9px] tracking-[0.22em] text-zinc-700">
                        GREYHATZ / SCOUT CORE
                      </span>
                    </div>

                    <span className="flex items-center gap-2 font-mono text-[9px] text-emerald-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      ONLINE
                    </span>
                  </div>

                  {}
                  <div className="grid md:grid-cols-[1.1fr_0.9fr]">
                    {}
                    <div className="border-b border-white/[0.06] p-7 md:border-b-0 md:border-r">
                      <div className="mb-7 flex items-center justify-between">
                        <div className="font-mono text-[9px] tracking-[0.22em] text-zinc-700">
                          SECURITY INTELLIGENCE ENGINE
                        </div>

                        <span className="rounded-md border border-cyan-400/10 bg-cyan-400/[0.035] px-2 py-1 font-mono text-[8px] tracking-wider text-cyan-300/70">
                          LIVE
                        </span>
                      </div>

                      <div className="space-y-4 font-mono text-sm">
                        <div className="flex gap-3">
                          <span className="text-violet-400">$</span>

                          <span className="text-zinc-400">
                            analyze finding --context
                          </span>
                        </div>

                        <ConsoleLine>loading project context...</ConsoleLine>

                        <ConsoleLine>
                          correlating source evidence...
                        </ConsoleLine>

                        <ConsoleLine>
                          evaluating severity and impact...
                        </ConsoleLine>

                        <ConsoleLine>
                          generating remediation guidance...
                        </ConsoleLine>

                        <div className="pl-6 text-violet-300">
                          intelligence ready.
                        </div>

                        <div className="mt-5 flex items-center gap-2 pl-6 text-zinc-700">
                          <span className="h-2 w-2 rounded-full bg-violet-400 animate-pulse" />
                          awaiting next query
                        </div>
                      </div>
                    </div>

                    {}
                    <div className="p-7">
                      <div className="mb-6 flex items-center justify-between">
                        <span className="text-xs font-medium text-zinc-400">
                          Scout workspace
                        </span>

                        <span className="rounded-md border border-violet-400/10 bg-violet-500/[0.05] px-2 py-1 font-mono text-[8px] tracking-wider text-violet-300">
                          AI ACTIVE
                        </span>
                      </div>

                      <div className="space-y-3">
                        <MiniStat label="Projects" value="Organized" />

                        <MiniStat label="Findings" value="Prioritized" />

                        <MiniStat label="Analysis" value="Context-aware" />

                        <MiniStat label="Remediation" value="Actionable" />
                      </div>

                      {}
                      <div className="mt-6 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[9px] tracking-[0.18em] text-zinc-600">
                            CURRENT SIGNAL
                          </span>

                          <span className="font-mono text-[9px] text-violet-300">
                            ANALYZING
                          </span>
                        </div>

                        <div className="mt-4 h-1 overflow-hidden rounded-full bg-white/[0.05]">
                          <div className="h-full w-[72%] rounded-full bg-gradient-to-r from-violet-500 to-cyan-400" />
                        </div>

                        <div className="mt-3 flex justify-between font-mono text-[8px] text-zinc-700">
                          <span>CONTEXT</span>
                          <span>72%</span>
                        </div>
                      </div>

                      {}
                      <div className="mt-3 flex items-center justify-between rounded-xl border border-emerald-400/10 bg-emerald-400/[0.02] px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />

                          <span className="font-mono text-[9px] tracking-[0.12em] text-zinc-600">
                            SCOUT STATUS
                          </span>
                        </div>

                        <span className="font-mono text-[9px] text-emerald-400">
                          OPERATIONAL
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {}

            <div className="mx-auto mt-8 grid max-w-5xl grid-cols-2 gap-px overflow-hidden rounded-xl border border-white/[0.06] bg-white/[0.06] sm:grid-cols-4">
              <Signal label="PROJECT CONTEXT" value="CONNECTED" />
              <Signal label="AI ENGINE" value="READY" />
              <Signal label="FINDINGS" value="TRACKED" />
              <Signal label="REPORTING" value="ACTIVE" />
            </div>
          </div>
        </section>

        {}

        <section
          id="platform"
          className="scroll-mt-20 border-t border-white/[0.06] bg-black/30"
        >
          <div className="mx-auto max-w-7xl px-5 py-24 sm:px-6">
            <div className="max-w-2xl">
              <p className="font-mono text-[10px] tracking-[0.38em] text-violet-400">
                THE PLATFORM
              </p>

              <h2 className="mt-5 text-4xl font-bold tracking-[-0.035em] md:text-6xl">
                Your security work.
                <br />
                <span className="text-zinc-600">
                  One intelligent workspace.
                </span>
              </h2>

              <p className="mt-6 max-w-xl text-base leading-7 text-zinc-600">
                From raw findings to contextual analysis and structured
                reporting, Grey Hat Scout keeps the security research workflow
                connected.
              </p>
            </div>

            <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <FeatureCard
                number="01"
                title="Projects"
                text="Keep each security assessment organized in its own contextual workspace."
              />

              <FeatureCard
                number="02"
                title="Findings"
                text="Capture vulnerabilities and observations with severity, evidence, and context."
              />

              <FeatureCard
                number="03"
                title="AI Analysis"
                text="Use Grey Hat Scout to understand security, runtime, logic, and performance signals."
              />

              <FeatureCard
                number="04"
                title="Reports"
                text="Transform technical findings into structured security intelligence."
              />
            </div>
          </div>
        </section>

        {}

        <section
          id="workflow"
          className="scroll-mt-20 border-t border-white/[0.06]"
        >
          <div className="mx-auto max-w-7xl px-5 py-24 sm:px-6">
            <div className="grid gap-14 lg:grid-cols-[0.8fr_1.2fr]">
              <div>
                <p className="font-mono text-[10px] tracking-[0.38em] text-violet-400">
                  SCOUT WORKFLOW
                </p>

                <h2 className="mt-5 text-4xl font-bold tracking-[-0.035em] md:text-6xl">
                  Collect.
                  <br />
                  <span className="text-zinc-600">Understand.</span>
                  <br />
                  Analyze.
                  <br />
                  <span className="text-violet-400">Act.</span>
                </h2>

                <p className="mt-7 max-w-md text-sm leading-7 text-zinc-600">
                  Grey Hat Scout connects the pieces of security research so you
                  can move from an observation to useful intelligence without
                  losing the surrounding context.
                </p>
              </div>

              <div className="grid gap-8 sm:grid-cols-2">
                <WorkflowStep
                  number="01"
                  title="Collect"
                  text="Capture project files, observations, and security findings."
                />

                <WorkflowStep
                  number="02"
                  title="Understand"
                  text="Build technical context around what the signal actually means."
                />

                <WorkflowStep
                  number="03"
                  title="Analyze"
                  text="Examine severity, impact, category, evidence, and defensive considerations."
                />

                <WorkflowStep
                  number="04"
                  title="Act"
                  text="Generate useful remediation guidance and organize the resulting intelligence."
                />
              </div>
            </div>
          </div>
        </section>

        {}

        <section
          id="about"
          className="scroll-mt-20 border-t border-white/[0.06] bg-black/30"
        >
          <div className="mx-auto max-w-7xl px-5 py-24 sm:px-6">
            <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#080a0f] p-8 md:p-14">
              <div className="absolute right-[-160px] top-[-160px] h-[430px] w-[430px] rounded-full bg-violet-500/[0.06] blur-[130px]" />

              <div className="relative max-w-3xl">
                <div className="mb-6 flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-400/15 bg-violet-500/[0.05]">
                    <GreyHatZLogo size={28} />
                  </div>

                  <div>
                    <p className="font-mono text-[10px] tracking-[0.38em] text-violet-400">
                      GREYHATZ // SECURITY INTELLIGENCE
                    </p>

                    <p className="mt-1 text-xs text-zinc-700">SCOUT CORE</p>
                  </div>
                </div>

                <h2 className="mt-5 text-4xl font-bold tracking-[-0.035em] md:text-6xl">
                  Security tools
                  <br />
                  <span className="bg-gradient-to-r from-violet-300 to-cyan-300 bg-clip-text text-transparent">
                    with intelligence.
                  </span>
                </h2>

                <p className="mt-7 text-base leading-8 text-zinc-500 md:text-lg">
                  Grey Hat Scout brings security research, application analysis,
                  findings management, AI-assisted reasoning, and structured
                  reporting into one focused workspace.
                </p>

                <div className="mt-9 flex flex-wrap gap-2">
                  <Badge>Security Research</Badge>
                  <Badge>AI Analysis</Badge>
                  <Badge>Project Context</Badge>
                  <Badge>Remediation</Badge>
                </div>
              </div>
            </div>
          </div>
        </section>

        {}

        <section className="border-t border-white/[0.06]">
          <div className="mx-auto max-w-7xl px-5 py-24 sm:px-6">
            <div className="relative overflow-hidden rounded-3xl border border-violet-400/15 bg-violet-500/[0.025] p-8 text-center md:p-16">
              <div className="absolute left-1/2 top-[-190px] h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-violet-500/[0.08] blur-[130px]" />

              <div className="relative">
                <p className="font-mono text-[10px] tracking-[0.38em] text-violet-400">
                  INITIALIZE SCOUT
                </p>

                <h2 className="mx-auto mt-5 max-w-3xl text-4xl font-bold tracking-[-0.035em] md:text-6xl">
                  Give your security research
                  <br />
                  <span className="bg-gradient-to-r from-violet-300 to-cyan-300 bg-clip-text text-transparent">
                    an intelligence layer.
                  </span>
                </h2>

                <p className="mx-auto mt-6 max-w-xl text-zinc-500">
                  Create your Grey Hat Scout workspace and start turning
                  security observations into structured intelligence.
                </p>

                <Link
                  href="/register"
                  className="mt-9 inline-flex rounded-xl bg-violet-500 px-7 py-4 font-semibold text-white shadow-[0_10px_40px_rgba(139,92,246,0.12)] transition duration-300 hover:-translate-y-0.5 hover:bg-violet-400 hover:shadow-[0_15px_50px_rgba(139,92,246,0.2)]"
                >
                  Create Scout Account →
                </Link>
              </div>
            </div>
          </div>
        </section>

        {}

        <footer className="border-t border-white/[0.06] bg-black">
          <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-9 sm:px-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-400/10 bg-violet-500/[0.04]">
                <GreyHatZLogo size={21} />
              </div>

              <div>
                <div className="font-bold tracking-[0.25em]">
                  GREY HAT SCOUT
                </div>

                <div className="mt-1 text-xs text-zinc-700">
                  Security intelligence by GreyHatZ
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 font-mono text-[9px] tracking-[0.2em] text-zinc-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              SCOUT CORE // ONLINE
            </div>

            <div className="text-sm text-zinc-700">© 2026 GreyHatZ</div>
          </div>
        </footer>
      </div>
    </main>
  );
}

function FeatureCard({ number, title, text }) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#080a0f]/80 p-7 transition duration-300 hover:-translate-y-1 hover:border-violet-400/25 hover:bg-[#0b0d13]">
      <div className="absolute right-[-35px] top-[-35px] h-28 w-28 rounded-full bg-violet-500/[0.035] blur-3xl transition duration-500 group-hover:bg-violet-500/[0.09]" />

      <div className="relative">
        <div className="font-mono text-[10px] tracking-[0.15em] text-violet-400">
          {number}
        </div>

        <div className="mt-7 flex h-10 w-10 items-center justify-center rounded-xl border border-violet-400/15 bg-violet-500/[0.06] text-violet-300 transition duration-300 group-hover:border-violet-400/30 group-hover:bg-violet-500/[0.1]">
          ◈
        </div>

        <h3 className="mt-6 text-xl font-semibold text-zinc-100">{title}</h3>

        <p className="mt-4 text-sm leading-7 text-zinc-600 transition group-hover:text-zinc-500">
          {text}
        </p>
      </div>
    </div>
  );
}

function WorkflowStep({ number, title, text }) {
  return (
    <div className="group border-t border-white/[0.08] pt-5 transition duration-300 hover:border-violet-400/30">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] tracking-[0.15em] text-violet-400">
          {number}
        </span>

        <span className="text-zinc-800 transition duration-300 group-hover:text-violet-400">
          →
        </span>
      </div>

      <h3 className="mt-6 text-xl font-semibold text-zinc-100">{title}</h3>

      <p className="mt-3 text-sm leading-7 text-zinc-600">{text}</p>
    </div>
  );
}

function MiniStat({ label, value }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-white/[0.05] bg-white/[0.02] px-4 py-3 transition hover:border-violet-400/10 hover:bg-violet-500/[0.02]">
      <span className="text-xs text-zinc-600">{label}</span>

      <span className="text-xs font-medium text-zinc-400">{value}</span>
    </div>
  );
}

function Signal({ label, value }) {
  return (
    <div className="bg-[#080a0f] px-4 py-4 text-center">
      <div className="font-mono text-[8px] tracking-[0.15em] text-zinc-700">
        {label}
      </div>

      <div className="mt-1 font-mono text-[9px] tracking-[0.1em] text-violet-300/70">
        {value}
      </div>
    </div>
  );
}

function ConsoleLine({ children }) {
  return (
    <div className="flex items-center gap-3 pl-6 text-zinc-600">
      <span className="h-1 w-1 rounded-full bg-zinc-700" />
      <span>{children}</span>
    </div>
  );
}

function Badge({ children }) {
  return (
    <span className="rounded-full border border-white/[0.07] bg-white/[0.025] px-3 py-1.5 font-mono text-[9px] tracking-[0.08em] text-zinc-600 transition hover:border-violet-400/15 hover:text-violet-300">
      {children}
    </span>
  );
}
