"use client";

import React, { useState } from "react";
import Link from "next/link";

const STRIDE_LOGO_URL =
  "https://www.image2url.com/r2/default/images/1797866749924-3fac2003-f19b-4fb4-bbb7-11cb3458ed14.png";

export function StrideLogo({ collapsed = false }: { collapsed?: boolean }) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <Link href="/" className="flex items-center gap-2.5 min-w-0">
      {!imgFailed ? (
        <img
          src={STRIDE_LOGO_URL}
          alt="STRIDE logo"
          onError={() => setImgFailed(true)}
          className={
            collapsed
              ? "h-8 w-8 rounded-lg object-contain shrink-0"
              : "h-9 w-auto max-w-[148px] rounded-lg object-contain shrink-0"
          }
        />
      ) : (
        <div className="w-8 h-8 rounded-lg bg-[#E5252A] text-white flex items-center justify-center font-black text-xs shrink-0 shadow-[0_0_16px_rgba(229,37,42,0.45)]">
          S
        </div>
      )}
    </Link>
  );
}

export default StrideLogo;
