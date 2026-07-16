"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Maximize2,
  RotateCcw,
  X,
} from "lucide-react";

type Props = {
  qrUrl: string;
  methodName: string;
  instructions?: string | null;
  accountName?: string | null;
  accountNumber?: string | null;
};

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export function QrPreview(props: Props) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Enlarge payment QR code"
        className="group relative inline-block rounded-2xl border border-coffee/10 bg-white p-2 shadow-soft transition-transform hover:-translate-y-0.5 hover:shadow-lift focus:outline-none focus:ring-2 focus:ring-gold/60"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={props.qrUrl}
          alt="Payment QR code"
          className="h-52 w-52 object-contain"
          style={{ imageRendering: "pixelated" }}
        />
        <span className="pointer-events-none absolute inset-x-2 bottom-2 mx-auto flex items-center justify-center gap-1 rounded-full bg-espresso/85 px-3 py-1 text-[11px] font-medium text-ivory opacity-90">
          <Maximize2 size={12} /> Tap to enlarge
        </span>
      </button>

      {open && <QrModal {...props} onClose={() => setOpen(false)} />}
    </>
  );
}

function QrModal({
  qrUrl,
  methodName,
  instructions,
  accountName,
  accountNumber,
  onClose,
}: Props & { onClose: () => void }) {
  const modalRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const scaleRef = useRef(1);
  const txRef = useRef(0);
  const tyRef = useRef(0);
  const pointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinch = useRef<{ dist: number; mid: { x: number; y: number } } | null>(null);

  const [zoomed, setZoomed] = useState(false);
  const [copied, setCopied] = useState(false);

  const apply = useCallback(() => {
    if (imgRef.current) {
      imgRef.current.style.transform = `translate(${txRef.current}px, ${tyRef.current}px) scale(${scaleRef.current})`;
    }
    setZoomed(scaleRef.current > 1.01);
  }, []);

  const setScale = useCallback(
    (next: number) => {
      scaleRef.current = clamp(next, 1, 6);
      if (scaleRef.current === 1) {
        txRef.current = 0;
        tyRef.current = 0;
      }
      apply();
    },
    [apply],
  );

  const reset = useCallback(() => {
    scaleRef.current = 1;
    txRef.current = 0;
    tyRef.current = 0;
    apply();
  }, [apply]);

  // Escape to close + focus trap + scroll lock.
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const focusables = modalRef.current?.querySelectorAll<HTMLElement>(
        'button, a[href], [tabindex]:not([tabindex="-1"])',
      );
      if (!focusables || focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  // Wheel zoom (non-passive so we can prevent page scroll).
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      setScale(scaleRef.current * factor);
    };
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => stage.removeEventListener("wheel", onWheel);
  }, [setScale]);

  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = {
        dist: Math.hypot(b.x - a.x, b.y - a.y),
        mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      };
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      scaleRef.current = clamp(scaleRef.current * (dist / pinch.current.dist), 1, 6);
      txRef.current += mid.x - pinch.current.mid.x;
      tyRef.current += mid.y - pinch.current.mid.y;
      if (scaleRef.current === 1) {
        txRef.current = 0;
        tyRef.current = 0;
      }
      pinch.current = { dist, mid };
      apply();
    } else if (pointers.current.size === 1 && scaleRef.current > 1) {
      txRef.current += e.clientX - prev.x;
      tyRef.current += e.clientY - prev.y;
      apply();
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  };

  const copy = async () => {
    if (!accountNumber) return;
    try {
      await navigator.clipboard.writeText(accountNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  const ctrlBtn =
    "grid h-10 w-10 place-items-center rounded-full text-ivory/80 transition-colors hover:bg-ivory/10 hover:text-ivory focus:outline-none focus:ring-2 focus:ring-gold/60";

  return createPortal(
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${methodName} payment QR code`}
      className="fixed inset-0 z-[100] flex flex-col bg-espresso/95 backdrop-blur-sm"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <p className="truncate font-serif text-lg text-ivory">{methodName}</p>
        <div className="flex items-center gap-1">
          {zoomed && (
            <button type="button" onClick={reset} className={ctrlBtn} aria-label="Reset zoom">
              <RotateCcw size={18} />
            </button>
          )}
          <a
            href={qrUrl}
            download="payment-qr.png"
            className={ctrlBtn}
            aria-label="Download QR code"
          >
            <Download size={18} />
          </a>
          <a
            href={qrUrl}
            target="_blank"
            rel="noreferrer"
            className={ctrlBtn}
            aria-label="Open QR code in a new tab"
          >
            <ExternalLink size={18} />
          </a>
          <button ref={closeRef} type="button" onClick={onClose} className={ctrlBtn} aria-label="Close">
            <X size={20} />
          </button>
        </div>
      </div>

      <div
        ref={stageRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClick={(e) => {
          if (e.target === stageRef.current) onClose();
        }}
        className="relative flex flex-1 touch-none select-none items-center justify-center overflow-hidden"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          src={qrUrl}
          alt="Payment QR code"
          draggable={false}
          onClick={(e) => {
            e.stopPropagation();
            setScale(scaleRef.current > 1 ? 1 : 2);
          }}
          className="max-h-[72vh] max-w-[92vw] rounded-xl bg-white p-3 shadow-lift"
          style={{
            imageRendering: "pixelated",
            transformOrigin: "center",
            cursor: zoomed ? "grab" : "zoom-in",
            willChange: "transform",
          }}
        />
      </div>

      <div className="space-y-3 bg-ivory px-4 py-4 text-sm sm:px-8">
        {instructions && <p className="text-espresso/70">{instructions}</p>}
        <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
          {accountName && (
            <p>
              <span className="text-espresso/50">Account name:</span>{" "}
              <span className="font-medium text-espresso">{accountName}</span>
            </p>
          )}
          {accountNumber && (
            <p className="flex items-center gap-2">
              <span className="text-espresso/50">Account number:</span>{" "}
              <span className="font-medium text-espresso">{accountNumber}</span>
              <button
                type="button"
                onClick={copy}
                className="inline-flex items-center gap-1 rounded-full border border-coffee/20 px-2.5 py-1 text-xs text-espresso/70 transition-colors hover:bg-cream"
              >
                {copied ? (
                  <>
                    <Check size={12} /> Copied
                  </>
                ) : (
                  <>
                    <Copy size={12} /> Copy
                  </>
                )}
              </button>
            </p>
          )}
        </div>
        <p className="text-xs text-espresso/40">
          Scroll or pinch to zoom · drag to pan · Esc to close
        </p>
      </div>
    </div>,
    document.body,
  );
}
