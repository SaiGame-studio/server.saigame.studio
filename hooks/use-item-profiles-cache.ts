import { useState, useEffect, useRef } from "react";
import { authFetch } from "@/lib/api-client";
/** Fetches the first 50 item definitions of a game, optionally filtered by name. */
async function fetchGameItemProfiles(gameId: string, name?: string): Promise<any[]> {
    const params = new URLSearchParams({ limit: '50', offset: '0' });
    if (name && name.trim())
        params.set('name', name.trim());
    const res = await authFetch(`/api/v1/games/${gameId}/items?${params.toString()}`, {
        headers: { Accept: "application/json" },
    });
    if (!res.ok)
        throw new Error("Failed to fetch item profiles");
    const data = await res.json();
    return data.items || [];
}
interface CacheEntry {
    data: any[];
    timestamp: number;
    searchQuery?: string;
}
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
export function useItemProfilesCache(gameId: string) {
    const [itemProfiles, setItemProfiles] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const cacheRef = useRef<Map<string, CacheEntry>>(new Map());
    const latestRequest = useRef(0);
    // Generate cache key based on gameId and search query
    const getCacheKey = (searchQuery?: string) => {
        return searchQuery ? `${gameId}_${searchQuery}` : gameId;
    };
    // Check if cache entry is still valid
    const isCacheValid = (entry: CacheEntry, searchQuery?: string) => {
        const now = Date.now();
        // If search query changed, invalidate cache
        if (searchQuery && entry.searchQuery !== searchQuery) {
            return false;
        }
        return (now - entry.timestamp) < CACHE_DURATION;
    };
    // Load from cache
    const loadFromCache = (searchQuery?: string) => {
        const cacheKey = getCacheKey(searchQuery);
        const cached = cacheRef.current.get(cacheKey);
        if (cached && isCacheValid(cached, searchQuery)) {
            setItemProfiles(cached.data);
            return true;
        }
        return false;
    };
    // Save to cache
    const saveToCache = (data: any[], searchQuery?: string) => {
        const cacheKey = getCacheKey(searchQuery);
        cacheRef.current.set(cacheKey, {
            data,
            timestamp: Date.now(),
            searchQuery
        });
    };
    // Fetch item profiles with caching
    const loadItemProfiles = async (searchQuery?: string) => {
        const request = ++latestRequest.current;
        setLoading(true);
        setError(null);
        try {
            // First try to load from memory cache
            if (loadFromCache(searchQuery)) {
                setLoading(false);
                return;
            }
            // If not in cache or cache expired, fetch from API
            const profiles = await fetchGameItemProfiles(gameId, searchQuery);
            if (request !== latestRequest.current)
                return;
            setItemProfiles(profiles);
            saveToCache(profiles, searchQuery);
        }
        catch (err: any) {
            if (request !== latestRequest.current)
                return;
            console.error("Failed to fetch item profiles:", err);
            setItemProfiles([]);
            setError(err.message || "Failed to load item profiles");
        }
        finally {
            if (request === latestRequest.current)
                setLoading(false);
        }
    };
    // Initialize cache on mount
    useEffect(() => {
        // Load initial data without search query
        loadItemProfiles();
        return () => {
            latestRequest.current++;
        };
    }, [gameId]);
    return {
        itemProfiles,
        loading,
        error,
        loadItemProfiles
    };
}
