/** Bindings and secrets of the Worker. See .dev.vars.example for how to set them. */
export interface Env {
  DB: D1Database;
  QWEATHER_PRIVATE_KEY: string;
  QWEATHER_PROJECT_ID: string;
  QWEATHER_KEY_ID: string;
  APIHZ_ID: string;
  APIHZ_KEY: string;
  LIUPAI_APP_KEY: string;
}

type SecretName = Exclude<keyof Env, "DB">;

export function requireSecret(env: Env, name: SecretName): string {
  const value = env[name];
  if (!value) throw new Error(`Missing Worker secret: ${name}`);
  return value;
}
