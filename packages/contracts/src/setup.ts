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
