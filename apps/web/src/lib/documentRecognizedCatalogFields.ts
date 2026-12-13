// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import {
  type DocumentDto,
  evaluateFieldExtractionGate,
  type ExtractedField,
  type FieldExtractionGateConfig,
  type RecognizedFieldDefinitionDto,
  semanticFieldKey,
  type TagDto,
  type UserSettingsDto,
} from '@docuvate/contracts';

interface CatalogFieldGateContext {
  assignedTagIds: string[];
  assignedNonInboxTagIds: string[];
  suggestions: { tagId: string; confidence: number; isInbox: boolean }[];
}

export function catalogFieldGateContextFromDocument(
  doc: DocumentDto,
  tags: readonly TagDto[]
): CatalogFieldGateContext {
  const inboxIds = new Set(tags.filter((t) => t.isInbox).map((t) => t.id));
  const assignedTagIds = doc.tags.map((t) => t.id);
  const assignedNonInboxTagIds = doc.tags.filter((t) => !t.isInbox).map((t) => t.id);
  const suggestions =
    doc.tagSuggestions?.map((s) => ({
      tagId: s.tag.id,
      confidence: s.confidence ?? 0,
      isInbox: inboxIds.has(s.tag.id),
    })) ?? [];
  return { assignedTagIds, assignedNonInboxTagIds, suggestions };
}

/** Account gate defaults plus the workspace field-acceptance confidence. */
export type CatalogFieldGateSettings = Pick<
  UserSettingsDto,
  'fieldExtractionConfidenceGateEnabled' | 'fieldExtractionRequiredLabelIds'
> & { labelFieldConfidenceThreshold: number };

function gateConfigForDefinition(
  def: RecognizedFieldDefinitionDto,
  settings: CatalogFieldGateSettings
): FieldExtractionGateConfig {
  const confidenceGateEnabled =
    def.confidenceGateEnabled ?? settings.fieldExtractionConfidenceGateEnabled !== false;
  const minLabelConfidence = def.minLabelConfidence ?? settings.labelFieldConfidenceThreshold;

  let requiredLabelIds = def.gateLabelIds;
  if (
    requiredLabelIds.length === 0 &&
    !def.extractForAllDocuments &&
    def.confidenceGateEnabled == null &&
    def.minLabelConfidence == null &&
    (settings.fieldExtractionRequiredLabelIds?.length ?? 0) > 0
  ) {
    requiredLabelIds = settings.fieldExtractionRequiredLabelIds ?? [];
  }

  return {
    confidenceGateEnabled,
    minLabelConfidence,
    requiredLabelIds,
    requiredLabelMatch: def.gateLabelMatch,
  };
}

/**
 * Catalog keys whose gate is open for this document: the fields a person can be asked to fill.
 * A field gated on a label (e.g. invoice fields on "Rechnung") is not missing on other documents.
 */
export function applicableCatalogFieldKeys(
  catalog: readonly RecognizedFieldDefinitionDto[],
  gateContext: CatalogFieldGateContext,
  settings: CatalogFieldGateSettings
): Set<string> {
  const keys = new Set<string>();
  for (const def of catalog) {
    if (
      def.extractForAllDocuments ||
      evaluateFieldExtractionGate(gateContext, gateConfigForDefinition(def, settings))
    ) {
      keys.add(def.key);
    }
  }
  return keys;
}

/** Catalog rows that should appear in Erkannte Felder (including empty gated slots). */
export function mergeCatalogFieldsForDocument(
  persisted: readonly ExtractedField[],
  catalog: readonly RecognizedFieldDefinitionDto[],
  gateContext: CatalogFieldGateContext,
  settings: CatalogFieldGateSettings
): ExtractedField[] {
  const byDefinitionId = new Map<string, ExtractedField>();
  for (const field of persisted) {
    for (const def of catalog) {
      if (
        def.key === field.key ||
        semanticFieldKey({ key: def.key, value: '' }) === semanticFieldKey(field)
      ) {
        byDefinitionId.set(def.id, field);
        break;
      }
    }
  }

  const merged: ExtractedField[] = [];
  const seenKeys = new Set<string>();

  for (const field of persisted) {
    let matchedDef: RecognizedFieldDefinitionDto | undefined;
    for (const def of catalog) {
      if (
        def.key === field.key ||
        semanticFieldKey({ key: def.key, value: '' }) === semanticFieldKey(field)
      ) {
        matchedDef = def;
        break;
      }
    }
    if (matchedDef && !matchedDef.extractForAllDocuments) {
      const open = evaluateFieldExtractionGate(
        gateContext,
        gateConfigForDefinition(matchedDef, settings)
      );
      if (!open) {
        continue;
      }
    }
    merged.push(field);
    seenKeys.add(field.key);
  }

  for (const def of catalog) {
    if (byDefinitionId.has(def.id)) {
      continue;
    }
    const gated = !def.extractForAllDocuments;
    if (gated) {
      const open = evaluateFieldExtractionGate(gateContext, gateConfigForDefinition(def, settings));
      if (!open) {
        continue;
      }
    }
    if (seenKeys.has(def.key)) {
      continue;
    }
    merged.push({ key: def.key, value: '', confidence: undefined });
    seenKeys.add(def.key);
  }

  return merged;
}
