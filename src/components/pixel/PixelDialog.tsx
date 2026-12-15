"use client";

import { useEffect, useRef } from "react";

/**
 * Accessible modal shell: role="dialog", Escape to close, focus moves in and is trapped,
 * focus returns to the opener on close, page scroll is locked.
 */
export function PixelDialog({
  open,
  onClose,
  labelledBy,
  children,
  className = "",
  closeOnEscape = true,
  align = "center",
}: {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  children: React.ReactNode;
  className?: string;
  closeOnEscape?: boolean;
  align?: "center" | "bottom";
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Keep the latest callbacks without re-running the focus effect on every render
  const onCloseRef = useRef(onClose);
  const escRef = useRef(closeOnEscape);
  useEffect(() => {
    onCloseRef.current = onClose;
    escRef.current = closeOnEscape;
  });

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const node = ref.current;
    const focusables = () =>
      Array.from(
        node?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])') ?? []
      );
    (focusables()[0] ?? node)?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && escRef.current) {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const list = focusables();
      if (list.length === 0) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      opener?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 z-[150] flex justify-center bg-[#0F172A]/65 backdrop-blur-[2px] p-0 sm:p-4 ${
        align === "bottom" ? "items-end sm:items-center" : "items-center p-4"
      }`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && closeOnEscape) onClose();
      }}
    >
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={labelledBy} tabIndex={-1} className={`px-pop ${className}`}>
        {children}
      </div>
    </div>
  );
}
