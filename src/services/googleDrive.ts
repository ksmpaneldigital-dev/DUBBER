import { ProjectRecord } from "../types";
import { fetchJsonWithRetry } from "../utils/safeFetchJson";

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  webViewLink?: string;
  thumbnailLink?: string;
}

interface GooglePickerDoc {
  id: string;
  name: string;
  mimeType?: string;
  sizeBytes?: number;
}

interface GooglePickerResponse {
  action: string;
  docs?: GooglePickerDoc[];
}

interface GooglePickerBuilder {
  addView: (view: unknown) => GooglePickerBuilder;
  setOAuthToken: (token: string) => GooglePickerBuilder;
  setCallback: (cb: (data: GooglePickerResponse) => void) => GooglePickerBuilder;
  setOrigin: (origin: string) => GooglePickerBuilder;
  setTitle: (title: string) => GooglePickerBuilder;
  build: () => { setVisible: (visible: boolean) => void };
}

declare global {
  interface Window {
    gapi?: {
      load: (api: string, opts: { callback: () => void; onerror?: () => void }) => void;
    };
    google?: {
      picker: {
        Action: { PICKED: string; CANCEL: string };
        ViewId: { DOCS: string; DOCS_VIDEOS: string };
        DocsView: new (viewId?: string) => {
          setMimeTypes?: (mimes: string) => unknown;
          setIncludeFolders?: (inc: boolean) => unknown;
        };
        PickerBuilder: new () => GooglePickerBuilder;
      };
    };
  }
}

let pickerLoaderPromise: Promise<void> | null = null;

export function loadGooglePickerApi(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Picker can only run in browser."));
  }
  if (window.google?.picker) {
    return Promise.resolve();
  }
  if (pickerLoaderPromise) {
    return pickerLoaderPromise;
  }

  pickerLoaderPromise = new Promise<void>((resolve, reject) => {
    const onGapiReady = () => {
      if (!window.gapi) {
        pickerLoaderPromise = null;
        reject(new Error("Google API client failed to initialize."));
        return;
      }
      window.gapi.load("picker", {
        callback: () => resolve(),
        onerror: () => {
          pickerLoaderPromise = null;
          reject(new Error("Failed to load Google Picker library."));
        },
      });
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://apis.google.com/js/api.js"]'
    );
    if (existingScript) {
      if (window.gapi) {
        onGapiReady();
      } else {
        existingScript.addEventListener("load", onGapiReady, { once: true });
        existingScript.addEventListener(
          "error",
          () => {
            pickerLoaderPromise = null;
            reject(new Error("Failed to load Google API script."));
          },
          { once: true }
        );
      }
      return;
    }

    const script = document.createElement("script");
    script.src = "https://apis.google.com/js/api.js";
    script.async = true;
    script.defer = true;
    script.onload = onGapiReady;
    script.onerror = () => {
      pickerLoaderPromise = null;
      reject(new Error("Could not load Google API script."));
    };
    document.head.appendChild(script);
  });

  return pickerLoaderPromise;
}

export async function openGoogleVideoPicker(
  accessToken: string
): Promise<GooglePickerDoc | null> {
  await loadGooglePickerApi();
  if (!window.google?.picker) {
    throw new Error("Google Picker is unavailable.");
  }

  const pickerOrigin =
    window.location.ancestorOrigins &&
    window.location.ancestorOrigins.length > 0
      ? window.location.ancestorOrigins[
          window.location.ancestorOrigins.length - 1
        ]
      : window.location.origin;

  return new Promise<GooglePickerDoc | null>((resolve) => {
    const pickerApi = window.google!.picker;
    const videoView = new pickerApi.DocsView(pickerApi.ViewId.DOCS_VIDEOS);
    const docsView = new pickerApi.DocsView(pickerApi.ViewId.DOCS);

    const builder = new pickerApi.PickerBuilder();
    builder.addView(videoView);
    builder.addView(docsView);
    builder.setOAuthToken(accessToken);
    builder.setOrigin(pickerOrigin);
    builder.setTitle("Select a Video from Google Drive");
    builder.setCallback((data: GooglePickerResponse) => {
      if (data.action === pickerApi.Action.PICKED && data.docs?.[0]) {
        resolve(data.docs[0]);
      } else if (data.action === pickerApi.Action.CANCEL) {
        resolve(null);
      }
    });

    const picker = builder.build();
    picker.setVisible(true);
  });
}

export async function listDriveVideoFiles(
  accessToken: string,
  searchQuery = ""
): Promise<DriveFileItem[]> {
  const escaped = searchQuery.trim().replace(/'/g, "\\'");
  const qParts = [
    "trashed = false",
    "(mimeType contains 'video/' or fileExtension = 'mp4' or fileExtension = 'mov' or fileExtension = 'mkv' or fileExtension = 'webm')",
  ];
  if (escaped) {
    qParts.push(`name contains '${escaped}'`);
  }

  const params = new URLSearchParams({
    q: qParts.join(" and "),
    pageSize: "24",
    orderBy: "modifiedTime desc",
    fields:
      "files(id,name,mimeType,size,modifiedTime,webViewLink,thumbnailLink)",
  });

  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (res.status === 401 || res.status === 403) {
    throw new Error("DRIVE_AUTH_EXPIRED");
  }
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Drive API error (${res.status}): ${errText.slice(0, 160)}`);
  }
  const data = (await res.json()) as { files?: DriveFileItem[] };
  return data.files || [];
}

export async function importDriveFileToProject(
  accessToken: string,
  file: { id: string; name: string; mimeType?: string },
  targetLanguage: string
): Promise<ProjectRecord> {
  const { res, data } = await fetchJsonWithRetry<{
    project?: ProjectRecord;
    error?: string;
  }>("/api/drive/import", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      fileId: file.id,
      fileName: file.name,
      mimeType: file.mimeType || "video/mp4",
      targetLanguage,
    }),
  });

  if (res.status === 401) {
    throw new Error("DRIVE_AUTH_EXPIRED");
  }
  if (!res.ok || !data.project) {
    throw new Error(data.error || "Failed to import file from Google Drive.");
  }
  return data.project;
}

export async function exportProjectFileToDrive(
  accessToken: string,
  projectId: string,
  filename: string
): Promise<{ id: string; name: string; webViewLink?: string }> {
  const { res, data } = await fetchJsonWithRetry<{
    file?: { id: string; name: string; webViewLink?: string };
    error?: string;
  }>("/api/drive/export", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ projectId, filename }),
  });

  if (res.status === 401) {
    throw new Error("DRIVE_AUTH_EXPIRED");
  }
  if (!res.ok || !data.file) {
    throw new Error(data.error || "Failed to export file to Google Drive.");
  }
  return data.file;
}

export async function deleteDriveFile(
  accessToken: string,
  fileId: string
): Promise<void> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
  if (res.status === 401 || res.status === 403) {
    throw new Error("DRIVE_AUTH_EXPIRED");
  }
  if (!res.ok && res.status !== 204) {
    const errText = await res.text();
    throw new Error(`Failed to delete Drive file (${res.status}): ${errText.slice(0, 140)}`);
  }
}
