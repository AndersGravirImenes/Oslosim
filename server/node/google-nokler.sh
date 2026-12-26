#!/bin/bash
# Puts the Google keys on the server, straight from the file Google lets you download. Shows neither of them.
# Use: SERVER=user@host bash server/node/google-nokler.sh [client_secret_….json] (without a name: the newest one in Downloads)
set -euo pipefail
: "${SERVER:?Sett SERVER til brukernavn@adresse først}"
F=${1:-$(ls -t "$HOME"/Downloads/client_secret_*.json 2>/dev/null | head -1 || true)}
[ -n "$F" ] && [ -f "$F" ] || { echo "Fant ingen client_secret-fil i Nedlastinger."; exit 1; }
python3 - "$F" <<'E' | ssh -o ConnectTimeout=12 "$SERVER" 'set -e; umask 077; N=$(mktemp /etc/oslosim-hus.env.XXXXXX); { grep -v "^GOOGLE_" /etc/oslosim-hus.env; cat; } > "$N"; grep -q "^GOOGLE_SECRET=." "$N" || { rm "$N"; echo "Ingen nøkler kom fram."; exit 1; }; mv "$N" /etc/oslosim-hus.env; systemctl restart oslosim-hus; sleep 1; systemctl is-active oslosim-hus'
import json, re, sys
c = json.load(open(sys.argv[1])).get('web') or sys.exit('Filen er ikke fra en Web application-klient.')
if 'https://hus.oslosim.no/login/google/svar' not in c.get('redirect_uris', []): sys.exit('Filen hører til en annen klient enn hus.oslosim.no.')
i, s = c['client_id'], c['client_secret']
if not re.fullmatch(r'[\w.-]+', i) or not re.fullmatch(r'[\w.-]+', s): sys.exit('Uventet innhold i filen.')
print('GOOGLE_ID=' + i); print('GOOGLE_SECRET=' + s)
E
echo "Nøklene ligger på serveren. Slett filen når innloggingen virker:"
echo "$F"
