import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, Card } from '../components/common';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <Card className="w-full max-w-md text-center p-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">
          404 Error
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">Page not found</h1>
        <p className="mt-2 text-sm text-slate-500">
          The route you requested does not exist in OpsReady.
        </p>
        <div className="mt-6">
          <Link to="/dashboard">
            <Button icon={ArrowLeft}>Back to Overview</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
