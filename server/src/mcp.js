// The house builder for AI agents: a Model Context Protocol server over plain HTTP, without sessions. Each address belongs to one house.
// home = { get(): the owner's house or null, save(design), undo() }, given by homes.js, which knows who the address belongs to.
import House from '../../house.js';
import { picture } from './picture.js';

const VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26'], names = o => Object.keys(o), num = (min, max, d) => ({ type: 'number', minimum: min, maximum: max, description: d });
const colour = d => ({ type: 'string', pattern: '^#[0-9a-fA-F]{6}$', description: d });
const PARTS = names(House.PART).map(t => t + ' (' + names(House.PART[t]).join(', ') + ')').join('; ');
const DESIGN = { type: 'object', additionalProperties: false, description: 'What to change. Anything left out stays as it is. "items" replaces the whole garden.', properties: {
  style: { type: 'string', enum: names(House.STYLE), description: 'The walls: wood = timber boards, ribbon = modern with bands of windows, castle = four corner towers, custom = a plain house you build yourself from parts, for a real house seen in photos; villa = stacked white boxes with gold pillars and always flat roofs, with a dance floor on the lower roof from 3 floors' }, floors: { type: 'integer', minimum: 1, maximum: House.MAX.floors },
  w: num(House.MAX.min, House.MAX.side, 'Width of the house along the street, metres'), d: num(House.MAX.min, House.MAX.side, 'Depth of the house, metres'), u: num(-30, 30, 'Middle of the house, sideways: 0 is the middle of the lot, plus is to the right seen from the street'), v: num(0, 60, 'Middle of the house, metres in from the street'),
  roof: { type: 'string', enum: names(House.ROOF) }, top: { type: 'string', enum: names(House.TOP), description: 'What stands on the roof. Only seen on a flat roof' }, wall: colour('Wall colour'), roofColour: colour('Roof colour, for gable and hip roofs and castle towers'),
  trim: { type: 'string', enum: names(House.TRIM), description: 'Edges: pink, cyan and purple are neon that lights up the garden at night' }, fence: { type: 'string', enum: names(House.FENCE) }, yard: { type: 'string', enum: names(House.YARD) },
  h: num(2, 14, 'Only for style custom: height of the walls, metres'), rh: num(0, 8, 'Only for style custom: height of the roof above the walls'),
  parts: { type: 'array', maxItems: House.MAX.parts, description: 'Only for style custom. Replaces all the parts. Each needs t and: ' + PARTS, items: { type: 'object', required: ['t'], properties: { t: { type: 'string', enum: names(House.PART) }, side: { type: 'string', enum: ['front', 'back', 'left', 'right'] }, on: { type: 'integer', minimum: 0 }, ...Object.fromEntries(['at', 'z', 'w', 'h', 'd', 'u', 'v', 'out', 'rh'].map(k => [k, { type: 'number' }])), kind: { type: 'string', enum: House.PART.window.kind }, roof: { type: 'string', enum: House.PART.block.roof }, c: colour('Colour'), roofColour: colour('Colour of the roof') } } },
  items: { type: 'array', maxItems: House.MAX.items, description: 'Things in the garden', items: { type: 'object', additionalProperties: false, required: ['k', 'u', 'v', 'a'], properties: { k: { type: 'string', enum: names(House.ITEM) }, u: num(-30, 30, 'Sideways'), v: num(0, 60, 'In from the street'), a: num(-6.3, 6.3, 'Turned, in radians') } } },
} }, one = { type: 'object', additionalProperties: false, required: ['design'], properties: { design: DESIGN } }, none = { type: 'object', additionalProperties: false, properties: {} };
const TOOLS = [
  { name: 'look', title: 'Look at the lot', description: 'Start here, before anything else. The lot, the house as it is now, a picture, everything you can build with, and how to build a real house from photos.', inputSchema: none, annotations: { readOnlyHint: true, openWorldHint: false } },
  { name: 'try_design', title: 'Try a design', description: 'Checks a design and returns a picture of it. Nothing is saved. Use it as often as you need until it looks right.', inputSchema: one, annotations: { readOnlyHint: true, openWorldHint: false } },
  { name: 'save_design', title: 'Save the house', description: 'Checks a design and puts it in the city, where every player sees it. Replaces the house as it is now; undo brings that back.', inputSchema: one, annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false } },
  { name: 'undo', title: 'Undo', description: 'Puts back the house as it was before the last save. Calling it twice changes nothing.', inputSchema: none, annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false } },
];
const HELP = 'You are building one house in Oslo Simulator, a game set in the real Oslo. Call look first: it has the measures, the rules and, if the person has photos of a real house, step by step how to build it from them. Then make a design, check it with try_design, look closely at the picture and improve it, and save it with save_design when the person is happy or has asked you to finish.';
const PHOTOS = `To build a real house from photos, use style custom:
1. Ask for photos if you have none: each side straight on, the corners, the roof if it can be seen, and one known measure, such as the width of the door. In the game, “Sort my photos” tells the person which side each photo shows; that list is a help, not a fact.
2. Set w, d, u, v from the outline above, and h and rh so that h + rh is the real height. An L shape or an extension is a block.
3. Read each photo: count floors and windows, and work out where they are from the known widths. A door is about 2.1 m high, a storey 2.6 to 3 m.
4. Add parts: blocks first (extensions, porches, bays, dormers, chimneys; a dormer is a block that starts in the roof), then windows and doors, then bands (plinth, corner boards, cornices, window heads), then balconies. side is seen from the street: right is plus u. at is metres from the left end of the side for somebody standing outside. on is 0 for the house, 1 for the first block, and so on. z is metres above the floor.
5. Take colours from the photos in even daylight, not from shadows.
6. Call try_design, compare the four walls with the photos one by one, and correct. Three or four rounds are normal. Leave out what you cannot see, and say so. If you cannot see the pictures from these tools, tell the person, and ask them to look in the game instead.
Do not add people, name plates, car plates or anything seen through windows.`;
const text = t => ({ type: 'text', text: t }), r1 = v => Math.trunc(v * 10) / 10, bad = t => ({ content: [text(t)], isError: true });
const image = async (...a) => ({ type: 'image', mimeType: 'image/png', data: await picture(...a) }), shot = async (d, size) => d.style === 'custom' ? [await image(d, size), text('The four walls straight on, seen from outside. Above: front, right. Below: back, left. Compare each with the photos.'), await image(d, size, true)] : [await image(d, size)], VIEW = 'Left: from above, with the street at the bottom. Right: at an angle, seen from the street. A sketch: for ready-made styles the windows are left out.';
function lot(h) {
  const [w, d] = h.size; return `The lot is ${r1(w)} m wide (u from ${r1(-w / 2)} to ${r1(w / 2)}) and ${r1(d)} m deep (v from 0 at the street to ${r1(d)}). The door faces the street. The house and everything else must stay inside the lot, and garden things must not touch the house. Leave room between them: only the house is checked for you.
Things for the garden, with the room they take (across x along, before they are turned): ${Object.entries(House.ITEM).map(([k, i]) => `${k} ${i.pad[0] * 2} x ${i.pad[1] * 2} m`).join(', ')}. Cars point to plus u when a is 0.
At most ${House.MAX.items} things and ${House.MAX.floors} floors.${h.map ? `\nThe real building on the map is ${h.map.h} m high to the top, with this outline [u, v]: ${JSON.stringify(h.map.outline)}. Trust these measures more than what you guess from photos.` : ''}\n\n${PHOTOS}`;
}
async function run(name, args, home) {
  const h = home.get(); if (!h) return bad('This address no longer belongs to a house. The owner can move in and make a new address in the game.');
  if (name === 'look') return { content: [text(lot(h) + '\n\nThe house now:\n' + JSON.stringify(h.design)), text(VIEW), ...await shot(h.design, h.size)] };
  if (name === 'undo') { const n = home.undo(); return n ? { content: [text('The earlier house is back. ' + VIEW), ...await shot(n.design, n.size)] } : bad('There is nothing to undo.'); }
  const c = args?.design; if (!c || typeof c !== 'object' || Array.isArray(c)) return bad('Send a design.'); const odd = Object.keys(c).filter(k => !Object.hasOwn(DESIGN.properties, k)); if (odd.length) return bad('Not part of a design: ' + odd.slice(0, 5).map(k => k.slice(0, 30)).join(', '));
  const d = { ...h.design, ...c }; if (d.style === 'custom') { d.h ??= House.height({ ...h.design, style: h.design.style === 'custom' ? 'plaster' : h.design.style }); d.rh ??= 3; d.parts ??= []; } else { delete d.h; delete d.rh; delete d.parts; }
  const p = House.problems(d, h.size); if (p.length) return bad('Not possible yet:\n- ' + p.slice(0, 12).join('\n- '));
  if (name === 'save_design') { const n = home.save(d); return { content: [text('Saved. Everyone sees it now. ' + VIEW), ...await shot(n.design, n.size)] }; }
  return { content: [text('This can be built. It is not saved. ' + (d.top !== 'none' && d.roof !== 'flat' && d.style !== 'villa' ? 'Note: what stands on the roof is only seen on a flat roof. ' : '') + VIEW), ...await shot(d, h.size)] };
}
const out = (o, status = 200) => new Response(o === null ? null : JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } });
const wrong = (id, code, message, status = 200) => out({ jsonrpc: '2.0', id: id ?? null, error: { code, message } }, status);
export const refuse = (status, message) => wrong(null, -32000, message, status);
export async function mcp(req, home) {
  if (req.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } });
  const t = await req.text(); let q; if (t.length > 80000) return wrong(null, -32600, 'Too much', 413); try { q = JSON.parse(t); } catch { return wrong(null, -32700, 'Not JSON', 400); }
  if (!q || typeof q !== 'object' || Array.isArray(q) || q.jsonrpc !== '2.0') return wrong(null, -32600, 'Not a request', 400);
  if (q.id === undefined || q.id === null || typeof q.method !== 'string') return out(null, 202); // a notification or an answer: nothing to say
  const ok = result => out({ jsonrpc: '2.0', id: q.id, result });
  if (q.method === 'initialize') return ok({ protocolVersion: VERSIONS.includes(q.params?.protocolVersion) ? q.params.protocolVersion : VERSIONS[0], capabilities: { tools: {} }, serverInfo: { name: 'oslo-simulator-house', title: 'Oslo Simulator: your house', version: '1.0.0' }, instructions: HELP });
  if (q.method === 'ping') return ok({}); if (q.method === 'tools/list') return ok({ tools: TOOLS });
  if (q.method === 'tools/call') { if (!TOOLS.some(v => v.name === q.params?.name)) return wrong(q.id, -32602, 'No such tool'); if (home.render && !home.render()) return refuse(429, 'Too fast. Wait a minute'); return ok(await run(q.params.name, q.params.arguments, home)); }
  return wrong(q.id, -32601, 'Not found');
}
