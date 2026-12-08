import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { runAutomaticSteadfastSync } from "@/lib/courier/steadfast-auto-sync";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Explicit opt-in prevents accidental billing, requests or live-order
  // changes before the operator has verified their Steadfast integration.
  if (process.env.STEADFAST_AUTO_SYNC_ENABLED !== "true") {
    return NextResponse.json({ ok: true, enabled: false, message: "Automatic Steadfast sync is disabled." });
  }

  try {
    const summary = await runAutomaticSteadfastSync();
    if (summary.updated > 0) {
      revalidatePath("/admin/orders");
      revalidatePath("/account/orders");
    }
    return NextResponse.json({ ok: true, ...summary });
  } catch (error) {
    console.error("Automatic Steadfast sync failed", error);
    return NextResponse.json({ ok: false, error: "Steadfast auto-sync failed; check server logs." }, { status: 500 });
  }
}
