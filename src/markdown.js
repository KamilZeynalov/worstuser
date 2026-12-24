/** A to-do list written for a coding agent. */
export function toMarkdown(r) {
  const out = [`# UI problems on ${r.title || r.url}`, '', `${r.summary.stayed} of ${r.summary.came} visitors stayed. Page: ${r.url}`, '',
    'Fix the cause in the source, not the symptom for one string. The copy in quotes is test data and will not be in the code; find the element by its selector.',
    'Some findings may be intended. Say so instead of changing them.', ''];
  const item = (i) => {
    out.push(`- [ ] **${i.title}** \`${i.selector}\`${i.text ? ` ("${i.text.replace(/`/g, "'")}")` : ''}`, `  - Seen: ${i.says}.${i.count > 1 ? ` Same problem in ${i.count} places.` : ''}`);
    if (i.also?.length) out.push(`  - Also: ${i.also.slice(0, 8).map((s) => `\`${s}\``).join(', ')}`);
    if (i.fix) out.push(`  - Fix: ${i.fix}`);
  };
  for (const v of r.visitors.filter((v) => v.issues.length)) {
    out.push(`## ${v.name}: ${v.trait}`, `Screen ${v.viewport.width}×${v.viewport.height}. Re-check with \`npx worstuser <url> --only ${v.id}\``, '');
    v.issues.forEach(item);
    out.push('');
  }
  if (r.already.length) { out.push('## Broken before anyone came', ''); r.already.forEach((i) => { item(i); out.push(`  - At: ${i.at.join(', ')}`); }); out.push(''); }
  if (!r.summary.problems && !r.already.length) out.push('Nothing to fix.');
  return out.join('\n') + '\n';
}
