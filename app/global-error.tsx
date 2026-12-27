"use client";

/*
 * Last resort: the root layout itself failed, so there are no styles, fonts or
 * translations here. Plain, bilingual and self-contained.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="es">
      <body>
        <title>Pisto</title>
        <style>{`
          :root { color-scheme: light dark; --bg:#f8f6ef; --ink:#0f1d32; --pencil:#4d5663; --navy:#0f284d; --on:#fcfaf6; }
          @media (prefers-color-scheme: dark) { :root { --bg:#0c121a; --ink:#eaeff5; --pencil:#a2acb7; --navy:#eaeff5; --on:#0f1d32; } }
          body { margin:0; min-height:100dvh; display:grid; place-items:center; background:var(--bg); color:var(--ink); font:16px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
          main { max-width:26rem; padding:2rem 1.25rem; }
          h1 { margin:0 0 .75rem; font-size:1.875rem; line-height:1.15; letter-spacing:-.025em; }
          p { margin:0 0 .5rem; color:var(--pencil); }
          button { margin-top:1.5rem; min-height:3rem; width:100%; border:0; border-radius:.375rem; background:var(--navy); color:var(--on); font:inherit; font-weight:500; }
        `}</style>
        <main>
          <h1>Pisto no pudo abrir</h1>
          <p>Lo que ya estaba guardado sigue ahí. Si estabas cobrando, revisa en Ventas si quedó.</p>
          <p lang="en">Pisto could not open. Everything already saved is still there.</p>
          <button type="button" onClick={() => retry()}>
            Intentar otra vez / Try again
          </button>
        </main>
      </body>
    </html>
  );
}
