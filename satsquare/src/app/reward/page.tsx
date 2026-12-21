"use client";

import AdminShell from "@/components/admin/AdminShell";
import DataTable, { type Column } from "@/components/admin/DataTable";
import { useList } from "@/hooks/useList";
import { RewardDTO } from "@/types/rewardDTO";

const COLUMNS: Column<RewardDTO>[] = [
  { label: "Sponsor", render: (reward) => reward.sponsor },
  { label: "Wallet", render: (reward) => reward.portefeuille },
  { label: "Amount", number: true, render: (reward) => `${reward.montant.toLocaleString("en")} sats` },
];
const search = (reward: RewardDTO) => reward.sponsor;

export default function RewardsPage() {
  const { rows, failed, reload } = useList<RewardDTO>("/api/rewards");
  return (
    <AdminShell title="Rewards">
      <DataTable name="rewards" rows={rows} failed={failed} onRetry={reload} columns={COLUMNS} search={search} />
    </AdminShell>
  );
}
