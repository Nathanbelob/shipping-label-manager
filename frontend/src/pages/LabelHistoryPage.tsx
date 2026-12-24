import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Package,
  PlusCircle,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Spinner } from '../components/ui/Spinner';
import { LabelListTable } from '../features/labels/components/LabelListTable';
import { useLabelsQuery } from '../features/labels/hooks/useLabelsQuery';

const PER_PAGE = 10;

export function LabelHistoryPage() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);

    return () => {
      window.clearTimeout(timer);
    };
  }, [searchInput]);

  const labelsQuery = useLabelsQuery({
    page,
    per_page: PER_PAGE,
    search: debouncedSearch,
  });

  const labels = labelsQuery.data?.data ?? [];
  const meta = labelsQuery.data?.meta;

  const handleClearSearch = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Label History
            </h1>
            {meta && (
              <Badge variant="slate">
                {meta.total} {meta.total === 1 ? 'label' : 'labels'}
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Search, inspect, download, and reprint your USPS shipping labels.
          </p>
        </div>

        <Link to="/labels/new">
          <Button icon={<PlusCircle className="h-4 w-4" />}>
            Create Label
          </Button>
        </Link>
      </div>

      {/* Search bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by tracking code, recipient, city, state, or service..."
            aria-label="Search shipping labels"
            className="block w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
          {searchInput && (
            <button
              type="button"
              onClick={handleClearSearch}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {labelsQuery.isFetching && !labelsQuery.isLoading && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Spinner size="sm" className="text-blue-600" />
            <span>Updating results...</span>
          </div>
        )}
      </div>

      {labelsQuery.isLoading && (
        <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-600">
          <Spinner size="md" className="text-blue-600" />
          <span>Loading your shipping labels...</span>
        </div>
      )}

      {labelsQuery.isError && (
        <Alert
          variant="error"
          title="Could not load label history"
          action={
            <Button
              variant="secondary"
              size="sm"
              icon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => void labelsQuery.refetch()}
            >
              Retry
            </Button>
          }
        >
          {labelsQuery.error.message}
        </Alert>
      )}

      {!labelsQuery.isLoading && !labelsQuery.isError && labels.length === 0 && (
        <EmptyState
          icon={<Package className="h-6 w-6" />}
          title={
            debouncedSearch
              ? 'No matching shipping labels'
              : 'No shipping labels yet'
          }
          description={
            debouncedSearch
              ? `No labels matched "${debouncedSearch}". Try a different tracking code, city, or recipient name.`
              : 'Generate your first domestic USPS shipping label to view, download, and reprint it here anytime.'
          }
          action={
            debouncedSearch ? (
              <Button variant="secondary" onClick={handleClearSearch}>
                Clear search
              </Button>
            ) : (
              <Link to="/labels/new">
                <Button icon={<PlusCircle className="h-4 w-4" />}>
                  Create your first label
                </Button>
              </Link>
            )
          }
        />
      )}

      {!labelsQuery.isLoading && !labelsQuery.isError && labels.length > 0 && (
        <>
          <LabelListTable labels={labels} isFetching={labelsQuery.isFetching} />

          {meta && meta.last_page > 1 && (
            <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm sm:flex-row">
              <p className="text-xs text-slate-600">
                Showing{' '}
                <span className="font-semibold text-slate-900">
                  {meta.from ?? 0}
                </span>
                –
                <span className="font-semibold text-slate-900">
                  {meta.to ?? 0}
                </span>{' '}
                of{' '}
                <span className="font-semibold text-slate-900">
                  {meta.total}
                </span>{' '}
                labels
              </p>

              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={meta.current_page <= 1 || labelsQuery.isFetching}
                  icon={<ChevronLeft className="h-4 w-4" />}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  Previous
                </Button>

                <span className="px-2 text-xs font-medium text-slate-600">
                  Page {meta.current_page} of {meta.last_page}
                </span>

                <Button
                  variant="secondary"
                  size="sm"
                  disabled={
                    meta.current_page >= meta.last_page || labelsQuery.isFetching
                  }
                  onClick={() =>
                    setPage((current) =>
                      Math.min(meta.last_page, current + 1),
                    )
                  }
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
