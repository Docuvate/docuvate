// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Downloads values and structure of a document as JSON. */
export function exportJson(doc, schema, objects) {
  const data = {
    document: {
      id: doc.id,
      title: doc.title,
      file: doc.file,
      date: doc.date,
      labels: doc.labels,
      schema: schema?.name ?? null,
    },
    fields: doc.fields.map((f) => ({
      key: f.key,
      label: f.label,
      value: f.raw ?? f.value,
      confirmed: f.st === 'confirmed' || f.st === 'corrected',
      confidence: f.conf,
    })),
    structure: objects.map((o) => ({
      type: o.type,
      page: o.page,
      box: [o.x, o.y, o.x + o.w, o.y + o.h],
      manual: !!o.manual,
      label: o.label,
      ...(o.type === 'table' ? { rows: o.grid ?? [o.head ?? [], ...(o.cells ?? [])] } : {}),
    })),
  };
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  );
  const a = Object.assign(document.createElement('a'), {
    href: url,
    download: (doc.title || 'dokument') + '.json',
  });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
