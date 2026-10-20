import { describe, expect, it } from "vitest";
import { errorMessage } from "@/lib/error-messages";

/**
 * The app-wide rule: framework noise never reaches the UI. Production
 * server-action failures arrive as opaque framework text (this is exactly
 * what a user once saw as a toast: "Minified React error #441…"); dev
 * failures arrive as raw Zod JSON. Both must become readable copy, while
 * messages our own services wrote for users pass through untouched.
 */

const FALLBACK = "Something went wrong — please try again.";

describe("errorMessage", () => {
  it("collapses the minified React error to the fallback", () => {
    const err = new Error(
      "Minified React error #441; visit https://react.dev/errors/441 for the full message or use the non-minified dev environment for full errors.",
    );
    expect(errorMessage(err)).toBe(FALLBACK);
  });

  it("collapses the production server-components message to the fallback", () => {
    const err = new Error(
      "An error occurred in the Server Components render. The specific message is omitted in production builds to avoid leaking sensitive details.",
    );
    expect(errorMessage(err)).toBe(FALLBACK);
  });

  it("turns a serialized Zod payload into its issue messages", () => {
    const err = new Error(
      JSON.stringify([
        {
          code: "too_small",
          minimum: 2024,
          path: ["expiryYear"],
          message: "Too small: expected number to be >=2024",
        },
      ]),
    );
    expect(errorMessage(err)).toBe("Too small: expected number to be >=2024");
  });

  it("reads issues off a live Zod-shaped error", () => {
    const err = { issues: [{ message: "Last 4 must be exactly 4 digits" }] };
    expect(errorMessage(err)).toBe("Last 4 must be exactly 4 digits");
  });

  it("passes clean service messages through", () => {
    expect(errorMessage(new Error("Payment method not found"))).toBe("Payment method not found");
    expect(errorMessage(new Error("Backup file is not valid JSON"))).toBe(
      "Backup file is not valid JSON",
    );
  });

  it("uses the caller's fallback for empty or unknown values", () => {
    expect(errorMessage(null, "Nope")).toBe("Nope");
    expect(errorMessage(undefined)).toBe(FALLBACK);
    expect(errorMessage(new Error(""))).toBe(FALLBACK);
  });

  it("collapses Prisma internals and bare codes", () => {
    expect(errorMessage(new Error("Invalid `prisma.paymentMethod.create()` invocation"))).toBe(
      FALLBACK,
    );
    expect(errorMessage(new Error("P2002"))).toBe(FALLBACK);
  });
});
