import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { isAdminOperation } from './admin-routes.mjs';

const siteScripts = dirname(fileURLToPath(import.meta.url));
const siteRoot = join(siteScripts, '..');
const src = join(siteRoot, '..', '..', 'openapi', 'docuvate.v1.json');
const destDir = join(siteRoot, 'src', 'generated');

const metaDe = (await import(pathToFileURL(join(siteScripts, 'site-public-metadata.mjs')).href))
  .sitePublicOpenApiMetadata;
const metaEn = (await import(pathToFileURL(join(siteScripts, 'site-public-metadata.en.mjs')).href))
  .sitePublicOpenApiMetadataEn;

const baseSpec = withoutAdminOperations(JSON.parse(readFileSync(src, 'utf8')));

/** Drops the administrators' operations and the schemas only they use. */
function withoutAdminOperations(spec) {
  for (const [path, item] of Object.entries(spec.paths)) {
    for (const [method, operation] of Object.entries(item)) {
      if (operation?.operationId && isAdminOperation(method, path)) delete item[method];
    }
    if (!Object.values(item).some((operation) => operation?.operationId)) delete spec.paths[path];
  }
  const schemas = spec.components?.schemas ?? {};
  const used = new Set();
  const visit = (node) => {
    if (!node || typeof node !== 'object') return;
    const name = typeof node.$ref === 'string' && node.$ref.split('/').pop();
    if (name && !used.has(name)) {
      used.add(name);
      visit(schemas[name]);
    }
    Object.values(node).forEach(visit);
  };
  visit(spec.paths);
  for (const name of Object.keys(schemas)) if (!used.has(name)) delete schemas[name];
  return spec;
}

const LABEL_MAP_POINT_SCHEMA = {
  type: 'object',
  properties: {
    id: { type: 'string', example: 'doc-7f2c' },
    kind: { type: 'string', example: 'document' },
    x: { type: 'number', example: 0.18 },
    y: { type: 'number', example: -0.42 },
    label: { type: 'string', example: 'Mietvertrag' },
    documentId: { type: 'string', format: 'uuid', nullable: true },
    tagId: { type: 'string', format: 'uuid', nullable: true },
    tagIds: { type: 'array', items: { type: 'string', format: 'uuid' } },
    tagNames: { type: 'array', items: { type: 'string' } },
    unlabeled: { type: 'boolean' },
    coverageStatus: { type: 'string' },
  },
  required: ['id', 'kind', 'x', 'y', 'label'],
};

const RESPONSE_DESC = {
  de: {
    200: 'OK',
    201: 'Erstellt',
    204: 'Kein Inhalt',
    400: 'Ungültige Anfrage',
    401: 'Nicht angemeldet',
    403: 'Keine Berechtigung',
    404: 'Nicht gefunden',
    409: 'Konflikt',
    422: 'Ungültige Eingabe',
    500: 'Serverfehler',
  },
  en: {
    200: 'OK',
    201: 'Created',
    204: 'No content',
    400: 'Bad request',
    401: 'Unauthorized',
    403: 'Forbidden',
    404: 'Not found',
    409: 'Conflict',
    422: 'Unprocessable entity',
    500: 'Server error',
  },
};

function applyResponseDescriptions(spec, locale) {
  const map = RESPONSE_DESC[locale];
  for (const pathItem of Object.values(spec.paths ?? {})) {
    for (const method of Object.values(pathItem)) {
      if (!method || typeof method !== 'object' || !method.responses) continue;
      for (const [code, resp] of Object.entries(method.responses)) {
        if (!resp || typeof resp !== 'object') continue;
        const status = code.replace(/[^0-9]/g, '');
        if (map[status]) {
          resp.description = map[status];
        }
      }
    }
  }
}

const BINARY_DESC_DE = 'Binärdaten (Datei)';
const BINARY_DESC_EN = 'Binary data (file)';

const INVITATION_PROP_DESC_DE = {
  token: 'Einladungstoken aus der E-Mail',
  password: 'Neues Passwort (mindestens 8 Zeichen)',
  acceptTerms: 'Zustimmung zu AGB und Datenschutz, wo die Installation sie verlangt',
};

function patchInvitationCopy(spec, locale) {
  if (locale !== 'de') return;
  const body = spec.paths['/invitations/accept'].post.requestBody.content['application/json'];
  const dto = spec.components.schemas[body.schema.$ref.split('/').pop()];
  for (const [prop, node] of Object.entries(dto.properties)) {
    if (INVITATION_PROP_DESC_DE[prop]) node.description = INVITATION_PROP_DESC_DE[prop];
  }
}

function patchBinarySchemaDescriptions(spec, locale) {
  const desc = locale === 'de' ? BINARY_DESC_DE : BINARY_DESC_EN;
  const visit = (node) => {
    if (!node || typeof node !== 'object') return;
    if (node.format === 'binary') {
      if (!node.description || /binary data/i.test(node.description)) {
        node.description = desc;
      }
    }
    for (const value of Object.values(node)) {
      if (value && typeof value === 'object') visit(value);
    }
  };
  visit(spec.components?.schemas);
  for (const pathItem of Object.values(spec.paths ?? {})) {
    for (const method of Object.values(pathItem)) {
      if (method && typeof method === 'object') visit(method);
    }
  }
}

function patchLabelMapSchema(spec) {
  const schema = spec.components?.schemas?.LabelMapResponseDtoClass;
  if (!schema?.properties?.points) return;
  schema.properties.points = {
    type: 'array',
    items: LABEL_MAP_POINT_SCHEMA,
  };
}

/** Every description in a spec, except of a field that is itself called "description". */
function visitDescriptions(node, visit, isFieldMap = false) {
  if (!node || typeof node !== 'object') return;
  if (!isFieldMap && typeof node.description === 'string') visit(node);
  for (const [key, value] of Object.entries(node)) {
    visitDescriptions(value, visit, key === 'properties' && !isFieldMap);
  }
}

/** Fails for a text that would stay English on the German page. */
function translateDescriptions(spec, source, texts) {
  const exported = new Set();
  visitDescriptions(source, (node) => exported.add(node.description));
  const missing = new Set();
  visitDescriptions(spec, (node) => {
    const text = texts[node.description];
    if (text) node.description = text;
    else if (exported.has(node.description) && !['', 'OK'].includes(node.description)) {
      missing.add(node.description);
    }
  });
  if (missing.size > 0) {
    throw new Error(
      `Descriptions without a German text in site-public-metadata.mjs:\n${[...missing].join('\n')}`
    );
  }
}

function enhanceSpec(spec, meta, locale) {
  const next = structuredClone(spec);
  next.info = { ...next.info, ...meta.info };

  const untranslated = [];
  const renameTag = (name) => meta.tagRenames[name] ?? name;

  for (const pathItem of Object.values(next.paths ?? {})) {
    for (const method of Object.values(pathItem)) {
      if (!method || typeof method !== 'object' || !('operationId' in method)) continue;
      if (Array.isArray(method.tags)) {
        method.tags = method.tags.map(renameTag);
      }
      const summaryOverride = meta.pathSummaries[method.operationId];
      const descriptionOverride = meta.pathDescriptions?.[method.operationId];
      if (summaryOverride) method.summary = summaryOverride;
      else if (locale === 'de') untranslated.push(method.operationId);
      if (descriptionOverride) method.description = descriptionOverride;
    }
  }

  if (untranslated.length > 0) {
    console.warn(`Operations without a German summary: ${untranslated.join(', ')}`);
  }

  const usedTagNames = new Set();
  for (const pathItem of Object.values(next.paths ?? {})) {
    for (const method of Object.values(pathItem)) {
      if (!method || typeof method !== 'object' || !('operationId' in method)) continue;
      for (const tag of method.tags ?? []) {
        usedTagNames.add(tag);
      }
    }
  }

  const tagEntries = Object.entries(meta.tagDescriptions)
    .filter(([name]) => usedTagNames.has(name))
    .map(([name, description]) => ({ name, description }));

  // a group without a name of its own would show its raw identifier in the reference
  const unnamed = [...usedTagNames].filter((name) => !meta.tagDescriptions[name]);
  if (unnamed.length > 0) {
    throw new Error(
      `OpenAPI tags without name and description in site-public-metadata (${locale}): ${unnamed.join(', ')}`
    );
  }

  next.tags = tagEntries;

  if (locale === 'de') {
    next.info = {
      ...next.info,
      'x-docuvate-scalar': {
        sidebarSearchLabel: 'Suche',
      },
    };
  }

  next.servers = [
    {
      url: meta.exampleServerUrl,
      description: meta.serverDescription,
    },
  ];

  patchLabelMapSchema(next);
  patchBinarySchemaDescriptions(next, locale);
  patchInvitationCopy(next, locale);
  applyResponseDescriptions(next, locale);
  if (meta.descriptions) translateDescriptions(next, spec, meta.descriptions);

  return next;
}

const SCHEMA_RENAMES = {
  DashboardStatisticsDtoClass: 'DashboardStatistics',
  DashboardWidgetDtoClass: 'DashboardWidget',
  LabelMapResponseDtoClass: 'LabelMapResponse',
  SavedDocumentViewDtoClass: 'SavedDocumentView',
};

function renamePublicSchemas(spec) {
  const next = structuredClone(spec);
  const schemas = next.components?.schemas;
  if (!schemas) return next;
  for (const [from, to] of Object.entries(SCHEMA_RENAMES)) {
    if (!schemas[from]) continue;
    schemas[to] = schemas[from];
    delete schemas[from];
  }
  const rewriteRef = (node) => {
    if (!node || typeof node !== 'object') return;
    if (typeof node.$ref === 'string') {
      for (const [from, to] of Object.entries(SCHEMA_RENAMES)) {
        if (node.$ref.endsWith(`/components/schemas/${from}`)) {
          node.$ref = node.$ref.replace(from, to);
        }
      }
    }
    for (const value of Object.values(node)) {
      if (value && typeof value === 'object') rewriteRef(value);
    }
  };
  rewriteRef(next);
  return next;
}

const deSpec = enhanceSpec(baseSpec, metaDe, 'de');
const enSpec = enhanceSpec(baseSpec, metaEn, 'en');

mkdirSync(destDir, { recursive: true });

// the address part of each group in every form, so a link keeps its place in the other language
const slug = (name) => name.toLowerCase().replaceAll(' ', '-');
const tagSlugs = Object.entries(metaDe.tagRenames).map(([id, name]) => ({
  id: slug(id),
  de: slug(name),
  en: slug(metaEn.tagRenames[id]),
}));
writeFileSync(join(destDir, 'api-tags.json'), JSON.stringify(tagSlugs, null, 2));
writeFileSync(join(destDir, 'openapi.v1.json'), JSON.stringify(deSpec, null, 2));
writeFileSync(join(destDir, 'openapi.v1.en.json'), JSON.stringify(enSpec, null, 2));

const publicDir = join(siteRoot, 'public');
mkdirSync(publicDir, { recursive: true });
writeFileSync(
  join(publicDir, 'openapi.json'),
  JSON.stringify(renamePublicSchemas(deSpec), null, 2)
);
writeFileSync(
  join(publicDir, 'openapi.en.json'),
  JSON.stringify(renamePublicSchemas(enSpec), null, 2)
);

console.log('Enhanced OpenAPI specs at', destDir, 'and public/openapi*.json');
