// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { ExtractionSchemaFieldType, ExtractionSchemaIcon } from '@docuvate/contracts';
import {
  Calendar,
  Euro,
  FileSignature,
  FileText,
  Hash,
  type LucideIcon,
  Receipt,
  Shield,
  Truck,
  Type,
  Wallet,
  Wrench,
  Zap,
} from 'lucide-react';

export const SCHEMA_ICONS: Record<ExtractionSchemaIcon, LucideIcon> = {
  receipt: Receipt,
  zap: Zap,
  'file-signature': FileSignature,
  shield: Shield,
  truck: Truck,
  wallet: Wallet,
  wrench: Wrench,
  'file-text': FileText,
};

export const FIELD_TYPE_ICONS: Record<ExtractionSchemaFieldType, LucideIcon> = {
  text: Type,
  number: Hash,
  date: Calendar,
  currency: Euro,
};
