import { NextRequest, NextResponse } from "next/server";
import { getProducts } from "@/lib/products";
import { productQuerySchema } from "@/lib/validators";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const parsed = productQuerySchema.safeParse({
    category: sp.get("category") ?? undefined,
    model: sp.get("model") ?? undefined,
    q: sp.get("q") ?? undefined,
    sort: sp.get("sort") ?? undefined,
    featured: sp.get("featured") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query parameters", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const result = await getProducts(parsed.data);
  return NextResponse.json(result);
}
