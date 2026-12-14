import type { QueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { useLanguage } from "@/shared/i18n/use-language";

/** The logo with its blue circle taken out; the circle is drawn by LogoSpinner instead. */
const LOGO_NO_RING_SRC = "/brand/ankuaru-logo-no-ring.png";
const LOADER_ID = "page-loader";
/** Set once the intro has played in this browser session (sessionStorage). */
const INTRO_SEEN_KEY = "ankuaru-intro-seen";

/**
 * Runs inline, right after the loader's HTML and before the first paint: the
 * intro plays once per visit, so a refresh or a new tab in the same session
 * shows the page straight away instead of the logo again.
 */
const SKIP_SEEN_INTRO = `(function(){try{var l=document.getElementById("${LOADER_ID}");if(!l)return;if(sessionStorage.getItem("${INTRO_SEEN_KEY}")){l.classList.add("page-loader--done");l.setAttribute("hidden","")}else{sessionStorage.setItem("${INTRO_SEEN_KEY}","1")}}catch(e){}})();`;

/**
 * Length of one first-load cycle. Must match `.logo-spinner--intro` in
 * styles.css (3s): the circle draws in 0–45%, the ANKUARU lettering fades in
 * 45–58%, the full logo holds until 86%, then both clear for the next round.
 */
const INTRO_CYCLE_MS = 3000;
/** Where in the cycle the logo is complete; the loader fades out at this point. */
const INTRO_COMPLETE_AT = 0.72;
/** Nothing may be loading for this long before the page counts as ready. */
const SETTLE_MS = 250;
/** Safety net: never cover the page longer than this, even if a request hangs. */
const MAX_VISIBLE_MS = 30_000;
/** Matches the fade-out transition in styles.css. */
const FADE_MS = 400;
/** A page change shows the pop-up only if it is still loading after this long. */
const MODAL_DELAY_MS = 400;
/** Once shown, the pop-up stays at least this long, so it never just flickers. */
const MODAL_MIN_MS = 500;
/** Safety net: the page-change pop-up never stays longer than this, even if a request hangs. */
const MODAL_MAX_MS = 8000;

/**
 * The animated logo: the logo's own blue circle is drawn behind the man.
 * Sized by its parent's width (styles.css, `.logo-spinner`).
 *
 * The arc's centre (98.8, 89.8), radius (81.8) and thickness are measured
 * from /brand/ankuaru-logo.png (196 × 192). Like the original it is open at
 * the bottom: it starts behind the watering can (150°), runs over the top and
 * ends behind the man's arm (38°), clear of the water and the lettering.
 *
 * `intro` (first page load): the ANKUARU lettering is hidden while the circle
 * draws and fades in once it is complete. The image is split at row 165 of
 * 192, in the empty band between the water and the lettering.
 */
export function LogoSpinner({ className, intro = false }: { className?: string; intro?: boolean }) {
  return (
    <div
      className={["logo-spinner", intro && "logo-spinner--intro", className]
        .filter(Boolean)
        .join(" ")}
    >
      {/* Behind the man: drawn first, the logo image sits on top. */}
      <svg className="logo-spinner__ring" viewBox="0 0 196 192" aria-hidden>
        <path
          className="logo-spinner__circle"
          d="M 27.96 130.7 A 81.8 81.8 0 1 1 163.26 140.16"
          pathLength="100"
        />
      </svg>
      <img
        src={LOGO_NO_RING_SRC}
        alt=""
        width={196}
        height={192}
        draggable={false}
        className="logo-spinner__logo"
      />
      {intro && (
        <img
          src={LOGO_NO_RING_SRC}
          alt=""
          width={196}
          height={192}
          draggable={false}
          className="logo-spinner__wordmark"
        />
      )}
    </div>
  );
}

/**
 * Full-screen loader shown while a page first opens: the circle draws behind
 * the man, then ANKUARU appears, over and over until the page is ready.
 *
 * It is plain server-rendered HTML animated with CSS, so it shows from the
 * very first paint, before any JavaScript runs. `usePageLoaderDismiss` fades
 * it out once the app is ready. It plays on the first load of a visit only.
 */
export function PageLoader() {
  return (
    <div
      id={LOADER_ID}
      className="page-loader"
      role="status"
      aria-live="polite"
      // The inline script below may hide it before React loads.
      suppressHydrationWarning
    >
      <LogoSpinner intro className="page-loader__spinner" />
      <span className="sr-only">Loading ANKUARU…</span>
      {/* Without JavaScript nothing would hide it, so don't show it at all. */}
      <noscript>
        <style>{`#${LOADER_ID}{display:none}`}</style>
      </noscript>
      {/* A constant script (no user data), so inlining it is safe. */}
      <script dangerouslySetInnerHTML={{ __html: SKIP_SEEN_INTRO }} />
    </div>
  );
}

/** True once the first-load screen has gone. */
function pageLoaderGone() {
  const loader = document.getElementById(LOADER_ID);
  return !loader || loader.classList.contains("page-loader--done");
}

/**
 * Something is still loading: the page's images, a page change (route
 * loaders), or any API request.
 */
function useIsBusy(queryClient: QueryClient) {
  const router = useRouter();
  return () =>
    document.readyState !== "complete" ||
    router.state.status === "pending" ||
    queryClient.isFetching() > 0;
}

/**
 * Calls `onReady` once nothing has been loading for SETTLE_MS. Re-checks
 * whenever a request or page change starts or ends.
 */
function useWhenSettled(queryClient: QueryClient, active: boolean, onReady: () => void) {
  const router = useRouter();
  const isBusy = useIsBusy(queryClient);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  useEffect(() => {
    if (!active) return;
    let settle: number | undefined;
    let fired = false;
    const check = () => {
      if (fired) return;
      window.clearTimeout(settle);
      if (isBusy()) return;
      settle = window.setTimeout(() => {
        if (fired || isBusy()) return;
        fired = true;
        onReadyRef.current();
      }, SETTLE_MS);
    };
    const stopQueries = queryClient.getQueryCache().subscribe(check);
    const stopRouter = router.subscribe("onResolved", check);
    window.addEventListener("load", check);
    // Let the page's first requests start before the first check.
    const first = window.setTimeout(check, 0);
    return () => {
      fired = true;
      window.clearTimeout(settle);
      window.clearTimeout(first);
      stopQueries();
      stopRouter();
      window.removeEventListener("load", check);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- isBusy only reads live state
  }, [active, queryClient, router]);
}

/** Where the first-load animation is in its current cycle, in ms. */
function introCyclePosition(loader: HTMLElement) {
  const arc = loader.querySelector(".logo-spinner__circle");
  const time = arc?.getAnimations?.()[0]?.currentTime;
  const ms = typeof time === "number" ? time : performance.now();
  return ms % INTRO_CYCLE_MS;
}

/**
 * Takes the first-load screen away once the page is ready: images loaded and
 * every API request done. Until then the animation keeps replaying. It always
 * leaves on a complete logo (circle drawn, ANKUARU shown), so it is never cut
 * off half-way and plays through at least once.
 */
export function usePageLoaderDismiss(queryClient: QueryClient) {
  const [waiting, setWaiting] = useState(true);
  const timers = useRef<number[]>([]);

  const finish = () => {
    const loader = document.getElementById(LOADER_ID);
    setWaiting(false);
    if (!loader || loader.classList.contains("page-loader--done")) return;
    const target = INTRO_CYCLE_MS * INTRO_COMPLETE_AT;
    const at = introCyclePosition(loader);
    const wait = at <= target ? target - at : INTRO_CYCLE_MS - at + target;
    timers.current.push(
      window.setTimeout(() => {
        loader.classList.add("page-loader--done");
        timers.current.push(window.setTimeout(() => loader.setAttribute("hidden", ""), FADE_MS));
      }, wait),
    );
  };

  useWhenSettled(queryClient, waiting, finish);

  useEffect(() => {
    const list = timers.current;
    const safety = window.setTimeout(finish, MAX_VISIBLE_MS);
    return () => {
      window.clearTimeout(safety);
      list.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);
}

/**
 * The same animated logo in a pop-up over the page. Use it directly with
 * `open` for slow work (e.g. a long save), or rely on RouteLoadingModal for
 * page changes.
 */
export function LoadingModal({ open, label }: { open: boolean; label?: string }) {
  const { t } = useLanguage();
  if (!open) return null;
  return (
    <div
      className="loading-modal"
      role="alertdialog"
      aria-modal="true"
      aria-label={label ?? t("common.loading")}
      aria-busy="true"
    >
      <div className="loading-modal__card">
        <LogoSpinner className="loading-modal__spinner" />
      </div>
    </div>
  );
}

/**
 * Pops up the logo loader when a page change is slow: only if the new page and
 * its API requests are still loading after MODAL_DELAY_MS. Fast pages open with
 * no pop-up. Once shown it stays at least MODAL_MIN_MS, and at most MODAL_MAX_MS.
 */
export function RouteLoadingModal({ queryClient }: { queryClient: QueryClient }) {
  const router = useRouter();
  const { t } = useLanguage();
  const [navigation, setNavigation] = useState(0);
  const [loading, setLoading] = useState(false);
  const [show, setShow] = useState(false);
  const [minDone, setMinDone] = useState(false);

  // A link to another page was followed (not filters or other changes that keep
  // the same page), and never over the first-load screen.
  useEffect(
    () =>
      router.subscribe("onBeforeNavigate", (event) => {
        if (!event.pathChanged || !pageLoaderGone()) return;
        setNavigation((count) => count + 1);
        setLoading(true);
      }),
    [router],
  );

  // Still loading after the delay: show the pop-up. Give up after the maximum.
  useEffect(() => {
    if (!navigation) return;
    const delay = window.setTimeout(() => setShow(true), MODAL_DELAY_MS);
    const max = window.setTimeout(() => {
      setLoading(false);
      setShow(false);
    }, MODAL_MAX_MS);
    return () => {
      window.clearTimeout(delay);
      window.clearTimeout(max);
    };
  }, [navigation]);

  useEffect(() => {
    if (!show) return;
    setMinDone(false);
    const timer = window.setTimeout(() => setMinDone(true), MODAL_MIN_MS);
    return () => window.clearTimeout(timer);
  }, [show]);

  useWhenSettled(queryClient, loading, () => setLoading(false));

  // Done before the delay: cancel the pending pop-up. Done after: close it once
  // it has been up for the minimum time.
  useEffect(() => {
    if (loading) return;
    if (!show) {
      setNavigation(0);
    } else if (minDone) {
      setShow(false);
      setNavigation(0);
    }
  }, [loading, show, minDone]);

  return <LoadingModal open={show} label={t("common.loadingPage")} />;
}
