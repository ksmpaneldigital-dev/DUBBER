import { useEffect, useState } from "react";
import {
  CloudDownload,
  ExternalLink,
  FolderSearch,
  HardDrive,
  Loader2,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { User } from "firebase/auth";
import { formatBytes } from "../i18n/strings";
import { ProjectRecord, UiLang } from "../types";
import {
  deleteDriveFile,
  DriveFileItem,
  importDriveFileToProject,
  listDriveVideoFiles,
  openGoogleVideoPicker,
} from "../services/googleDrive";
import { GoogleSignInButton } from "./GoogleSignInButton";

interface DriveBrowserModalProps {
  open: boolean;
  onClose: () => void;
  uiLang: UiLang;
  user: User | null;
  accessToken: string | null;
  targetLanguage: string;
  onSignIn: () => Promise<void>;
  onImportedProject: (project: ProjectRecord, driveFileId: string) => Promise<void>;
}

export function DriveBrowserModal({
  open,
  onClose,
  uiLang,
  user,
  accessToken,
  targetLanguage,
  onSignIn,
  onImportedProject,
}: DriveBrowserModalProps) {
  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loadingList, setLoadingList] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [openingPicker, setOpeningPicker] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<DriveFileItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function refreshList(q = searchQuery) {
    if (!accessToken) return;
    setLoadingList(true);
    setErrorMsg(null);
    try {
      const items = await listDriveVideoFiles(accessToken, q);
      setFiles(items);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load Drive files.";
      setErrorMsg(
        msg === "DRIVE_AUTH_EXPIRED"
          ? uiLang === "km"
            ? "សិទ្ធិចូលប្រើ Google Drive ផុតកំណត់ សូមចូលគណនី Google ម្តងទៀត។"
            : "Google Drive session expired. Please sign in with Google again."
          : msg
      );
    } finally {
      setLoadingList(false);
    }
  }

  useEffect(() => {
    if (open && accessToken) {
      void refreshList("");
    }
  }, [open, accessToken]);

  if (!open) return null;

  async function handleOpenPicker() {
    if (!accessToken) return;
    setOpeningPicker(true);
    setErrorMsg(null);
    try {
      const picked = await openGoogleVideoPicker(accessToken);
      if (!picked) {
        setOpeningPicker(false);
        return;
      }
      setImportingId(picked.id);
      const project = await importDriveFileToProject(
        accessToken,
        {
          id: picked.id,
          name: picked.name,
          mimeType: picked.mimeType,
        },
        targetLanguage
      );
      await onImportedProject(project, picked.id);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Google Picker import failed."
      );
    } finally {
      setOpeningPicker(false);
      setImportingId(null);
    }
  }

  async function handleImportItem(item: DriveFileItem) {
    if (!accessToken) return;
    setImportingId(item.id);
    setErrorMsg(null);
    try {
      const project = await importDriveFileToProject(
        accessToken,
        { id: item.id, name: item.name, mimeType: item.mimeType },
        targetLanguage
      );
      await onImportedProject(project, item.id);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Drive import failed.");
    } finally {
      setImportingId(null);
    }
  }

  async function handleConfirmedDelete() {
    if (!accessToken || !confirmDelete) return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      await deleteDriveFile(accessToken, confirmDelete.id);
      setFiles((prev) => prev.filter((f) => f.id !== confirmDelete.id));
      setConfirmDelete(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to delete file.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-3xl rounded-2xl border border-[#1E3252] bg-[#0D182C] p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#1E3252] pb-3">
          <div className="flex items-center gap-2.5">
            <HardDrive className="h-5 w-5 text-cyan-400" />
            <div>
              <h2 className="text-sm font-bold text-white sm:text-base">
                {uiLang === "km"
                  ? "នាំចូលវីដេអូពី Google Drive & Google Picker"
                  : "Google Drive & Google Picker Import"}
              </h2>
              <p className="text-[11px] text-slate-400">
                {user?.email
                  ? `Connected as ${user.displayName || user.email}`
                  : "Sign in with Google to browse or pick videos from your Drive."}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Google Drive browser"
            className="rounded-lg bg-[#15243D] p-2 text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}

        {!user || !accessToken ? (
          <div className="flex flex-col items-center justify-center gap-4 py-10 text-center">
            <p className="max-w-md text-xs leading-relaxed text-slate-300">
              {uiLang === "km"
                ? "សូមចូលប្រើគណនី Google ដើម្បីប្រើ Google Picker និងនាំចូលវីដេអូពី Google Drive ដោយផ្ទាល់។"
                : "Sign in with your Google account to grant Drive access and pick video files directly with Google Picker."}
            </p>
            <GoogleSignInButton onClick={() => void onSignIn()} />
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={() => void handleOpenPicker()}
                disabled={openingPicker || importingId !== null}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
              >
                {openingPicker ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FolderSearch className="h-4 w-4" />
                )}
                <span>
                  {uiLang === "km"
                    ? "បើក Google Picker ជ្រើសវីដេអូ"
                    : "Open Google Picker"}
                </span>
              </button>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void refreshList(searchQuery);
                }}
                className="flex flex-1 min-w-[220px] items-center gap-2"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      uiLang === "km"
                        ? "ស្វែងរកវីដេអូក្នុង Drive..."
                        : "Search Drive video files..."
                    }
                    className="w-full rounded-xl border border-[#243B61] bg-[#15243D] py-2 pl-8 pr-3 text-xs text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loadingList}
                  className="rounded-xl border border-[#243B61] bg-[#15243D] px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:border-cyan-400/50"
                >
                  {loadingList ? "Loading..." : "Search"}
                </button>
              </form>
            </div>

            <div className="max-h-[52vh] overflow-y-auto space-y-2 pr-1">
              {loadingList ? (
                <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-400">
                  <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
                  <span>Loading videos from Google Drive...</span>
                </div>
              ) : files.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  No video files found in Google Drive matching your filter.
                </div>
              ) : (
                files.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1E3252] bg-[#15243D] p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-white">
                        {item.name}
                      </p>
                      <p className="mt-0.5 font-mono-num text-[11px] text-slate-400">
                        {item.mimeType}
                        {item.size ? ` · ${formatBytes(Number(item.size))}` : ""}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {item.webViewLink && (
                        <a
                          href={item.webViewLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg border border-[#243B61] bg-[#0D182C] p-2 text-slate-300 hover:text-cyan-300"
                          title="Open in Google Drive"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        disabled={importingId !== null}
                        onClick={() => void handleImportItem(item)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/40 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/30 disabled:opacity-50"
                      >
                        {importingId === item.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CloudDownload className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {importingId === item.id ? "Importing..." : "Import"}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={importingId !== null}
                        onClick={() => setConfirmDelete(item)}
                        aria-label={`Delete ${item.name} from Google Drive`}
                        className="rounded-lg border border-rose-500/35 bg-rose-500/10 p-2 text-rose-300 hover:bg-rose-500/20 disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}

        {/* Mandatory Explicit Confirmation Modal for Deleting Drive File */}
        {confirmDelete && (
          <div className="rounded-xl border border-rose-500/50 bg-[#190D16] p-4 space-y-3">
            <p className="text-xs font-bold text-rose-200">
              Delete "{confirmDelete.name}" permanently from Google Drive?
            </p>
            <p className="text-[11px] text-rose-300/90">
              This will delete the selected file from your Google Drive account. This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                disabled={deleting}
                className="rounded-lg border border-[#243B61] bg-[#15243D] px-3 py-1.5 text-xs font-semibold text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmedDelete()}
                disabled={deleting}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-400 disabled:opacity-50"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Confirm Delete</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
