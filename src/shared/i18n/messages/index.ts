import { about } from "./about";
import { dashboard } from "./dashboard";
import { admin } from "./admin";
import { offer } from "./offer";
import { titles } from "./titles";
import { auth } from "./auth";
import { common } from "./common";
import { contact } from "./contact";
import { content } from "./content";
import { errors } from "./errors";
import { market } from "./market";
import { negotiation } from "./negotiation";
import { prices } from "./prices";
import { site } from "./site";
import { validation } from "./validation";

/** Every message, keyed by id. Namespaces use distinct key prefixes. */
export const catalog = {
  ...common,
  ...auth,
  ...contact,
  ...market,
  ...negotiation,
  ...prices,
  ...content,
  ...about,
  ...offer,
  ...dashboard,
  ...admin,
  ...titles,
  ...site,
  ...errors,
  ...validation,
};

export type MessageKey = keyof typeof catalog;

/** Keys with `.one` and `.other` forms, for `tp(base, count)`. */
export type PluralKey = {
  [K in MessageKey]: K extends `${infer Base}.other`
    ? `${Base}.one` extends MessageKey
      ? Base
      : never
    : never;
}[MessageKey];
