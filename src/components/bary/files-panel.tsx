import { useState } from "react";
import { Download, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { previewDocument, safePath } from "@/lib/bary/policy";
import { useBary } from "@/lib/bary/store";
import { zipProject } from "@/lib/bary/zip";

export function FilesPanel() {
  const files = useBary((state) => state.files);
  const activePath = useBary((state) => state.activePath);
  const preview = useBary((state) => state.preview);
  const setPreview = useBary((state) => state.setPreview);
  const setActive = useBary((state) => state.setActive);
  const setFile = useBary((state) => state.setFile);
  const addFile = useBary((state) => state.addFile);
  const removeFile = useBary((state) => state.removeFile);
  const [draft, setDraft] = useState("");
  const [pathError, setPathError] = useState("");
  const active = files.find((file) => file.path === activePath) ?? files[0] ?? null;
  const doc = previewDocument(files);

  function createFile() {
    const path = safePath(draft);
    if (!path) {
      setPathError("Use a simple relative path, like index.html.");
      return;
    }
    setPathError("");
    setDraft("");
    addFile(path);
  }

  function download() {
    if (!files.length) return;
    const blob = zipProject(files);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "bary-project.zip";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <div className="border-b border-line lg:w-64 lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between px-4 py-3">
          <h2 className="font-display text-xl">Files</h2>
          <button type="button" onClick={download} disabled={!files.length} className="min-h-11 min-w-11 text-muted disabled:opacity-40" aria-label="Download project">
            <Download className="mx-auto size-4" />
          </button>
        </div>
        <ul className="max-h-40 overflow-y-auto lg:max-h-none">
          {files.length === 0 ? <li className="px-4 pb-3 text-sm text-muted">Nothing written yet.</li> : null}
          {files.map((file) => (
            <li key={file.path}>
              <button
                type="button"
                onClick={() => setActive(file.path)}
                className={`flex min-h-11 w-full items-center px-4 text-left text-sm ${active?.path === file.path ? "bg-surface-2 text-fg" : "text-muted"}`}
              >
                <span className="truncate">{file.path}</span>
              </button>
            </li>
          ))}
        </ul>
        <form
          className="flex gap-2 px-4 py-3"
          onSubmit={(event) => {
            event.preventDefault();
            createFile();
          }}
        >
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="notes.md"
            aria-label="New file path"
            className="min-h-11 w-full rounded-md border border-line bg-bg px-3 text-base text-fg outline-none focus:border-copper"
          />
          <Button type="submit" variant="line" aria-label="Add file">
            <Plus className="size-4" />
          </Button>
        </form>
        {pathError ? <p className="px-4 pb-3 text-sm text-danger">{pathError}</p> : null}
      </div>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {active ? (
          <>
            <div className="flex items-center justify-between gap-2 px-4 py-2">
              <p className="truncate text-sm text-muted">{active.path}</p>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => setPreview(!preview)} className="min-h-11 px-2 text-sm text-copper">
                  {preview ? "Edit" : "Preview"}
                </button>
                <button type="button" onClick={() => removeFile(active.path)} className="min-h-11 min-w-11 text-muted" aria-label={`Remove ${active.path}`}>
                  <Trash2 className="mx-auto size-4" />
                </button>
              </div>
            </div>
            {preview && doc ? (
              <iframe title="Project preview" sandbox="allow-scripts" srcDoc={doc} className="min-h-80 w-full flex-1 border-0 bg-bg" />
            ) : (
              <textarea
                value={active.content}
                onChange={(event) => setFile(active.path, event.target.value)}
                spellCheck={false}
                aria-label={`Edit ${active.path}`}
                className="min-h-80 w-full flex-1 resize-none bg-bg px-4 py-3 font-mono text-sm leading-relaxed text-fg outline-none"
              />
            )}
          </>
        ) : (
          <p className="px-4 py-8 text-sm text-muted">Run a goal and the files land here. You can also add one yourself.</p>
        )}
      </div>
    </section>
  );
}
