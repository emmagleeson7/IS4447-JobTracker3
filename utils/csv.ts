// builds a csv file from the user's applications and opens the share sheet
// code from FYP
import { File, Paths } from 'expo-file-system/next';
import * as Sharing from 'expo-sharing';

type ExportRow = {
  company: string;
  role: string;
  category: string;
  dateApplied: string;
  status: string;
  notes: string;
};

// wraps values in quotes if they contain commas or line breaks
function escapeCSV(value: string): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function exportApplicationsCSV(rows: ExportRow[]): Promise<void> {
  const header = ['Company', 'Role', 'Category', 'Date Applied', 'Status', 'Notes'].join(',');
  const body = rows
    .map((r) =>
      [r.company, r.role, r.category, r.dateApplied, r.status, r.notes]
        .map(escapeCSV)
        .join(',')
    )
    .join('\n');

  const csv = header + '\n' + body;

  const file = new File(Paths.cache, 'applications_export.csv');
  file.write(csv);

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error('Sharing is not available on this device.');
  }

  await Sharing.shareAsync(file.uri, {
    mimeType: 'text/csv',
    dialogTitle: 'Export Applications',
    UTI: 'public.comma-separated-values-text',
  });
}
