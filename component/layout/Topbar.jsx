"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bot, Menu, Settings } from "lucide-react";

import GreyHatZLogo from "@/component/brand/GreyHatZLogo";

export default function Topbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleOpen = () => {
      setMobileOpen(true);
    };

    const handleClose = () => {
      setMobileOpen(false);
    };

    window.addEventListener("scout:open-mobile-sidebar", handleOpen);

    window.addEventListener("scout:close-mobile-sidebar", handleClose);

    return () => {
      window.removeEventListener("scout:open-mobile-sidebar", handleOpen);

      window.removeEventListener("scout:close-mobile-sidebar", handleClose);
    };
  }, []);

  const closeNavigation = () => {
    setMobileOpen(false);

    window.dispatchEvent(new CustomEvent("scout:close-mobile-sidebar"));
  };

  const openMobileNavigation = () => {
    setMobileOpen(true);

    window.dispatchEvent(new CustomEvent("scout:open-mobile-sidebar"));
  };

  return (
    <header
      className="
        fixed
        left-0
        right-0
        top-0
        z-[70]
        h-16
        border-b
        border-white/[0.035]
        bg-[#020204]/50
        backdrop-blur-2xl
        lg:left-64
      "
    >
      {}

      <div
        aria-hidden="true"
        className="
          pointer-events-none
          absolute
          inset-0
          opacity-50
        "
      >
        {}

        <div
          className="
            absolute
            inset-0
            opacity-[0.035]
            [background-image:linear-gradient(rgba(139,92,246,0.10)_1px,transparent_1px),linear-gradient(90deg,rgba(139,92,246,0.055)_1px,transparent_1px)]
            [background-size:32px_32px]
          "
        />

        {}

        <div
          className="
            absolute
            -right-32
            -top-40
            h-72
            w-72
            rounded-full
            bg-violet-600/[0.025]
            blur-3xl
          "
        />

        {}

        <div
          className="
            absolute
            -bottom-40
            -left-32
            h-64
            w-64
            rounded-full
            bg-cyan-500/[0.01]
            blur-3xl
          "
        />
      </div>

      {}

      <div
        aria-hidden="true"
        className="
          pointer-events-none
          absolute
          left-0
          right-0
          top-0
          h-px
          bg-gradient-to-r
          from-transparent
          via-violet-400/[0.10]
          to-transparent
        "
      />

      {}

      <div
        className="
          relative
          flex
          max-[320px]:px-2
          h-full
          items-center
          justify-between
          px-4
          sm:px-6
        "
      >
        {}

        <div
          className="
            flex
            min-w-0
            flex-1
            items-center
            lg:hidden
          "
        >
          <Link
            href="/dashboard"
            onClick={closeNavigation}
            aria-label="Grey Hat Scout dashboard"
            title="Grey Hat Scout dashboard"
            className="
              group
              inline-flex
              min-w-0
              max-w-full
              items-center
              gap-2
              rounded-xl
              border
              border-white/[0.045]
              bg-white/[0.008]
              px-2
              py-1
              opacity-100
              transition-all
              duration-200
              hover:border-violet-400/[0.13]
              hover:bg-violet-500/[0.045]
              hover:shadow-[inset_0_0_20px_rgba(139,92,246,0.035)]
              focus-visible:outline-none
              focus-visible:ring-1
              focus-visible:ring-violet-400/50
              max-[320px]:gap-1
            "
          >
            <GreyHatZLogo
              size="xs"
              className="
                shrink-0
                opacity-100
                transition-transform
                duration-200
                group-hover:scale-[1.04]
              "
            />
            <span className="min-w-0 leading-tight">
              <span className="block whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.16em] text-white/85 max-[320px]:text-[9px] max-[320px]:tracking-[0.12em]">
                GREY HAT SCOUT
              </span>
              <span className="mt-0.5 block whitespace-nowrap text-[7px] font-medium uppercase tracking-[0.13em] text-cyan-300/60 max-[320px]:text-[6px] max-[320px]:tracking-[0.12em]">
                YOUR AI SECURITY ENGINEER
              </span>
            </span>
          </Link>
        </div>

        {}

        <div
          className="
            hidden
            items-center
            lg:flex
          "
        >
          <Link
            href="/dashboard"
            onClick={closeNavigation}
            aria-label="Grey Hat Scout dashboard"
            className="
              group
              relative
              flex
              min-w-[190px]
              flex-col
              justify-center
              rounded-xl
              border
              border-transparent
              px-3
              py-1.5
              outline-none
              transition-all
              duration-200
              hover:border-violet-400/[0.10]
              hover:bg-violet-500/[0.035]
              hover:shadow-[inset_0_0_24px_rgba(139,92,246,0.025)]
              focus-visible:ring-1
              focus-visible:ring-violet-400/50
            "
          >
            {}

            <span
              aria-hidden="true"
              className="
                pointer-events-none
                absolute
                inset-0
                rounded-xl
                bg-violet-500/[0.025]
                opacity-0
                blur-sm
                transition-opacity
                duration-200
                group-hover:opacity-100
              "
            />

            {}

            <span
              aria-hidden="true"
              className="
                pointer-events-none
                absolute
                inset-0
                overflow-hidden
                rounded-xl
              "
            >
              <span
                className="
                  absolute
                  -left-20
                  top-0
                  h-full
                  w-16
                  -skew-x-12
                  bg-gradient-to-r
                  from-transparent
                  via-violet-300/[0.07]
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

            {}

            <span
              className="
                relative
                z-10
                text-[10px]
                font-semibold
                uppercase
                tracking-[0.19em]
                text-white/65
                transition-colors
                duration-200
                group-hover:text-violet-100/90
              "
            >
              Grey Hat Scout
            </span>

            {}

            <span
              className="
                relative
                z-10
                mt-0.5
                text-[7px]
                font-medium
                uppercase
                tracking-[0.16em]
                text-white/20
                transition-colors
                duration-200
                group-hover:text-violet-200/45
              "
            >
              Your AI Security Engineer
            </span>
          </Link>
        </div>

        {}

        <div
          className="
            ml-auto
            hidden
            items-center
            gap-3
            lg:flex
          "
        >
          {}

          <Link
            href="/ask"
            onClick={closeNavigation}
            className="
              group
              relative
              inline-flex
              h-10
              items-center
              gap-2.5
              overflow-hidden
              rounded-xl
              border
              border-white/[0.045]
              bg-white/[0.008]
              px-4
              opacity-100
              text-white/40
              outline-none
              transition-all
              duration-200
              hover:border-violet-400/[0.13]
              hover:bg-violet-500/[0.045]
              hover:text-violet-100/90
              hover:shadow-[inset_0_0_24px_rgba(139,92,246,0.035)]
              focus-visible:ring-1
              focus-visible:ring-violet-400/50
            "
          >
            {}

            <span
              aria-hidden="true"
              className="
                pointer-events-none
                absolute
                inset-0
                overflow-hidden
                rounded-xl
              "
            >
              <span
                className="
                  absolute
                  -left-20
                  top-0
                  h-full
                  w-16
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

            <Bot
              className="
                relative
                z-10
                h-[15px]
                w-[15px]
                text-violet-300/55
                opacity-100
                transition-all
                duration-200
                group-hover:scale-[1.035]
                group-hover:text-violet-200
              "
              strokeWidth={1.55}
            />

            <span
              className="
                relative
                z-10
                text-[9px]
                font-medium
                uppercase
                tracking-[0.2em]
              "
            >
              Scout
            </span>
          </Link>

          {}

          <Link
            href="/settings"
            onClick={closeNavigation}
            aria-label="Settings"
            title="Settings"
            className="
              group
              relative
              inline-flex
              h-10
              items-center
              gap-2.5
              overflow-hidden
              rounded-xl
              border
              border-white/[0.045]
              bg-white/[0.008]
              px-4
              opacity-100
              text-white/35
              outline-none
              transition-all
              duration-200
              hover:border-violet-400/[0.13]
              hover:bg-violet-500/[0.045]
              hover:text-violet-100/85
              hover:shadow-[inset_0_0_24px_rgba(139,92,246,0.035)]
              focus-visible:ring-1
              focus-visible:ring-violet-400/50
            "
          >
            {}

            <span
              aria-hidden="true"
              className="
                pointer-events-none
                absolute
                inset-0
                overflow-hidden
                rounded-xl
              "
            >
              <span
                className="
                  absolute
                  -left-20
                  top-0
                  h-full
                  w-16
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

            <Settings
              className="
                relative
                z-10
                h-[15px]
                w-[15px]
                text-white/35
                transition-all
                duration-200
                group-hover:rotate-12
                group-hover:text-violet-200/80
              "
              strokeWidth={1.5}
            />

            <span
              className="
                relative
                z-10
                text-[9px]
                font-medium
                uppercase
                tracking-[0.2em]
              "
            >
              Settings
            </span>
          </Link>
        </div>

        {}

        <div
          className="
            ml-auto
            shrink-0
            flex
            items-center
            gap-2
            lg:hidden
          "
        >
          {}

          <Link
            href="/settings"
            onClick={closeNavigation}
            aria-label="Settings"
            title="Settings"
            className="
              group
              relative
              inline-flex
              h-9
              w-9
              items-center
              justify-center
              overflow-hidden
              rounded-xl
              border
              border-white/[0.045]
              bg-white/[0.008]
              opacity-100
              text-white/35
              outline-none
              transition-all
              duration-200
              hover:border-violet-400/[0.13]
              hover:bg-violet-500/[0.045]
              hover:text-violet-100
              hover:shadow-[inset_0_0_20px_rgba(139,92,246,0.035)]
              focus-visible:ring-1
              focus-visible:ring-violet-400/50
            "
          >
            <span
              aria-hidden="true"
              className="
                pointer-events-none
                absolute
                inset-0
                overflow-hidden
                rounded-xl
              "
            >
              <span
                className="
                  absolute
                  -left-16
                  top-0
                  h-full
                  w-12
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

            <Settings
              className="
                relative
                z-10
                h-[16px]
                w-[16px]
                opacity-100
                transition-all
                duration-200
                group-hover:rotate-12
              "
              strokeWidth={1.5}
            />
          </Link>

          {}

          <button
            type="button"
            onClick={openMobileNavigation}
            aria-label="Open navigation"
            aria-expanded={mobileOpen}
            aria-controls="mobile-primary-navigation"
            className="
              group
              relative
              inline-flex
              h-9
              w-9
              items-center
              justify-center
              overflow-hidden
              rounded-xl
              border
              border-white/[0.045]
              bg-white/[0.008]
              opacity-100
              text-white/35
              outline-none
              transition-all
              duration-200
              hover:border-violet-400/[0.13]
              hover:bg-violet-500/[0.045]
              hover:text-violet-100
              hover:shadow-[inset_0_0_20px_rgba(139,92,246,0.035)]
              active:scale-95
              focus-visible:ring-1
              focus-visible:ring-violet-400/50
            "
          >
            <span
              aria-hidden="true"
              className="
                pointer-events-none
                absolute
                inset-0
                overflow-hidden
                rounded-xl
              "
            >
              <span
                className="
                  absolute
                  -left-16
                  top-0
                  h-full
                  w-12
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

            <Menu
              className="
                relative
                z-10
                h-[17px]
                w-[17px]
                opacity-100
                transition-transform
                duration-200
                group-hover:scale-[1.04]
              "
              strokeWidth={1.5}
            />
          </button>
        </div>
      </div>
    </header>
  );
}
