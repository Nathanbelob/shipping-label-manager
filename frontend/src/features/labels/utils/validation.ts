import { US_STATE_CODES } from '../constants/usStates';
import type {
  AddressData,
  GetUspsRatesInput,
  LabelFormat,
} from '../types';

export interface AddressFormValues {
  name: string;
  company: string;
  street1: string;
  street2: string;
  city: string;
  state: string;
  zip: string;
  country: 'US';
  phone: string;
}

export interface ParcelFormValues {
  length: string;
  width: string;
  height: string;
  weight: string;
}

export interface CreateShipmentFormValues {
  from_address: AddressFormValues;
  to_address: AddressFormValues;
  parcel: ParcelFormValues;
  label_format: LabelFormat;
}

export type ValidationErrors = Record<string, string>;

const US_ZIP_REGEX = /^\d{5}(-\d{4})?$/;

export const EMPTY_ADDRESS: AddressFormValues = {
  name: '',
  company: '',
  street1: '',
  street2: '',
  city: '',
  state: '',
  zip: '',
  country: 'US',
  phone: '',
};

export const INITIAL_SHIPMENT_FORM: CreateShipmentFormValues = {
  from_address: { ...EMPTY_ADDRESS },
  to_address: { ...EMPTY_ADDRESS },
  parcel: {
    length: '',
    width: '',
    height: '',
    weight: '',
  },
  label_format: 'PNG',
};

export const SAMPLE_SHIPMENT_FORM: CreateShipmentFormValues = {
  from_address: {
    name: 'EasyPost Warehouse',
    company: 'EasyPost Logistics',
    street1: '417 Montgomery Street',
    street2: 'Floor 5',
    city: 'San Francisco',
    state: 'CA',
    zip: '94104',
    country: 'US',
    phone: '415-528-7555',
  },
  to_address: {
    name: 'Dr. Steve Brule',
    company: '',
    street1: '179 N Harbor Dr',
    street2: '',
    city: 'Redondo Beach',
    state: 'CA',
    zip: '90277',
    country: 'US',
    phone: '310-808-5243',
  },
  parcel: {
    length: '10',
    width: '8',
    height: '4',
    weight: '16',
  },
  label_format: 'PNG',
};

function validateAddress(
  prefix: 'from_address' | 'to_address',
  address: AddressFormValues,
  errors: ValidationErrors,
): void {
  if (!address.name.trim()) {
    errors[`${prefix}.name`] = 'Full name is required.';
  }

  if (!address.street1.trim()) {
    errors[`${prefix}.street1`] = 'Street address is required.';
  }

  if (!address.city.trim()) {
    errors[`${prefix}.city`] = 'City is required.';
  }

  const normalizedState = address.state.trim().toUpperCase();
  if (!normalizedState) {
    errors[`${prefix}.state`] = 'State is required.';
  } else if (!US_STATE_CODES.has(normalizedState)) {
    errors[`${prefix}.state`] = 'Select a valid 2-letter US state or DC.';
  }

  const normalizedZip = address.zip.trim();
  if (!normalizedZip) {
    errors[`${prefix}.zip`] = 'ZIP code is required.';
  } else if (!US_ZIP_REGEX.test(normalizedZip)) {
    errors[`${prefix}.zip`] =
      'Enter a valid 5-digit or ZIP+4 US code (e.g. 94104 or 94104-1234).';
  }

  if (address.country !== 'US') {
    errors[`${prefix}.country`] = 'Only United States (US) addresses are supported.';
  }
}

function validatePositiveNumber(
  value: string,
  fieldKey: string,
  label: string,
  max: number,
  unit: string,
  errors: ValidationErrors,
): void {
  const trimmed = value.trim();

  if (!trimmed) {
    errors[fieldKey] = `${label} is required.`;
    return;
  }

  const parsed = Number(trimmed);

  if (!Number.isFinite(parsed) || parsed <= 0) {
    errors[fieldKey] = `${label} must be greater than 0 ${unit}.`;
    return;
  }

  if (parsed > max) {
    errors[fieldKey] = `${label} must not exceed ${max} ${unit}.`;
  }
}

export function validateShipmentForm(
  values: CreateShipmentFormValues,
): ValidationErrors {
  const errors: ValidationErrors = {};

  validateAddress('from_address', values.from_address, errors);
  validateAddress('to_address', values.to_address, errors);

  validatePositiveNumber(
    values.parcel.length,
    'parcel.length',
    'Length',
    108,
    'in',
    errors,
  );
  validatePositiveNumber(
    values.parcel.width,
    'parcel.width',
    'Width',
    108,
    'in',
    errors,
  );
  validatePositiveNumber(
    values.parcel.height,
    'parcel.height',
    'Height',
    108,
    'in',
    errors,
  );
  validatePositiveNumber(
    values.parcel.weight,
    'parcel.weight',
    'Weight',
    1120,
    'oz',
    errors,
  );

  if (values.label_format !== 'PNG' && values.label_format !== 'PDF') {
    errors.label_format = 'Choose PNG or PDF label format.';
  }

  return errors;
}

function toAddressPayload(address: AddressFormValues): AddressData {
  return {
    name: address.name.trim(),
    company: address.company.trim() || null,
    street1: address.street1.trim(),
    street2: address.street2.trim() || null,
    city: address.city.trim(),
    state: address.state.trim().toUpperCase(),
    zip: address.zip.trim(),
    country: 'US',
    phone: address.phone.trim() || null,
  };
}

export function toGetUspsRatesPayload(
  values: CreateShipmentFormValues,
): GetUspsRatesInput {
  return {
    from_address: toAddressPayload(values.from_address),
    to_address: toAddressPayload(values.to_address),
    parcel: {
      length: Number(values.parcel.length),
      width: Number(values.parcel.width),
      height: Number(values.parcel.height),
      weight: Number(values.parcel.weight),
    },
    label_format: values.label_format,
  };
}
