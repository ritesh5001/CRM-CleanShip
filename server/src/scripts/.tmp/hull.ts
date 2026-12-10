import * as XLSX from 'xlsx';
import { connectDB, disconnectDB } from '../../config/db.js';
import { Workspace } from '../../models/Workspace.js';
import { User } from '../../models/User.js';
import { Lead } from '../../models/Lead.js';
import { ImportBatch } from '../../models/ImportBatch.js';
import { compactPhoneFields } from '../../utils/phoneSlots.js';
const APPLY = process.env.APPLY === '1';
const F = process.argv[2];
const clean = (v: unknown) => String(v ?? '').trim().replace(/^'+/, '').trim();
async function main() {
  await connectDB();
  const ws = await Workspace.findOne({ name: 'Hull Cleaning' });
  if (!ws) throw new Error('no ws');
  const admin = await User.findOne({ role: 'superadmin' }).sort({ createdAt: 1 });
  const email = 'anshika3@cleanship.co';
  if (await User.findOne({ email })) throw new Error('user exists');
  const rows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(XLSX.readFile(F, { raw: true }).Sheets.Sheet1, { defval: '', raw: false });
  const seen = new Set<string>(); const docs: Record<string, unknown>[] = []; let dup = 0;
  for (const r of rows) {
    const k = JSON.stringify(Object.values(r).map((v) => clean(v).toLowerCase()));
    if (seen.has(k)) { dup++; continue; } seen.add(k);
    const p = compactPhoneFields({ phone: clean(r['Phone']), altPhone: clean(r['Alt Phone']), altPhone2: clean(r['Alt Phone 2']) });
    if (!p.phone) continue;
    docs.push({ name: clean(r.Name) || clean(r.Company) || 'Unknown', ...p, email: clean(r.Email).toLowerCase(), title: clean(r.Title),
      company: clean(r.Company), city: clean(r.City), state: clean(r.State), country: clean(r.Country),
      source: clean(r.Source) || 'import', notes: [clean(r.Industry) && `Industry: ${clean(r.Industry)}`, clean(r.Notes)].filter(Boolean).join('\n'),
      status: 'assigned', workspace: ws._id, createdBy: admin!._id });
  }
  console.log('rows', rows.length, 'identical dups dropped', dup, 'to insert', docs.length, 'ws', String(ws._id), 'existing in ws', await Lead.countDocuments({ workspace: ws._id }));
  if (!APPLY) return disconnectDB();
  const pw = 'Anshika3@' + Math.floor(1000 + Math.random() * 9000);
  const u = new User({ name: 'Anshika 3', email, role: 'telecaller', workspace: ws._id, dailyTarget: 50, createdBy: admin!._id });
  await (u as any).setPassword(pw); await u.save();
  const now = new Date();
  const batch = await ImportBatch.create({ fileName: 'underwater hull cleaning CRM.csv', uploadedBy: admin!._id, totalRows: rows.length, successCount: docs.length, errorCount: 0, workspace: ws._id });
  await Lead.insertMany(docs.map((d) => ({ ...d, assignedTo: u._id, assignedAt: now, importBatch: batch._id })));
  console.log('PASSWORD', pw, 'user', String(u._id), 'assigned now', await Lead.countDocuments({ workspace: ws._id, assignedTo: u._id }));
  await disconnectDB();
}
main().catch((e) => { console.error(e); process.exit(1); });
