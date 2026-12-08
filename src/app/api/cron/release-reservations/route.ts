import { NextResponse } from "next/server";
import { releaseExpiredReservations } from "@/services/orders";

/** Scheduled by vercel.json. Vercel Cron sends `Authorization: Bearer $CRON_SECRET`. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const released = await releaseExpiredReservations(500);
  return NextResponse.json({ released });
}
