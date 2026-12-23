import { Link } from 'react-router-dom';
import { History, PlusCircle } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';

export function LabelHistoryPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Label History
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            View and reprint your previously generated USPS shipping labels.
          </p>
        </div>
        <Link to="/labels/new">
          <Button icon={<PlusCircle className="h-4 w-4" />}>
            Create Label
          </Button>
        </Link>
      </div>

      <EmptyState
        icon={<History className="h-6 w-6" />}
        title="Label history view coming in Step 6"
        description="Paginated label history, search, and reprint actions will be enabled in the next milestone."
        action={
          <Link to="/labels/new">
            <Button variant="secondary">Create a new USPS label</Button>
          </Link>
        }
      />
    </div>
  );
}
