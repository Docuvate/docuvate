// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type {
  AutomationExtensionId,
  AutomationTemplate,
  AutomationValue,
  AutomationValueType,
} from '@docuvate/contracts';
import { Injectable } from '@nestjs/common';

/** An event that happens to a document on a certain day. */
export interface AutomationExtensionEvent {
  id: AutomationExtensionId;
  name: string;
  /** Day (ISO) per document id; leave out documents it does not happen to. */
  dates(userId: string, documentIds: readonly string[]): Promise<ReadonlyMap<string, string>>;
}

export interface AutomationExtensionAction {
  id: AutomationExtensionId;
  name: string;
  valueType: AutomationValueType | null;
  /** Returns what was done, as one line for the history. */
  run(input: {
    userId: string;
    documentId: string;
    value: AutomationValue;
    automationName: string;
  }): Promise<string>;
}

export interface AutomationExtension {
  events?: AutomationExtensionEvent[];
  actions?: AutomationExtensionAction[];
  /** Shown in the marketplace of the app, not on the public list. */
  templates?: AutomationTemplate[];
}

/** Seam for extensions (see docs/extensions.md). Without an extension everything here is empty. */
@Injectable()
export class AutomationExtensionHooks {
  readonly events: AutomationExtensionEvent[] = [];
  readonly actions: AutomationExtensionAction[] = [];
  readonly templates: AutomationTemplate[] = [];

  register({ events = [], actions = [], templates = [] }: AutomationExtension): void {
    this.events.push(...events);
    this.actions.push(...actions);
    this.templates.push(...templates);
  }

  /** Days of all events for these documents: document id, then event id. */
  async dates(
    userId: string,
    documentIds: readonly string[]
  ): Promise<Map<string, Record<string, string>>> {
    const out = new Map<string, Record<string, string>>();
    if (documentIds.length === 0) return out;
    for (const event of this.events) {
      for (const [id, day] of await event.dates(userId, documentIds)) {
        out.set(id, { ...out.get(id), [event.id]: day });
      }
    }
    return out;
  }
}
