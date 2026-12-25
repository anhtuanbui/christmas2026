"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  BookOpen,
  ChevronDown,
  CloudSnow,
  Gift,
  LampFloor,
  MailOpen,
  Music,
  Snowflake,
  Star,
  TreePine,
} from "lucide-react";
import {
  GIFT_CONFIG,
  LIGHT_PALETTES,
  type GiftBoxMessage,
} from "@/config/gift";
import { holidayAudio } from "@/lib/audio";
import type { SnowIntensity } from "@/lib/three/winterEnvironment";
import { AuroraScene } from "@/components/AuroraScene";
import { GiftDialog, type ActiveDialogPayload } from "@/components/GiftDialog";

const SNOW_CYCLE: Array<{ id: SnowIntensity; label: string }> = [
  { id: "gentle", label: "Gentle Snow" },
  { id: "blizzard", label: "Winter Flurry" },
  { id: "calm", label: "Calm Starry Night" },
];

export function WonderlandExperience() {
  const guidePanelId = useId();
  const guideContainerRef = useRef<HTMLDivElement | null>(null);

  // Personalization (editable in src/config/gift.ts or via ?to=Name&from=Name)
  const [recipientName, setRecipientName] = useState<string>(GIFT_CONFIG.recipientName);
  const [recipientNativeName, setRecipientNativeName] = useState<string | undefined>(
    GIFT_CONFIG.recipientNativeName,
  );
  const [senderName, setSenderName] = useState<string>(GIFT_CONFIG.senderName);

  // 3D world state driven purely by direct interactions with 3D objects
  const [lightsOn, setLightsOn] = useState(true);
  const [paletteIndex, setPaletteIndex] = useState(0);
  const [snowIndex, setSnowIndex] = useState(0);
  const [musicPlaying, setMusicPlaying] = useState(true);
  const [audioAudible, setAudioAudible] = useState(false);

  // Progress & feedback
  const [ornamentCount, setOrnamentCount] = useState(0);
  const [openedGiftIds, setOpenedGiftIds] = useState<string[]>([]);
  const openedGiftIdsRef = useRef<string[]>([]);
  const [activeDialog, setActiveDialog] = useState<ActiveDialogPayload | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [feedbackToast, setFeedbackToast] = useState<{ text: string; key: number } | null>(null);
  const [liveStatus, setLiveStatus] = useState("");

  // Snowman quote state
  const [snowmanQuote, setSnowmanQuote] = useState<{ text: string; key: number } | null>(null);
  const quoteCounterRef = useRef(0);
  const quoteTimeoutRef = useRef<number | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);
  const toastKeyRef = useRef(0);

  const currentPalette = LIGHT_PALETTES[paletteIndex];
  const currentSnow = SNOW_CYCLE[snowIndex];

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const to = params.get("to")?.trim();
    const from = params.get("from")?.trim();
    if (to) {
      setRecipientName(to.slice(0, 32));
      if (to !== GIFT_CONFIG.recipientName) {
        setRecipientNativeName(undefined);
      }
    }
    if (from) setSenderName(from.slice(0, 32));

    // Start holiday music box by default (and seamlessly unlock on first tap/click if browser suspends autoplay)
    const unsubscribeAudio = holidayAudio.onRunningChange(setAudioAudible);
    holidayAudio.startMusic();

    return () => {
      unsubscribeAudio();
      holidayAudio.stopMusic();
      if (quoteTimeoutRef.current !== null) window.clearTimeout(quoteTimeoutRef.current);
      if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current);
    };
  }, []);

  // Close top-right Guide dropdown on Escape or outside click
  useEffect(() => {
    if (!guideOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setGuideOpen(false);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (guideContainerRef.current && !guideContainerRef.current.contains(e.target as Node)) {
        setGuideOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [guideOpen]);

  const showFeedback = useCallback((message: string) => {
    setLiveStatus(message);
    toastKeyRef.current += 1;
    setFeedbackToast({ text: message, key: toastKeyRef.current });
    if (toastTimeoutRef.current !== null) {
      window.clearTimeout(toastTimeoutRef.current);
    }
    toastTimeoutRef.current = window.setTimeout(() => {
      setFeedbackToast(null);
    }, 2600);
  }, []);

  const handleOrnamentAdded = useCallback(
    (ornamentName: string) => {
      setOrnamentCount((c) => c + 1);
      holidayAudio.playOrnamentChime();
      showFeedback(`Hung a ${ornamentName} on the tree`);
    },
    [showFeedback],
  );

  const handleSnowmanPoked = useCallback(() => {
    holidayAudio.playSnowmanPoke();
    const quote = GIFT_CONFIG.snowmanQuotes[quoteCounterRef.current % GIFT_CONFIG.snowmanQuotes.length];
    quoteCounterRef.current += 1;
    setSnowmanQuote({ text: quote, key: quoteCounterRef.current });
    setLiveStatus(`Snowman says: ${quote}`);

    if (quoteTimeoutRef.current !== null) {
      window.clearTimeout(quoteTimeoutRef.current);
    }
    quoteTimeoutRef.current = window.setTimeout(() => {
      setSnowmanQuote(null);
    }, 4200);
  }, []);

  const handleGiftOpened = useCallback((gift: GiftBoxMessage) => {
    holidayAudio.playGiftOpen();
    const prev = openedGiftIdsRef.current;
    const next = prev.includes(gift.id) ? prev : [...prev, gift.id];
    openedGiftIdsRef.current = next;
    setOpenedGiftIds(next);
    setActiveDialog({
      kind: "gift",
      gift,
      openedCount: next.length,
      totalGifts: GIFT_CONFIG.giftBoxes.length,
    });
    setLiveStatus(`Unwrapped ${gift.title}.`);
  }, []);

  const handleStarClicked = useCallback(() => {
    holidayAudio.playStarCascade();
    setLightsOn(true);
    setPaletteIndex((prev) => {
      const next = (prev + 1) % LIGHT_PALETTES.length;
      showFeedback(`Starlight burst · ${LIGHT_PALETTES[next].name}`);
      return next;
    });
  }, [showFeedback]);

  const handleCardOpened = useCallback(() => {
    holidayAudio.playGiftOpen();
    setActiveDialog({ kind: "card" });
    setLiveStatus("Opened your Christmas letter.");
  }, []);

  const handleMusicBoxClicked = useCallback(() => {
    const playing = holidayAudio.toggleMusic();
    setMusicPlaying(playing);
    showFeedback(playing ? "Music box playing ♪" : "Music box paused");
  }, [showFeedback]);

  const handleLanternClicked = useCallback(() => {
    holidayAudio.playLightToggle();
    setLightsOn((prev) => {
      const next = !prev;
      showFeedback(next ? "Holiday lights brightened" : "Dimmed to starry candlelight");
      return next;
    });
  }, [showFeedback]);

  const handleSnowGlobeClicked = useCallback(() => {
    holidayAudio.playOrnamentChime();
    setSnowIndex((prev) => {
      const next = (prev + 1) % SNOW_CYCLE.length;
      showFeedback(`Snowfall · ${SNOW_CYCLE[next].label}`);
      return next;
    });
  }, [showFeedback]);

  return (
    <div className="relative h-dvh w-full select-none overflow-hidden bg-[#16060d]">
      {/* Polite screen-reader status announcements */}
      <div className="visually-hidden" aria-live="polite" aria-atomic="true">
        {liveStatus}
      </div>

      {/* Full-viewport interactive 3D Christmas World */}
      <main className="h-full w-full">
        <AuroraScene
          lightsOn={lightsOn}
          palette={currentPalette}
          snowIntensity={currentSnow.id}
          musicPlaying={musicPlaying}
          snowmanQuote={snowmanQuote}
          onOrnamentAdded={handleOrnamentAdded}
          onSnowmanPoked={handleSnowmanPoked}
          onGiftOpened={handleGiftOpened}
          onStarClicked={handleStarClicked}
          onCardOpened={handleCardOpened}
          onMusicBoxClicked={handleMusicBoxClicked}
          onLanternClicked={handleLanternClicked}
          onSnowGlobeClicked={handleSnowGlobeClicked}
        />
      </main>

      {/* Minimal Top Overlay: Title on Left, Guide Dropdown on Right */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-3 p-4 sm:p-6">
        <div className="festive-glass pointer-events-auto rounded-3xl px-5 py-3">
          <p className="text-[10px] font-semibold tracking-[0.2em] text-amber-200/90 uppercase">
            Interactive 3D Gift
          </p>
          <h1 className="font-display bg-gradient-to-r from-amber-100 via-white to-rose-200 bg-clip-text text-2xl font-semibold tracking-tight text-transparent sm:text-3xl">
            Merry Christmas, {recipientName}
            {recipientNativeName && (
              <span
                lang="zh-Hant"
                className="ml-2 text-lg font-medium text-amber-200/95 sm:text-xl"
              >
                {recipientNativeName}
              </span>
            )}
          </h1>
        </div>

        {/* Top-Right Guide Dropdown */}
        <div ref={guideContainerRef} className="pointer-events-auto relative">
          <button
            type="button"
            onClick={() => setGuideOpen((open) => !open)}
            aria-expanded={guideOpen}
            aria-controls={guidePanelId}
            className="festive-glass festive-btn inline-flex items-center gap-2 rounded-full border-amber-200/40 px-4 py-2 text-xs font-semibold text-amber-50 hover:bg-rose-900/60 sm:text-sm"
          >
            <BookOpen className="h-4 w-4 text-amber-200" aria-hidden="true" />
            <span>Guide</span>
            <ChevronDown
              className={`h-4 w-4 text-amber-200/90 transition-transform duration-200 ${
                guideOpen ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </button>

          {guideOpen && (
            <div
              id={guidePanelId}
              className="guide-dropdown festive-glass absolute top-full right-0 mt-2.5 w-[min(90vw,21rem)] rounded-3xl p-4 text-rose-50 shadow-2xl"
            >
              <div className="border-b border-amber-200/20 pb-2.5">
                <p className="font-display text-xl font-semibold text-amber-100">
                  Explore the 3D Scene
                </p>
                <p className="mt-0.5 text-xs text-rose-100/80">
                  Click directly on any object in the snow to interact with it.
                </p>
              </div>

              <ul className="mt-3 space-y-2.5 text-xs">
                <li className="flex items-start gap-2.5">
                  <TreePine className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
                  <div>
                    <span className="font-semibold text-amber-50">Christmas Tree</span>
                    <span className="text-rose-100/80">
                      {" "}
                      — Click anywhere on the branches to hang festive ornaments ({ornamentCount} hung)
                    </span>
                  </div>
                </li>

                <li className="flex items-start gap-2.5">
                  <Star className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" aria-hidden="true" />
                  <div>
                    <span className="font-semibold text-amber-50">Golden Star Topper</span>
                    <span className="text-rose-100/80">
                      {" "}
                      — Click for a starlight burst &amp; switch fairy lights ({currentPalette.name})
                    </span>
                  </div>
                </li>

                <li className="flex items-start gap-2.5">
                  <Snowflake className="mt-0.5 h-4 w-4 shrink-0 text-rose-200" aria-hidden="true" />
                  <div>
                    <span className="font-semibold text-amber-50">Snowman</span>
                    <span className="text-rose-100/80">
                      {" "}
                      — Poke him to watch him jump, spin, wave &amp; talk
                    </span>
                  </div>
                </li>

                <li className="flex items-start gap-2.5">
                  <Gift className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
                  <div>
                    <span className="font-semibold text-amber-50">3 Gift Boxes</span>
                    <span className="text-rose-100/80">
                      {" "}
                      — Click the presents under the tree for a joke, quote &amp; story ({openedGiftIds.length}/
                      {GIFT_CONFIG.giftBoxes.length} opened)
                    </span>
                  </div>
                </li>

                <li className="flex items-start gap-2.5">
                  <MailOpen className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" aria-hidden="true" />
                  <div>
                    <span className="font-semibold text-amber-50">Red Letter Postbox</span>
                    <span className="text-rose-100/80">
                      {" "}
                      — Click the wax-sealed envelope to read your Christmas card
                    </span>
                  </div>
                </li>

                <li className="flex items-start gap-2.5">
                  <Music className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" aria-hidden="true" />
                  <div>
                    <span className="font-semibold text-amber-50">Red Music Box</span>
                    <span className="text-rose-100/80">
                      {" "}
                      — Click on the snowy stump to {musicPlaying ? "pause" : "play"} the holiday tune
                    </span>
                  </div>
                </li>

                <li className="flex items-start gap-2.5">
                  <LampFloor className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                  <div>
                    <span className="font-semibold text-amber-50">Lantern Post</span>
                    <span className="text-rose-100/80">
                      {" "}
                      — Click to toggle between cozy bright &amp; candlelight ({lightsOn ? "On" : "Dim"})
                    </span>
                  </div>
                </li>

                <li className="flex items-start gap-2.5">
                  <CloudSnow className="mt-0.5 h-4 w-4 shrink-0 text-rose-100" aria-hidden="true" />
                  <div>
                    <span className="font-semibold text-amber-50">Snow Globe</span>
                    <span className="text-rose-100/80">
                      {" "}
                      — Click to change snowfall ({currentSnow.label})
                    </span>
                  </div>
                </li>
              </ul>

              <p className="mt-3.5 border-t border-amber-200/20 pt-2.5 text-center text-[11px] text-amber-100/75">
                Drag anywhere to rotate · Scroll or pinch to zoom
              </p>
            </div>
          )}
        </div>
      </header>

      {/* Gentle prompt ONLY when the browser's autoplay policy requires one tap to enable sound */}
      {musicPlaying && !audioAudible && (
        <button
          type="button"
          onClick={() => holidayAudio.startMusic()}
          className="festive-glass festive-btn fixed bottom-6 left-1/2 z-30 inline-flex -translate-x-1/2 items-center gap-2 rounded-full border-amber-200/45 px-5 py-2 text-xs font-semibold text-amber-100 shadow-xl hover:bg-rose-900/70"
        >
          <Music className="h-3.5 w-3.5 text-amber-200" aria-hidden="true" />
          <span>Click anywhere to start Christmas music</span>
        </button>
      )}

      {/* Brief subtle feedback toast after interacting with a 3D object */}
      {feedbackToast && (
        <div
          key={feedbackToast.key}
          aria-hidden="true"
          className="festive-glass pointer-events-none fixed bottom-16 left-1/2 z-20 -translate-x-1/2 rounded-full border-amber-200/40 px-4 py-1.5 text-xs font-medium text-amber-100 shadow-lg"
        >
          {feedbackToast.text}
        </div>
      )}

      {/* Native <dialog> for Christmas Letter & Unwrapped Gift Surprises */}
      <GiftDialog
        payload={activeDialog}
        recipientName={recipientName}
        recipientNativeName={recipientNativeName}
        senderName={senderName}
        onClose={() => setActiveDialog(null)}
      />
    </div>
  );
}
