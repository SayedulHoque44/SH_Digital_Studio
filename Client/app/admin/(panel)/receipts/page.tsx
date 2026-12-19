import type { Metadata } from "next";
import ReceiptGenerator from "@/components/features/Admin/Receipts/ReceiptGenerator";

export const metadata: Metadata = { title: "Receipts" };

export default function AdminReceiptsPage() {
  return <ReceiptGenerator />;
}
