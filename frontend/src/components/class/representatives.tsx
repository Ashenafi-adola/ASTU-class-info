"use client";
import ReportButton from "@/components/reports/report-button";
import { list, row } from "@/components/ui/styles";
import { useQuery } from "@/hooks/use-query";
import { listRepresentatives } from "@/libs/api";

export default function Representatives({ room }: { room: string }) {
  const { data } = useQuery(`representatives:${room}`, () => listRepresentatives(room), { staleMs: 5_000 });
  if (!data?.length) return null;
  return (
    <>
      <h2 className="mt-4">Class representatives</h2>
      <ul className={`${list} mb-4`}>{data.map((person) => (
        <li key={person.id} className={row}>
          <strong>{person.full_name}</strong>
          <ReportButton type="account" id={person.id} label="Report account" />
        </li>
      ))}</ul>
    </>
  );
}
