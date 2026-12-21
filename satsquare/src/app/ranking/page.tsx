"use client";

import { useMemo, useRef } from "react";
import { FaCamera } from "react-icons/fa";
import Button from "@/components/Button";
import AdminShell from "@/components/admin/AdminShell";
import DataTable, { date, type Column } from "@/components/admin/DataTable";
import { useList } from "@/hooks/useList";
import { Score } from "@/types/userRankingDTO";

const COLUMNS: Column<Score>[] = [
  { label: "Rank", render: (_, index) => <span className={`rank rank-${index + 1}`}>{index + 1}</span> },
  { label: "Player", render: (score) => score.username },
  { label: "Quiz", render: (score) => score.sujet },
  { label: "Room", render: (score) => score.room },
  { label: "Date", render: (score) => date(score.dateModification) },
  { label: "Prize", number: true, render: (score) => `${(score.satsWinner ?? 0).toLocaleString("en")} sats` },
  { label: "Points", number: true, render: (score) => score.points.toLocaleString("en") },
];
const search = (score: Score) => score.username ?? "";

export default function RankingPage() {
  const { rows, failed, reload } = useList<Score>("/api/scores");
  const table = useRef<HTMLTableElement>(null);
  const ranked = useMemo(() => rows && [...rows].sort((a, b) => b.points - a.points), [rows]);

  const saveImage = async () => {
    if (!table.current) return;
    const { default: html2canvas } = await import("html2canvas");
    const canvas = await html2canvas(table.current);
    const link = document.createElement("a");
    link.download = "ranking.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  return (
    <AdminShell
      title="Ranking"
      actions={
        <Button onClick={saveImage} disabled={!ranked?.length}>
          <FaCamera aria-hidden /> Save as image
        </Button>
      }
    >
      <DataTable
        ref={table}
        name="scores"
        rows={ranked}
        failed={failed}
        onRetry={reload}
        columns={COLUMNS}
        search={search}
      />
    </AdminShell>
  );
}
