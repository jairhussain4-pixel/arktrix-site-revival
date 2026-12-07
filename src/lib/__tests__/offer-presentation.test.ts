import { describe, expect, it } from "vitest";
import { runInNewContext } from "node:vm";
import html from "../../site/offer.html?raw";

interface Offer {
  amount: string;
  prayers: number;
  bonusGuides: number;
}

// Evaluate the actual presentation data, not duplicated test fixtures or HTML snapshots.
const declaration = html.match(/const offerGuaranteeDays = [\s\S]*?const seedOffers = \[[\s\S]*?\];/)?.[0];
if (!declaration) throw new Error("Offer presentation data is missing");
const data = runInNewContext(`${declaration}; ({ seedOffers, offerGuaranteeDays });`) as {
  seedOffers: Offer[];
  offerGuaranteeDays: number;
};

describe("offer contents", () => {
  it.each([
    ["27", 50], ["47", 100], ["77", 150], ["100", 200],
  ] as const)("$%s includes %i prayers", (amount, prayers) => {
    expect(data.seedOffers.find((offer) => offer.amount === amount)?.prayers).toBe(prayers);
  });
  it.each(["27", "47", "77", "100"])("$%s includes three bonus guides", (amount) => {
    expect(data.seedOffers.find((offer) => offer.amount === amount)?.bonusGuides).toBe(3);
  });
  it("keeps the guarantee at seven days", () => {
    expect(data.offerGuaranteeDays).toBe(7);
  });
});