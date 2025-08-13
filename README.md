# Solana dApp Boilerplate (Vite + React + TypeScript)

A batteries-included starter for Solana dApps focused on clean browser builds and practical UX. This boilerplate is intentionally opinionated and **removes the initial password authentication**. Secrets are still encrypted-at-rest using a **device-bound WebCrypto key**—no user password prompt on first run. The Auction House implementation is intentionally **omitted** to keep the template lean.

## Highlights

- **Core app & UX**
  - Cluster selector (**devnet/testnet/mainnet-beta**) persisted to `localStorage` with optional `.env` RPC overrides.
  - Explorer links that always match the selected cluster.
  - Global activity toasts + **Activity Log** panel.
  - Error boundary and lazy loading for fragile deps.
  - Inactivity **auto‑lock (15 min)**, manual lock via event, and safe memory hygiene (no plaintext at rest).

- **Wallets**
  - Create new ed25519 wallets.
  - Import from **Solana id.json** (number array) or **Base58 secret**.
  - Export **encrypted JSON** (never raw keys).
  - List wallets with labels, set active, copy address, delete.
  - **Devnet airdrop** with Requesting → Confirming → Done and one‑click Explorer link.
  - **Balance** widget for the active wallet.

- **Wallet Groups (drag‑and‑drop UI)**
  - Create/edit groups.
  - "Unassigned" + per‑group drop zones.
  - Move wallets between groups with smooth highlight.
  - Optional total balances (hook point included).

- **Security / Keystore (no initial password)**
  - WebCrypto **AES‑GCM** with a device‑bound key (stored in IndexedDB) to encrypt secrets.
  - Only ciphertext is persisted. No plaintext at rest.
  - Manual/auto **lock** clears in‑memory decrypted buffers & device key from memory.
  - "Reset keystore" is simply clearing local storage (see notes).

- **Cross‑browser sync (PocketBase)**
  - Encrypted full snapshot (wallets + groups) stored in a PocketBase collection (default: `sahm_vaults`).
  - **Vault Sync Key** auto‑generated on first run; copy it to another browser to attach/decrypt.
  - Pull‑first semantics when connecting a new browser; auto push on local changes, periodic pull/push helpers.
  - Status pill with vaultId and push/pull actions.
  - **IMPORTANT:** Set CORS and strong rules before production.

- **Backup / Restore**
  - One‑click encrypted backup to `.json` using your Vault Sync Key.
  - Restore (merge or replace).

- **Storage & Build Quality**
  - Local persistence via `localStorage` (ciphertext only for keys).
  - Small event bus so components refresh after sync/restore.
  - TypeScript **strict** mode; light **Vitest** test for sanity.
  - Tailwind with purge.
  - Vite config with buffer/process aliases; avoids heavy Node core polyfills.

- **Not included by design:** Auction House / Metaplex (use your own Umi/Metaplex integration later).

---

## Project Structure

```
src/
  App.tsx                ← root component (⚠️ keep here; see below)
  main.tsx
  polyfills.ts           ← buffer/process shims
  styles.css             ← Tailwind utilities + design tokens
  root/
    ErrorBoundary.tsx
    KeystoreShell.tsx
  components/
    NetworkSelector.tsx
    ExplorerLink.tsx
    Toaster.tsx
    ActivityLog.tsx
    WalletList.tsx
    WalletGroups.tsx
    Balance.tsx
    AirdropDevnet.tsx
  lib/
    crypto.ts            ← AES-GCM helpers (device key in IndexedDB)
    keystore.ts          ← ciphertext-only keystore API
    solana.ts            ← connection factory + cluster helpers
    explorer.ts          ← explorer URL builder
    eventBus.ts          ← tiny pub/sub
    storage.ts           ← app store + activity log
    tinyStore.ts         ← minimal global store helper
    backup.ts            ← encrypted backup/restore (Vault Sync Key)
    sync.ts              ← PocketBase integration
  types.ts
```

### The App.tsx placement gotcha (⚠️ important)
Keep the root component at **`src/App.tsx`**, imported via `import App from './App'` in `src/main.tsx`. Do **not** move App under `src/root/` without updating imports. This avoids subtle white-screens in Vite/TS path resolution.

---

## Keystore & Security (no initial password)

- On first run, a random **device key** is generated and stored as a non-extractable CryptoKey in **IndexedDB**.
- Private keys are encrypted with **AES‑GCM**; only ciphertext + nonce are stored in `localStorage`.
- **No password prompt** is shown. Locking simply clears decrypted caches and removes the device key from memory.
- Cross‑device access requires the **Vault Sync Key** for backup/restore and remote snapshot decryption.

> If you want password-based encryption, you can layer PBKDF2‑SHA256 over this design. This boilerplate specifically **removes** that first‑run password flow per request.

---

## PocketBase Sync

1. Set `VITE_POCKETBASE_URL` in `.env` and deploy PocketBase.
2. Create a collection (default `sahm_vaults`) with fields:
   - `vaultId` (text, unique)
   - `keystore_json` (text)
   - `groups_json` (text)
3. For development you can use a permissive rule (e.g., `@request.method != ""`).  
   **Before production, replace with proper auth/owner rules.**
4. CORS: allow your app origin.
5. The app computes `vaultId` from the **Vault Sync Key** (first 16 hex of SHA‑256).

### Connect / Attach
- The app auto‑generates and stores a **Vault Sync Key** (`localStorage.vault.sync.key`). Click **Copy Vault Sync Key** to share with another browser if you want them to decrypt the same vault.
- **Pull first** semantics on a new browser (use the **Pull now** button). Local changes auto‑push every few seconds.

---

## Backup & Restore

- **Backup**: creates an encrypted `.json` using your Vault Sync Key.
- **Restore**:
  - **Merge** adds to current data.
  - **Replace** overwrites the keystore/groups.

> Encryption in `backup.ts` uses a simple XOR stream to keep the example self‑contained and auditable. Replace with AES‑GCM using the Vault Sync Key for production‑grade backups.

---

## Network & Explorer

- Network selection persists to `localStorage ('cluster')`.
- RPC endpoints can be overridden with:
  - `VITE_SOLANA_RPC_DEVNET`
  - `VITE_SOLANA_RPC_TESTNET`
  - `VITE_SOLANA_RPC_MAINNET`
- Explorer links respect the selected cluster.

---

## Devnet Airdrop

- Only visible on **devnet**.
- Clear progress states: `requesting → confirming → done`, plus Explorer link to the airdrop transaction.

---

## Build & Scripts

```bash
npm run dev      # Vite dev server
npm run build    # production build
npm run preview  # preview built assets
npm run test     # unit tests (Vitest)
```

---

## Environment

Copy `.env.example` to `.env` and fill in as needed.

- `VITE_POCKETBASE_URL` – PocketBase origin (https://...)
- `VITE_PB_VAULT_COLLECTION` – collection name (default: `sahm_vaults`)
- `VITE_SOLANA_RPC_*` – optional RPC overrides per cluster

> Secure context is required for WebCrypto: run over **HTTPS** (or `http://localhost` in dev).

---

## Tailwind

Tailwind is pre-wired and purged via standard Vite integration. Extend `src/styles.css` for your design system.

---

## Notes & Next Steps

- This is a **boilerplate**: lean, readable, and heavily commented. Replace the demo backup XOR with AES‑GCM keyed by the Vault Sync Key for production.
- Add your own feature modules (program clients, token UI, Metaplex/Umi, etc.) as separate lazy‑loaded chunks.
- The keystore intentionally **never** exposes plaintext keys to storage; only in-memory during active operations.

---

## License

MIT – use freely and ⭐ if it helps!
