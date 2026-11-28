import Link from 'next/link';
export default function NotFound() {
  return (
    <main className="not-found">
      <p className="eyebrow">CENTRAL TRADING CORPORATION · 404</p>
      <h1>{'A different path\nback to the collection.'}</h1>
      <p>The page you’re looking for is unavailable.</p>
      <Link className="button dark" href="/">
        Return home
      </Link>
    </main>
  );
}
