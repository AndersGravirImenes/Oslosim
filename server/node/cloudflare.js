// Stands in for the Cloudflare module when homes.js runs in plain Node
export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }
