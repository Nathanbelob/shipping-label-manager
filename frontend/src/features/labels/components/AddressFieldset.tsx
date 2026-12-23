import { MapPin } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { US_STATE_OPTIONS } from '../constants/usStates';
import type { AddressFormValues } from '../utils/validation';

interface AddressFieldsetProps {
  title: string;
  description: string;
  prefix: 'from_address' | 'to_address';
  value: AddressFormValues;
  onChange: (field: keyof AddressFormValues, nextValue: string) => void;
  getFieldError: (fieldKey: string) => string | undefined;
  disabled?: boolean;
}

export function AddressFieldset({
  title,
  description,
  prefix,
  value,
  onChange,
  getFieldError,
  disabled = false,
}: AddressFieldsetProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <MapPin className="h-4 w-4" />
            </div>
            <div>
              <CardTitle>{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </div>
          </div>
          <Badge variant="blue">US Domestic Only</Badge>
        </div>
      </CardHeader>

      <CardContent>
        <fieldset disabled={disabled} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Full name"
            name={`${prefix}.name`}
            required
            placeholder="Jane Doe"
            value={value.name}
            onChange={(event) => onChange('name', event.target.value)}
            error={getFieldError(`${prefix}.name`)}
          />

          <Input
            label="Company"
            name={`${prefix}.company`}
            placeholder="Optional"
            value={value.company}
            onChange={(event) => onChange('company', event.target.value)}
            error={getFieldError(`${prefix}.company`)}
          />

          <div className="sm:col-span-2">
            <Input
              label="Street address"
              name={`${prefix}.street1`}
              required
              placeholder="417 Montgomery Street"
              value={value.street1}
              onChange={(event) => onChange('street1', event.target.value)}
              error={getFieldError(`${prefix}.street1`)}
            />
          </div>

          <div className="sm:col-span-2">
            <Input
              label="Apartment, suite, floor"
              name={`${prefix}.street2`}
              placeholder="Optional (e.g. Suite 500)"
              value={value.street2}
              onChange={(event) => onChange('street2', event.target.value)}
              error={getFieldError(`${prefix}.street2`)}
            />
          </div>

          <Input
            label="City"
            name={`${prefix}.city`}
            required
            placeholder="San Francisco"
            value={value.city}
            onChange={(event) => onChange('city', event.target.value)}
            error={getFieldError(`${prefix}.city`)}
          />

          <Select
            label="State"
            name={`${prefix}.state`}
            required
            placeholder="Select a US state..."
            options={US_STATE_OPTIONS}
            value={value.state}
            onChange={(event) => onChange('state', event.target.value)}
            error={getFieldError(`${prefix}.state`)}
          />

          <Input
            label="ZIP code"
            name={`${prefix}.zip`}
            required
            inputMode="numeric"
            placeholder="94104 or 94104-1234"
            value={value.zip}
            onChange={(event) => onChange('zip', event.target.value)}
            error={getFieldError(`${prefix}.zip`)}
          />

          <Input
            label="Country"
            name={`${prefix}.country`}
            value="United States (US)"
            readOnly
            disabled
            helperText="USPS domestic shipments only."
            error={getFieldError(`${prefix}.country`)}
          />

          <div className="sm:col-span-2">
            <Input
              label="Phone"
              name={`${prefix}.phone`}
              type="tel"
              placeholder="Optional (e.g. 415-528-7555)"
              value={value.phone}
              onChange={(event) => onChange('phone', event.target.value)}
              error={getFieldError(`${prefix}.phone`)}
            />
          </div>
        </fieldset>
      </CardContent>
    </Card>
  );
}
