'use client';
/** Shown when a page fails to render: a short message and a retry button. */
export default function ErrorPage({reset}: {reset: () => void}) {
  return (
    <main className="center-screen">
      <div className="panel panel-body stack auth-box">
        <h1 className="page-title">Something went wrong</h1>
        <p className="muted">This page couldn&apos;t load. Try again in a moment.</p>
        <button type="button" className="btn btn-primary" onClick={reset}>
          Try again
        </button>
      </div>
    </main>
  );
}
