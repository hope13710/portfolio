import Link from "next/link";

import { Controls } from "@/components/Controls";

/**
 * The fixed header shared by the portfolio and the writings pages.
 * `brandHref` is where the name links to; `writings` shows the Writings link (only once there are posts).
 */
export function SiteHeader({ brandHref, writings }: { brandHref: string; writings: boolean }) {
  return (
    <header className="site-header">
      <Link className="brand" href={brandHref}>
        JUYEONG KANG
      </Link>
      <div className="header-end">
        {writings && (
          <Link className="header-link" href="/writings/">
            Writings
          </Link>
        )}
        <Controls />
      </div>
    </header>
  );
}
