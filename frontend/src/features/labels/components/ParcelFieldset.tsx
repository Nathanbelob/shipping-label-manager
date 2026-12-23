import { Box, FileImage, FileText } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import type { LabelFormat } from '../types';
import type { ParcelFormValues } from '../utils/validation';

interface ParcelFieldsetProps {
  parcel: ParcelFormValues;
  labelFormat: LabelFormat;
  onParcelChange: (field: keyof ParcelFormValues, nextValue: string) => void;
  onFormatChange: (format: LabelFormat) => void;
  getFieldError: (fieldKey: string) => string | undefined;
  disabled?: boolean;
}

const FORMAT_OPTIONS: {
  value: LabelFormat;
  title: string;
  description: string;
  icon: typeof FileImage;
}[] = [
  {
    value: 'PNG',
    title: 'PNG Image',
    description: 'High-resolution 4×6 raster image for instant preview and print.',
    icon: FileImage,
  },
  {
    value: 'PDF',
    title: 'PDF Document',
    description: 'Print-ready vector document suitable for thermal or office printers.',
    icon: FileText,
  },
];

export function ParcelFieldset({
  parcel,
  labelFormat,
  onParcelChange,
  onFormatChange,
  getFieldError,
  disabled = false,
}: ParcelFieldsetProps) {
  const formatError = getFieldError('label_format');

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <Box className="h-4 w-4" />
          </div>
          <div>
            <CardTitle>Package Dimensions &amp; Label Format</CardTitle>
            <CardDescription>
              Enter outer box measurements in inches (in) and total weight in ounces (oz).
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        <fieldset disabled={disabled} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            label="Length"
            name="parcel.length"
            type="number"
            step="0.1"
            min="0.1"
            max="108"
            required
            unit="in"
            placeholder="10"
            value={parcel.length}
            onChange={(event) => onParcelChange('length', event.target.value)}
            error={getFieldError('parcel.length')}
          />

          <Input
            label="Width"
            name="parcel.width"
            type="number"
            step="0.1"
            min="0.1"
            max="108"
            required
            unit="in"
            placeholder="8"
            value={parcel.width}
            onChange={(event) => onParcelChange('width', event.target.value)}
            error={getFieldError('parcel.width')}
          />

          <Input
            label="Height"
            name="parcel.height"
            type="number"
            step="0.1"
            min="0.1"
            max="108"
            required
            unit="in"
            placeholder="4"
            value={parcel.height}
            onChange={(event) => onParcelChange('height', event.target.value)}
            error={getFieldError('parcel.height')}
          />

          <Input
            label="Weight"
            name="parcel.weight"
            type="number"
            step="0.1"
            min="0.1"
            max="1120"
            required
            unit="oz"
            placeholder="16"
            helperText="16 oz = 1 lb"
            value={parcel.weight}
            onChange={(event) => onParcelChange('weight', event.target.value)}
            error={getFieldError('parcel.weight')}
          />
        </fieldset>

        <fieldset disabled={disabled} className="space-y-2.5">
          <legend className="text-sm font-medium text-slate-700">
            Label output format <span className="text-red-500">*</span>
          </legend>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {FORMAT_OPTIONS.map((option) => {
              const Icon = option.icon;
              const selected = labelFormat === option.value;

              return (
                <label
                  key={option.value}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors ${
                    selected
                      ? 'border-blue-600 bg-blue-50/50 ring-1 ring-blue-600'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  } ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
                >
                  <input
                    type="radio"
                    name="label_format"
                    value={option.value}
                    checked={selected}
                    onChange={() => onFormatChange(option.value)}
                    className="mt-1 h-4 w-4 accent-blue-600"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                      <Icon className="h-4 w-4 text-blue-600" />
                      <span>{option.title}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {option.description}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>

          {formatError && (
            <p className="text-xs font-medium text-red-600">{formatError}</p>
          )}
        </fieldset>
      </CardContent>
    </Card>
  );
}
