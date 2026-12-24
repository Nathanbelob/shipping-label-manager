import { useRef, useState } from 'react';
import {
  Download,
  ExternalLink,
  Printer,
  RefreshCw,
} from 'lucide-react';
import { getShippingLabelFileBlob } from '../../../api/labels';
import { normalizeApiError } from '../../../api/client';
import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../../components/ui/Card';
import { Spinner } from '../../../components/ui/Spinner';
import { useLabelFileQuery } from '../hooks/useLabelFileQuery';
import type { ShippingLabel } from '../types';

interface LabelPreviewPrintProps {
  label: ShippingLabel;
}

function buildLabelFilename(label: ShippingLabel): string {
  const safeTracking =
    label.tracking_code.replace(/[^A-Za-z0-9_-]/g, '') || String(label.id);
  const ext = label.label_format === 'PDF' ? 'pdf' : 'png';
  return `usps-label-${safeTracking}.${ext}`;
}

export function LabelPreviewPrint({ label }: LabelPreviewPrintProps) {
  const fileQuery = useLabelFileQuery(label.id);
  const pdfFrameRef = useRef<HTMLIFrameElement | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const isPdf = label.label_format === 'PDF';

  const handlePrint = () => {
    if (!fileQuery.objectUrl) {
      return;
    }

    if (isPdf) {
      const frameWindow = pdfFrameRef.current?.contentWindow;
      if (frameWindow) {
        try {
          frameWindow.focus();
          frameWindow.print();
          return;
        } catch {
          // Fallback to opening the PDF blob in a new tab for printing.
        }
      }
      window.open(fileQuery.objectUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    window.print();
  };

  const handleDownload = async () => {
    setDownloadError(null);
    setIsDownloading(true);

    try {
      const blob = await getShippingLabelFileBlob(label.id, { download: true });
      const downloadUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = downloadUrl;
      anchor.download = buildLabelFilename(label);
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
    } catch (error: unknown) {
      const normalized = normalizeApiError(error);
      setDownloadError(normalized.message);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <Card className="print:border-none print:shadow-none">
      <CardHeader className="print:hidden">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <CardTitle>Shipping Label Preview</CardTitle>
              <Badge variant="blue">{label.label_format}</Badge>
            </div>
            <CardDescription>
              Streamed securely from private server storage using your authenticated session.
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isPdf && fileQuery.objectUrl && (
              <a
                href={fileQuery.objectUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<ExternalLink className="h-4 w-4" />}
                >
                  Open PDF
                </Button>
              </a>
            )}

            <Button
              variant="secondary"
              size="sm"
              loading={isDownloading}
              disabled={fileQuery.isLoading}
              icon={<Download className="h-4 w-4" />}
              onClick={() => void handleDownload()}
            >
              Download {label.label_format}
            </Button>

            <Button
              size="sm"
              disabled={!fileQuery.objectUrl || fileQuery.isLoading}
              icon={<Printer className="h-4 w-4" />}
              onClick={handlePrint}
            >
              Print Label
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 print:p-0">
        {downloadError && (
          <div className="print:hidden">
            <Alert variant="error" title="Download failed">
              {downloadError}
            </Alert>
          </div>
        )}

        {fileQuery.isLoading && (
          <div className="flex min-h-[360px] flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-600 print:hidden">
            <Spinner size="md" className="text-blue-600" />
            <span>Loading authenticated shipping label...</span>
          </div>
        )}

        {fileQuery.isError && (
          <div className="print:hidden">
            <Alert
              variant="error"
              title="Unable to load label file"
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<RefreshCw className="h-3.5 w-3.5" />}
                  onClick={() => void fileQuery.refetch()}
                >
                  Retry
                </Button>
              }
            >
              {fileQuery.error.message}
            </Alert>
          </div>
        )}

        {!fileQuery.isLoading && !fileQuery.isError && fileQuery.objectUrl && (
          <>
            {isPdf ? (
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-100 print:border-none">
                <iframe
                  ref={pdfFrameRef}
                  src={fileQuery.objectUrl}
                  title={`USPS shipping label ${label.tracking_code}`}
                  className="h-[680px] w-full bg-white"
                />
              </div>
            ) : (
              <div className="print-label-sheet flex justify-center rounded-lg border border-slate-200 bg-slate-100/70 p-4 sm:p-6">
                <img
                  src={fileQuery.objectUrl}
                  alt={`USPS shipping label ${label.tracking_code}`}
                  className="print-label-image max-h-[680px] w-auto rounded bg-white shadow-sm"
                />
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
