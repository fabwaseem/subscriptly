import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/lib/generated/prisma/client";

/**
 * Regression: first-time preferences creation raced when the app layout and
 * page rendered in parallel for a brand-new user — one upsert INSERT won,
 * the other threw P2002 (unique constraint on userId) and 500'd the page.
 * The service must absorb P2002 and return the winner's row.
 */

const upsert = vi.fn();
const findUnique = vi.fn();
const update = vi.fn();

vi.mock("@/lib/db", () => ({
  prisma: {
    userPreferences: {
      upsert: (...args: unknown[]) => upsert(...args),
      findUnique: (...args: unknown[]) => findUnique(...args),
      update: (...args: unknown[]) => update(...args),
    },
  },
}));

import { getPreferences, updatePreferences } from "@/lib/services/preferences";

const winnerRow = {
  id: "pref-1",
  userId: "user-1",
  currency: "USD",
  timezone: "UTC",
  theme: "system",
  weeklySummaryEnabled: true,
  emailNotifications: true,
  renewalReminderDays: 7,
  trialReminderDays: 3,
  createdAt: new Date("2026-10-20T00:00:00.000Z"),
  updatedAt: new Date("2026-10-20T00:00:00.000Z"),
};

function p2002() {
  return new Prisma.PrismaClientKnownRequestError(
    "Unique constraint failed on the constraint: `user_preferences_userId_key`",
    { code: "P2002", clientVersion: "test" },
  );
}

beforeEach(() => {
  upsert.mockReset();
  findUnique.mockReset();
  update.mockReset();
});

describe("getPreferences first-creation race", () => {
  it("returns the upserted row when there is no race", async () => {
    upsert.mockResolvedValue(winnerRow);
    await expect(getPreferences("user-1")).resolves.toEqual(winnerRow);
    expect(findUnique).not.toHaveBeenCalled();
  });

  it("absorbs P2002 and returns the winner's row", async () => {
    upsert.mockRejectedValueOnce(p2002());
    findUnique.mockResolvedValue(winnerRow);
    await expect(getPreferences("user-1")).resolves.toEqual(winnerRow);
    expect(findUnique).toHaveBeenCalledWith({ where: { userId: "user-1" } });
  });

  it("retries the upsert once when the winner's row cannot be read", async () => {
    upsert.mockRejectedValueOnce(p2002()).mockResolvedValueOnce(winnerRow);
    findUnique.mockResolvedValue(null);
    await expect(getPreferences("user-1")).resolves.toEqual(winnerRow);
    expect(upsert).toHaveBeenCalledTimes(2);
  });

  it("rethrows errors that are not unique-constraint violations", async () => {
    const boom = new Error("database unreachable");
    upsert.mockRejectedValue(boom);
    await expect(getPreferences("user-1")).rejects.toBe(boom);
    expect(findUnique).not.toHaveBeenCalled();
  });
});

describe("updatePreferences first-creation race", () => {
  const fullInput = {
    currency: "EUR",
    timezone: "UTC",
    theme: "system" as const,
    weeklySummaryEnabled: true,
    emailNotifications: true,
    renewalReminderDays: 7,
    trialReminderDays: 3,
  };

  it("applies the caller's changes on top of the winner's row after P2002", async () => {
    const updated = { ...winnerRow, currency: "EUR" };
    upsert.mockRejectedValueOnce(p2002());
    findUnique.mockResolvedValue(winnerRow);
    update.mockResolvedValue(updated);
    await expect(updatePreferences("user-1", fullInput)).resolves.toEqual(updated);
    expect(update).toHaveBeenCalledWith({ where: { userId: "user-1" }, data: fullInput });
  });
});
