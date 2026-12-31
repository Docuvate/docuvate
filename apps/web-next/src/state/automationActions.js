// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
/* Actions on automations, agents and the tasks they create. */
import * as Api from '../api/actions.js';

export function automationActions({
  guard,
  showToast,
  refreshTasks,
  setAutomations,
  setAgents,
  reload,
}) {
  const refreshAutomations = async () => setAutomations(await Api.getAutomations());
  const refreshAgents = async () => {
    setAgents(await Api.getAgents());
    // Automations that give orders depend on the agents.
    await refreshAutomations();
  };
  return {
    refreshTasks: () => refreshTasks(),
    async createAutomation(body) {
      let id = null;
      await guard(async () => {
        id = (await Api.createAutomation(body)).id;
        await refreshAutomations();
      });
      return id;
    },
    async saveAutomation(id, patch, text = 'Gespeichert.') {
      return guard(async () => {
        await Api.patchAutomation(id, patch);
        await refreshAutomations();
        showToast(text);
      });
    },
    async deleteAutomation(id) {
      return guard(async () => {
        await Api.deleteAutomation(id);
        await Promise.all([refreshAutomations(), refreshTasks()]);
        showToast('Automation gelöscht.');
      });
    },
    async runAutomation(id) {
      return guard(async () => {
        const { started } = await Api.runAutomation(id);
        await Promise.all([refreshAutomations(), refreshTasks()]);
        showToast(
          started
            ? `Auf ${started} ${started === 1 ? 'Dokument' : 'Dokumente'} angewendet.`
            : 'Trifft im Moment auf kein weiteres Dokument zu.'
        );
      });
    },
    async answerTask(task, index, note) {
      return guard(async () => {
        await Api.answerTask(task.id, index, note);
        await Promise.all([refreshTasks(), refreshAutomations()]);
        // The document may just have been deleted by this answer.
        if (task.documentId) await reload(task.documentId).catch(() => {});
        showToast('Erledigt.');
      });
    },
    async decideAgentJob(task, accept) {
      return guard(async () => {
        await Api.decideAgentJob(task.id, accept);
        await refreshTasks();
        showToast(accept ? 'Ergebnis übernommen.' : 'Ergebnis verworfen.');
      });
    },
    /** Returns { agent, token }; the key is shown once. */
    async createAgent(name, patch) {
      const made = await Api.createAgent(name);
      if (patch) await Api.patchAgent(made.agent.id, patch);
      await refreshAgents();
      return made;
    },
    async saveAgent(id, patch, text = 'Gespeichert.') {
      return guard(async () => {
        await Api.patchAgent(id, patch);
        await refreshAgents();
        showToast(text);
      });
    },
    async deleteAgent(id) {
      return guard(async () => {
        await Api.deleteAgent(id);
        await Promise.all([refreshAgents(), refreshTasks()]);
        showToast('Agent entfernt. Sein Schlüssel gilt nicht mehr.');
      });
    },
    async orderAgent(id, body) {
      return guard(async () => {
        await Api.orderAgent(id, body);
        showToast('Auftrag erteilt. Der Agent holt ihn beim nächsten Mal ab.');
      });
    },
  };
}
