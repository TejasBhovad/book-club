import { useEffect, useState } from "react";
import { Route, Routes } from "react-router";
import { ErrorState, OfflineBanner } from "@/components/ErrorState";
import { Header } from "@/components/Header";
import { ToastProvider } from "@/components/Toasts";
import { BookPage } from "@/pages/BookPage";
import { LibraryPage } from "@/pages/LibraryPage";

export default function App() {
  const [offline, setOffline] = useState(() => !navigator.onLine);

  useEffect(() => {
    const goOffline = () => setOffline(true);
    const goOnline = () => setOffline(false);
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);
    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, []);

  return (
    <ToastProvider>
      <div className="flex min-h-svh flex-col bg-paper text-ink">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {offline ? <OfflineBanner /> : null}
        <Header />
        <Routes>
          <Route path="/" element={<LibraryPage />} />
          <Route path="/books/:bookId" element={<BookPage />} />
          <Route
            path="*"
            element={<NotFoundPage />}
          />
        </Routes>
        <footer className="mx-auto mt-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-2 border-t border-hairline px-4 py-6 text-[12px] text-muted-ink sm:px-6">
          <span>A demo for the Book Club Notes assignment</span>
          <span className="font-mono">One demo reader · notes stay on this server</span>
        </footer>
      </div>
    </ToastProvider>
  );
}

function NotFoundPage() {
  useEffect(() => {
    document.title = "Page not found · Book Club Notes";
  }, []);
  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <ErrorState title="This page isn't on the shelf" message="The address doesn't match a book or the library." />
    </main>
  );
}
