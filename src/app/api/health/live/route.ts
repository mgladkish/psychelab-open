export const dynamic = "force-dynamic";

export function GET(): Response {
  return Response.json(
    { status: "ok", service: "psychelab-open" },
    { headers: { "cache-control": "no-store" } },
  );
}
