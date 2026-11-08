"use client";

import { useState } from "react";
import clsx from "clsx";
import type { Package } from "@/db/schema";
import { AdminForm, ConfirmButton, FormMessage, Input, SubmitButton, Toggle } from "@/components/admin/ui";
import { formatINR } from "@/lib/money";
import { deletePackage, savePackage } from "./actions";

const rupees = (p: number | null | undefined) => (p == null ? "" : String(p / 100));

export function PackagesEditor({ gameId, currency, packs }: { gameId: string; currency: string; packs: Package[] }) {
  const [editing, setEditing] = useState<string | "new" | null>(null);
  return (
    <section className="self-start rounded-xl border border-line bg-surface/60">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <div>
          <h2 className="text-[13px] font-semibold">Packs</h2>
          <p className="text-[11px] text-faint">Prices in ₹, including everything the customer pays.</p>
        </div>
        <button type="button" onClick={() => setEditing("new")} className="h-8 rounded-lg bg-fg px-3 text-xs font-medium text-ink">
          Add pack
        </button>
      </div>

      {editing === "new" ? <PackForm gameId={gameId} currency={currency} onDone={() => setEditing(null)} /> : null}

      <ul className="divide-y divide-line">
        {packs.map((p) =>
          editing === p.id ? (
            <li key={p.id}>
              <PackForm gameId={gameId} currency={currency} pack={p} onDone={() => setEditing(null)} />
            </li>
          ) : (
            <li key={p.id} className={clsx("flex items-center gap-3 px-4 py-3", !p.isActive && "opacity-50")}>
              <span className="w-8 font-mono text-[11px] text-faint">{p.sortOrder}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px]">
                  {p.name}
                  {p.badge ? <span className="ml-2 rounded bg-surface-3 px-1.5 py-0.5 text-[10px] text-muted">{p.badge}</span> : null}
                </p>
                <p className="text-[11px] text-faint">
                  {p.quantity.toLocaleString("en-IN")}
                  {p.bonus ? ` + ${p.bonus.toLocaleString("en-IN")} bonus` : ""} {currency}
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono text-[13px]">{formatINR(p.pricePaise)}</p>
                {p.comparePaise ? <p className="font-mono text-[11px] text-faint line-through">{formatINR(p.comparePaise)}</p> : null}
              </div>
              <button type="button" onClick={() => setEditing(p.id)} className="ml-2 text-xs text-muted hover:text-fg">
                Edit
              </button>
            </li>
          ),
        )}
        {packs.length === 0 && editing !== "new" ? <li className="px-4 py-8 text-center text-sm text-faint">No packs yet.</li> : null}
      </ul>
    </section>
  );
}

function PackForm({ gameId, currency, pack, onDone }: { gameId: string; currency: string; pack?: Package; onDone: () => void }) {
  return (
    <div className="border-b border-line bg-ink/50 p-4">
      <AdminForm action={savePackage} onSuccess={onDone} className="grid gap-3 sm:grid-cols-6">
        <input type="hidden" name="gameId" value={gameId} />
        {pack ? <input type="hidden" name="id" value={pack.id} /> : null}
        <label className="sm:col-span-4">
          <span className="mb-1 block text-[11px] text-muted">Name</span>
          <Input name="name" defaultValue={pack?.name} placeholder={`100 ${currency}`} required />
        </label>
        <label className="sm:col-span-2">
          <span className="mb-1 block text-[11px] text-muted">Badge</span>
          <Input name="badge" defaultValue={pack?.badge ?? ""} placeholder="Popular" maxLength={20} />
        </label>
        <label className="sm:col-span-2">
          <span className="mb-1 block text-[11px] text-muted">Quantity</span>
          <Input name="quantity" type="number" min={0} defaultValue={pack?.quantity ?? ""} required />
        </label>
        <label className="sm:col-span-2">
          <span className="mb-1 block text-[11px] text-muted">Bonus</span>
          <Input name="bonus" type="number" min={0} defaultValue={pack?.bonus ?? 0} />
        </label>
        <label className="sm:col-span-2">
          <span className="mb-1 block text-[11px] text-muted">Sort</span>
          <Input name="sortOrder" type="number" min={0} defaultValue={pack?.sortOrder ?? 0} />
        </label>
        <label className="sm:col-span-3">
          <span className="mb-1 block text-[11px] text-muted">Price (₹)</span>
          <Input name="price" inputMode="decimal" defaultValue={rupees(pack?.pricePaise)} placeholder="99" required />
        </label>
        <label className="sm:col-span-3">
          <span className="mb-1 block text-[11px] text-muted">Was (₹, optional strikethrough)</span>
          <Input name="compare" inputMode="decimal" defaultValue={rupees(pack?.comparePaise)} placeholder="129" />
        </label>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-6">
          <Toggle name="isActive" defaultChecked={pack?.isActive ?? true} label="Available" />
          <span className="flex-1" />
          <button type="button" onClick={onDone} className="text-xs text-muted hover:text-fg">
            Cancel
          </button>
          <SubmitButton>{pack ? "Save pack" : "Add pack"}</SubmitButton>
        </div>
        <FormMessage className="sm:col-span-6" />
      </AdminForm>
      {pack ? (
        <AdminForm action={deletePackage} onSuccess={onDone} className="mt-2 text-right">
          <input type="hidden" name="id" value={pack.id} />
          <ConfirmButton message={`Delete "${pack.name}"? Past orders keep their details.`}>Delete pack</ConfirmButton>
        </AdminForm>
      ) : null}
    </div>
  );
}
