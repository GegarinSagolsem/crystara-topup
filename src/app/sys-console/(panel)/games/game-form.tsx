"use client";

import { useState } from "react";
import type { Game, GameField } from "@/db/schema";
import { AdminForm, ConfirmButton, Field, FormMessage, ImageField, Input, SubmitButton, Textarea, Toggle, inputCls } from "@/components/admin/ui";
import { uploadImage } from "../upload-action";
import { deleteGame, saveGame } from "./actions";

const PRESETS: Record<string, GameField[]> = {
  "Player ID": [{ key: "player_id", label: "Player ID", placeholder: "e.g. 123456789", pattern: "\\d{5,12}" }],
  "Player ID + Zone ID": [
    { key: "player_id", label: "Player ID", pattern: "\\d{5,12}" },
    { key: "zone_id", label: "Zone ID", pattern: "\\d{3,6}" },
  ],
  "UID + Server": [
    { key: "uid", label: "UID", pattern: "\\d{9,10}" },
    { key: "server", label: "Server", options: ["Asia", "America", "Europe"] },
  ],
};

export function GameForm({ game }: { game?: Game }) {
  const [fields, setFields] = useState<GameField[]>(game?.inputFields ?? PRESETS["Player ID"]);
  const [slug, setSlug] = useState(game?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(game));

  const update = (i: number, patch: Partial<GameField>) => setFields((f) => f.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  return (
    <div className="space-y-6">
      <AdminForm action={saveGame} className="space-y-6">
        {game ? <input type="hidden" name="id" value={game.id} /> : null}
        <input type="hidden" name="inputFields" value={JSON.stringify(fields)} />

        <section className="grid gap-4 rounded-xl border border-line bg-surface/60 p-4 sm:grid-cols-2">
          <Field label="Name" name="name">
            <Input
              name="name"
              defaultValue={game?.name}
              required
              onChange={(e) => {
                if (!slugTouched) setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
              }}
            />
          </Field>
          <Field label="URL slug" name="slug" hint={`Store URL: /g/${slug || "…"}`}>
            <Input
              name="slug"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value);
              }}
              required
            />
          </Field>
          <Field label="Publisher" name="publisher">
            <Input name="publisher" defaultValue={game?.publisher ?? ""} />
          </Field>
          <Field label="Currency name" name="currencyName" hint="Diamonds, UC, Genesis Crystals…">
            <Input name="currencyName" defaultValue={game?.currencyName ?? "Diamonds"} required />
          </Field>
          <Field label="Tagline" name="tagline" className="sm:col-span-2">
            <Input name="tagline" defaultValue={game?.tagline ?? ""} />
          </Field>
          <Field label="Description" name="description" className="sm:col-span-2">
            <Textarea name="description" defaultValue={game?.description ?? ""} />
          </Field>
        </section>

        <section className="grid gap-4 rounded-xl border border-line bg-surface/60 p-4 sm:grid-cols-2">
          <ImageField name="coverUrl" label="Cover / poster (3:4)" defaultValue={game?.coverUrl} upload={uploadImage} aspect="aspect-[3/4]" />
          <div className="space-y-4">
            <Field label="Accent colour" name="accentColor" hint="Optional — tints the game page.">
              <Input name="accentColor" defaultValue={game?.accentColor ?? ""} placeholder="#f5b301" />
            </Field>
            <Field label="Sort order" name="sortOrder" hint="Lower shows first.">
              <Input name="sortOrder" type="number" min={0} defaultValue={game?.sortOrder ?? 0} />
            </Field>
            <div className="flex flex-col gap-3 pt-1">
              <Toggle name="isActive" defaultChecked={game?.isActive ?? true} label="Live on the store" />
              <Toggle name="isFeatured" defaultChecked={game?.isFeatured ?? false} label="Featured" />
            </div>
          </div>
          <input type="hidden" name="iconUrl" value={game?.iconUrl ?? ""} />
        </section>

        <section className="rounded-xl border border-line bg-surface/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[13px] font-semibold">Customer fields</h2>
              <p className="text-xs text-muted">What the customer must enter so you can deliver.</p>
            </div>
            <div className="flex flex-wrap gap-1">
              {Object.keys(PRESETS).map((p) => (
                <button key={p} type="button" onClick={() => setFields(PRESETS[p])} className="rounded-md border border-line px-2 py-1 text-[11px] text-muted hover:text-fg">
                  {p}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-4 space-y-3">
            {fields.map((f, i) => (
              <div key={i} className="grid gap-2 rounded-lg border border-line bg-ink/60 p-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
                <input className={inputCls} placeholder="Label (Player ID)" value={f.label} onChange={(e) => update(i, { label: e.target.value })} aria-label="Field label" />
                <input className={inputCls + " font-mono"} placeholder="key (player_id)" value={f.key} onChange={(e) => update(i, { key: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "") })} aria-label="Field key" />
                <input
                  className={inputCls + " font-mono"}
                  placeholder={f.options ? "Options: A, B, C" : "Pattern: \\d{5,12} (optional)"}
                  value={f.options ? f.options.join(", ") : (f.pattern ?? "")}
                  onChange={(e) =>
                    f.options
                      ? update(i, { options: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })
                      : update(i, { pattern: e.target.value || undefined })
                  }
                  aria-label="Validation"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => update(i, f.options ? { options: undefined } : { options: ["Option 1"], pattern: undefined })}
                    className="h-9 rounded-lg border border-line px-2 text-[11px] text-muted hover:text-fg"
                    title="Switch between free text and dropdown"
                  >
                    {f.options ? "Dropdown" : "Text"}
                  </button>
                  <button type="button" onClick={() => setFields((x) => x.filter((_, j) => j !== i))} className="h-9 px-2 text-xs text-faint hover:text-danger" aria-label="Remove field">
                    ✕
                  </button>
                </div>
              </div>
            ))}
            {fields.length < 6 ? (
              <button
                type="button"
                onClick={() => setFields((x) => [...x, { key: `field_${x.length + 1}`, label: "New field" }])}
                className="text-xs text-accent-2 hover:underline"
              >
                + Add field
              </button>
            ) : null}
          </div>
          <Field label="Help text — where to find the ID" name="instructions" className="mt-4">
            <Textarea name="instructions" defaultValue={game?.instructions ?? ""} className="min-h-16" />
          </Field>
        </section>

        <div className="flex items-center gap-3">
          <SubmitButton>{game ? "Save changes" : "Create game"}</SubmitButton>
          <FormMessage />
        </div>
      </AdminForm>

      {game ? (
        <AdminForm action={deleteGame} className="flex justify-end">
          <input type="hidden" name="id" value={game.id} />
          <ConfirmButton message={`Delete ${game.name} and all its packs? Past orders are kept.`}>Delete game</ConfirmButton>
        </AdminForm>
      ) : null}
    </div>
  );
}
