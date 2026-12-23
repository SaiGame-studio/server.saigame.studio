import { api } from '@/lib/api-client';
import type { GameScript, CreateScriptRequest, UpdateScriptRequest, SampleScript } from '@/types/script';

export interface GamerProgressSummary {
    id: string;
    user_id: string;
    game_id: string;
}
/** GET /api/v1/games/:gameId/scripts — List all scripts */
export async function listScripts(gameId: string): Promise<GameScript[]> {
    return api.get(`/api/v1/games/${gameId}/scripts`);
}
/** POST /api/v1/games/:gameId/scripts — Create a script */
export async function createScript(gameId: string, body: CreateScriptRequest): Promise<GameScript> {
    return api.post(`/api/v1/games/${gameId}/scripts`, body);
}
/** GET /api/v1/scripts/samples — List built-in Lua script templates */
export async function listSampleScripts(): Promise<SampleScript[]> {
    return api.get(`/api/v1/scripts/samples`);
}
/** GET /api/v1/scripts/turn-base-samples — List turn-base Lua script templates */
export async function listTurnBaseSampleScripts(): Promise<SampleScript[]> {
    return api.get(`/api/v1/scripts/turn-base-samples`);
}
/** GET /api/v1/scripts/event-samples — List event_script templates for backend events */
export async function listEventSampleScripts(): Promise<SampleScript[]> {
    return api.get(`/api/v1/scripts/event-samples`);
}
export interface EntitiesPoolSampleResponse {
    api_reference: Record<string, any>;
    description: string;
    prerequisites: Record<string, string>;
    samples: SampleScript[];
}
/** GET /api/v1/scripts/entities-pool-sample — List entities pool sample scripts */
export async function listEntitiesPoolSamples(): Promise<EntitiesPoolSampleResponse> {
    return api.get(`/api/v1/scripts/entities-pool-sample`);
}
export async function getScript(gameId: string, scriptId: string): Promise<GameScript> {
    return api.get(`/api/v1/games/${gameId}/scripts/${scriptId}`);
}
/** PATCH /api/v1/games/:gameId/scripts/:scriptId — Update a script */
export async function updateScript(gameId: string, scriptId: string, body: UpdateScriptRequest): Promise<GameScript> {
    return api.patch(`/api/v1/games/${gameId}/scripts/${scriptId}`, body);
}
/** DELETE /api/v1/games/:gameId/scripts/:scriptId — Delete a script */
export async function deleteScript(gameId: string, scriptId: string): Promise<void> {
    return api.delete(`/api/v1/games/${gameId}/scripts/${scriptId}`);
}
export async function runScript(gameId: string, scriptId: string, payload: any): Promise<any> {
    return api.post(`/api/v1/games/${gameId}/scripts/${scriptId}/run`, payload);
}

export interface EventSimulation {
    event_key: string;
    payload: Record<string, string>;
    script_id: string;
    script_name: string;
    version: number;
    output: Record<string, unknown>;
    logs: string[];
    duration_ms: number;
}
/** POST /api/v1/games/{game_id}/scripts/{script_id}/simulate-event — Run a saved event script once as the caller */
export async function simulateEvent(gameId: string, scriptId: string, eventKey: string): Promise<EventSimulation> {
    return api.post(`/api/v1/games/${gameId}/scripts/${scriptId}/simulate-event`, { event_key: eventKey }, { suppressToast: true });
}

export async function getMyGamerProgress(gameId: string): Promise<GamerProgressSummary> {
    return api.get(`/api/v1/games/${gameId}/my-gamer-progress`, { suppressToast: true });
}

export async function createGamerProgress(gameId: string): Promise<GamerProgressSummary> {
    return api.post(`/api/v1/games/${gameId}/gamer-progress`, {}, { suppressToast: true });
}

export interface ScriptEvent {
    event_key: string;
    script_id: string;
    script_name: string;
    binding_id: string;
    revision: number;
}

export function listEvents(gameId: string): Promise<ScriptEvent[]> {
    return api.get(`/api/v1/games/${gameId}/script-events`);
}

export function changeEvent(gameId: string, event: ScriptEvent, scriptId: string, action: "attach" | "detach") {
    return api.patch(`/api/v1/games/${gameId}/script-events/${encodeURIComponent(event.event_key)}`, {
        action, script_id: scriptId,
        ...(action === "detach" && { binding_id: event.binding_id, revision: event.revision }),
    });
}
