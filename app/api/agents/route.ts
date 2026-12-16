import { handle, ok, parseJson, parseQuery, requireContext } from '@/server/http';
import {
  createAgentSchema,
  deleteAgentQuerySchema,
  updateAgentSchema,
} from '@/server/validation/agent.schema';
import * as agentService from '@/server/services/agent.service';
import { withEligibilityErrors } from '@/server/services/call-eligibility';

export const runtime = 'edge';

export const GET = handle(async (req) => {
  const { accountId } = await requireContext(req);
  return ok(await agentService.listAgents(accountId));
});

export const POST = handle(
  withEligibilityErrors(async (req) => {
    const { accountId } = await requireContext(req);
    const input = await parseJson(req, createAgentSchema);
    const agent = await agentService.createAgent(accountId, input);
    return ok({ success: true, agent });
  }),
);

export const PATCH = handle(async (req) => {
  const { accountId } = await requireContext(req);
  const input = await parseJson(req, updateAgentSchema);
  await agentService.updateAgent(accountId, input);
  return ok({ success: true, message: 'Agent updated successfully' });
});

export const DELETE = handle(async (req) => {
  const { accountId } = await requireContext(req);
  const { id } = parseQuery(req, deleteAgentQuerySchema);
  await agentService.deleteAgent(accountId, id);
  return ok({ success: true, message: 'Agent deleted successfully' });
});
