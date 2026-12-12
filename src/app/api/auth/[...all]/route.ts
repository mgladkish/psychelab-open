import { handleApplicationStaffAuthRequest } from "@/server/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = handleApplicationStaffAuthRequest;
export const POST = handleApplicationStaffAuthRequest;
