export type PublicApiRateLimit = "assistant" | "public";

export type PublicApiRouteResult =
  | Response
  | {
      body: unknown;
      headers?: HeadersInit;
      status?: number;
    };

export type PublicApiRouteContext<TBody> = {
  body: TBody;
  rateLimitHeaders: Record<string, string>;
  request: Request;
  requestId: string;
};

export type PublicApiRouteOptions<TBody> = {
  handler: (context: PublicApiRouteContext<TBody>) => Promise<PublicApiRouteResult>;
  parseBody?: (request: Request) => Promise<TBody>;
  rateLimit?: PublicApiRateLimit;
  requireAppCheck?: boolean;
};
