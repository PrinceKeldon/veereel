import { NextResponse } from "next/server";
import { getViewerOr401, jsonError } from "@/lib/my-kilig/route-auth";
import { buildViewerExport, buildViewerExportCsv } from "@/lib/my-kilig/viewer-data";

/**
 * GET /api/my-veewatch/export?format=json|csv — one-tap export of
 * everything the account holds (GDPR Art. 20): watch states,
 * follows and shelves, plus the account's own email and display
 * name. JSON by default; CSV opens cleanly in a spreadsheet.
 * Downloaded as a file, never rendered in the browser.
 */
export async function GET(request: Request) {
  const auth = await getViewerOr401();
  if ("response" in auth) return auth.response;
  const format = new URL(request.url).searchParams.get("format") ?? "json";

  if (format === "csv") {
    const csv = await buildViewerExportCsv(auth.viewer.id);
    if (csv === null) return jsonError("That account doesn't exist.", 404);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="my-veewatch-export.csv"`,
      },
    });
  }

  const data = await buildViewerExport(auth.viewer.id);
  if (data === null) return jsonError("That account doesn't exist.", 404);
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="my-veewatch-export.json"`,
    },
  });
}
