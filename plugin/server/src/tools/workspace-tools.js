import { object } from './schemas.js';
import { requireStore, setupWorkspace, workspaceChange, workspaceStatus } from '../storage/workspace.js';

/** @type {import('../mcp/registry.js').ToolDefinition[]} */
export const workspaceTools = [
  {
    name: 'get_status',
    title: 'Situação do Agente Financeiro',
    description:
      'Mostra se o agente já foi configurado, onde ficam os dados e um resumo do que está registrado (contas, documentos, pendências, perfil). Chame no início de cada conversa.',
    inputSchema: object({}),
    annotations: { readOnlyHint: true },
    handler: () => {
      const status = workspaceStatus();
      if (!status.configured) {
        return {
          configured: false,
          suggestedDataDir: status.suggestedDataDir,
          nextSteps: [
            'Se o usuário trouxe documentos ou uma pergunta, faça a configuração expressa: uma confirmação com a pasta sugerida e as contas dos documentos, depois setup_workspace, upsert_account, o registro dos documentos e a resposta.',
            'Se ele pediu para configurar, pergunte onde guardar os dados (sugira uma pasta sincronizada com a nuvem) e chame setup_workspace.',
            'Não some valores por conta própria: registre os documentos e use as ferramentas.',
          ],
        };
      }
      const store = requireStore();
      const data = store.data;
      return {
        configured: true,
        dataDir: status.dataDir,
        inputDir: store.layout.inbox,
        spreadsheetsDir: store.layout.spreadsheets,
        profileFilled: Boolean(data.profile?.riskTolerance),
        accounts: data.accounts.filter((account) => account.active !== false).length,
        goals: data.goals.filter((goal) => goal.active !== false).length,
        documents: data.documents.length,
        transactions: data.transactions.filter((tx) => tx.status === 'confirmed').length,
        openPending: data.pending.filter((item) => item.status === 'open').length,
        lastDocumentAt: data.documents.at(-1)?.registeredAt ?? null,
        marketUpdatedAt: data.market?.updatedAt ?? null,
        lastAnalysisMonth: data.analyses.map((analysis) => analysis.month).sort().at(-1) ?? null,
      };
    },
  },
  {
    name: 'setup_workspace',
    title: 'Configurar pasta de dados',
    description:
      'Define a pasta do computador onde os dados ficam guardados e cria a estrutura (dados, backups e planilhas). Use um caminho completo. Pode ser chamada de novo para apontar para outra pasta.',
    inputSchema: object({ data_dir: { type: 'string', minLength: 2, description: 'Caminho completo da pasta. Aceita ~ para a pasta do usuário.' } }, ['data_dir']),
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
    confirm: ({ data_dir }) => {
      const change = workspaceChange(data_dir);
      if (!change) return null;
      return {
        summary: `Trocar a pasta de dados de "${change.from}" para "${change.to}". Os dados da pasta atual não são apagados nem copiados; o agente passa a usar a nova pasta.`,
        details: change,
      };
    },
    handler: ({ data_dir }) => {
      const result = setupWorkspace(data_dir);
      return {
        dataDir: result.dataDir,
        dataFile: result.layout.dataFile,
        inputDir: result.layout.inbox,
        backupsDir: result.layout.backups,
        spreadsheetsDir: result.layout.spreadsheets,
        nextSteps: ['Cadastre as contas dos documentos e registre-os. Perfil e metas podem ficar para depois, quando o usuário quiser o fechamento mensal ou a análise de investimentos.'],
      };
    },
  },
];
