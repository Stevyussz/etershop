import { useEffect, useState } from "react";

/**
 * True only after the first client render. Use it before showing values that come from
 * localStorage (cart, wishlist) so server and client HTML match during hydration.
 */
export function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}
