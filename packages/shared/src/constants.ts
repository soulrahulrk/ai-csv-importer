/**
 * GrowEasy CRM domain constants.
 * These are the ONLY allowed values the AI extraction layer may emit for
 * enum-like fields. Keeping them here means the prompt builder, the Zod
 * schema, and the frontend dropdowns/badges all read from one place.
 */

export const CRM_STATUS_VALUES = [
  'GOOD_LEAD_FOLLOW_UP',
  'DID_NOT_CONNECT',
  'BAD_LEAD',
  'SALE_DONE',
] as const;

export type CrmStatus = (typeof CRM_STATUS_VALUES)[number];

export const CRM_STATUS_LABELS: Record<CrmStatus, string> = {
  GOOD_LEAD_FOLLOW_UP: 'Good Lead - Follow Up',
  DID_NOT_CONNECT: 'Did Not Connect',
  BAD_LEAD: 'Bad Lead',
  SALE_DONE: 'Sale Done',
};

export const DATA_SOURCE_VALUES = [
  'leads_on_demand',
  'meridian_tower',
  'eden_park',
  'varah_swamy',
  'sarjapur_plots',
] as const;

export type DataSource = (typeof DATA_SOURCE_VALUES)[number];

export interface CrmFieldDefinition {
  key: string;
  label: string;
  description: string;
  required: boolean;
  example: string;
}

/**
 * Canonical GrowEasy CRM schema, in submission order. This list drives:
 *  - the AI extraction prompt (field descriptions + examples)
 *  - the Zod validation schema
 *  - the frontend results table column set
 */
export const CRM_FIELDS: CrmFieldDefinition[] = [
  {
    key: 'created_at',
    label: 'Created At',
    description:
      'Lead creation date/time. Must be a string parseable by JavaScript `new Date(created_at)`. Prefer ISO 8601 (e.g. 2026-05-13 14:20:48).',
    required: false,
    example: '2026-05-13 14:20:48',
  },
  {
    key: 'name',
    label: 'Name',
    description: 'Full name of the lead/contact person.',
    required: false,
    example: 'John Doe',
  },
  {
    key: 'email',
    label: 'Email',
    description: 'Primary email address of the lead. If multiple exist, use the first and append the rest to crm_note.',
    required: false,
    example: 'john.doe@example.com',
  },
  {
    key: 'country_code',
    label: 'Country Code',
    description: 'Phone country calling code, including the leading "+" (e.g. +91, +1).',
    required: false,
    example: '+91',
  },
  {
    key: 'mobile_without_country_code',
    label: 'Mobile',
    description:
      'Primary mobile number WITHOUT the country code, digits only. If multiple numbers exist, use the first and append the rest to crm_note.',
    required: false,
    example: '9876543210',
  },
  {
    key: 'company',
    label: 'Company',
    description: 'Company or organization name associated with the lead.',
    required: false,
    example: 'GrowEasy',
  },
  {
    key: 'city',
    label: 'City',
    description: 'City of the lead.',
    required: false,
    example: 'Mumbai',
  },
  {
    key: 'state',
    label: 'State',
    description: 'State/province of the lead.',
    required: false,
    example: 'Maharashtra',
  },
  {
    key: 'country',
    label: 'Country',
    description: 'Country of the lead.',
    required: false,
    example: 'India',
  },
  {
    key: 'lead_owner',
    label: 'Lead Owner',
    description: 'Email or name of the sales rep/agent who owns this lead, if present in the source data.',
    required: false,
    example: 'agent@groweasy.ai',
  },
  {
    key: 'crm_status',
    label: 'CRM Status',
    description:
      'One of GOOD_LEAD_FOLLOW_UP, DID_NOT_CONNECT, BAD_LEAD, SALE_DONE. Infer from any status/stage/outcome column. Leave blank ("") if nothing in the row indicates status.',
    required: false,
    example: 'GOOD_LEAD_FOLLOW_UP',
  },
  {
    key: 'crm_note',
    label: 'CRM Note',
    description:
      'Free-text remarks: follow-up notes, extra emails/phones, and any useful information that does not map to another field.',
    required: false,
    example: 'Client is asking to reschedule demo',
  },
  {
    key: 'data_source',
    label: 'Data Source',
    description:
      'One of leads_on_demand, meridian_tower, eden_park, varah_swamy, sarjapur_plots. Leave blank ("") unless the source data confidently indicates one of these.',
    required: false,
    example: '',
  },
  {
    key: 'possession_time',
    label: 'Possession Time',
    description: 'Property possession timeline, only relevant for real-estate leads (e.g. "Ready to Move", "Dec 2026").',
    required: false,
    example: '',
  },
  {
    key: 'description',
    label: 'Description',
    description: 'Any additional descriptive text about the lead or their requirement that does not fit crm_note.',
    required: false,
    example: '',
  },
];

export const CRM_FIELD_KEYS = CRM_FIELDS.map((f) => f.key);

/** Max upload size accepted by the API (bytes). Bonus requirement: "Limit upload size". */
export const MAX_UPLOAD_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

/** Max rows accepted per import, to keep AI batch processing bounded in a demo deployment. */
export const MAX_ROWS_PER_IMPORT = 20_000;

/** Number of raw rows sent to the AI per batch request. */
export const DEFAULT_BATCH_SIZE = 25;

/** Max concurrent in-flight AI batch requests. */
export const DEFAULT_BATCH_CONCURRENCY = 4;

/** Max retry attempts per failed batch before it is marked as a partial failure. */
export const DEFAULT_MAX_RETRIES = 3;
