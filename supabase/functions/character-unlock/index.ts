import { importJWK, SignJWT } from "npm:jose@6.1.3";

const projectUrl = Deno.env.get("SUPABASE_URL");
const publicProjectUrl = Deno.env.get("CHARACTER_PROJECT_URL") || projectUrl;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const origins = new Set((Deno.env.get("CHARACTER_ALLOWED_ORIGINS") || "").split(",").map(origin => origin.trim()));

function getSigningKey() {
    const jwk = JSON.parse(Deno.env.get("CHARACTER_SIGNING_JWK") || "{}");
    if (jwk.kty !== "EC" || jwk.crv !== "P-256" || !jwk.kid || !jwk.d) {
        throw new Error("Invalid character signing key");
    }
    // The Supabase CLI lists sign and verify. WebCrypto only permits sign on the private key.
    return { kid: jwk.kid, key: importJWK({ ...jwk, key_ops: ["sign"] }, "ES256") };
}

Deno.serve(async request => {
    const origin = request.headers.get("Origin");
    if (!origin || !origins.has(origin)) return new Response(null, { status: 403 });

    const headers = {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "content-type",
        "Cache-Control": "no-store",
        "Vary": "Origin"
    };
    const reply = (body: unknown, status: number) => Response.json(body, { headers, status });
    if (request.method === "OPTIONS") return new Response(null, { headers, status: 204 });
    if (request.method !== "POST") return reply({}, 405);

    let loginId: unknown;
    let password: unknown;
    try {
        const body = await request.text();
        if (body.length > 1024) return reply({}, 413);
        ({ loginId, password } = JSON.parse(body));
    } catch {
        return reply({}, 400);
    }
    if (typeof loginId !== "string" || !/^[a-z0-9-]{1,64}$/.test(loginId)
        || typeof password !== "string" || password.includes("\0")) {
        return reply({}, 400);
    }

    let stage = "signing key configuration";
    try {
        if (!projectUrl || !publicProjectUrl || !serviceKey) {
            console.error("Character unlock is missing database connection settings.");
            return reply({}, 503);
        }
        const { kid, key } = getSigningKey();
        const signingKey = await key;
        stage = "database verification";
        const verification = await fetch(`${projectUrl}/rest/v1/rpc/astrochrome_unlock`, {
            method: "POST",
            headers: {
                apikey: serviceKey,
                Authorization: `Bearer ${serviceKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ p_login: loginId, p_password: password })
        });
        if (!verification.ok) {
            console.error("Character unlock database verification returned status", verification.status);
            return reply({}, 503);
        }
        const result = await verification.json();
        if (!result.accepted) return reply({
            failed: result.failed,
            lockedUntil: result.lockedUntil
        }, result.lockedUntil ? 429 : 401);

        stage = "editing token signing";
        const token = await new SignJWT({ role: "authenticated" })
            .setProtectedHeader({ alg: "ES256", kid, typ: "JWT" })
            .setIssuer(`${publicProjectUrl}/auth/v1`)
            .setAudience("authenticated")
            .setSubject(result.sessionId)
            .setIssuedAt()
            .setExpirationTime(result.expiresAt)
            .sign(signingKey);
        return reply({ token, expiresAt: result.expiresAt, gm: result.gm }, 200);
    } catch {
        console.error(`Character unlock failed during ${stage}.`);
        return reply({}, 503);
    }
});
