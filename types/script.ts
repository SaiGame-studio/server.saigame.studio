export type ScriptType = "script" | "library" | "event_script";

export interface GameScript {
    script_type?: ScriptType;
    id: string;
    studio_id: string;
    game_id: string;
    name: string;
    description: string;
    script_body: string;
    version: number;
    is_active: boolean;
    is_library: boolean;
    created_by: string;
    created_at: string;
    updated_at: string;
}
export interface CreateScriptRequest {
    name: string;
    description: string;
    script_body: string;
}
export interface UpdateScriptRequest {
    script_type?: ScriptType;
    name?: string;
    description?: string;
    script_body?: string;
    is_active?: boolean;
    is_library?: boolean;
}
export interface SampleScript {
    no: number;
    name: string;
    description: string;
    game_type: string;
    script_body: string;
}
