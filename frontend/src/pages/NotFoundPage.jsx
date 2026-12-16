import { Link } from "react-router-dom";
import { Card, BitFace } from "../components/ui";

// App already wraps every page in <main>, so this page brings its own section only.
const NotFoundPage = () => (
  <section className="flex min-h-[60vh] items-center justify-center p-4">
    <Card title="404 error" focus className="w-full max-w-lg">
      <div className="space-y-3 p-6">
        <BitFace mood="error" className="block text-5xl text-down" />
        <h1>This page moved off-chain</h1>
        <p className="text-muted">
          The address may be incorrect, or the page may no longer exist.
        </p>
        <p className="text-sm text-muted">
          <span className="text-amber">BIT&gt;</span> try [1] for the dashboard, or:
        </p>
        <Link
          to="/"
          className="inline-flex min-h-[40px] items-center bg-amber px-4 font-bold uppercase text-screen hover:bg-[#FFD36B]"
        >
          Return to CryptoChat
        </Link>
      </div>
    </Card>
  </section>
);

export default NotFoundPage;
