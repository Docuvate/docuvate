// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

const E_INVOICE_ROOTS = new Map([
  ['CrossIndustryInvoice', 'urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100'],
  ['Invoice', 'urn:oasis:names:specification:ubl:schema:xsd:Invoice-2'],
  ['CreditNote', 'urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2'],
]);
const HEAD_BYTES = 64 * 1024;

function decodeHead(buffer: Buffer): string {
  const head = buffer.subarray(0, HEAD_BYTES);
  if (head[0] === 0xff && head[1] === 0xfe) return new TextDecoder('utf-16le').decode(head);
  if (head[0] === 0xfe && head[1] === 0xff) return new TextDecoder('utf-16be').decode(head);
  return new TextDecoder('utf-8').decode(head);
}

/** The first start tag after the XML declaration and comments; null without one. */
function rootTag(xml: string): string | null {
  let rest = xml.trimStart();
  for (;;) {
    const close = rest.startsWith('<?') ? '?>' : rest.startsWith('<!--') ? '-->' : null;
    if (!close) break;
    const end = rest.indexOf(close);
    if (end < 0) return null;
    rest = rest.slice(end + close.length).trimStart();
  }
  const end = rest.indexOf('>');
  return /^<[A-Za-z_]/.test(rest) && end > 0 ? rest.slice(0, end) : null;
}

/** True for XML whose root is an invoice in CII or UBL, the two syntaxes of EN 16931. */
export function isEInvoiceXml(buffer: Buffer): boolean {
  const tag = rootTag(decodeHead(buffer));
  const name = tag && /^<(?:[\w.-]+:)?(\w+)[\s/]/.exec(tag)?.[1];
  if (!tag || !name) return false;
  const namespace = E_INVOICE_ROOTS.get(name);
  return namespace !== undefined && tag.includes(namespace);
}
