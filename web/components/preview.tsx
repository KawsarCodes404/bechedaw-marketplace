'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ShoppingBag, Heart, Wallet, Users, Package, X } from 'lucide-react';
import { api, price, type Listing } from '../lib/api';
export function AccountPreview({register}: {register: boolean}) {
  const [notice,setNotice] = useState(false);
  return <main className="container page account-layout"><div><div className="section-kicker">Welcome to the community</div><h1>{register ? 'Make yourself at home.' : 'Good to see you again.'}</h1><p>{register ? 'Join the community giving good things a second life.' : 'Log in and pick up where you left off.'}</p>
    <form className="account-form" onSubmit={e => {e.preventDefault();setNotice(true);}}>
      {register && <label>Full name<input placeholder="Your name" required/></label>}
      <label>Email address<input type="email" placeholder="you@example.com" required/></label>
      <label>Password<input type="password" placeholder="At least 6 characters" required minLength={6} autoComplete="off"/></label>
      {register && <><label>Profile image URL (optional)<input type="url" placeholder="https://..."/></label><fieldset><legend>I want to</legend><div className="radio-row"><label><input type="radio" name="role" defaultChecked/> Buy</label><label><input type="radio" name="role"/> Sell</label></div></fieldset></>}
      <button className="button primary">{register ? 'Create account' : 'Log in'} <ArrowRight size={15}/></button>
      {notice && <p role="status">Account access is unavailable in this visual preview. No details were sent.</p>}
    </form><small>{register ? 'Already a member?' : 'New around here?'} <Link href={register ? '/login' : '/register'}>{register ? 'Log in' : 'Create an account'}</Link></small>
  </div><aside className="demo-panel"><div className="section-kicker">Explore the demo</div><h2>Try a demo account</h2><p>Explore the sample dashboard layouts. Account access is a visual preview.</p>
    {([['Admin','admin'],['Approved seller','seller'],['Buyer','user']] as const).map(([name,role]) => <Link key={role} href={'/preview/dashboard/' + role}><span>{name}<small>View {name.toLowerCase()} dashboard</small></span><ArrowRight size={16}/></Link>)}
  </aside></main>;
}
const menus: Record<string,string[]> = {
  user:['Overview','My orders','Wishlist','My reviews','Profile','Become a seller'],
  seller:['Overview','My listings','Sales','Purchases','Profile'],
  admin:['Overview','Users','Seller applications','Listings','Categories','Orders','Payments','Reviews','Reports','Profile']
};
const slug = (s:string) => s.toLowerCase().replaceAll(' ','-');
const sampleRows: Record<string,[string,string,string][]> = {
  'My orders':[['Slim 14-inch Laptop','ORD-1000 · June 20','Pending'],['Mid-century Lounge Chair','ORD-1004 · June 18','Cancelled'],['City Bicycle','ORD-1008 · June 15','Shipped']],
  'Users':[['Nadia Rahman','nadia@example.com · user','Active'],['Arif Hossain','arif@example.com · seller','Active'],['Maya Islam','maya@example.com · user','Active']],
  'Seller applications':[['Nadia Rahman','Community Home · Dhaka','Pending'],['Arif Hossain','Everyday Finds · Sylhet','Approved']],
  'Listings':[['Wireless Studio Headphones','Electronics · Dhaka','Active'],['Mid-century Lounge Chair','Furniture · Chattogram','Pending'],['City Bicycle','Vehicles · Dhaka','Sold']],
  'Orders':[['Slim 14-inch Laptop','ORD-1000 · June 20','Pending'],['Mid-century Lounge Chair','ORD-1004 · June 18','Cancelled'],['City Bicycle','ORD-1008 · June 15','Shipped']],
  'Payments':[['TXN-1000','ORD-1000 · ৳38,500','Paid'],['TXN-1004','ORD-1004 · ৳8,500','Refunded']],
  'Reviews':[['Nadia Rahman','A carefully kept item.','5 stars']],
  'Categories':[['Electronics','Devices and accessories','Active'],['Furniture','Pieces for your space','Active']],
  'My listings':[['Wireless Studio Headphones','Electronics · Dhaka','Active'],['Over-ear Travel Headset','Electronics · Sylhet','Pending']],
  'Sales':[['Wireless Studio Headphones','ORD-1010 · ৳4,500','Shipped']],
  'Purchases':[['Classic Wrist Watch','ORD-1006 · ৳2,800','Delivered']],
  'My reviews':[['Classic Wrist Watch','A good fit for everyday use.','5 stars']],
  'Wishlist':[['Wireless Studio Headphones','Electronics · Dhaka','Saved']],
  'Reports':[['Listing report','Review requested','Pending']]
};
export function DashboardPreview({role,section}: {role:string; section?:string}) {
  const menu = menus[role] || menus.user;
  const current = menu.find(x => slug(x) === section) || 'Overview';
  const [selected,setSelected] = useState<[string,string,string] | null>(null);
  const name = role === 'admin' ? 'Admin' : role === 'seller' ? 'Nadia' : 'Ayesha';
  const stats = role === 'admin' ? [['Total users','11'],['Sellers','4'],['Listings','32'],['Orders','10'],['Revenue','৳248,500'],['Pending reports','5']] : role === 'seller' ? [['Listings','4'],['Orders received','3'],['Sales revenue','৳24,500'],['Pending shipments','1']] : [['My orders','3'],['Wishlist','0'],['Total spent','৳31,000']];
  const icons = [ShoppingBag,Heart,Wallet,Users,Package,Package];
  const rowKey = current === 'Overview' ? role === 'admin' ? 'Orders' : role === 'seller' ? 'Sales' : 'My orders' : current;
  const rows = sampleRows[rowKey] || [];
  return <main className="container page dashboard"><div className="section-kicker">{role} dashboard · visual preview</div><h1>Hello, {name}.</h1><p>{role === 'admin' ? 'Here’s what’s happening in your marketplace.' : 'All your good finds, in one place.'}</p>
    <div className="dashboard-layout"><aside className="dashboard-menu">{menu.map(item => <Link className={item === current ? 'selected' : ''} key={item} href={'/preview/dashboard/' + role + (item === 'Overview' ? '' : '/' + slug(item))}>{item}</Link>)}</aside>
      <section><h2>{current}</h2>{current === 'Overview' && <><div className="stat-grid">{stats.map(([label,value],i) => {const Icon=icons[i];return <div className="stat-card" key={label}><span>{label}<Icon size={18}/></span><strong>{value}</strong></div>;})}</div>
      {role === 'admin' && <div className="dashboard-box"><h3>Order activity</h3><div className="chart-bars">{[85,85,85,85,42,42].map((h,i) => <div key={i}><span style={{height:h + '%'}}/><small>{['Pending','Confirmed','Shipped','Delivered','Cancelled','Refunded'][i]}</small></div>)}</div></div>}</>}
      {current === 'Profile' ? <div className="dashboard-box"><h3>Your profile</h3><div className="profile-preview">{[['Name',name],['Phone',''],['Address',''],['Image URL','']].map(([label,value]) => <label key={label}>{label}<input defaultValue={value}/></label>)}<small>Visual preview. Changes are not saved.</small></div></div>
      : current === 'Become a seller' ? <div className="dashboard-box"><h3>Seller application</h3><p>Apply for seller approval to list your pre-owned goods.</p><Link href="/start-selling" className="button primary">Learn more</Link></div>
      : <div className="dashboard-box"><h3>{current === 'Overview' ? role === 'admin' ? 'Recent orders' : role === 'seller' ? 'Recent sales' : 'Recent orders' : current}</h3>
        {rows.length ? rows.map(row => <div className="sample-row" key={row[0]}><div><strong>{row[0]}</strong><small>{row[1]}</small></div><span>{row[2]}</span><button onClick={() => setSelected(row)}>View</button></div>) : <p>No sample records.</p>}
      </div>}</section></div>
    {selected && <div className="preview-modal" role="dialog" aria-modal="true" aria-label="Sample record"><div><button onClick={() => setSelected(null)} aria-label="Close"><X size={18}/></button><h2>{selected[0]}</h2><p>{selected[1]}</p><p>{selected[2]}</p><small>Sample record for visual preview.</small></div></div>}
  </main>;
}
export function CheckoutPreview({id}: {id:string}) {
  const [item,setItem] = useState<Listing | null>(null);
  const [notice,setNotice] = useState('');
  useEffect(() => {api<Listing>('/api/listings/' + encodeURIComponent(id)).then(setItem).catch(() => setNotice('Listing not found.'));},[id]);
  return <main className="container page checkout-page"><Link href={'/listings/' + id} className="text-link"><ArrowLeft size={15}/> Back to item</Link><div className="page-title"><h1>Checkout</h1><p>Almost there! Where should your find go?</p></div>
    <div className="checkout-grid"><form className="dashboard-box profile-preview" onSubmit={e => {e.preventDefault();setNotice('Payment is unavailable in this visual preview. No details were sent.');}}>
      <label>Full name<input required placeholder="Your name"/></label><label>Shipping address<textarea required placeholder="Street address, city and postal code"/></label><label>Phone number<input required placeholder="01XXXXXXXXX"/></label>
      <button className="button primary">Continue to payment</button>{notice && <small role="status">{notice}</small>}
    </form><div className="dashboard-box"><h3>Order summary</h3>{item ? <><img className="summary-image" src={item.images[0]} alt={item.title}/><strong>{item.title}</strong><div className="sample-row"><span>Total</span><strong>{price(item.price)}</strong></div></> : <p>{notice || 'Loading item…'}</p>}</div></div>
  </main>;
}
