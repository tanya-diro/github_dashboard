"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function ScanButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function runScan() {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch("/api/scan", { method: "POST" });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error ?? "Scan failed");
      const disc = j.summary?.repositoriesDiscovered;
      const proc = j.summary?.repositoriesProcessed ?? 0;
      setMessage(
        typeof disc === "number" && disc !== proc
          ? `Scan completed · ${proc} processed, ${disc} listed from GitHub`
          : `Scan completed · ${proc} repositories`,
      );
      router.refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Scan failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button type="button" onClick={() => void runScan()} disabled={loading}>
        {loading ? "Scanning…" : "Scan now"}
      </Button>
      {message ? <p className="max-w-xs text-right text-xs text-slate-500">{message}</p> : null}
    </div>
  );
}
