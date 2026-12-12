import "@testing-library/jest-dom/vitest";

process.env["APP_ENV"] ??= "test";
process.env["NEXT_PUBLIC_APP_URL"] ??= "http://localhost:3000";
process.env["AI_ENABLED"] ??= "false";
process.env["AI_GLOBAL_KILL_SWITCH"] ??= "true";
