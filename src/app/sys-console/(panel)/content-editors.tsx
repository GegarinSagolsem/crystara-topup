"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import clsx from "clsx";
import { AdminForm, ConfirmButton, Field, FormMessage, ImageField, Input, Select, SubmitButton, Textarea, Toggle } from "@/components/admin/ui";
import { deleteBanner, deleteEvent, saveBanner, saveEvent } from "./content-actions";
import { uploadImage } from "./upload-action";

export type GameOption = { id: string; name: string };

export type BannerRow = {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  ctaLabel: string | null;
  ctaHref: string | null;
  gameId: string | null;
  placement: "home" | "game";
  isActive: boolean;
  startsAt: string;
  endsAt: string;
  sortOrder: number;
  live: boolean;
};

export type EventRow = {
  id: string;
  title: string;
  summary: string | null;
  body: string | null;
  imageUrl: string | null;
  gameId: string | null;
  isActive: boolean;
  startsAt: string;
  endsAt: string;
  sortOrder: number;
  live: boolean;
};

function Schedule({ startsAt, endsAt }: { startsAt: string; endsAt: string }) {
  return (
    <>
      <Field label="Starts (IST)" name="startsAt" hint="Empty = immediately">
        <Input type="datetime-local" name="startsAt" defaultValue={startsAt} />
      </Field>
      <Field label="Ends (IST)" name="endsAt" hint="Empty = never">
        <Input type="datetime-local" name="endsAt" defaultValue={endsAt} />
      </Field>
    </>
  );
}

function GameSelect({ games, value }: { games: GameOption[]; value: string | null }) {
  return (
    <Select name="gameId" defaultValue={value ?? ""}>
      <option value="">— None —</option>
      {games.map((g) => (
        <option key={g.id} value={g.id}>
          {g.name}
        </option>
      ))}
    </Select>
  );
}

function Row({ image, title, sub, live, active, onEdit }: { image: string | null; title: string; sub: string; live: boolean; active: boolean; onEdit: () => void }) {
  return (
    <div className={clsx("flex items-center gap-4 px-4 py-3", !active && "opacity-50")}>
      <span className="relative h-12 w-20 shrink-0 overflow-hidden rounded-md bg-ink">{image ? <img src={image} alt="" className="absolute inset-0 size-full object-cover" /> : null}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-medium">{title}</p>
        <p className="truncate text-[11px] text-faint">{sub}</p>
      </div>
      <span className={clsx("rounded-full border px-2 py-0.5 text-[11px]", live && active ? "border-success/40 text-success" : "border-line text-faint")}>
        {!active ? "Off" : live ? "Live" : "Scheduled / ended"}
      </span>
      <button type="button" onClick={onEdit} className="text-xs text-muted hover:text-fg">
        Edit
      </button>
    </div>
  );
}

export function BannerManager({ rows, games }: { rows: BannerRow[]; games: GameOption[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const form = (b?: BannerRow) => (
    <div className="border-b border-line bg-ink/50 p-4">
      <AdminForm action={saveBanner} onSuccess={() => setEditing(null)} className="grid gap-4 sm:grid-cols-2">
        {b ? <input type="hidden" name="id" value={b.id} /> : null}
        <div className="sm:col-span-2">
          <ImageField name="imageUrl" label="Image (wide, 21:9 works best)" defaultValue={b?.imageUrl} upload={uploadImage} />
        </div>
        <Field label="Title" name="title">
          <Input name="title" defaultValue={b?.title} required />
        </Field>
        <Field label="Subtitle" name="subtitle">
          <Input name="subtitle" defaultValue={b?.subtitle ?? ""} />
        </Field>
        <Field label="Button label" name="ctaLabel">
          <Input name="ctaLabel" defaultValue={b?.ctaLabel ?? ""} placeholder="Top up now" />
        </Field>
        <Field label="Button link" name="ctaHref" hint="/g/free-fire or https://…">
          <Input name="ctaHref" defaultValue={b?.ctaHref ?? ""} />
        </Field>
        <Field label="Placement" name="placement">
          <Select name="placement" defaultValue={b?.placement ?? "home"}>
            <option value="home">Home page carousel</option>
            <option value="game">Top of a game page</option>
          </Select>
        </Field>
        <Field label="Game" name="gameId" hint="Required for game-page banners">
          <GameSelect games={games} value={b?.gameId ?? null} />
        </Field>
        <Schedule startsAt={b?.startsAt ?? ""} endsAt={b?.endsAt ?? ""} />
        <Field label="Sort order" name="sortOrder">
          <Input type="number" name="sortOrder" min={0} defaultValue={b?.sortOrder ?? 0} />
        </Field>
        <div className="flex items-end">
          <Toggle name="isActive" defaultChecked={b?.isActive ?? true} label="Active" />
        </div>
        <div className="flex items-center gap-3 sm:col-span-2">
          <SubmitButton>{b ? "Save banner" : "Create banner"}</SubmitButton>
          <button type="button" onClick={() => setEditing(null)} className="text-xs text-muted hover:text-fg">
            Cancel
          </button>
          <FormMessage />
        </div>
      </AdminForm>
      {b ? (
        <AdminForm action={deleteBanner} className="mt-2 text-right">
          <input type="hidden" name="id" value={b.id} />
          <ConfirmButton message="Delete this banner?">Delete banner</ConfirmButton>
        </AdminForm>
      ) : null}
    </div>
  );

  return (
    <section className="rounded-xl border border-line bg-surface/60">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 className="text-[13px] font-semibold">Banners</h2>
        <button type="button" onClick={() => setEditing("new")} className="h-8 rounded-lg bg-fg px-3 text-xs font-medium text-ink">
          New banner
        </button>
      </div>
      {editing === "new" ? form() : null}
      <ul className="divide-y divide-line">
        {rows.map((b) => (
          <li key={b.id}>
            {editing === b.id ? (
              form(b)
            ) : (
              <Row image={b.imageUrl} title={b.title} sub={`${b.placement === "home" ? "Home" : "Game page"} · ${b.ctaHref ?? "no link"}`} live={b.live} active={b.isActive} onEdit={() => setEditing(b.id)} />
            )}
          </li>
        ))}
        {rows.length === 0 && editing !== "new" ? <li className="px-4 py-10 text-center text-sm text-faint">No banners yet.</li> : null}
      </ul>
    </section>
  );
}

export function EventManager({ rows, games }: { rows: EventRow[]; games: GameOption[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const form = (e?: EventRow) => (
    <div className="border-b border-line bg-ink/50 p-4">
      <AdminForm action={saveEvent} onSuccess={() => setEditing(null)} className="grid gap-4 sm:grid-cols-2">
        {e ? <input type="hidden" name="id" value={e.id} /> : null}
        <div className="sm:col-span-2">
          <ImageField name="imageUrl" label="Image (optional, 3:2)" defaultValue={e?.imageUrl} upload={uploadImage} />
        </div>
        <Field label="Title" name="title">
          <Input name="title" defaultValue={e?.title} required />
        </Field>
        <Field label="Game" name="gameId" hint="Also shows on that game's page">
          <GameSelect games={games} value={e?.gameId ?? null} />
        </Field>
        <Field label="Summary" name="summary" className="sm:col-span-2">
          <Input name="summary" defaultValue={e?.summary ?? ""} maxLength={240} />
        </Field>
        <Field label="Details" name="body" className="sm:col-span-2">
          <Textarea name="body" defaultValue={e?.body ?? ""} />
        </Field>
        <Schedule startsAt={e?.startsAt ?? ""} endsAt={e?.endsAt ?? ""} />
        <Field label="Sort order" name="sortOrder">
          <Input type="number" name="sortOrder" min={0} defaultValue={e?.sortOrder ?? 0} />
        </Field>
        <div className="flex items-end">
          <Toggle name="isActive" defaultChecked={e?.isActive ?? true} label="Active" />
        </div>
        <div className="flex items-center gap-3 sm:col-span-2">
          <SubmitButton>{e ? "Save event" : "Create event"}</SubmitButton>
          <button type="button" onClick={() => setEditing(null)} className="text-xs text-muted hover:text-fg">
            Cancel
          </button>
          <FormMessage />
        </div>
      </AdminForm>
      {e ? (
        <AdminForm action={deleteEvent} className="mt-2 text-right">
          <input type="hidden" name="id" value={e.id} />
          <ConfirmButton message="Delete this event?">Delete event</ConfirmButton>
        </AdminForm>
      ) : null}
    </div>
  );

  return (
    <section className="rounded-xl border border-line bg-surface/60">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 className="text-[13px] font-semibold">Events</h2>
        <button type="button" onClick={() => setEditing("new")} className="h-8 rounded-lg bg-fg px-3 text-xs font-medium text-ink">
          New event
        </button>
      </div>
      {editing === "new" ? form() : null}
      <ul className="divide-y divide-line">
        {rows.map((e) => (
          <li key={e.id}>
            {editing === e.id ? form(e) : <Row image={e.imageUrl} title={e.title} sub={e.summary ?? ""} live={e.live} active={e.isActive} onEdit={() => setEditing(e.id)} />}
          </li>
        ))}
        {rows.length === 0 && editing !== "new" ? <li className="px-4 py-10 text-center text-sm text-faint">No events yet.</li> : null}
      </ul>
    </section>
  );
}
