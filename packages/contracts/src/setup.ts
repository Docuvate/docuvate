// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0

/** What the guided set-up proposes for documents it has recognized. */
export interface SetupProposalDto {
  /** Label set of the marketplace that fits most documents. */
  labelSet: string | null;
  folders: string[];
  schemas: SetupProposalSchemaDto[];
  /** Documents without a proposal. */
  unknown: string[];
}

export interface SetupProposalSchemaDto {
  /** Id of the schema in the marketplace. */
  id: string;
  label: string;
  documentIds: string[];
}

export interface SetupOfferDto {
  proposal: SetupProposalDto | null;
}

export interface SetupProposalRequest {
  documentIds: string[];
}

export interface SetupLabelRequest {
  name: string;
  color?: string | null;
  description?: string;
}

export interface SetupLabelsRequest {
  labels: SetupLabelRequest[];
}

/** One entry per requested label, in the same order. */
export interface SetupLabelsResultDto {
  items: { id: string; name: string }[];
}

/** What a document in the inbox most likely is; at most one of `schemaId` and `kind` is set. */
export interface SetupUnsortedItemDto {
  documentId: string;
  /** Schema of the workspace. */
  schemaId: string | null;
  /** Schema of the marketplace that the workspace does not have yet. */
  kind: { id: string; name: string } | null;
  /** False for everything a person should look at before agreeing. */
  sure: boolean;
}

export interface SetupUnsortedDto {
  items: SetupUnsortedItemDto[];
}
