import type { Metadata } from 'next';
import FeedbackForm from './FeedbackForm';
export const metadata: Metadata = { title: 'ثبت بازخورد تعمیرات', robots: { index: false, follow: false }, referrer: 'no-referrer' };
export default async function Page({params}: {params: Promise<{token: string}>}) {
  const {token} = await params;
  return <FeedbackForm token={token}/>;
}
