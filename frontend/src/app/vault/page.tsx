"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Copy,
  Eye,
  FileLock2,
  KeyRound,
  ScanSearch,
  Share2,
  ShieldAlert,
  ShieldCheck,
  UserX,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { ClientOnly } from "@/components/ClientOnly";
import type {
  ScriptVaultEntry,
  ScriptVerifyResponse,
  SharedScriptSummary,
  SimilarityMatch,
  WatermarkedScript,
} from "@/lib/types";

export default function ScriptVaultPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<"my" | "new" | "shared" | "verify">("my");
  const [myScripts, setMyScripts] = useState<ScriptVaultEntry[]>([]);
  const [sharedScripts, setSharedScripts] = useState<SharedScriptSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState("");
  const [error, setError] = useState("");

  // Create vault form
  const [title, setTitle] = useState("");
  const [logline, setLogline] = useState("");
  const [contentText, setContentText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Share & similarity states
  const [shareTargetId, setShareTargetId] = useState<number | null>(null);
  const [shareEmail, setShareEmail] = useState("");
  const [matchesByEntry, setMatchesByEntry] = useState<Record<number, SimilarityMatch[]>>({});

  // Watermarked reader
  const [activeDoc, setActiveDoc] = useState<WatermarkedScript | null>(null);

  // Public receipt verifier
  const [verifyCode, setVerifyCode] = useState("");
  const [verifyHash, setVerifyHash] = useState("");
  const [verifyResult, setVerifyResult] = useState<ScriptVerifyResponse | null>(null);

  const loadVault = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [mine, shared] = await Promise.all([
        apiFetch<ScriptVaultEntry[]>("/api/vault/me"),
        apiFetch<SharedScriptSummary[]>("/api/vault/shared-with-me"),
      ]);
      setMyScripts(mine);
      setSharedScripts(shared);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadVault();
  }, [loadVault]);

  const handleCreateEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBanner("");
    setSubmitting(true);
    try {
      const created = await apiFetch<ScriptVaultEntry>("/api/vault", {
        method: "POST",
        body: JSON.stringify({ title, logline, content_text: contentText }),
      });
      setTitle("");
      setLogline("");
      setContentText("");
      setBanner(`Timestamped! Receipt ${created.receipt_code} generated.`);
      setTab("my");
      await loadVault();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to timestamp script");
    } finally {
      setSubmitting(false);
    }
  };

  const handleShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shareTargetId) return;
    setError("");
    try {
      await apiFetch(`/api/vault/${shareTargetId}/grants`, {
        method: "POST",
        body: JSON.stringify({ recipient_email: shareEmail }),
      });
      setShareTargetId(null);
      setShareEmail("");
      setBanner("Watermarked access granted.");
      await loadVault();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to grant access");
    }
  };

  const handleRevoke = async (grantId: number) => {
    await apiFetch(`/api/vault/grants/${grantId}`, { method: "DELETE" });
    setBanner("Access revoked.");
    await loadVault();
  };

  const handleScanSimilarity = async (entryId: number) => {
    const matches = await apiFetch<SimilarityMatch[]>(`/api/vault/${entryId}/matches`);
    setMatchesByEntry((prev) => ({ ...prev, [entryId]: matches }));
    if (matches.length === 0) {
      setBanner("No overlapping public pitches detected (>= 8% match).");
    }
  };

  const handleOpenScript = async (entryId: number, needsNda: boolean) => {
    if (needsNda) {
      const accepted = window.confirm(
        "Confidentiality & Attribution Acknowledgment:\n\n" +
          "You agree not to copy, redistribute, or pitch this script without the writer's permission. " +
          "Your name, email, and timestamp will watermark this session and be logged."
      );
      if (!accepted) return;
      await apiFetch(`/api/vault/${entryId}/acknowledge`, { method: "POST" });
      await loadVault();
    }
    const doc = await apiFetch<WatermarkedScript>(`/api/vault/${entryId}/read`);
    setActiveDoc(doc);
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<ScriptVerifyResponse>("/api/vault/verify", {
      method: "POST",
      auth: false,
      body: JSON.stringify({ receipt_code: verifyCode, sha256_hash: verifyHash }),
    });
    setVerifyResult(res);
  };

  const copyText = (txt: string, label: string) => {
    navigator.clipboard.writeText(txt);
    setBanner(`${label} copied.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amberfilm">
            <FileLock2 className="h-4 w-4" />
            Anti-Plagiarism & Prior-Art Proof
          </div>
          <h1 className="font-serif text-3xl text-ink">Script IP Vault</h1>
          <p className="text-sm text-muted">
            Timestamp scripts with SHA-256 receipts, share privately with per-viewer watermarks, and
            scan public projects for overlap.
          </p>
        </div>
        {user && (
          <button
            type="button"
            onClick={() => setTab("new")}
            className="btn-primary text-xs"
          >
            + Timestamp New Script
          </button>
        )}
      </div>

      {banner && (
        <div className="rounded-xl border border-sage/40 bg-sage/10 px-4 py-3 text-xs text-sage">
          {banner}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-terracotta/40 bg-terracotta/10 px-4 py-3 text-xs text-terracotta">
          {error}
        </div>
      )}

      {/* Tabs */}
      <ClientOnly>
        <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
          {user && (
            <>
              <button
                type="button"
                onClick={() => setTab("my")}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium ${
                  tab === "my" ? "bg-amberfilm text-canvas" : "bg-surface text-muted"
                }`}
              >
                My Protected Scripts ({myScripts.length})
              </button>
              <button
                type="button"
                onClick={() => setTab("new")}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium ${
                  tab === "new" ? "bg-amberfilm text-canvas" : "bg-surface text-muted"
                }`}
              >
                Timestamp New Script
              </button>
              <button
                type="button"
                onClick={() => setTab("shared")}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium ${
                  tab === "shared" ? "bg-amberfilm text-canvas" : "bg-surface text-muted"
                }`}
              >
                Shared With Me ({sharedScripts.length})
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setTab("verify")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-medium ${
              tab === "verify" || !user ? "bg-amberfilm text-canvas" : "bg-surface text-muted"
            }`}
          >
            Verify Receipt / SHA-256
          </button>
        </div>
      </ClientOnly>

      {/* Honest Legal Notice */}
      <div className="card-panel flex items-start gap-3 p-4 text-xs text-muted">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amberfilm" />
        <p>
          SHA-256 receipts, watermarks, and access logs provide verifiable audit evidence of
          creation date and who viewed your script. For formal statutory copyright protection, also
          register finished scripts with{" "}
          <strong className="text-ink">SWA India (Screenwriters Association)</strong> or the
          Copyright Office before wide pitching.
        </p>
      </div>

      {!user && tab !== "verify" ? (
        <div className="card-panel p-8 text-center">
          <p className="text-sm text-muted">Sign in to timestamp scripts or view shared treatments.</p>
          <Link href="/login" className="btn-primary mt-4 text-xs">
            Sign in
          </Link>
        </div>
      ) : tab === "new" ? (
        <form onSubmit={handleCreateEntry} className="card-panel space-y-4 p-6">
          <h2 className="font-serif text-xl text-ink">Timestamp Script or Treatment</h2>
          <div>
            <label className="mb-1 block text-xs text-muted">Script / Concept Title *</label>
            <input
              required
              minLength={2}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input-field"
              placeholder="e.g., Midnight Local — Full Screenplay Draft 1"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted">Short Logline (optional)</label>
            <input
              value={logline}
              onChange={(e) => setLogline(e.target.value)}
              className="input-field"
              placeholder="1-sentence summary shown only to people you invite"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted">
              Script / Synopsis / Treatment Text * (min 20 chars — kept private)
            </label>
            <textarea
              required
              minLength={20}
              rows={8}
              value={contentText}
              onChange={(e) => setContentText(e.target.value)}
              className="input-field font-mono text-xs"
              placeholder="Paste your scenes, treatment, or screenplay text here. Server generates an immutable SHA-256 hash + UTC timestamp..."
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary text-xs">
            <KeyRound className="h-3.5 w-3.5" />
            {submitting ? "Generating SHA-256 Proof..." : "Lock & Generate Timestamp Receipt"}
          </button>
        </form>
      ) : tab === "my" && user ? (
        loading ? (
          <div className="card-panel h-48 animate-pulse p-6" />
        ) : myScripts.length === 0 ? (
          <div className="card-panel p-8 text-center text-sm text-muted">
            No protected scripts yet. Timestamp your first screenplay or treatment above.
          </div>
        ) : (
          <div className="space-y-4">
            {myScripts.map((entry) => {
              const matches = matchesByEntry[entry.id];
              return (
                <div key={entry.id} className="card-panel space-y-4 p-5">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-sage/40 bg-sage/10 px-2.5 py-0.5 text-[11px] font-semibold text-sage">
                          {entry.receipt_code}
                        </span>
                        <span className="text-[11px] text-muted">
                          {new Date(entry.timestamp_iso).toLocaleString()}
                        </span>
                      </div>
                      <h3 className="text-lg font-semibold text-ink">{entry.title}</h3>
                      {entry.logline && <p className="text-xs text-muted">{entry.logline}</p>}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenScript(entry.id, false)}
                        className="btn-secondary py-1.5 text-xs"
                      >
                        <Eye className="h-3.5 w-3.5" /> Read
                      </button>
                      <button
                        type="button"
                        onClick={() => setShareTargetId(entry.id)}
                        className="btn-primary py-1.5 text-xs"
                      >
                        <Share2 className="h-3.5 w-3.5" /> Share Privately
                      </button>
                      <button
                        type="button"
                        onClick={() => handleScanSimilarity(entry.id)}
                        className="btn-secondary py-1.5 text-xs"
                      >
                        <ScanSearch className="h-3.5 w-3.5" /> Plagiarism Scan
                      </button>
                    </div>
                  </div>

                  {/* SHA-256 Receipt Box */}
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-canvas px-3 py-2 text-[11px]">
                    <span className="truncate font-mono text-muted">
                      SHA-256: <span className="text-ink">{entry.sha256_hash}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText(entry.sha256_hash, "SHA-256 hash")}
                      className="shrink-0 text-amberfilm hover:underline inline-flex items-center gap-1"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  </div>

                  {/* Similarity Scan Results */}
                  {matches && (
                    <div className="rounded-xl border border-amberfilm/30 bg-amberfilm/5 p-3 space-y-2">
                      <p className="text-xs font-semibold text-amberfilm">
                        Public Project Overlap Scan ({matches.length} matches &ge; 8%)
                      </p>
                      {matches.length === 0 ? (
                        <p className="text-xs text-muted">No matching public project pitches found.</p>
                      ) : (
                        matches.map((m) => (
                          <div
                            key={`${m.target_type}-${m.target_id}`}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-canvas px-3 py-2 text-xs"
                          >
                            <div>
                              <Link
                                href={`/projects/${m.target_id}`}
                                className="font-semibold text-ink hover:text-amberfilm"
                              >
                                {m.title}
                              </Link>{" "}
                              <span className="text-muted">by {m.creator_name}</span>
                              {m.overlap_phrases.length > 0 && (
                                <p className="text-[10px] text-muted">
                                  Overlap: &ldquo;{m.overlap_phrases.join('", "')}&rdquo;
                                </p>
                              )}
                            </div>
                            <span className="rounded-full bg-terracotta/20 px-2 py-0.5 font-semibold text-terracotta">
                              {m.similarity_percent}% overlap
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {/* Grants & Access Audit Log */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-lg border border-white/10 bg-canvas p-3 space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                        Authorized Readers ({entry.grants.filter((g) => !g.is_revoked).length})
                      </p>
                      {entry.grants.filter((g) => !g.is_revoked).length === 0 ? (
                        <p className="text-xs text-muted">Private — only you can read.</p>
                      ) : (
                        entry.grants
                          .filter((g) => !g.is_revoked)
                          .map((g) => (
                            <div
                              key={g.id}
                              className="flex items-center justify-between gap-2 text-xs"
                            >
                              <div>
                                <p className="text-ink">{g.recipient_name}</p>
                                <p className="text-[10px] text-muted">
                                  {g.nda_acknowledged ? "NDA Accepted" : "Pending NDA"}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRevoke(g.id)}
                                className="inline-flex items-center gap-1 text-[11px] text-terracotta hover:underline"
                              >
                                <UserX className="h-3 w-3" /> Revoke
                              </button>
                            </div>
                          ))
                      )}
                    </div>

                    <div className="rounded-lg border border-white/10 bg-canvas p-3 space-y-1.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                        Watermarked Access Log ({entry.views_count})
                      </p>
                      {entry.access_logs.length === 0 ? (
                        <p className="text-xs text-muted">No reads logged yet.</p>
                      ) : (
                        entry.access_logs.slice(0, 4).map((log) => (
                          <p key={log.id} className="text-[11px] text-muted">
                            <span className="text-ink">{log.viewer_name}</span> ({log.action}) ·{" "}
                            {new Date(log.created_at).toLocaleString()}
                          </p>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : tab === "shared" && user ? (
        sharedScripts.length === 0 ? (
          <div className="card-panel p-8 text-center text-sm text-muted">
            No private scripts shared with you yet.
          </div>
        ) : (
          <div className="space-y-3">
            {sharedScripts.map((s) => (
              <div
                key={s.vault_entry_id}
                className="card-panel flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <span className="text-[11px] font-semibold text-amberfilm">{s.receipt_code}</span>
                  <h3 className="text-base font-semibold text-ink">{s.title}</h3>
                  <p className="text-xs text-muted">Shared by {s.owner_name}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleOpenScript(s.vault_entry_id, !s.nda_acknowledged)}
                  className="btn-primary text-xs"
                >
                  <Eye className="h-3.5 w-3.5" />
                  {s.nda_acknowledged ? "Read Watermarked Script" : "Accept Terms & Read"}
                </button>
              </div>
            ))}
          </div>
        )
      ) : (
        <form onSubmit={handleVerify} className="card-panel space-y-4 p-6">
          <h2 className="font-serif text-xl text-ink">Public Timestamp Receipt Verifier</h2>
          <p className="text-xs text-muted">
            Verify when a script receipt (`XTR-...`) or SHA-256 fingerprint was registered on
            Xtrocult without revealing private script contents.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-muted">Receipt Code</label>
              <input
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
                className="input-field"
                placeholder="e.g., XTR-2026-A1B2C3D4"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">Or SHA-256 Hash</label>
              <input
                value={verifyHash}
                onChange={(e) => setVerifyHash(e.target.value)}
                className="input-field font-mono text-xs"
                placeholder="64-character hex digest"
              />
            </div>
          </div>
          <button type="submit" className="btn-primary text-xs">
            <ShieldCheck className="h-3.5 w-3.5" /> Verify Timestamp
          </button>

          {verifyResult && (
            <div
              className={`rounded-xl border p-4 text-xs space-y-1.5 ${
                verifyResult.verified
                  ? "border-sage/40 bg-sage/10 text-ink"
                  : "border-terracotta/40 bg-terracotta/10 text-terracotta"
              }`}
            >
              {verifyResult.verified ? (
                <>
                  <p className="flex items-center gap-1.5 font-semibold text-sage">
                    <CheckCircle2 className="h-4 w-4" /> Verified Timestamp Proof
                  </p>
                  <p>Title: {verifyResult.title}</p>
                  <p>Author: {verifyResult.owner_name}</p>
                  <p>Receipt: {verifyResult.receipt_code}</p>
                  <p>Registered UTC: {new Date(verifyResult.timestamp_iso).toLocaleString()}</p>
                  <p className="break-all font-mono text-[10px] text-muted">
                    SHA-256: {verifyResult.sha256_hash}
                  </p>
                </>
              ) : (
                <p>No matching timestamp receipt found.</p>
              )}
            </div>
          )}
        </form>
      )}

      {/* Share Modal */}
      {shareTargetId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form onSubmit={handleShare} className="card-panel w-full max-w-md space-y-4 p-6">
            <h3 className="font-serif text-xl text-ink">Grant Watermarked Script Access</h3>
            <p className="text-xs text-muted">
              Recipient must accept confidentiality & attribution terms before viewing. Every read is
              watermarked with their identity and logged.
            </p>
            <div>
              <label className="mb-1 block text-xs text-muted">Collaborator Email *</label>
              <input
                type="email"
                required
                value={shareEmail}
                onChange={(e) => setShareEmail(e.target.value)}
                className="input-field"
                placeholder="collaborator@example.com"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShareTargetId(null)}
                className="btn-secondary text-xs"
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary text-xs">
                Grant Access
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Watermarked Script Reader Modal */}
      {activeDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="card-panel flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <div>
                <p className="text-xs font-semibold text-amberfilm">{activeDoc.receipt_code}</p>
                <h3 className="font-serif text-2xl text-ink">{activeDoc.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveDoc(null)}
                className="btn-secondary py-1.5 text-xs"
              >
                Close
              </button>
            </div>
            <div className="bg-terracotta/15 px-6 py-2 text-center font-mono text-[11px] font-semibold text-terracotta">
              {activeDoc.watermark_banner}
            </div>
            <div className="relative flex-1 select-none overflow-y-auto p-6">
              <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-ink/90">
                {activeDoc.content_text}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
