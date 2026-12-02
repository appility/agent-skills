import { Links, Meta, Outlet, Scripts, ScrollRestoration } from "react-router";

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Two linked selects</title>
        <style>{`
          body { font: 18px/1.5 Georgia, serif; margin: 3rem auto; max-width: 32rem; color: #1a1a1a; }
          form { display: grid; gap: 0.4rem; }
          label { font-weight: 700; margin-top: 0.8rem; }
          select, button { font: inherit; padding: 0.4rem; }
          .hint { color: #444; font-size: 0.95rem; }
        `}</style>
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}
