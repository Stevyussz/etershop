import { getVouchers } from "./voucher-actions";
import VoucherManagerClient from "./VoucherManagerClient";

export const dynamic = "force-dynamic";

export default async function AdminVouchersPage() {
  const vouchers = await getVouchers();

  return <VoucherManagerClient initialVouchers={vouchers} />;
}
