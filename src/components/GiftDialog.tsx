"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, Gift, Heart, MailOpen, Share2, X } from "lucide-react";
import { GIFT_CONFIG, type GiftBoxMessage } from "@/config/gift";

export type ActiveDialogPayload =
  | { kind: "card" }
  | { kind: "gift"; gift: GiftBoxMessage; openedCount: number; totalGifts: number };

interface GiftDialogProps {
  payload: ActiveDialogPayload | null;
  recipientName: string;
  recipientNativeName?: string;
  senderName: string;
  onClose: () => void;
}

let cachedCanTransitionDisplay: boolean | undefined;

function canTransitionDisplay(): boolean {
  if (cachedCanTransitionDisplay !== undefined) return cachedCanTransitionDisplay;
  if (
    typeof window === "undefined" ||
    !window.CSS?.supports?.("transition-behavior", "allow-discrete") ||
    !document.body
  ) {
    return false;
  }
  const probe = document.createElement("div");
  probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
  document.body.appendChild(probe);
  window.getComputedStyle(probe).display;
  probe.style.display = "none";
  cachedCanTransitionDisplay = window.getComputedStyle(probe).display === "block";
  probe.remove();
  return cachedCanTransitionDisplay;
}

function supportsTopLayerExit(): boolean {
  return Boolean(window.CSS?.supports?.("overlay", "auto")) && canTransitionDisplay();
}

async function closeTopLayerDialog(dialog: HTMLDialogElement) {
  if (!dialog.open) return;
  if (!supportsTopLayerExit()) {
    dialog.setAttribute("data-closing", "");
    const animations = dialog.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((r) => window.setTimeout(r, 450)),
      ]);
    }
    if (!dialog.hasAttribute("data-closing")) return;
    dialog.removeAttribute("data-closing");
  }
  if (dialog.open) {
    dialog.close();
  }
}

export function GiftDialog({
  payload,
  recipientName,
  recipientNativeName,
  senderName,
  onClose,
}: GiftDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (payload) {
      dialog.removeAttribute("data-closing");
      if (!dialog.open) {
        dialog.showModal();
      }
      setCopiedLink(false);
    } else if (dialog.open) {
      void closeTopLayerDialog(dialog);
    }
  }, [payload]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      dialog.removeAttribute("data-closing");
      onClose();
    };

    const handleCancel = (event: Event) => {
      if (!supportsTopLayerExit()) {
        event.preventDefault();
        void closeTopLayerDialog(dialog);
      }
    };

    dialog.addEventListener("close", handleClose);
    dialog.addEventListener("cancel", handleCancel);

    // Fallback light-dismiss for browsers without <dialog closedby="any"> support (e.g. Safari)
    let cleanupFallback: (() => void) | undefined;
    if (typeof HTMLDialogElement !== "undefined" && !("closedBy" in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      const onPointerDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onPointerUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) {
          void closeTopLayerDialog(dialog);
        }
        pressedOutside = false;
      };
      dialog.addEventListener("pointerdown", onPointerDown);
      dialog.addEventListener("pointerup", onPointerUp);
      cleanupFallback = () => {
        dialog.removeEventListener("pointerdown", onPointerDown);
        dialog.removeEventListener("pointerup", onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("cancel", handleCancel);
      cleanupFallback?.();
    };
  }, [onClose]);

  const handleRequestClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      void closeTopLayerDialog(dialog);
    }
  };

  const handleCopyShareLink = async () => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    url.searchParams.set("to", recipientName);
    url.searchParams.set("from", senderName);
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      // Clipboard may be unavailable in non-secure contexts
    }
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby={titleId}
      className="festive-dialog"
    >
      {payload?.kind === "card" && (
        <div className="relative overflow-hidden p-6 sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-16 h-48 w-48 rounded-full bg-amber-300/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-20 -left-16 h-48 w-48 rounded-full bg-rose-500/25 blur-3xl"
          />

          <div className="relative flex items-start justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/35 bg-rose-500/25 px-3 py-1 text-xs font-semibold tracking-wider text-amber-100 uppercase">
              <MailOpen className="h-3.5 w-3.5 text-amber-200" aria-hidden="true" />
              {GIFT_CONFIG.mainCard.badge}
            </span>
            <button
              type="button"
              onClick={handleRequestClose}
              aria-label="Close Christmas letter"
              className="festive-btn inline-flex items-center justify-center rounded-full border border-amber-200/25 bg-white/10 text-amber-50 hover:bg-white/20"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <h1
            id={titleId}
            className="font-display relative mt-4 bg-gradient-to-r from-amber-100 via-white to-rose-200 bg-clip-text text-4xl font-semibold tracking-tight text-transparent sm:text-5xl"
          >
            {GIFT_CONFIG.mainCard.title}, {recipientName}
            {recipientNativeName && (
              <span
                lang="zh-Hant"
                className="ml-2.5 inline-block align-middle text-2xl font-medium text-amber-200/95 sm:text-3xl"
              >
                {recipientNativeName}
              </span>
            )}
          </h1>

          <div className="relative mt-5 space-y-3.5 text-sm leading-relaxed text-rose-50/90 sm:text-[15px]">
            {GIFT_CONFIG.mainCard.paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>

          <div className="relative mt-6 border-t border-amber-200/20 pt-4">
            <p className="text-xs tracking-wide text-rose-200/90">{GIFT_CONFIG.mainCard.signOff}</p>
            <p className="font-display mt-0.5 text-2xl font-semibold text-amber-200">{senderName}</p>
          </div>

          <div className="relative mt-6 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="festive-btn inline-flex items-center gap-2 rounded-full border border-amber-200/30 bg-amber-300/15 px-4 py-2 text-xs font-medium text-amber-100 hover:bg-amber-300/25"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                  Link copied!
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy gift link
                </>
              )}
            </button>

            <button
              type="button"
              autoFocus
              onClick={handleRequestClose}
              className="festive-btn inline-flex items-center gap-2 rounded-full border border-amber-200/45 bg-gradient-to-r from-rose-600/80 to-red-500/80 px-5 py-2 text-sm font-semibold text-white hover:from-rose-500 hover:to-red-500"
            >
              <Heart className="h-4 w-4 text-amber-200" aria-hidden="true" />
              Back to Wonderland
            </button>
          </div>
        </div>
      )}

      {payload?.kind === "gift" && (
        <div className="relative overflow-hidden p-6 sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-12 h-44 w-44 rounded-full blur-3xl"
            style={{ backgroundColor: `${payload.gift.boxColor}55` }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 -left-12 h-44 w-44 rounded-full blur-3xl"
            style={{ backgroundColor: `${payload.gift.ribbonColor}40` }}
          />

          <div className="relative flex items-start justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/30 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wider text-amber-100 uppercase">
              <Gift className="h-3.5 w-3.5 text-amber-200" aria-hidden="true" />
              {payload.gift.badge}
            </span>
            <button
              type="button"
              onClick={handleRequestClose}
              aria-label="Close gift message"
              className="festive-btn inline-flex items-center justify-center rounded-full border border-amber-200/25 bg-white/10 text-amber-50 hover:bg-white/20"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <h1
            id={titleId}
            className="font-display relative mt-4 text-3xl font-semibold tracking-tight text-amber-50 sm:text-4xl"
          >
            {payload.gift.title}
          </h1>

          <p className="relative mt-4 whitespace-pre-line text-sm leading-relaxed text-rose-50/90 sm:text-[15px]">
            {payload.gift.message}
          </p>

          <p className="relative mt-5 rounded-2xl border border-amber-200/15 bg-black/20 px-4 py-2.5 text-xs text-amber-100/90">
            {payload.gift.footer}
          </p>

          <div className="relative mt-6 flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-rose-200/90">
              {payload.openedCount} of {payload.totalGifts} gifts unwrapped
            </span>
            <button
              type="button"
              autoFocus
              onClick={handleRequestClose}
              className="festive-btn inline-flex items-center gap-2 rounded-full border border-amber-200/45 bg-gradient-to-r from-rose-600/80 to-red-500/80 px-5 py-2 text-sm font-semibold text-white hover:from-rose-500 hover:to-red-500"
            >
              Keep Exploring
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
