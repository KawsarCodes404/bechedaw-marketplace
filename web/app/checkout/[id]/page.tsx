import { CheckoutPreview } from '../../../components/preview';
export default async function Page({params}: {params: Promise<{id:string}>}) { const {id} = await params; return <CheckoutPreview id={id}/>; }
