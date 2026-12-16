// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { ConnectorInstallationDto, ConnectorSourceScopeDto } from '@docuvate/contracts';

import type { ConnectorInstallationEntity } from '../domain/connector.types.js';
import type { ConnectorSyncState } from '../infrastructure/pg-connector-sync-state.repository.js';

export function toConnectorInstallationDto(
  entity: ConnectorInstallationEntity,
  sourceScope: ConnectorSourceScopeDto,
  sync?: ConnectorSyncState
): ConnectorInstallationDto {
  return {
    id: entity.id,
    pluginId: entity.pluginId,
    displayName: entity.displayName,
    enabled: entity.enabled,
    sourceScope,
    ...(sync
      ? {
          sync: {
            lastRunAt: sync.lastRunAt?.toISOString() ?? null,
            lastErrorKey: sync.lastErrorKey,
          },
        }
      : {}),
    createdAt: entity.createdAt.toISOString(),
    updatedAt: entity.updatedAt.toISOString(),
  };
}
