import { useState } from 'react';
import { transactionsApi } from '../../api/endpoints.js';
import { Button } from '../../components/ui/Button.jsx';
import { ErrorMessage } from '../../components/ui/Feedback.jsx';
import { Modal } from '../../components/ui/Modal.jsx';

/**
 * Import transactions from a CSV file in two steps:
 * 1. "Check file": the server reads it without saving (dry run) and reports problems.
 * 2. "Import": saves the valid rows.
 */
export function ImportCsvModal({ onClose, onImported }) {
  const [csv, setCsv] = useState('');
  const [fileName, setFileName] = useState('');
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function handleFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setPreview(null);
    setError(null);
    setCsv(await file.text());
  }

  async function run(dryRun) {
    setBusy(true);
    setError(null);
    try {
      const result = await transactionsApi.importCsv(csv, dryRun);
      if (dryRun) setPreview(result);
      else onImported(result);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title="Import from CSV"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          {preview && preview.valid > 0 ? (
            <Button variant="primary" loading={busy} onClick={() => run(false)}>
              Import {preview.valid} rows
            </Button>
          ) : (
            <Button variant="primary" loading={busy} disabled={!csv} onClick={() => run(true)}>
              Check file
            </Button>
          )}
        </>
      }
    >
      <div className="form">
        <p className="muted">
          Columns: <code>date,type,title,amount,category,tags,note</code>. The same format as the export.
        </p>
        <input type="file" accept=".csv,text/csv" aria-label="CSV file" onChange={handleFile} />
        {fileName && <p className="muted">{fileName}</p>}
        <ErrorMessage error={error} />
        {preview && (
          <div className="import-result">
            <p>
              <strong>{preview.valid}</strong> rows are ready, <strong>{preview.skipped}</strong> have problems.
            </p>
            {preview.newCategories.length > 0 && <p className="muted">New categories: {preview.newCategories.join(', ')}</p>}
            {preview.errors.length > 0 && (
              <ul className="error-box">
                {preview.errors.map((e) => (
                  <li key={e.line}>
                    Line {e.line}: {e.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
