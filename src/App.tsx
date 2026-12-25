import { lazy, Suspense } from "react";
import { useCV } from "./store/cvStore";
import { useUI } from "./store/ui";
import { Header } from "./components/layout/Header";
import { Landing } from "./components/layout/Landing";
import { Toaster } from "./components/ui/Toast";
import { WipeDialog } from "./components/layout/WipeDialog";

const ImportDialog = lazy(() => import("./components/import/ImportDialog").then((m) => ({ default: m.ImportDialog })));
const GitHubDialog = lazy(() => import("./components/import/GitHubDialog").then((m) => ({ default: m.GitHubDialog })));
const Builder = lazy(() => import("./components/layout/Builder").then((m) => ({ default: m.Builder })));

function BuilderFallback() {
  return (
    <div className="grid h-[calc(100dvh-3.5rem)] place-items-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
    </div>
  );
}

export default function App() {
  const view = useCV((s) => s.view);
  const dialog = useUI((s) => s.dialog);
  return (
    <div className="min-h-dvh">
      <Header />
      {view === "builder" ? (
        <Suspense fallback={<BuilderFallback />}>
          <Builder />
        </Suspense>
      ) : (
        <Landing />
      )}
      {dialog === "wipe" && <WipeDialog />}
      <Suspense fallback={null}>{dialog === "pdf" && <ImportDialog />}
        {dialog === "github" && <GitHubDialog />}</Suspense>
      <Toaster />
    </div>
  );
}
