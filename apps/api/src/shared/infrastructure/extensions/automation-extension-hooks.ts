// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type {
  AutomationActionField,
  AutomationExtensionId,
  AutomationTemplate,
  AutomationValue,
  AutomationValueType,
  OpenTaskDto,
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
  /** What a person chooses for this action besides its value; `options` in `run` has the ids. */
  fields?(userId: string): Promise<AutomationActionField[]>;
  /** Returns what was done, as one line for the history. */
  run(input: {
    userId: string;
    documentId: string;
    value: AutomationValue;
    options: Readonly<Record<string, string>>;
    automationName: string;
  }): Promise<string>;
}

/** Tasks of the extension itself, shown among all others. `actorId` is the person, `userId` the data. */
export interface AutomationExtensionTasks {
  list(userId: string, actorId: string, locale: string): Promise<OpenTaskDto[]>;
  /** False when the task is not one of this extension. */
  answer(input: {
    userId: string;
    actorId: string;
    taskId: string;
    answer: number;
    note: string | null;
  }): Promise<boolean>;
}

export interface AutomationExtension {
  events?: AutomationExtensionEvent[];
  actions?: AutomationExtensionAction[];
  tasks?: AutomationExtensionTasks;
  /** Shown in the marketplace of the app, not on the public list. */
  templates?: AutomationTemplate[];
}

/** Seam for extensions (see docs/extensions.md). Without an extension everything here is empty. */
@Injectable()
export class AutomationExtensionHooks {
  readonly events: AutomationExtensionEvent[] = [];
  readonly actions: AutomationExtensionAction[] = [];
  readonly templates: AutomationTemplate[] = [];
  readonly tasks: AutomationExtensionTasks[] = [];

  register({ events = [], actions = [], templates = [], tasks }: AutomationExtension): void {
    this.events.push(...events);
    this.actions.push(...actions);
    this.templates.push(...templates);
    if (tasks) this.tasks.push(tasks);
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
