import { NextResponse } from "next/server";

/**
 * Gatchi domain-ownership verification endpoint.
 *
 * Gatchi (gatchi.ai) requires proving control of a target domain before a
 * scan runs. Their documented methods are: a DNS TXT record, a small
 * verification file served over HTTP, or a GitHub/GitLab connection.
 *
 * The DNS zone for *.space-z.ai is platform-managed (Alibaba Cloud DNS), so
 * we serve the verification token as a file instead. next.config.ts rewrites
 * the standard well-known file paths to this route.
 *
 * Token (public by design, safe to serve):
 * gatchi-verification=EkryFUWbdXIYCFJFPRj5KLPIobyZwkj7
 */
export const dynamic = "force-dynamic";

const GATCHI_TOKEN = "gatchi-verification=EkryFUWbdXIYCFJFPRj5KLPIobyZwkj7";

export async function GET() {
  return new NextResponse(GATCHI_TOKEN, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
      "X-Robots-Tag": "noindex",
    },
  });
}
