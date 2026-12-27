/** "/": sends the owner to the overview, and anyone else to sign-in. */
import {redirect} from 'next/navigation';
import {currentSession} from '@/lib/auth-guard';
import {paths} from '@/lib/paths';

export default async function Home() {
  redirect((await currentSession()) ? paths.overview : paths.signIn);
}
