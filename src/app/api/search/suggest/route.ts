import { NextResponse, type NextRequest } from "next/server";
import { getSuggestions } from "@/services/catalog";

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").slice(0, 60);
  const suggestions = await getSuggestions(q);
  return NextResponse.json({ suggestions }, { headers: { "Cache-Control": "public, max-age=30, s-maxage=60" } });
}
