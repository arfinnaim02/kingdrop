import { describe, expect, it } from "vitest";
import { KINGDROPP_ADVANCE_MERCHANT_NUMBER, manualDeliveryAdvanceRequired, manualAdvanceMessage } from "../src/lib/manual-delivery-advance";

describe("manual outside-Dhaka COD advance", () => {
  it("permits placing outside-Dhaka COD while gateway bKash is disabled", () => {
    expect(manualDeliveryAdvanceRequired({ outsideDhaka: true, codSelected: true, bkashEnabled: false })).toBe(true);
  });
  it("does not replace existing integrated bKash advance when gateway is enabled", () => {
    expect(manualDeliveryAdvanceRequired({ outsideDhaka: true, codSelected: true, bkashEnabled: true })).toBe(false);
    expect(manualDeliveryAdvanceRequired({ outsideDhaka: false, codSelected: true, bkashEnabled: false })).toBe(false);
    expect(manualDeliveryAdvanceRequired({ outsideDhaka: true, codSelected: false, bkashEnabled: false })).toBe(false);
  });
  it("shows the verified merchant number and never confirms payment", () => {
    const text = manualAdvanceMessage("৳150");
    expect(KINGDROPP_ADVANCE_MERCHANT_NUMBER).toBe("01833672590");
    expect(text).toContain("01833672590");
    expect(text).toContain("contact you shortly");
    expect(text).toContain("pending until verified").toBe(false);
    expect(text).toContain("verify the payment before dispatch");
  });
});
