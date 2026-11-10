import { useState } from "react";

/**
 * "Continue with Telegram" on the sign-in page.
 *
 * UI only for now: nothing is sent anywhere. Wiring it up later means loading
 * Telegram's login widget for the bot and verifying its signed payload on the API.
 */
export function TelegramSignIn() {
  const [notice, setNotice] = useState(false);

  return (
    <div className="mt-6">
      <div className="flex items-center gap-3 text-xs font-medium uppercase tracking-wide text-t-muted">
        <span className="h-px flex-1 bg-t-border" />
        or
        <span className="h-px flex-1 bg-t-border" />
      </div>
      <button
        type="button"
        onClick={() => setNotice(true)}
        className="ank-btn mt-4 inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-xl bg-[#229ED9] px-4 text-sm font-semibold text-white shadow-sm hover:bg-[#1c8dc2]"
      >
        <TelegramIcon />
        Continue with Telegram
      </button>
      {notice && (
        <p role="status" className="mt-2 text-center text-xs text-t-muted">
          Telegram sign-in is coming soon. Please use your email and password for now.
        </p>
      )}
    </div>
  );
}

function TelegramIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
      <path d="M21.94 4.3a1.2 1.2 0 0 0-1.62-1.3L2.84 9.74c-1.06.41-1.04 1.92.03 2.3l4.3 1.53 1.66 5.33c.22.7 1.1.91 1.62.39l2.44-2.43 4.37 3.21c.64.47 1.56.11 1.71-.67L21.94 4.3ZM9.6 13.9l8.2-6.36-6.54 7.36-.27 2.82-1.4-3.82Z" />
    </svg>
  );
}
