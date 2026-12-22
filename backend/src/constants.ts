/** Name of the httpOnly auth cookie. The frontend middleware reads the same name. */
export const AUTH_COOKIE_NAME = "splitwise_token";

/**
 * Upper bound for a single expense or payment, in minor units (paise/cents).
 * 1_000_000_000 paise = 1 crore rupees. Keeps every intermediate product in
 * the split maths far below Number.MAX_SAFE_INTEGER.
 */
export const MAX_AMOUNT_MINOR = 1_000_000_000;

export const MAX_PARTICIPANTS = 100;
