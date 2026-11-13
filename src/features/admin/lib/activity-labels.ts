/** How the audit trail's action codes read to staff. */

/** Plain-language names for the actions the API records. */
const ACTION_LABELS: Record<string, string> = {
  "listing.approved": "Approved a listing",
  "listing.rejected": "Rejected a listing",
  "listing.deleted": "Deleted a listing",
  "listing.status_updated": "Changed a listing's status",
  "listing.created_for_trader": "Posted a listing for a trader",
  "news.created": "Saved a draft post",
  "news.published": "Published a post",
  "news.unpublished": "Unpublished a post",
  "news.edited": "Edited a post",
  "news.deleted": "Deleted a post",
  "content.submitted": "Submitted a tender or event",
  "content.rejected": "Rejected a submission",
  "resource.created": "Added a resource",
  "resource.updated": "Updated a resource",
  "resource.deleted": "Deleted a resource",
  "exchange_rate.created": "Recorded an exchange rate",
  "verification.reviewed": "Reviewed a KYC request",
  "kyc.submitted": "Submitted KYC documents",
  "user.created": "Registered a user",
  "trader.updated": "Updated a trader",
  "legacy_profile.claim_phone_set": "Set a profile's claim phone",
  "staff_role.revoked": "Removed a staff role",
  "role.permissions_updated": "Changed a role's permissions",
  "product.created": "Added a product",
  "product.deleted": "Deleted a product",
  "attribute.created": "Added a product attribute",
  "attribute.deleted": "Deleted a product attribute",
  "attribute_value.created": "Added an attribute value",
  "attribute_value.deleted": "Removed an attribute value",
  "price.recorded": "Recorded a reference price",
  "price.deleted": "Deleted a reference price",
  "setting.updated": "Changed a setting",
  "inquiry.status_updated": "Updated an inquiry",
};

const ROLE_NAMES: Record<string, string> = {
  moderator: "moderator",
  content_manager: "content manager",
  platform_admin: "platform admin",
  super_admin: "super admin",
};

export function actionLabel(action: string) {
  if (ACTION_LABELS[action]) return ACTION_LABELS[action];
  if (action.startsWith("staff_role.granted:")) {
    const role = action.slice("staff_role.granted:".length);
    return `Gave the ${ROLE_NAMES[role] ?? role} role`;
  }
  if (action.startsWith("legacy_profile.linked:"))
    return "Linked an imported profile to an account";
  // Anything new still reads sensibly: "thing.did_this" → "Thing: did this".
  const [subject = action, verb = ""] = action.split(".");
  return `${subject.replace(/_/g, " ")}: ${verb.replace(/_/g, " ")}`.replace(/^./, (c) =>
    c.toUpperCase(),
  );
}
