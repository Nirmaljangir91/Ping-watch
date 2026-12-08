import { Link } from "react-router-dom";
import { ArrowLeft, Radio } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f8f9ff] px-4 text-center text-[#0b1c30]">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#4F46E5] text-white">
        <Radio size={22} />
      </div>
      <p className="mt-5 text-xs font-semibold uppercase tracking-widest text-[#4F46E5]">
        404 • Route Not Found
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
        This page could not be located
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        The endpoint or workspace URL you requested does not exist or may have
        moved.
      </p>
      <Link
        to="/dashboard"
        className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-[#4F46E5] px-5 text-sm font-medium text-white hover:bg-[#4338CA]"
      >
        <ArrowLeft size={16} />
        Back to Dashboard
      </Link>
    </div>
  );
}
