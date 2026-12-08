import { getLocale } from "next-intl/server";
import type { NextRequest } from "next/server";
import { findPlaces } from "@/shared/api";

export async function GET(request: NextRequest) {
  const query = (request.nextUrl.searchParams.get("q") ?? "").slice(0, 100);
  const locale = await getLocale();
  const countries = new Intl.DisplayNames([locale], { type: "region" });
  try {
    const places = await findPlaces(query, locale);
    return Response.json({
      items: places.map((place) => ({ ...place, country: countries.of(place.countryCode) ?? place.countryCode })),
    });
  } catch {
    return Response.json({ items: [] }, { status: 502 });
  }
}
