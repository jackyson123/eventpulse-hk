import { getDataset } from "@/lib/lcsd";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const force = url.searchParams.get("refresh") === "1";
  try {
    const dataset = await getDataset({ force });
    return Response.json(dataset, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
        "X-Data-Source": dataset.meta.source,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "LCSD data unavailable";
    return Response.json({ error: message }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
