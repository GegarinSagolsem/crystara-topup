"use client";

/* eslint-disable @next/next/no-img-element */
import { createContext, useActionState, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import clsx from "clsx";
import type { ActionState } from "@/lib/admin";

type Action = (state: ActionState, fd: FormData) => Promise<ActionState>;

const FormCtx = createContext<ActionState>(null);

/** <form> bound to a server action with inline success / error feedback. */
export function AdminForm({
  action,
  children,
  className,
  resetOnSuccess,
  onSuccess,
}: {
  action: Action;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  onSuccess?: (s: ActionState) => void;
}) {
  const [state, formAction] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) {
      if (resetOnSuccess) ref.current?.reset();
      onSuccess?.(state);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  return (
    <FormCtx.Provider value={state}>
      <form ref={ref} action={formAction} className={className} noValidate>
        {children}
      </form>
    </FormCtx.Provider>
  );
}

export const useFormResult = () => useContext(FormCtx);

export function FormMessage({ className }: { className?: string }) {
  const state = useFormResult();
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- re-show on every new result
    setVisible(true);
    if (state?.ok) {
      const t = setTimeout(() => setVisible(false), 2500);
      return () => clearTimeout(t);
    }
  }, [state]);
  if (!state || !visible) return null;
  return (
    <p role={state.ok ? "status" : "alert"} className={clsx("text-sm", state.ok ? "text-success" : "text-danger", className)}>
      {state.ok ? (state.message ?? "Saved") : state.error}
    </p>
  );
}

export function SubmitButton({ children, variant = "primary", className, name, value }: { children: ReactNode; variant?: "primary" | "ghost" | "danger"; className?: string; name?: string; value?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      className={clsx(
        "inline-flex h-9 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors disabled:opacity-60",
        variant === "primary" && "bg-fg text-ink hover:bg-white",
        variant === "ghost" && "border border-line text-muted hover:border-line-strong hover:text-fg",
        variant === "danger" && "border border-danger/40 text-danger hover:bg-danger/10",
        className,
      )}
    >
      {pending ? <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" /> : null}
      {children}
    </button>
  );
}

export function Field({ label, name, hint, children, className }: { label: string; name?: string; hint?: string; children: ReactNode; className?: string }) {
  const state = useFormResult();
  const err = name ? state?.fieldErrors?.[name] : undefined;
  return (
    <label className={clsx("block", className)}>
      <span className="mb-1.5 block text-xs font-medium text-muted">{label}</span>
      {children}
      {err ? <span className="mt-1 block text-xs text-danger">{err}</span> : hint ? <span className="mt-1 block text-xs text-faint">{hint}</span> : null}
    </label>
  );
}

export const inputCls =
  "h-9 w-full rounded-lg border border-line bg-ink px-3 text-sm outline-none transition-colors placeholder:text-faint focus:border-accent disabled:opacity-60";

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={clsx(inputCls, props.className)} />;
}
export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={clsx(inputCls, "h-auto min-h-24 py-2 leading-relaxed", props.className)} />;
}
export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={clsx(inputCls, props.className)} />;
}

export function Toggle({ name, defaultChecked, label }: { name: string; defaultChecked?: boolean; label: string }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
      <span className="relative h-5 w-9 rounded-full bg-line-strong transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-accent peer-checked:after:translate-x-4 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-accent-2" />
      <span className="text-muted">{label}</span>
    </label>
  );
}

/**
 * Image picker: upload a file (server re-encodes it) or paste a URL.
 * The chosen URL is submitted through a hidden input named `name`.
 */
export function ImageField({
  name,
  label,
  defaultValue,
  upload,
  aspect = "aspect-video",
}: {
  name: string;
  label: string;
  defaultValue?: string | null;
  upload: (fd: FormData) => Promise<{ ok: boolean; url?: string; error?: string }>;
  aspect?: string;
}) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const state = useFormResult();
  const fieldErr = state?.fieldErrors?.[name];

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setErr("Max 5 MB");
      return;
    }
    setBusy(true);
    setErr(null);
    const fd = new FormData();
    fd.set("file", file);
    const res = await upload(fd);
    setBusy(false);
    if (res.ok && res.url) setUrl(res.url);
    else setErr(res.error ?? "Upload failed");
  }

  return (
    <div>
      <span className="mb-1.5 block text-xs font-medium text-muted">{label}</span>
      <div className="flex gap-3">
        <div className={clsx("relative w-32 shrink-0 overflow-hidden rounded-lg border border-line bg-ink", aspect)}>
          {url ? <img src={url} alt="" className="absolute inset-0 size-full object-cover" /> : <span className="absolute inset-0 grid place-items-center text-[10px] text-faint">No image</span>}
          {busy ? <span className="absolute inset-0 grid place-items-center bg-ink/70 text-xs">Uploading…</span> : null}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <input type="hidden" name={name} value={url} />
          <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://… or /images/…" aria-label={`${label} URL`} />
          <div className="flex items-center gap-2">
            <label className="inline-flex h-8 cursor-pointer items-center rounded-lg border border-line px-3 text-xs text-muted hover:text-fg">
              Upload
              <input type="file" accept="image/png,image/jpeg,image/webp,image/avif" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
            </label>
            {url ? (
              <button type="button" onClick={() => setUrl("")} className="text-xs text-faint hover:text-danger">
                Remove
              </button>
            ) : null}
          </div>
          {err || fieldErr ? <p className="text-xs text-danger">{err ?? fieldErr}</p> : null}
        </div>
      </div>
    </div>
  );
}

export function ConfirmButton({ children, message, className }: { children: ReactNode; message: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
      className={clsx("text-xs text-faint transition-colors hover:text-danger disabled:opacity-50", className)}
    >
      {children}
    </button>
  );
}
