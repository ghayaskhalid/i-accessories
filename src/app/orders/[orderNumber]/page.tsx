import { notFound } from "next/navigation";
import { OrderReceipt } from "@/components/OrderReceipt";
import { SetupNotice } from "@/components/SetupNotice";
import { getOrderByIdOrNumber } from "@/lib/orders";
import { isDatabaseConfigured } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function OrderByNumberPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  if (!isDatabaseConfigured()) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <SetupNotice dbConnected={false} />
      </div>
    );
  }

  const { orderNumber } = await params;
  const order = await getOrderByIdOrNumber(orderNumber);

  if (!order) {
    notFound();
  }

  return <OrderReceipt order={order} />;
}
