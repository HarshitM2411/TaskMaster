import 'dotenv/config';

function requireEnv(key: string): string {
    const value = process.env[key];
    if (!value) {
        throw new Error(`Environment variable ${key} is not set`);
    }
    return value;
}

export const env = {
    port: process.env.PORT || '5000',
    mongoUri: requireEnv('MONGO_URI'),
    jwtSecret: requireEnv('JWT_SECRET'),
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
    nodeEnv: process.env.NODE_ENV || 'development',
    // Optional: only needed for the AI-generated-description feature. Not required at startup
    // so the whole server doesn't crash for a feature most of the app doesn't depend on —
    // the AI service itself throws a clear error if this is missing and someone tries to use it.
    groqApiKey: process.env.GROQ_API_KEY || '',
    // Comma-separated origins, or "*" for any (dev default). Explicit so CORS is never an accidental no-arg wide open.
    corsOrigin: process.env.CORS_ORIGIN || '*',
};