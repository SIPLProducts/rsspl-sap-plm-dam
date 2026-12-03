type GatewayReply = { status: number; json?: any; text?: string; contentType?: string };
export interface SapGateway {
  proxy(input: { authorization?: string; bodyText: string }): Promise<GatewayReply>;
  health(input: { authorization?: string; url?: string }): Promise<GatewayReply>;
  loadSettings(): Promise<Record<string, string>>;
  clearCache(): void;
}
export function isLoopbackUrl(value: string): boolean;
export function createSapGateway(env?: Record<string, string | undefined>, fetchImpl?: (url: string, init?: any) => Promise<any>): SapGateway;
export function sapGatewayMiddleware(gateway: SapGateway): (req: any, res: any, next?: () => void) => void;
