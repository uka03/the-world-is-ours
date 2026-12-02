import Link from "next/link";
export default function NotFound() {
  return (
    <div className="grid min-h-svh place-items-center bg-navy px-6 text-center text-ivory">
      <div>
        <p className="num text-[120px] leading-none text-gold">404</p>
        <h1 className="mt-2 text-[40px]">Off the map</h1>
        <p className="mt-2 text-ivory/70">This page isn&apos;t on our itinerary.</p>
        <Link href="/overview" className="btn-gold mt-8">Back to the journey</Link>
      </div>
    </div>
  );
}
