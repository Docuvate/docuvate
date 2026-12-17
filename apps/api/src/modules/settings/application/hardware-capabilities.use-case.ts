// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { HardwareCapabilitiesDto, InferenceDeviceKind } from '@docuvate/contracts';
import { Injectable } from '@nestjs/common';

import {
  parseBoolean,
  parseEnum,
  parseNumber,
  recordFromUnknown,
} from '../../../shared/domain/row-parse.js';
import { workerSecret } from '../../../shared/infrastructure/crypto/runtime-secrets.js';
import { fetchWorkerDependency } from '../../../shared/infrastructure/worker/worker-dependency-fetch.js';

const INFERENCE_DEVICES: readonly InferenceDeviceKind[] = ['cuda', 'mps', 'rocm', 'cpu'];

function parseHardwareCapabilitiesDto(value: unknown): HardwareCapabilitiesDto | null {
  const row = recordFromUnknown(value);
  if (!row) {
    return null;
  }
  const capabilitiesRow = recordFromUnknown(row.capabilities);
  return {
    device: parseEnum(row.device, INFERENCE_DEVICES, 'cpu'),
    vramMb: parseNumber(row.vramMb),
    gpuAvailable: parseBoolean(row.gpuAvailable),
    capabilities: {
      heavyVision: capabilitiesRow ? parseBoolean(capabilitiesRow.heavyVision) : false,
      largeLocalLlm: capabilitiesRow ? parseBoolean(capabilitiesRow.largeLocalLlm) : false,
      cpuRag: capabilitiesRow ? parseBoolean(capabilitiesRow.cpuRag) : true,
    },
  };
}

function withDockerMemoryHints(base: HardwareCapabilitiesDto): HardwareCapabilitiesDto {
  const warn = process.env['DOCUVATE_DOCKER_MEMORY_WARNING'] !== 'false';
  if (!warn) {
    return base;
  }
  return {
    ...base,
    dockerMemoryWarning: true,
    dockerMemoryHintDe:
      'Docker Desktop: mindestens 6 GB RAM für den Basis-Stack.',
    dockerMemoryHintEn:
      'Docker Desktop: at least 6 GB RAM for the default stack.',
  };
}

const CPU_FALLBACK: HardwareCapabilitiesDto = withDockerMemoryHints({
  device: 'cpu',
  vramMb: 0,
  gpuAvailable: false,
  capabilities: {
    heavyVision: false,
    largeLocalLlm: false,
    cpuRag: true,
  },
});

@Injectable()
export class GetHardwareCapabilitiesUseCase {
  private workerHeaders(): Record<string, string> {
    const secret = workerSecret();
    return {
      'Content-Type': 'application/json',
      'X-Worker-Secret': secret,
    };
  }

  async execute(): Promise<HardwareCapabilitiesDto> {
    const workerUrl = process.env['WORKER_URL'];
    if (!workerUrl) {
      return CPU_FALLBACK;
    }
    try {
      const response = await fetchWorkerDependency(workerUrl, '/settings/hardware', {
        headers: this.workerHeaders(),
      });
      if (!response?.ok) {
        return CPU_FALLBACK;
      }
      const data = parseHardwareCapabilitiesDto(await response.json());
      if (!data) {
        return CPU_FALLBACK;
      }
      return withDockerMemoryHints(data);
    } catch {
      return CPU_FALLBACK;
    }
  }
}
