const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

export async function apiRequest(endpoint, options = {}) {
    if (!API_URL) {
        throw new Error("VITE_API_URL is not set — rebuild the frontend with it defined.");
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...options.headers, 
        }
    });

    if (!response.ok) {
        const error = new Error(`API Error: ${response.status}`);
        error.status = response.status;
        if (response.headers.get("content-type")?.includes("application/json")) {
            const body = await response.json().catch(() => null);
            if (typeof body?.code === "string") error.code = body.code;
        }
        throw error;
    }

    return response.json();
}
