import { Link } from "react-router-dom";
import { BitFace } from "../components/ui";
import usePageTitle from "../utils/usePageTitle";

// App already wraps every page in <main>, so this page brings its own section only.
const NotFoundPage = () => {
  usePageTitle("Page not found");
  return (
  <section className="mx-auto flex min-h-[60vh] max-w-lg flex-col justify-center gap-4 px-6 py-12">
    <BitFace mood="error" className="block text-5xl" />
    <h1>Page not found</h1>
    <p className="text-muted">
      The address may be mistyped, or the page may have moved. Let&apos;s get you back.
    </p>
    <p>
      <Link
        to="/"
        className="inline-flex min-h-[48px] items-center bg-amber px-5 font-semibold text-screen hover:bg-[#FFD36B]"
      >
        Back to CryptoChat
      </Link>
    </p>
  </section>
  );
};

export default NotFoundPage;
