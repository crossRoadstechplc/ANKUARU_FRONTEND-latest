import { create } from "zustand";

type ConsentPromptState = {
  /** Analytics is set up for this address: only then is there anything to consent to. */
  available: boolean;
  open: boolean;
};

/** The analytics consent banner: asked once, reopened from the footer's "Cookie settings". */
export const useConsentPrompt = create<ConsentPromptState>()(() => ({
  available: false,
  open: false,
}));

export const openConsentSettings = () => useConsentPrompt.setState({ open: true });
