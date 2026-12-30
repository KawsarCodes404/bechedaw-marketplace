import { Suspense } from 'react';
import { Browse, Skeletons } from '../../components/catalog';
export default function Page() { return <Suspense fallback={<Skeletons/>}><Browse/></Suspense>; }
