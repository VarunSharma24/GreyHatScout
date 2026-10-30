"use client";

import Image from "next/image";
import logoImage from "@/app/favicon.png";

export default function GreyHatZLogo({
  size = "md",
  showWordmark = false,
  showTagline = false,
  className = "",
}) {
  const sizes = {
    xs: 28,
    sm: 36,
    md: 48,
    lg: 64,
    xl: 96,
    "2xl": 128,
  };

  const logoSize = sizes[size] ?? sizes.md;

  return (
    <div
      className={`inline-flex items-center gap-3 ${className}`}
      aria-label="GreyHatZ"
    >
      {}
      <div
        className="relative shrink-0"
        style={{
          width: logoSize,
          height: logoSize,
        }}
      >
        {}
        <div
          className="pointer-events-none absolute inset-[-18%] rounded-full blur-xl"
          style={{
            background:
              "radial-gradient(circle, rgba(0,220,255,0.16) 0%, rgba(139,92,246,0.10) 42%, transparent 72%)",
          }}
        />

        <Image
          src={logoImage}
          alt="GreyHatZ"
          width={logoSize}
          height={logoSize}
          sizes={`${logoSize}px`}
          className="relative z-10 block h-full w-full object-contain"
          draggable="false"
          priority={size === "lg" || size === "xl" || size === "2xl"}
        />
      </div>

      {showWordmark && (
        <div className="min-w-0 leading-none">
          <div className="whitespace-nowrap text-sm font-black tracking-[0.18em] text-white">
            GREY<span className="text-[#8B5CF6]">HAT</span>Z
          </div>

          {showTagline && (
            <div className="mt-1 whitespace-nowrap text-[8px] font-medium tracking-[0.24em] text-cyan-300/60">
              SECURITY INTELLIGENCE
            </div>
          )}
        </div>
      )}
    </div>
  );
}
