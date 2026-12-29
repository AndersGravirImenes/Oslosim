#!/bin/bash
# Puts the key for Apple login on the server, straight from the .p8 file Apple lets you download once. Asks Apple if the key works first (NOCHECK=1 leaves that out), and never shows it.
# Use: SERVER=user@host TEAM=ABCDE12345 bash server/node/apple-nokler.sh [AuthKey_….p8] (without a name: the newest one in Downloads)
# ID is the Services ID, no.oslosim.login unless you say otherwise. It is not the App ID of the app
set -euo pipefail
: "${SERVER:?Sett SERVER til brukernavn@adresse først}"
: "${TEAM:?Sett TEAM til Team ID fra developer.apple.com/account}"
F=${1:-$(ls -t "$HOME"/Downloads/AuthKey_*.p8 2>/dev/null | head -1 || true)}
[ -n "$F" ] && [ -f "$F" ] || { echo "Fant ingen AuthKey-fil i Nedlastinger."; exit 1; }
# the old file comes back if the server does not start with the new one
node --input-type=module - "$F" "$TEAM" "${ID:-no.oslosim.login}" <<'E' | ssh -o ConnectTimeout=12 "$SERVER" 'set -e; umask 077; E=/etc/oslosim-hus.env; N=$(mktemp $E.XXXXXX); O=$(mktemp $E.XXXXXX); trap "rm -f $N $O" EXIT; cat $E > $O; { grep -v "^APPLE_" $E || true; cat; } > $N; [ "$(grep -cE "^APPLE_(ID|TEAM|KEY_ID|KEY)=." $N)" = 4 ] || { echo "Ingen nøkler kom fram. Serveren er ikke endret."; exit 1; }; mv $N $E; systemctl restart oslosim-hus || true; sleep 2; systemctl is-active oslosim-hus || { mv $O $E; systemctl restart oslosim-hus; echo "Serveren startet ikke med nøkkelen. Den gamle filen er lagt tilbake."; exit 1; }'
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
const [, , file, team, id] = process.argv, stop = t => { console.error(t); process.exit(1); };
const kid = /^AuthKey_([A-Z0-9]{10})( ?\(\d+\))?\.p8$/.exec(basename(file))?.[1] || stop('Filen må hete AuthKey_ og nøkkel-ID-en, slik den het da den ble lastet ned.');
if (!/^[A-Z0-9]{10}$/.test(team)) stop('TEAM skal være ti store bokstaver og tall.');
if (!/^[A-Za-z0-9.-]+$/.test(id) || id === 'no.oslosim.app') stop('ID skal være Services ID-en, ikke App ID-en til appen.');
const key = readFileSync(file, 'utf8').replace(/-----[^-]+-----|\s/g, ''); if (!/^[A-Za-z0-9+/]+=*$/.test(key)) stop('Uventet innhold i filen.');
const sign = await crypto.subtle.importKey('pkcs8', Buffer.from(key, 'base64'), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']).catch(() => stop('Filen er ikke en nøkkel fra Apple.'));
// a wrong key gives invalid_client here. With a made-up code Apple says invalid_grant to any key, so that tells nothing
const u = v => Buffer.from(JSON.stringify(v)).toString('base64url'), now = Math.floor(Date.now() / 1000), t = u({ alg: 'ES256', kid }) + '.' + u({ iss: team, iat: now, exp: now + 300, aud: 'https://appleid.apple.com', sub: id });
const secret = t + '.' + Buffer.from(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, sign, Buffer.from(t))).toString('base64url');
if (!process.env.NOCHECK) {
  const a = await fetch(process.env.APPLE_TOKEN || 'https://appleid.apple.com/auth/token', { method: 'POST', signal: AbortSignal.timeout(15000), body: new URLSearchParams({ client_id: id, client_secret: secret, grant_type: 'client_credentials', scope: 'user.migration' }) }).then(r => r.json()).catch(() => stop('Fikk ikke svar fra Apple.'));
  if (!a.access_token) stop('Apple godtar ikke nøkkelen (' + String(a.error).replace(/[^\w ]/g, '').slice(0, 40) + '). Sjekk TEAM og ID, og at nøkkelen har Sign in with Apple for riktig app. NOCHECK=1 hopper over denne kontrollen.');
}
console.log(`APPLE_ID=${id}\nAPPLE_TEAM=${team}\nAPPLE_KEY_ID=${kid}\nAPPLE_KEY=${key}`);
E
echo "Nøkkelen ligger på serveren. Prøv innloggingen i spillet."
echo "Filen kan ikke lastes ned igjen. Flytt den til et trygt sted, for eksempel en passordbok:"
echo "$F"
