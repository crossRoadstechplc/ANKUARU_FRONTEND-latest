import { DEMO_DATA_ENABLED, isSampleRecordId } from "@/shared/lib/demo-mode";

/**
 * IDs from the retired bundled listings, plus sample records when sample data is off;
 * user-created drafts and saves are kept.
 */
export function isDemoListingId(id: string) {
  return (
    /^(?:post_00[1-9]|post_010|sample-(?:coffee|sesame|chickpeas|teff))$/.test(id) ||
    (!DEMO_DATA_ENABLED && isSampleRecordId(id))
  );
}

/** Removes retired admin sample data; the saved-listings store drops retired IDs itself. */
export function clearDemoData() {
  try {
    for (const key of [
      "ankuaru-admin-users",
      "ankuaru-admin-listings",
      "ankuaru-admin-inquiries",
    ]) {
      localStorage.removeItem(key);
    }
  } catch {
    // Storage can be disabled or malformed; no demo records are loaded from it.
  }
}
