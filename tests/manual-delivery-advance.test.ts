import { describe, expect, it } from "vitest";
import {
  KINGDROPP_ADVANCE_PERSONAL_NUMBER,
  manualDeliveryAdvanceRequired,
  manualAdvanceMessage,
  paymentReferenceName,
  validateAdvanceVerification,
  requiresVerifiedAdvanceForCourier,
} from "../src/lib/manual-delivery-advance";

describe("KINGDROPP personal bKash delivery advance", () => {
  it("keeps manual COD available only when outside Dhaka and gateway disabled", () => {
    expect(manualDeliveryAdvanceRequired({ outsideDhaka: true, codSelected: true, bkashEnabled: false })).toBe(true);
    expect(manualDeliveryAdvanceRequired({ outsideDhaka: true, codSelected: true, bkashEnabled: true })).toBe(false);
    expect(manualDeliveryAdvanceRequired({ outsideDhaka: false, codSelected: true, bkashEnabled: false })).toBe(false);
    expect(manualDeliveryAdvanceRequired({ outsideDhaka: true, codSelected: false, bkashEnabled: false })).toBe(false);
  });

  it("shows personal Send Money instructions, customer reference and pending verification", () => {
    const text = manualAdvanceMessage("৳150", "  Naim   Ahmed  ");
    expect(KINGDROPP_ADVANCE_PERSONAL_NUMBER).toBe("01726006111");
    expect(paymentReferenceName("  Naim   Ahmed ")).toBe("Naim Ahmed");
    expect(text).toContain("bKash Send Money");
    expect(text).toContain("personal number 01726006111");
    expect(text).toContain('"Naim Ahmed"');
    expect(text).toContain("Reference");
    expect(text).toContain("TrxID");
    expect(text).toContain("verify receipt before dispatch");
    expect(text).not.toContain("Payment confirmed");
  });

  it("requires full amount, independently verified receipt and valid TrxID", () => {
    expect(validateAdvanceVerification(150, 150, "ABC1234567", true)).toBeNull();
    expect(validateAdvanceVerification(0, 150, "", false)).toBeNull();
    expect(validateAdvanceVerification(50, 150, "ABC1234567", true)).toMatch(/full delivery charge/);
    expect(validateAdvanceVerification(150, 150, "ABC1234567", false)).toMatch(/independently verified/);
    expect(validateAdvanceVerification(150, 150, "", true)).toMatch(/transaction ID/);
    expect(validateAdvanceVerification(150, 150, "123", true)).toMatch(/transaction ID/);
  });
  it("blocks courier booking until the outside-Dhaka COD advance is verified", () => {
    const order = { paymentMethod: "COD", district: "Chattogram", deliveryCharge: 150, deliveryAdvancePaid: 0 };
    expect(requiresVerifiedAdvanceForCourier(order)).toBe(true);
    expect(requiresVerifiedAdvanceForCourier({ ...order, deliveryAdvancePaid: 150 })).toBe(false);
    expect(requiresVerifiedAdvanceForCourier({ ...order, district: "Dhaka" })).toBe(false);
    expect(requiresVerifiedAdvanceForCourier({ ...order, paymentMethod: "BKASH" })).toBe(false);
    expect(requiresVerifiedAdvanceForCourier({ ...order, deliveryCharge: 0 })).toBe(false);
  });

});
