import { notFound } from "next/navigation";
import { OrderReceipt } from "@/components/OrderReceipt";
import { SetupNotice } from "@/components/SetupNotice";
import { getOrderByIdOrNumber } from "@/lib/orders";
import { isDatabaseConfigured } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function OrderConfirmationByIdPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tx?: string }>;
}) {
  if (!isDatabaseConfigured()) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <SetupNotice dbConnected={false} />
      </div>
    );
  }

  const { id } = await params;
  const sp = await searchParams;
  const order = await getOrderByIdOrNumber(id);

  if (!order) {
    notFound();
  }

  return <OrderReceipt order={order} transactionId={sp.tx} />;
}
