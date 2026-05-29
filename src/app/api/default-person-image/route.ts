import { NextResponse } from "next/server";
import { getDefaultPersonImage } from "@/lib/default-person-image";

export const runtime = "nodejs";

export async function GET() {
  try {
    const image = await getDefaultPersonImage();

    return new NextResponse(new Uint8Array(image.buffer), {
      headers: {
        "Cache-Control": "public, max-age=3600",
        "Content-Type": image.type,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Default image not found.";

    return NextResponse.json({ error: message }, { status: 404 });
  }
}
