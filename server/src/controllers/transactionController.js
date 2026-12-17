import * as importExportService from '../services/importExportService.js';
import * as transactionService from '../services/transactionService.js';
import { currentMonth } from '../utils/dates.js';
import { parsePagination } from '../utils/pagination.js';

// GET /api/transactions?page=1&limit=20&month=2026-11&type=expense&q=coffee&sort=-amount
export async function list(req, res) {
  const pagination = parsePagination(req.query);
  const result = await transactionService.listTransactions(req.user._id, req.validQuery, pagination);
  res.status(200).json(result);
}

export async function getOne(req, res) {
  const transaction = await transactionService.getOwnTransaction(req.user._id, req.params.id);
  res.status(200).json(transaction);
}

export async function create(req, res) {
  const transaction = await transactionService.createTransaction(req.user._id, req.body);
  res.status(201).json(transaction);
}

export async function update(req, res) {
  const transaction = await transactionService.updateTransaction(req.user._id, req.params.id, req.body);
  res.status(200).json(transaction);
}

export async function remove(req, res) {
  await transactionService.deleteTransaction(req.user._id, req.params.id);
  res.status(204).end();
}

export async function bulkDelete(req, res) {
  const deleted = await transactionService.deleteManyTransactions(req.user._id, req.body.ids);
  res.status(200).json({ deleted });
}

export async function tags(req, res) {
  res.status(200).json({ items: await transactionService.listTags(req.user._id) });
}

export async function suggestions(req, res) {
  const prefix = String(req.query.q ?? '').trim();
  if (prefix.length < 2) return res.status(200).json({ items: [] });
  res.status(200).json({ items: await transactionService.suggestTitles(req.user._id, prefix) });
}

// GET /api/transactions/export.csv -> a file download
export async function exportCsv(req, res) {
  const csv = await importExportService.exportCsv(req.user._id, req.validQuery);
  const name = `spendly-${req.validQuery.month ?? currentMonth()}.csv`;
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
  res.status(200).send(csv);
}

export async function importCsv(req, res) {
  const result = await importExportService.importCsv(req.user._id, req.body.csv, { dryRun: req.body.dryRun });
  res.status(result.dryRun ? 200 : 201).json(result);
}
