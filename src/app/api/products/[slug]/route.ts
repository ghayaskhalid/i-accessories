import { NextRequest, NextResponse } from "next/server";
import { getProductBySlug } from "@/lib/products";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const { product, dbConnected } = await getProductBySlug(slug);

  if (!dbConnected) {
    return NextResponse.json(
      { error: "Database is not configured" },
      { status: 503 }
    );
  }

  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  return NextResponse.json({ product });
}
