import { notFound } from 'next/navigation';
import Link from 'next/link';
const content: Record<string, {title:string; intro:string; sections: [string,string][]}> = {
  about: {title:'About Bechedaw',intro:'A community marketplace for pre-owned goods in Bangladesh.',sections:[['Our purpose','Useful things deserve a longer life. Bechedaw brings buyers and sellers together in one searchable marketplace.'],['How it works','Browse products by category, condition, location and price. Seller applications and listings are intended for review before publication.']]},
  contact: {title:'Contact',intro:'Get in touch with the Bechedaw team.',sections:[['Marketplace questions','For questions about listings or the marketplace, email hello@bechedaw.com.'],['Before you write','Include the listing title or reference so the team can identify the item.']]},
  terms: {title:'Marketplace terms',intro:'A summary of the intended community guidelines.',sections:[['Accurate listings','Describe the condition and location of items accurately.'],['Community conduct','Treat other members respectfully and leave honest reviews after receiving an item.']]},
  'start-selling': {title:'Become a seller',intro:'Turn the things you no longer use into someone else’s next favorite find.',sections:[]}
};
export default async function Page({params}: {params: Promise<{info:string}>}) {
  const {info} = await params; const page = content[info]; if(!page) notFound();
  return <main className="container page info-page">{info === 'start-selling' && <div className="section-kicker">For aspiring sellers</div>}<div className="page-title"><h1>{page.title}</h1><p>{page.intro}</p></div>{page.sections.map(([title,text]) => <section key={title}><h2>{title}</h2><p>{text}</p></section>)}{info === 'contact' && <a className="button primary" href="mailto:hello@bechedaw.com">Email the team</a>}{info === 'start-selling' ? <Link href="/register" className="button primary">Get started →</Link> : <div><Link className="button outline" href="/browse">Explore listings</Link></div>}</main>;
}
