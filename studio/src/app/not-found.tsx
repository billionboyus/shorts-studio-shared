/** Shown for an unknown address (and anything the owner can't see). */
import Link from 'next/link';
import {paths} from '@/lib/paths';

export default function NotFound() {
  return (
    <main className="center-screen">
      <div className="panel panel-body stack auth-box">
        <h1 className="page-title">Page not found</h1>
        <p className="muted">There&apos;s nothing at this address.</p>
        <Link className="btn btn-primary" href={paths.home}>
          Go home
        </Link>
      </div>
    </main>
  );
}
