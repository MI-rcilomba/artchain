# ArtChain

ArtChain är en prototyp för att registrera bildfiler på Ethereum Sepolia. Appen beräknar filens SHA-256-hash, laddar upp bilden till IPFS via Pinata och sparar titel, CID och hash i ett smart kontrakt.

Besökare kan se registrerade verk och jämföra en lokal fil med hashvärdet i kontraktet. Registreringen visar tidpunkt och plånbok, men bevisar inte upphov eller ägande.

## Teknik

React, TypeScript, Vite, ethers.js, Solidity, Sepolia, IPFS, Pinata och Netlify Functions.

## Kontrakt

Sepolia: `0x5aFeC961AFF3164F03Ed8F3A1bc067F8DDe565CB`

## Kör lokalt

1. Kör `npm install`.
2. Skapa `.env.local` i projektroten med `PINATA_JWT=din_nyckel`.
3. Starta med `node --env-file=.env.local ./node_modules/vite/bin/vite.js`.
4. Öppna `http://localhost:5173/`.

Bygg med `npm run build` och kontrollera koden med `npm run lint`.

## Driftsättning

Netlify bygger med `npm run build` och publicerar `dist`. Lägg `PINATA_JWT` som en miljövariabel för Functions i Netlify. Lägg aldrig nyckeln i en variabel som börjar med `VITE_`.

## Begränsningar

Uppladdning stöder JPEG, PNG och WebP upp till 4 MiB. Kontraktet körs på testnätet Sepolia.
