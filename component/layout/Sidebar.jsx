"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowRight,
  Bot,
  ChevronRight,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Search,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";

import GreyHatZLogo from "@/component/brand/GreyHatZLogo";

const SIDEBAR_WIDTH = 256;

const MOBILE_MAX_WIDTH = 280;

const GRID_SIZE = 36;

const navigation = [
  {
    id: "overview",
    label: "Overview",
    items: [
      {
        id: "dashboard",
        name: "Dashboard",
        description: "Security overview",
        href: "/dashboard",
        icon: LayoutDashboard,
      },
    ],
  },

  {
    id: "security",
    label: "Security",
    items: [
      {
        id: "findings",
        name: "Findings",
        description: "Detected security issues",
        href: "/findings",
        icon: ShieldAlert,
      },

      {
        id: "analysis",
        name: "Analysis",
        description: "Run security analysis",
        href: "/analysis",
        icon: Search,
      },

      {
        id: "reports",
        name: "Reports",
        description: "Security reports",
        href: "/reports",
        icon: FileText,
      },
    ],
  },

  {
    id: "workspace",
    label: "Workspace",
    items: [
      {
        id: "projects",
        name: "Projects",
        description: "Security projects",
        href: "/projects",
        icon: FolderKanban,
      },
    ],
  },

  {
    id: "intelligence",
    label: "Intelligence",
    items: [
      {
        id: "ask",
        name: "Ask Scout",
        description: "AI security intelligence",
        href: "/ask",
        icon: Bot,
      },
    ],
  },
];

function cx(...classes) {
  return classes.filter(Boolean).join(" ");
}

function BrandMark() {
  return (
    <div
      className="
        relative
        flex
        h-10
        w-10
        shrink-0
        items-center
        justify-center
      "
    >
      {}

      <div
        aria-hidden="true"
        className="
          pointer-events-none
          absolute
          -inset-1
          rounded-[13px]
          bg-violet-500/[0.025]
          opacity-0
          blur-md
          transition-opacity
          duration-500
          group-hover:opacity-100
        "
      />

      {}

      <GreyHatZLogo
        size="sm"
        className="
          relative
          z-10
          transition-transform
          duration-300
          ease-out
          group-hover:scale-[1.035]
        "
      />
    </div>
  );
}

function BrandHeader({ onClose }) {
  return (
    <div
      className="
        group
        relative
        w-full
        lg:w-[256px]
        shrink-0
        px-4
        pt-[calc(env(safe-area-inset-top)+1rem)]
        pb-4
      "
    >
      {}

      <div
        aria-hidden="true"
        className="
          pointer-events-none
          absolute
          left-5
          top-4
          h-12
          w-40
          rounded-full
          bg-violet-500/[0.035]
          opacity-0
          blur-2xl
          transition-opacity
          duration-500
          group-hover:opacity-100
        "
      />

      {}

      <div className="flex min-w-0 items-center gap-2">
        <Link
          href="/dashboard"
          aria-label="GreyHatz dashboard"
          className="
          relative
          z-10
          flex
          flex-1
          min-w-0
          min-h-[48px]
          items-center
          gap-3
          rounded-xl
          border
          border-white/[0.055]
          bg-white/[0.018]
          px-3
          py-2
          outline-none
          transition-all
          duration-300
          hover:border-violet-400/[0.14]
          hover:bg-violet-500/[0.028]
          hover:shadow-[inset_0_0_24px_rgba(139,92,246,0.025)]
          focus-visible:ring-1
          focus-visible:ring-violet-400/50
        "
        >
          {}

          <div
            className="
            relative
            flex
            h-10
            w-10
            shrink-0
            items-center
            justify-center
            overflow-hidden
            rounded-lg
            border
            border-violet-400/[0.10]
            bg-black/25
            transition-all
            duration-300
            group-hover:border-violet-400/[0.18]
            group-hover:bg-violet-500/[0.035]
            group-hover:shadow-[0_0_18px_rgba(139,92,246,0.06)]
          "
          >
            {}

            <span
              aria-hidden="true"
              className="
              pointer-events-none
              absolute
              inset-0
              rounded-lg
              bg-violet-400/[0.035]
              opacity-0
              blur-sm
              transition-opacity
              duration-300
              group-hover:opacity-100
            "
            />

            {}

            <GreyHatZLogo
              size="sm"
              className="
              relative
              z-10
              transition-transform
              duration-300
              ease-out
              group-hover:scale-[1.035]
            "
            />
          </div>

          {}

          <div className="min-w-0">
            <div
              className="
              truncate
              text-[12px]
              font-semibold
              uppercase
              tracking-[0.28em]
              text-white/85
              transition-colors
              duration-200
              group-hover:text-white/95
            "
            >
              GREYHATZ
            </div>

            <div
              className="
              mt-1.5
              truncate
              text-[8px]
              font-medium
              uppercase
              tracking-[0.20em]
              text-white/25
              transition-colors
              duration-200
              group-hover:text-white/35
            "
            >
              Security Intelligence
            </div>
          </div>
        </Link>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            title="Close navigation"
            className="group relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.025] text-zinc-400 outline-none transition hover:border-violet-400/20 hover:bg-violet-500/[0.06] hover:text-violet-200 active:scale-95 active:bg-violet-500/10 focus-visible:ring-1 focus-visible:ring-violet-400/60"
          >
            <X
              className="h-4 w-4 transition-transform duration-200 group-hover:rotate-90"
              strokeWidth={1.5}
            />
          </button>
        )}
      </div>
    </div>
  );
}

function FullWidthDivider({ className = "" }) {
  return (
    <div
      aria-hidden="true"
      className={cx(
        `
          relative
          z-20
          h-px
          w-full
          shrink-0
          bg-white/[0.055]
        `,
        className,
      )}
    />
  );
}

function SectionHeader({ label }) {
  return (
    <div
      className="
        mb-2
        flex
        h-5
        items-center
        px-3
      "
    >
      {}

      <span
        aria-hidden="true"
        className="
          mr-2.5
          h-px
          w-2.5
          shrink-0
          bg-violet-400/35
          transition-all
          duration-300
        "
      />

      {}

      <span
        className="
          whitespace-nowrap
          text-[8px]
          font-medium
          uppercase
          tracking-[0.27em]
          text-white/25
        "
      >
        {label}
      </span>

      {}

      <div
        aria-hidden="true"
        className="
          ml-3
          h-px
          flex-1
          bg-white/[0.025]
        "
      />
    </div>
  );
}

function NavigationIcon({ Icon, active }) {
  return (
    <span
      className={cx(
        `
          relative
          flex
          h-8
          w-8
          shrink-0
          items-center
          justify-center
          rounded-lg
          transition-all
          duration-200
          ease-out
        `,

        active
          ? `
              bg-violet-400/[0.075]
              text-violet-200/90
            `
          : `
              text-white/30
              group-hover:bg-violet-500/[0.055]
              group-hover:text-violet-200/75
            `,
      )}
    >
      {}

      <span
        aria-hidden="true"
        className={`
          pointer-events-none
          absolute
          inset-0
          rounded-lg
          border
          transition-all
          duration-200

          ${
            active
              ? "border-violet-400/[0.12]"
              : "border-transparent group-hover:border-violet-400/[0.13]"
          }
        `}
      />

      {}

      <span
        aria-hidden="true"
        className="
          pointer-events-none
          absolute
          inset-1
          rounded-md
          bg-violet-400/[0.055]
          opacity-0
          blur-sm
          transition-opacity
          duration-200
          group-hover:opacity-100
        "
      />

      <Icon
        className="
          relative
          z-10
          h-[16px]
          w-[16px]
          transition-transform
          duration-200
          ease-out
          group-hover:scale-[1.035]
        "
        strokeWidth={active ? 1.55 : 1.45}
      />
    </span>
  );
}

function ActiveRail({ active }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        `
          absolute
          left-0
          top-1/2
          h-6
          -translate-y-1/2
          rounded-r-full
          transition-all
          duration-250
          ease-out
        `,

        active
          ? `
              w-[2px]
              bg-violet-400
              shadow-[0_0_9px_rgba(139,92,246,0.6)]
            `
          : "w-0 bg-transparent",
      )}
    />
  );
}

function ActiveDot({ active }) {
  if (!active) {
    return null;
  }

  return (
    <span
      aria-hidden="true"
      className="
        relative
        ml-auto
        flex
        h-2
        w-2
        shrink-0
        items-center
        justify-center
      "
    >
      <span
        className="
          absolute
          h-2
          w-2
          rounded-full
          bg-cyan-300/15
          blur-[3px]
        "
      />

      <span
        className="
          relative
          h-1
          w-1
          rounded-full
          bg-cyan-300
          shadow-[0_0_7px_rgba(0,220,255,0.8)]
        "
      />
    </span>
  );
}

function NavigationHoverSweep() {
  return (
    <span
      aria-hidden="true"
      className="
        pointer-events-none
        absolute
        inset-0
        overflow-hidden
        rounded-lg
      "
    >
      <span
        className="
          absolute
          -left-24
          top-0
          h-full
          w-20
          -skew-x-12
          bg-gradient-to-r
          from-transparent
          via-violet-300/[0.075]
          to-transparent
          opacity-0
          transition-all
          duration-500
          ease-out
          group-hover:left-[115%]
          group-hover:opacity-100
        "
      />
    </span>
  );
}

function NavigationLink({ item, active, onNavigate }) {
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      title={item.description}
      className={cx(
        `
          group
          relative
          flex
          h-10
          items-center
          gap-3
          overflow-hidden
          rounded-lg
          border
          px-3
          outline-none
          transition-all
          duration-200
          ease-out
          focus-visible:ring-1
          focus-visible:ring-violet-400/50
        `,

        active
          ? `
              border-violet-400/[0.10]
              bg-violet-500/[0.055]
              shadow-[inset_0_0_22px_rgba(139,92,246,0.018)]
            `
          : `
              border-transparent
              bg-transparent
              hover:border-violet-400/[0.13]
              hover:bg-violet-500/[0.045]
              hover:shadow-[inset_0_0_24px_rgba(139,92,246,0.035)]
            `,
      )}
    >
      {}

      <ActiveRail active={active} />

      {}

      <NavigationHoverSweep />

      {}

      <NavigationIcon Icon={Icon} active={active} />

      {}

      <span
        className={cx(
          `
            relative
            z-10
            truncate
            text-[11px]
            font-medium
            tracking-[0.01em]
            transition-colors
            duration-200
          `,

          active
            ? "text-white/85"
            : "text-white/35 group-hover:text-violet-100/80",
        )}
      >
        {item.name}
      </span>

      {}

      <ActiveDot active={active} />

      {}

      {!active && (
        <ChevronRight
          aria-hidden="true"
          className="
            relative
            z-10
            ml-auto
            h-3
            w-3
            shrink-0
            -translate-x-1
            text-white/0
            transition-all
            duration-200
            group-hover:translate-x-0
            group-hover:text-violet-300/55
          "
          strokeWidth={1.5}
        />
      )}
    </Link>
  );
}

function NavigationLinks({ onNavigate, mobile = false }) {
  const pathname = usePathname();

  const activePath = useMemo(() => pathname || "", [pathname]);

  const isActive = useCallback(
    (href) => {
      if (href === "/dashboard") {
        return activePath === "/dashboard";
      }

      return activePath === href || activePath.startsWith(`${href}/`);
    },
    [activePath],
  );

  return (
    <nav
      id="mobile-primary-navigation"
      aria-label="Primary navigation"
      className={cx(
        `
          relative
          z-10
          min-h-0
          flex-1
          overflow-y-auto
          overflow-x-hidden
          py-6
          scrollbar-thin
          scrollbar-track-transparent
          scrollbar-thumb-white/[0.06]
        `,
        !mobile && "px-3",
      )}
    >
      <div className={cx("space-y-7", mobile && "px-3")}>
        {navigation.map((section) => (
          <section key={section.id} aria-labelledby={`section-${section.id}`}>
            <div id={`section-${section.id}`}>
              <SectionHeader label={section.label} />
            </div>

            <div className="space-y-1">
              {section.items.map((item) => (
                <NavigationLink
                  key={item.id}
                  item={item}
                  active={isActive(item.href)}
                  onNavigate={onNavigate}
                />
              ))}
            </div>
          </section>
        ))}
      </div>

      {mobile && (
        <div className="mt-7">
          <ScoutCard />
        </div>
      )}
    </nav>
  );
}

function ScoutCard() {
  return (
    <div className="relative z-10 shrink-0 px-3 pb-4">
      <Link
        href="/ask"
        className="
          group
          relative
          flex
          min-h-[58px]
          items-center
          gap-3
          overflow-hidden
          rounded-xl
          border
          border-violet-400/[0.09]
          bg-violet-500/[0.018]
          px-3
          py-2.5
          outline-none
          transition-all
          duration-300
          ease-out
          hover:border-violet-400/[0.16]
          hover:bg-violet-500/[0.032]
          hover:shadow-[0_8px_30px_rgba(0,0,0,0.18)]
          focus-visible:ring-1
          focus-visible:ring-violet-400/50
        "
      >
        {}

        <div
          aria-hidden="true"
          className="
            pointer-events-none
            absolute
            -right-8
            -top-8
            h-20
            w-20
            rounded-full
            bg-violet-500/[0.035]
            blur-2xl
            transition-all
            duration-500
            group-hover:bg-violet-500/[0.07]
          "
        />

        {}

        <div
          aria-hidden="true"
          className="
            pointer-events-none
            absolute
            left-0
            top-0
            h-px
            w-0
            bg-gradient-to-r
            from-violet-400/60
            via-cyan-300/40
            to-transparent
            transition-all
            duration-500
            group-hover:w-full
          "
        />

        {}

        <div
          className="
            relative
            flex
            h-9
            w-9
            shrink-0
            items-center
            justify-center
            rounded-lg
            border
            border-violet-400/[0.10]
            bg-black/20
            transition-all
            duration-300
            group-hover:border-violet-400/[0.18]
            group-hover:bg-violet-500/[0.025]
          "
        >
          <GreyHatZLogo
            size="xs"
            className="
              transition-transform
              duration-300
              group-hover:scale-[1.04]
            "
          />
        </div>

        {}

        <div className="relative z-10 min-w-0 flex-1">
          <div
            className="
              truncate
              text-[9px]
              font-semibold
              uppercase
              tracking-[0.16em]
              text-white/65
              transition-colors
              duration-200
              group-hover:text-white/80
            "
          >
            Grey Hat Scout
          </div>

          <div
            className="
              mt-1
              flex
              items-center
              gap-1.5
            "
          >
            <span
              aria-hidden="true"
              className="
                h-1.5
                w-1.5
                shrink-0
                rounded-full
                bg-emerald-400/75
                shadow-[0_0_7px_rgba(52,211,153,0.4)]
              "
            />

            <span
              className="
                truncate
                text-[7px]
                font-medium
                uppercase
                tracking-[0.15em]
                text-white/20
                transition-colors
                duration-200
                group-hover:text-white/30
              "
            >
              AI Security Engine
            </span>
          </div>
        </div>

        {}

        <ArrowRight
          aria-hidden="true"
          className="
            relative
            z-10
            h-3
            w-3
            shrink-0
            -translate-x-0.5
            text-white/15
            transition-all
            duration-300
            group-hover:translate-x-0
            group-hover:text-violet-300/70
          "
          strokeWidth={1.4}
        />
      </Link>
    </div>
  );
}

function SidebarFooter() {
  return (
    <div className="relative z-10 shrink-0 pb-[env(safe-area-inset-bottom)]">
      {}

      <FullWidthDivider />

      {}

      <div
        className="
          flex
          items-center
          justify-between
          px-5
          py-3
        "
      >
        <div
          className="
            flex
            min-w-0
            items-center
            gap-2
          "
        >
          <span
            aria-hidden="true"
            className="
              h-1
              w-1
              shrink-0
              rounded-full
              bg-violet-400/45
            "
          />

          <span
            className="
              truncate
              font-mono
              text-[7px]
              uppercase
              tracking-[0.18em]
              text-white/15
            "
          >
            GREYHATZ // CORE
          </span>
        </div>

        <span
          className="
            font-mono
            text-[7px]
            tracking-[0.08em]
            text-white/10
          "
        >
          v1.0
        </span>
      </div>
    </div>
  );
}

function SidebarBackground() {
  return (
    <>
      {}

      <div
        aria-hidden="true"
        className="
          pointer-events-none
          absolute
          inset-0
          z-0
        "
        style={{
          backgroundImage: `
            linear-gradient(
              to right,
              rgba(120, 135, 165, 0.052) 1px,
              transparent 1px
            ),
            linear-gradient(
              to bottom,
              rgba(120, 135, 165, 0.052) 1px,
              transparent 1px
            )
          `,
          backgroundSize: `${GRID_SIZE}px ${GRID_SIZE}px`,
        }}
      />

      {}

      <div
        aria-hidden="true"
        className="
          pointer-events-none
          absolute
          inset-0
          z-0
          bg-gradient-to-b
          from-transparent
          via-transparent
          to-[#020306]/35
        "
      />

      {}

      <div
        aria-hidden="true"
        className="
          pointer-events-none
          absolute
          -left-24
          -top-28
          z-0
          h-72
          w-72
          rounded-full
          bg-violet-500/[0.018]
          blur-[80px]
        "
      />

      {}

      <div
        aria-hidden="true"
        className="
          pointer-events-none
          absolute
          -bottom-32
          -left-16
          z-0
          h-64
          w-64
          rounded-full
          bg-cyan-400/[0.012]
          blur-[90px]
        "
      />

      {}

      <div
        aria-hidden="true"
        className="
          pointer-events-none
          absolute
          right-0
          top-0
          z-30
          h-full
          w-px
          bg-white/[0.055]
        "
      />

      {}

      <div
        aria-hidden="true"
        className="
          pointer-events-none
          absolute
          right-0
          top-0
          z-20
          h-full
          w-px
          bg-gradient-to-b
          from-violet-400/[0.08]
          via-transparent
          to-cyan-300/[0.04]
        "
      />
    </>
  );
}

function SidebarContents({ mobile = false, onNavigate, onClose }) {
  return (
    <div
      className="
        relative
        flex
        h-full
        flex-col
        overflow-hidden
        bg-[#020306]
      "
    >
      {}

      <SidebarBackground />

      {}

      <div className="relative z-10 flex h-full min-h-0 flex-col">
        {}

        {}

        <BrandHeader onClose={mobile ? onClose : undefined} />

        {}

        <FullWidthDivider />

        {}

        <NavigationLinks onNavigate={onNavigate} mobile={mobile} />

        {}

        {!mobile && <ScoutCard />}

        {}

        <SidebarFooter />
      </div>
    </div>
  );
}

export default function Sidebar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarRef = useRef(null);

  const lockBody = useCallback(() => {
    if (typeof document === "undefined") {
      return;
    }

    document.body.style.overflow = "hidden";
  }, []);

  const unlockBody = useCallback(() => {
    if (typeof document === "undefined") {
      return;
    }

    document.body.style.overflow = "";
  }, []);

  const openMobileSidebar = useCallback(() => {
    setMobileOpen(true);

    lockBody();
  }, [lockBody]);

  const closeMobileSidebar = useCallback(
    (fromCloseButton = false) => {
      setMobileOpen(false);

      unlockBody();

      if (typeof window !== "undefined") {
        if (fromCloseButton) {
          window.dispatchEvent(
            new CustomEvent("scout:sidebar-closed-by-button"),
          );
        } else {
          window.dispatchEvent(new CustomEvent("scout:close-mobile-sidebar"));
        }
      }
    },
    [unlockBody],
  );

  const handleNavigate = useCallback(() => {
    closeMobileSidebar(false);
  }, [closeMobileSidebar]);

  const handleMobileClose = useCallback(() => {
    closeMobileSidebar(true);
  }, [closeMobileSidebar]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return undefined;
    }

    const handleOpen = () => {
      openMobileSidebar();
    };

    const handleClose = () => {
      closeMobileSidebar(false);
    };

    window.addEventListener("scout:open-mobile-sidebar", handleOpen);

    window.addEventListener("scout:close-mobile-sidebar", handleClose);

    return () => {
      window.removeEventListener("scout:open-mobile-sidebar", handleOpen);

      window.removeEventListener("scout:close-mobile-sidebar", handleClose);
    };
  }, [closeMobileSidebar, openMobileSidebar]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key !== "Escape") {
        return;
      }

      if (!mobileOpen) {
        return;
      }

      closeMobileSidebar(false);
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen, closeMobileSidebar]);

  useEffect(() => {
    return () => {
      unlockBody();
    };
  }, [unlockBody]);

  const handleBackdropClick = useCallback(() => {
    closeMobileSidebar(false);
  }, [closeMobileSidebar]);

  return (
    <>
      {}

      <aside
        ref={sidebarRef}
        className="
          fixed
          inset-y-0
          left-0
          z-[60]
          hidden
          w-64
          lg:block
        "
        style={{
          width: `${SIDEBAR_WIDTH}px`,
        }}
      >
        <SidebarContents onNavigate={handleNavigate} />
      </aside>

      {}

      <div
        aria-hidden="true"
        onClick={handleBackdropClick}
        className={cx(
          `
            fixed
            inset-0
            z-[80]
            bg-black/70
            backdrop-blur-[2px]
            transition-opacity
            duration-300
            lg:hidden
          `,

          mobileOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0",
        )}
      />

      {}

      <aside
        aria-hidden={!mobileOpen}
        className={cx(
          `
            fixed
            top-0
            left-0
            bottom-auto
            z-[90]
            w-[min(82vw,280px)]
            h-screen
            overflow-hidden
            shadow-[20px_0_60px_rgba(0,0,0,0.35)]
            transition-transform
            duration-300
            ease-out
            lg:hidden
          `,

          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
        style={{
          maxWidth: `${MOBILE_MAX_WIDTH}px`,
          height: "100dvh",
        }}
      >
        <SidebarContents
          mobile
          onNavigate={handleNavigate}
          onClose={handleMobileClose}
        />
      </aside>
    </>
  );
}
